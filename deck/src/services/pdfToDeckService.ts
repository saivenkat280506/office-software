import * as pdfjsLib from 'pdfjs-dist';
import { PresentationDocument, Slide, SlideObject } from '../types/document';
import { DEFAULT_PPT_THEMES } from './storage';

// Configure worker for browser environment
if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
  } catch {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
  }
}

// pdf.js operator codes (fallbacks match pdfjs-dist v4 OPS)
const OPS: Record<string, number> = ((pdfjsLib as unknown as { OPS?: Record<string, number> }).OPS) || {
  setLineWidth: 2,
  setDash: 6,
  save: 10,
  restore: 11,
  transform: 12,
  moveTo: 13,
  lineTo: 14,
  curveTo: 15,
  curveTo2: 16,
  curveTo3: 17,
  closePath: 18,
  rectangle: 19,
  stroke: 20,
  closeStroke: 21,
  fill: 22,
  eoFill: 23,
  fillStroke: 24,
  eoFillStroke: 25,
  closeFillStroke: 26,
  closeEOFillStroke: 27,
  endPath: 28,
  clip: 29,
  eoClip: 30,
  showText: 44,
  showSpacedText: 45,
  setStrokeGray: 56,
  setFillGray: 57,
  setStrokeRGBColor: 58,
  setFillRGBColor: 59,
  setStrokeCMYKColor: 60,
  setFillCMYKColor: 61,
  shadingFill: 62,
  paintXObject: 66,
  beginGroup: 76,
  paintImageMaskXObject: 83,
  paintImageMaskXObjectGroup: 84,
  paintImageXObject: 85,
  paintInlineImageXObject: 86,
  paintInlineImageXObjectGroup: 87,
  paintImageXObjectRepeat: 88,
  paintImageMaskXObjectRepeat: 89,
  paintSolidColorImageMask: 90,
  constructPath: 91
};

export interface ConvertedPdfDeck {
  title: string;
  pageCount: number;
  slides: Slide[];
}

interface PositionedTextItem {
  str: string;
  xPt: number;
  yBaselinePt: number;
  widthPt: number;
  fontSizePt: number;
  bold: boolean;
  italic: boolean;
  color: string;
}

interface PageGraphicsStats {
  colors: string[];
  imagePaints: number;
  pathOps: number;
  shapes: ExtractedShape[];
  complexPaths: number;
  clipOps: number;
}

/**
 * A vector graphic extracted from the page operator list as a rectangle in
 * PDF top-down point space. kind 'fill' -> solid fill (includes hairline
 * stroked lines baked as thin filled rects); kind 'stroke' -> rect outline
 * with `lineWidthPt` border, box expanded by lineWidthPt / 2 so the stroke
 * straddles the path edge like in the PDF.
 */
interface ExtractedShape {
  kind: 'fill' | 'stroke';
  xPt: number;
  yTopPt: number;
  wPt: number;
  hPt: number;
  color: string;
  lineWidthPt: number;
}

const SLIDE_W = 960;
const SLIDE_H = 540;

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}

/**
 * Walks the page operator list, tracking graphics state (CTM, fill/stroke
 * colors, line width) and extracting everything needed for exact layout:
 *
 * - one fill color per showText op (content-stream order) as a fallback
 *   text-color heuristic for environments without canvas
 * - vector shapes (rect fills, stroked rects, axis-aligned lines) as
 *   positioned rectangles in PDF top-down point space
 * - counts of image paints / non-extractable (curved) paths / clip ops /
 *   gradients / transparency groups used for page classification
 *
 * Painted paths only are counted: a path built then discarded via endPath
 * contributes nothing.
 */
async function extractPageGraphicsStats(
  page: pdfjsLib.PDFPageProxy,
  pdfHeightPt: number
): Promise<PageGraphicsStats> {
  const colors: string[] = [];
  const shapes: ExtractedShape[] = [];
  let imagePaints = 0;
  let pathOps = 0;
  let complexPaths = 0;
  let clipOps = 0;

  // graphics state (save/restore stack)
  let ctm = [1, 0, 0, 1, 0, 0];
  let fill = { r: 0, g: 0, b: 0 };
  let stroke = { r: 0, g: 0, b: 0 };
  let lineWidth = 1;
  const gstateStack: Array<{
    ctm: number[];
    fill: { r: number; g: number; b: number };
    stroke: { r: number; g: number; b: number };
    lineWidth: number;
  }> = [];

  let pending: { ops: number[]; coords: number[] } | null = null;

  const applyCtm = (x: number, y: number): [number, number] => [
    x * ctm[0] + y * ctm[2] + ctm[4],
    x * ctm[1] + y * ctm[3] + ctm[5]
  ];
  const ctmScale = () => Math.hypot(ctm[0], ctm[1]) || 1;

  const toTopDownBox = (pts: Array<[number, number]>) => {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of pts) {
      if (p[0] < minX) minX = p[0];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1];
      if (p[1] > maxY) maxY = p[1];
    }
    return { left: minX, top: pdfHeightPt - maxY, w: maxX - minX, h: maxY - minY };
  };

  const paintPending = (mode: 'fill' | 'stroke' | 'both') => {
    if (!pending) return;
    const { ops, coords } = pending;
    pending = null;
    pathOps++;
    if (ops.length === 0) return;

    // Pure rectangle path(s): one [x, y, w, h] quad per OPS.rectangle
    const allRects = ops.every(o => o === OPS.rectangle);
    if (allRects && coords.length === ops.length * 4) {
      for (let i = 0; i < ops.length; i++) {
        const x = coords[i * 4];
        const y = coords[i * 4 + 1];
        const w = coords[i * 4 + 2];
        const h = coords[i * 4 + 3];
        const box = toTopDownBox([
          applyCtm(x, y),
          applyCtm(x + w, y),
          applyCtm(x, y + h),
          applyCtm(x + w, y + h)
        ]);
        if (box.w <= 0.01 && box.h <= 0.01) continue;
        if (mode === 'fill' || mode === 'both') {
          shapes.push({
            kind: 'fill',
            xPt: box.left,
            yTopPt: box.top,
            wPt: box.w,
            hPt: box.h,
            color: rgbToHex(fill.r, fill.g, fill.b),
            lineWidthPt: 0
          });
        }
        if (mode === 'stroke' || mode === 'both') {
          const lw = Math.max(0.05, lineWidth * ctmScale());
          // Expand box by lw/2 so a border straddles the path edge
          shapes.push({
            kind: 'stroke',
            xPt: box.left - lw / 2,
            yTopPt: box.top - lw / 2,
            wPt: box.w + lw,
            hPt: box.h + lw,
            color: rgbToHex(stroke.r, stroke.g, stroke.b),
            lineWidthPt: lw
          });
        }
      }
      return;
    }

    // Single straight segment: moveTo + lineTo
    if (ops.length === 2 && ops[0] === OPS.moveTo && ops[1] === OPS.lineTo && coords.length === 4) {
      if (mode === 'fill') return; // filling an open line strokes nothing
      const [x1, y1] = applyCtm(coords[0], coords[1]);
      const [x2, y2] = applyCtm(coords[2], coords[3]);
      const lw = Math.max(0.05, lineWidth * ctmScale());
      const lineColor = rgbToHex(stroke.r, stroke.g, stroke.b);
      if (Math.abs(y1 - y2) < 0.05) {
        const left = Math.min(x1, x2);
        const right = Math.max(x1, x2);
        const y = (y1 + y2) / 2;
        shapes.push({
          kind: 'fill',
          xPt: left,
          yTopPt: pdfHeightPt - y - lw / 2,
          wPt: Math.max(0.05, right - left),
          hPt: lw,
          color: lineColor,
          lineWidthPt: 0
        });
        return;
      }
      if (Math.abs(x1 - x2) < 0.05) {
        const top = Math.max(y1, y2);
        const bottom = Math.min(y1, y2);
        const x = (x1 + x2) / 2;
        shapes.push({
          kind: 'fill',
          xPt: x - lw / 2,
          yTopPt: pdfHeightPt - top,
          wPt: lw,
          hPt: Math.max(0.05, top - bottom),
          color: lineColor,
          lineWidthPt: 0
        });
        return;
      }
      complexPaths++; // diagonal line - bbox approximation would be wrong
      return;
    }

    complexPaths++; // curves / polylines / closed shapes we can't draw exactly
  };

  try {
    const opList = await page.getOperatorList();
    const fnArray = opList.fnArray;
    const argsArray = opList.argsArray;
    for (let i = 0; i < fnArray.length; i++) {
      const fn = fnArray[i];
      const args = argsArray[i] as unknown[];
      if (fn === OPS.save) {
        gstateStack.push({ ctm: [...ctm], fill: { ...fill }, stroke: { ...stroke }, lineWidth });
      } else if (fn === OPS.restore) {
        const prev = gstateStack.pop();
        if (prev) {
          ctm = prev.ctm;
          fill = prev.fill;
          stroke = prev.stroke;
          lineWidth = prev.lineWidth;
        }
      } else if (fn === OPS.transform) {
        // ctm = ctm x m (pdf.js Util.transform semantics; points map as ctm . p)
        const m = args as number[];
        ctm = [
          ctm[0] * m[0] + ctm[2] * m[1],
          ctm[1] * m[0] + ctm[3] * m[1],
          ctm[0] * m[2] + ctm[2] * m[3],
          ctm[1] * m[2] + ctm[3] * m[3],
          ctm[0] * m[4] + ctm[2] * m[5] + ctm[4],
          ctm[1] * m[4] + ctm[3] * m[5] + ctm[5]
        ];
      } else if (fn === OPS.setFillRGBColor) {
        fill = { r: args[0] as number, g: args[1] as number, b: args[2] as number };
      } else if (fn === OPS.setFillGray) {
        const g = (args[0] as number) * 255;
        fill = { r: g, g, b: g };
      } else if (fn === OPS.setFillCMYKColor) {
        const c = args[0] as number;
        const m = args[1] as number;
        const y = args[2] as number;
        const k = args[3] as number;
        fill = {
          r: 255 * (1 - c) * (1 - k),
          g: 255 * (1 - m) * (1 - k),
          b: 255 * (1 - y) * (1 - k)
        };
      } else if (fn === OPS.setStrokeRGBColor) {
        stroke = { r: args[0] as number, g: args[1] as number, b: args[2] as number };
      } else if (fn === OPS.setStrokeGray) {
        const g = (args[0] as number) * 255;
        stroke = { r: g, g, b: g };
      } else if (fn === OPS.setStrokeCMYKColor) {
        const c = args[0] as number;
        const m = args[1] as number;
        const y = args[2] as number;
        const k = args[3] as number;
        stroke = {
          r: 255 * (1 - c) * (1 - k),
          g: 255 * (1 - m) * (1 - k),
          b: 255 * (1 - y) * (1 - k)
        };
      } else if (fn === OPS.setLineWidth) {
        const w = Number(args[0]);
        if (Number.isFinite(w) && w > 0) lineWidth = w;
      } else if (fn === OPS.constructPath) {
        pending = {
          ops: Array.from(args[0] as ArrayLike<number>),
          coords: Array.from(args[1] as ArrayLike<number>)
        };
      } else if (fn === OPS.fill || fn === OPS.eoFill) {
        paintPending('fill');
      } else if (fn === OPS.stroke || fn === OPS.closeStroke) {
        paintPending('stroke');
      } else if (
        fn === OPS.fillStroke ||
        fn === OPS.eoFillStroke ||
        fn === OPS.closeFillStroke ||
        fn === OPS.closeEOFillStroke
      ) {
        paintPending('both');
      } else if (fn === OPS.endPath) {
        pending = null;
      } else if (fn === OPS.clip || fn === OPS.eoClip) {
        clipOps++;
        pending = null;
      } else if (fn === OPS.showText || fn === OPS.showSpacedText) {
        colors.push(rgbToHex(fill.r, fill.g, fill.b));
      } else if (
        fn === OPS.paintImageXObject ||
        fn === OPS.paintInlineImageXObject ||
        fn === OPS.paintImageMaskXObject ||
        fn === OPS.paintImageMaskXObjectGroup ||
        fn === OPS.paintInlineImageXObjectGroup ||
        fn === OPS.paintImageXObjectRepeat ||
        fn === OPS.paintImageMaskXObjectRepeat ||
        fn === OPS.paintSolidColorImageMask
      ) {
        imagePaints++;
      } else if (fn === OPS.shadingFill || fn === OPS.paintXObject || fn === OPS.beginGroup) {
        // gradients / unresolved xobjects / transparency groups -> raster
        complexPaths++;
      }
    }
  } catch (err) {
    console.warn('Could not read operator list for page classification', err);
  }

  return { colors, imagePaints, pathOps, shapes, complexPaths, clipOps };
}

/**
 * Samples the TRUE rendered color of each text item from a 2x raster of the
 * page (renderer only). The showText fill-state heuristic drifts out of sync
 * with getTextContent items (pdf.js splits TJ arrays into multiple items),
 * which produced wrong text colors. Falls back to null when canvas is
 * unavailable (Node tests) so callers keep the heuristic colors.
 */
async function sampleItemColors(
  page: pdfjsLib.PDFPageProxy,
  items: PositionedTextItem[],
  pdfHeightPt: number
): Promise<string[] | null> {
  if (typeof document === 'undefined' || items.length === 0 || items.length > 2000) return null;
  try {
    const sampleScale = 2;
    const viewport = page.getViewport({ scale: sampleScale });
    const canvas = document.createElement('canvas');
    if (!canvas || typeof canvas.getContext !== 'function') return null; // fake DOM (tests)
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const W = canvas.width;
    const H = canvas.height;

    const out: string[] = [];
    for (const it of items) {
      let sampled: string | null = null;
      const x0 = Math.max(0, Math.floor(it.xPt * sampleScale));
      const x1 = Math.min(W, Math.ceil((it.xPt + Math.max(it.widthPt, it.fontSizePt * 0.4)) * sampleScale));
      const y0 = Math.max(0, Math.floor((it.yBaselinePt - it.fontSizePt * 0.9) * sampleScale));
      const y1 = Math.min(H, Math.ceil((it.yBaselinePt + it.fontSizePt * 0.3) * sampleScale));
      const area = x1 > x0 && y1 > y0 ? (x1 - x0) * (y1 - y0) : 0;
      if (area > 0 && area <= 200000) {
        // Local background = modal quantized color (16 levels/channel)
        const counts = new Map<number, number>();
        const sums = new Map<number, [number, number, number]>();
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const off = (y * W + x) * 4;
            const r = data[off];
            const g = data[off + 1];
            const b = data[off + 2];
            const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
            counts.set(key, (counts.get(key) || 0) + 1);
            const s = sums.get(key) || [0, 0, 0];
            s[0] += r;
            s[1] += g;
            s[2] += b;
            sums.set(key, s);
          }
        }
        let bestKey = -1;
        let bestN = 0;
        for (const [k, n] of counts) {
          if (n > bestN) {
            bestN = n;
            bestKey = k;
          }
        }
        const sum = sums.get(bestKey);
        if (sum && bestN > 0) {
          const bg = [sum[0] / bestN, sum[1] / bestN, sum[2] / bestN];
          let maxD = -1;
          let fr = 0;
          let fg = 0;
          let fb = 0;
          for (let y = y0; y < y1; y++) {
            for (let x = x0; x < x1; x++) {
              const off = (y * W + x) * 4;
              const dr = data[off] - bg[0];
              const dg = data[off + 1] - bg[1];
              const db = data[off + 2] - bg[2];
              const d = dr * dr + dg * dg + db * db;
              if (d > maxD) {
                maxD = d;
                fr = data[off];
                fg = data[off + 1];
                fb = data[off + 2];
              }
            }
          }
          // Require a real contrast so flat/invisible text keeps the heuristic
          if (maxD >= 64) sampled = rgbToHex(fr, fg, fb);
        }
      }
      out.push(sampled || it.color);
    }
    return out;
  } catch (err) {
    console.warn('Text color sampling failed, using fill-state heuristic', err);
    return null;
  }
}

/**
 * Exact-fidelity PDF-to-Deck converter.
 *
 * Every PDF page becomes one 960x540 slide mapped with a uniform scale
 * (fit + center letterbox), preserving original coordinates, font sizes,
 * weights and colors:
 *
 * - Text-dominant pages -> positioned editable textboxes (exact coords) plus
 *   extracted vector shapes (data bands, table borders, rules, backgrounds)
 *   behind the text so decorated pages keep their design; text colors are
 *   sampled from the rendered page.
 * - Scanned / image-bearing / curved-path / clipped pages -> full-slide 2x
 *   raster background (pixel-perfect).
 */
export async function convertPdfToDeck(file: File): Promise<PresentationDocument> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    useSystemFonts: true
  });

  const pdf = await loadingTask.promise;
  const numPages = pdf.numPages;
  const fileNameWithoutExt = file.name.replace(/\.[^/.]+$/, '');
  const now = Date.now();
  const theme = DEFAULT_PPT_THEMES[0];

  const slides: Slide[] = [];

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    const viewport = page.getViewport({ scale: 1.0 });
    const pdfWidthPt = viewport.width;
    const pdfHeightPt = viewport.height;

    // Uniform scale fit + center (letterbox) so page aspect is preserved exactly
    const scale = Math.min(SLIDE_W / pdfWidthPt, SLIDE_H / pdfHeightPt);
    const offsetX = (SLIDE_W - pdfWidthPt * scale) / 2;
    const offsetY = (SLIDE_H - pdfHeightPt * scale) / 2;

    const stats = await extractPageGraphicsStats(page, pdfHeightPt);

    const items: PositionedTextItem[] = [];
    let colorIdx = 0;
    for (const raw of textContent.items as Array<Record<string, unknown>>) {
      const str = raw.str as string;
      if (!str || str.trim() === '') continue;
      const tx = raw.transform as number[];
      const fontSizePt = Math.hypot(tx[2], tx[3]) || (raw.height as number) || 12;
      const xPt = tx[4];
      const yBaselinePt = pdfHeightPt - tx[5];
      const widthPt = (raw.width as number) || 0;
      const fontName = (raw.fontName as string) || '';
      const styles = textContent.styles as Record<string, { fontFamily?: string }>;
      const family = styles[fontName]?.fontFamily || fontName;
      const bold = /bold|black|heavy/i.test(family) || /bold|black|heavy/i.test(fontName);
      const italic = /italic|oblique/i.test(family) || /italic|oblique/i.test(fontName);
      const color = stats.colors[colorIdx] || '#111111';
      colorIdx++;
      items.push({ str, xPt, yBaselinePt, widthPt, fontSizePt, bold, italic, color });
    }

    // Classification: scanned/image pages and pages with vector graphics we
    // cannot reproduce exactly (curves, gradients, clips, transparency
    // groups) -> full-slide raster for pixel-exact fidelity. Pure rect/line
    // graphics (bands, borders, rules, backgrounds) are extracted as shape
    // objects instead so decorated pages stay editable without losing design.
    const needsRaster =
      items.length < 5 ||
      stats.imagePaints > 0 ||
      stats.complexPaths > 0 ||
      stats.clipOps > 0 ||
      stats.shapes.length > 600;

    // True per-item text colors from the rendered page (renderer only;
    // Node tests keep the fill-state heuristic)
    if (!needsRaster && items.length > 0) {
      const sampled = await sampleItemColors(page, items, pdfHeightPt);
      if (sampled && sampled.length === items.length) {
        for (let i = 0; i < items.length; i++) items[i].color = sampled[i];
      }
    }

    const slideId = `slide_${pageNum}_${now}_${Math.random().toString(36).slice(2, 6)}`;
    const slideObjects: SlideObject[] = [];

    let rasterOk = false;
    if (needsRaster) {
      try {
        const renderScale = Math.max(2.0, (SLIDE_W / pdfWidthPt) * 2);
        const renderViewport = page.getViewport({ scale: renderScale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(renderViewport.width);
        canvas.height = Math.ceil(renderViewport.height);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;
          const dataUrl = canvas.toDataURL('image/png');
          const imgW = Math.round(pdfWidthPt * scale);
          const imgH = Math.round(pdfHeightPt * scale);
          slideObjects.push({
            id: `${slideId}_bg`,
            type: 'image',
            x: Math.round(offsetX),
            y: Math.round(offsetY),
            width: imgW,
            height: imgH,
            rotation: 0,
            zIndex: 0,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            src: dataUrl
          });
          rasterOk = true;
        }
      } catch (e) {
        console.warn(`Could not render raster slide ${pageNum}`, e);
      }
    }

    // Position text runs exactly. Raster pages are skipped - the raster
    // already contains the pixels; adding text would double it. When raster
    // fails (no canvas), fall back to editable shapes + text so the slide
    // is never empty.
    if (!rasterOk) {
      // Vector shapes first (zIndex 0 -> behind text): page backgrounds,
      // header bands, table borders and rules as positioned rectangles.
      // Hairline strokes are enforced to >= 1px so they stay visible at
      // slide scale and in PPTX export.
      stats.shapes.forEach((s, sIdx) => {
        const left = s.xPt * scale + offsetX;
        const top = s.yTopPt * scale + offsetY;
        const w = Math.max(1, s.wPt * scale);
        const h = Math.max(1, s.hPt * scale);
        if (left + w < -1 || top + h < -1 || left > SLIDE_W + 1 || top > SLIDE_H + 1) return;
        slideObjects.push({
          id: `${slideId}_s${sIdx}`,
          type: 'shape',
          shapeType: 'rectangle',
          x: Math.round(left * 100) / 100,
          y: Math.round(top * 100) / 100,
          width: Math.round(w * 100) / 100,
          height: Math.round(h * 100) / 100,
          rotation: 0,
          zIndex: 0,
          fill: s.kind === 'fill' ? s.color : 'transparent',
          stroke: s.kind === 'stroke' ? s.color : 'transparent',
          strokeWidth: s.kind === 'stroke' ? Math.max(1, Math.round(s.lineWidthPt * scale * 100) / 100) : 0,
          opacity: 1
        });
      });
      items.forEach((it, idx) => {
        const fontSizeSlidePx = it.fontSizePt * scale;
        const left = it.xPt * scale + offsetX;
        // Baseline (from top of page) -> top of em box (approx ascent 0.8em)
        const top = it.yBaselinePt * scale + offsetY - fontSizeSlidePx * 0.8;
        const width = Math.max(4, it.widthPt * scale);
        const height = Math.max(fontSizeSlidePx * 1.35, fontSizeSlidePx + 4);
        slideObjects.push({
          id: `${slideId}_t${idx}`,
          type: 'textbox',
          x: Math.round(left * 100) / 100,
          y: Math.round(top * 100) / 100,
          width: Math.round(width * 100) / 100,
          height: Math.round(height * 100) / 100,
          rotation: 0,
          zIndex: idx + 1,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: it.str,
          fontSize: Math.round(fontSizeSlidePx * 100) / 100,
          fontFamily: it.bold ? theme.fontHeading : theme.fontBody,
          fontColor: it.color,
          fontWeight: it.bold ? '700' : '400',
          fontStyle: it.italic ? 'italic' : 'normal',
          textAlign: 'left',
          verticalAlign: 'top'
        });
      });
    }

    slides.push({
      id: slideId,
      layout: 'title-content',
      background: {
        type: 'color',
        value: '#ffffff'
      },
      notes: `Converted from ${fileNameWithoutExt}.pdf — Page ${pageNum} of ${numPages} (exact layout).`,
      transition: 'fade',
      objects: slideObjects
    });
  }

  // Fallback if empty presentation
  if (slides.length === 0) {
    slides.push({
      id: `slide_1_${now}`,
      layout: 'title',
      background: { type: 'color', value: '#ffffff' },
      notes: '',
      transition: 'none',
      objects: [
        {
          id: 's1_title',
          type: 'textbox',
          x: 80,
          y: 200,
          width: 800,
          height: 100,
          rotation: 0,
          zIndex: 1,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: fileNameWithoutExt,
          fontSize: 44,
          fontFamily: theme.fontHeading,
          fontColor: '#242424',
          fontWeight: '700',
          textAlign: 'center'
        }
      ]
    });
  }

  return {
    meta: {
      id: 'ppt_' + now + '_' + Math.random().toString(36).slice(2, 8),
      title: fileNameWithoutExt,
      type: 'powerpoint',
      createdAt: now,
      updatedAt: now,
      slideCount: slides.length,
      isDraft: true,
      draftStatus: 'draft',
      lastAutosavedAt: now
    },
    content: {
      aspectRatio: '16:9',
      theme,
      slides
    }
  };
}
