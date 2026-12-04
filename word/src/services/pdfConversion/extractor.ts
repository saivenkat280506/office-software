/**
 * Stage 3: Geometry & Content Extraction
 * Extracts positioned text spans, vector shapes, and bitmap images from PDF pages.
 */
import * as pdfjsLib from 'pdfjs-dist';
import { PdfImage, PdfPageRaster, PdfShape, PdfSpan } from './types';

export interface PageExtractionResult {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  orientation: 'portrait' | 'landscape';
  spans: PdfSpan[];
  shapes: PdfShape[];
  images: PdfImage[];
  rawText: string;
  /** A picture of the whole page, used by the "keep it exactly as the PDF" mode. */
  pageRaster?: PdfPageRaster;
}

const OPS: Record<string, number> = ((pdfjsLib as any).OPS) || {
  setLineWidth: 2,
  setDash: 6,
  save: 10,
  restore: 11,
  transform: 12,
  moveTo: 13,
  lineTo: 14,
  curveTo: 15,
  closePath: 18,
  rectangle: 19,
  stroke: 20,
  fill: 22,
  eoFill: 23,
  fillStroke: 24,
  eoFillStroke: 25,
  constructPath: 91,
  paintImageXObject: 85,
  paintInlineImageXObject: 86
};

function rgbToHex(r: number, g: number, b: number): string {
  if (r <= 1 && g <= 1 && b <= 1 && (r > 0 || g > 0 || b > 0) && (r % 1 !== 0 || g % 1 !== 0 || b % 1 !== 0)) {
    r *= 255;
    g *= 255;
    b *= 255;
  }
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}

function cssFontFamily(pdfName: string): string {
  const raw = (pdfName || '').trim();
  if (!raw) return 'Arial, Helvetica, sans-serif';
  if (/^(sans-serif|serif|monospace|cursive|fantasy|system-ui)$/i.test(raw)) return raw;
  const n = raw.replace(/^[A-Za-z]{6}\+/, '');
  const l = n.toLowerCase();
  if (/helvetica|arial|nimbus\s*sans|liberation\s*sans|arimo/.test(l)) return 'Arial, Helvetica, sans-serif';
  if (/times|nimbus\s*roman|liberation\s*serif|tinos/.test(l)) return "'Times New Roman', Times, serif";
  if (/courier|nimbus\s*mono|liberation\s*mono|cousine/.test(l)) return "'Courier New', Courier, monospace";
  if (/georgia/.test(l)) return 'Georgia, serif';
  if (/garamond/.test(l)) return 'Garamond, serif';
  if (/calibri/.test(l)) return 'Calibri, sans-serif';
  if (/cambria/.test(l)) return 'Cambria, serif';
  if (/segoe/.test(l)) return "'Segoe UI', sans-serif";
  return 'Arial, Helvetica, sans-serif';
}

function multiplyMatrix(m1: number[], m2: number[]): number[] {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5]
  ];
}

function applyTransform(ctm: number[], x: number, y: number): [number, number] {
  return [
    ctm[0] * x + ctm[2] * y + ctm[4],
    ctm[1] * x + ctm[3] * y + ctm[5]
  ];
}

function imageDataToBmpDataUrl(width: number, height: number, data: Uint8Array | Uint8ClampedArray): string {
  const rowSize = Math.floor((24 * width + 31) / 32) * 4;
  const pixelArraySize = rowSize * height;
  const fileSize = 54 + pixelArraySize;
  const buf = new Uint8Array(fileSize);
  const view = new DataView(buf.buffer);

  // BM magic bytes
  buf[0] = 0x42; // 'B'
  buf[1] = 0x4D; // 'M'
  view.setUint32(2, fileSize, true);
  view.setUint32(10, 54, true); // offset
  view.setUint32(14, 40, true); // DIB header size
  view.setInt32(18, width, true);
  view.setInt32(22, -height, true); // top-down
  view.setUint16(26, 1, true); // planes
  view.setUint16(28, 24, true); // 24-bit
  view.setUint32(30, 0, true); // BI_RGB
  view.setUint32(34, pixelArraySize, true);

  const bpp = Math.max(1, Math.floor(data.length / (width * height)));
  let srcIdx = 0;
  for (let y = 0; y < height; y++) {
    const rowOffset = 54 + y * rowSize;
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0;
      if (bpp === 3) {
        r = data[srcIdx++];
        g = data[srcIdx++];
        b = data[srcIdx++];
      } else if (bpp >= 4) {
        r = data[srcIdx++];
        g = data[srcIdx++];
        b = data[srcIdx++];
        srcIdx += bpp - 3;
      } else {
        const gray = data[srcIdx++];
        r = gray; g = gray; b = gray;
      }
      const destIdx = rowOffset + x * 3;
      buf[destIdx] = b;
      buf[destIdx + 1] = g;
      buf[destIdx + 2] = r;
    }
  }

  let binary = '';
  const chunkSize = 8192;
  for (let i = 0; i < buf.byteLength; i += chunkSize) {
    binary += String.fromCharCode.apply(null, Array.from(buf.subarray(i, i + chunkSize)));
  }
  return 'data:image/bmp;base64,' + btoa(binary);
}

function convertPdfImageToDataUrl(imgObj: any): string | null {
  if (!imgObj) return null;
  const width = imgObj.width;
  const height = imgObj.height;
  if (!width || !height) return null;

  // 1. Browser canvas path if available
  if (typeof document !== 'undefined') {
    try {
      if (imgObj.bitmap || (typeof ImageBitmap !== 'undefined' && imgObj instanceof ImageBitmap)) {
        const bmp = imgObj.bitmap || imgObj;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(bmp, 0, 0);
          return canvas.toDataURL('image/png');
        }
      }
      if (imgObj.data) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const imgData = ctx.createImageData(width, height);
          const raw = imgObj.data;
          const bpp = Math.max(1, Math.floor(raw.length / (width * height)));
          let sIdx = 0;
          let dIdx = 0;
          for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
              if (bpp >= 4) {
                imgData.data[dIdx] = raw[sIdx];
                imgData.data[dIdx + 1] = raw[sIdx + 1];
                imgData.data[dIdx + 2] = raw[sIdx + 2];
                imgData.data[dIdx + 3] = raw[sIdx + 3];
                sIdx += bpp;
              } else if (bpp === 3) {
                imgData.data[dIdx] = raw[sIdx];
                imgData.data[dIdx + 1] = raw[sIdx + 1];
                imgData.data[dIdx + 2] = raw[sIdx + 2];
                imgData.data[dIdx + 3] = 255;
                sIdx += 3;
              } else {
                const gray = raw[sIdx++];
                imgData.data[dIdx] = gray;
                imgData.data[dIdx + 1] = gray;
                imgData.data[dIdx + 2] = gray;
                imgData.data[dIdx + 3] = 255;
              }
              dIdx += 4;
            }
          }
          ctx.putImageData(imgData, 0, 0);
          return canvas.toDataURL('image/png');
        }
      }
    } catch {
      // Fall through to BMP converter
    }
  }

  // 2. High-speed BMP converter (works in Node and Browser)
  if (imgObj.data) {
    try {
      return imageDataToBmpDataUrl(width, height, imgObj.data);
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Draws a PDF page onto a canvas and returns it as a PNG.
 *
 * This is what makes "keep the PDF exactly as it is" possible: the page is
 * reproduced the way the PDF draws it - fonts, kerning, rules, gradients,
 * vector art and embedded images together - instead of being rebuilt from the
 * individual pieces the extractor can recognise.
 */
export async function renderPageToPng(
  page: pdfjsLib.PDFPageProxy,
  scale: number = 2
): Promise<PdfPageRaster | null> {
  if (typeof document === 'undefined') return null;
  try {
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    // PDFs assume paper; a transparent canvas would show the page background
    // through the exported document.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;
    return {
      dataUrl: canvas.toDataURL('image/png'),
      widthPx: canvas.width,
      heightPx: canvas.height
    };
  } catch {
    return null;
  }
}

export async function extractPageContent(
  page: pdfjsLib.PDFPageProxy,
  pageNum: number,
  options?: { renderRaster?: boolean; rasterScale?: number }
): Promise<PageExtractionResult> {
  const baseViewport = page.getViewport({ scale: 1.0 });
  const widthPt = baseViewport.width;
  const heightPt = baseViewport.height;
  const orientation: 'portrait' | 'landscape' = widthPt > heightPt ? 'landscape' : 'portrait';

  const textContent = await page.getTextContent();
  const operatorList = await page.getOperatorList();

  // Scan operator list for text operations and active fill colors
  let currentScanFill = '#111111';
  const textOps: Array<{ s: string; norm: string; color: string }> = [];

  for (let i = 0; i < operatorList.fnArray.length; i++) {
    const fn = operatorList.fnArray[i];
    const args = operatorList.argsArray[i];
    if (fn === 59 && args) { // setFillRGBColor
      currentScanFill = rgbToHex(args[0], args[1], args[2]);
    } else if (fn === 57 && args) { // setFillGray
      const g = args[0] * 255;
      currentScanFill = rgbToHex(g, g, g);
    } else if (fn === 61 && args) { // setFillCMYKColor
      const c = args[0], m = args[1], y = args[2], k = args[3];
      const r = 255 * (1 - c) * (1 - k);
      const g = 255 * (1 - m) * (1 - k);
      const b = 255 * (1 - y) * (1 - k);
      currentScanFill = rgbToHex(r, g, b);
    } else if ((fn === 54 || fn === 55) && args && Array.isArray(args[0])) {
      if (args[0].length === 3) currentScanFill = rgbToHex(args[0][0], args[0][1], args[0][2]);
      else if (args[0].length === 1) currentScanFill = rgbToHex(args[0][0] * 255, args[0][0] * 255, args[0][0] * 255);
    } else if ((fn === 44 || fn === 45 || fn === 46 || fn === 47) && args && Array.isArray(args[0])) {
      const s = args[0]
        .map((c: any) => (typeof c === 'number' ? '' : (c.unicode || c.fontChar || '')))
        .join('')
        .trim();
      if (s) {
        textOps.push({
          s,
          norm: s.replace(/\s+/g, ' ').toLowerCase(),
          color: currentScanFill
        });
      }
    }
  }

  // 1. Extract Spans with Sequential Operator Color Matching
  const spans: PdfSpan[] = [];
  let rawText = '';
  let opCursor = 0;

  for (const item of textContent.items) {
    if (!('str' in item)) continue;
    const str = item.str;
    if (!str || !str.trim()) continue;

    rawText += str + ' ';

    // Transform matrix gives position and scale
    const tx = item.transform;
    const fontHeightPt = Math.hypot(tx[2], tx[3]) || 11;
    const fontWidthPt = Math.hypot(tx[0], tx[1]) || fontHeightPt;
    const xPt = tx[4];
    // Convert PDF y (origin bottom-left) to top-down y
    const yBaselinePt = heightPt - tx[5];
    const widthItemPt = item.width > 0 ? item.width : str.length * fontWidthPt * 0.5;

    const fontStyleObj = textContent.styles ? textContent.styles[item.fontName] : null;
    // PDF.js exposes a generic CSS family for many embedded/subset fonts
    // (for example `sans-serif`), while the resolved font object still holds
    // the original PostScript name (such as `GoogleSans-Bold`). Use that name
    // for weight/style detection so exact-fidelity text does not lose bold or
    // italic emphasis when the PDF is opened in the editor.
    let resolvedPdfFontName = item.fontName;
    try {
      const fontObject = (page as any).commonObjs?.get(item.fontName);
      if (fontObject?.name) resolvedPdfFontName = fontObject.name;
    } catch {
      // Some fonts are not available through commonObjs; retain PDF.js name.
    }
    const family = cssFontFamily(fontStyleObj?.fontFamily || resolvedPdfFontName);

    const isBold = /bold|black|heavy|medium|semibold/i.test(resolvedPdfFontName);
    const isItalic = /italic|oblique/i.test(resolvedPdfFontName);

    // Check if item contains multiple sub-matches with different colors (e.g. "PAPER • OPEN ACCESS" or link in sentence)
    const matches: Array<{ s: string; color: string; start: number; end: number }> = [];
    for (const t of textOps) {
      if (!t.s || t.s.length < 2) continue;
      let searchFrom = 0;
      while (true) {
        const idx = str.indexOf(t.s, searchFrom);
        if (idx === -1) break;
        matches.push({ s: t.s, color: t.color, start: idx, end: idx + t.s.length });
        searchFrom = idx + t.s.length;
      }
    }
    matches.sort((a, b) => a.start - b.start || (b.end - a.end));
    const chosen: Array<{ s: string; color: string; start: number; end: number }> = [];
    let curEnd = 0;
    for (const m of matches) {
      if (m.start >= curEnd) {
        chosen.push(m);
        curEnd = m.end;
      }
    }
    const distinctColors = new Set(chosen.map(c => c.color));

    if (distinctColors.size > 1 && chosen.length > 1) {
      let lastIdx = 0;
      for (const m of chosen) {
        if (m.start > lastIdx) {
          const gapText = str.substring(lastIdx, m.start);
          if (gapText.trim()) {
            const gapX = xPt + (lastIdx / str.length) * widthItemPt;
            const gapW = (gapText.length / str.length) * widthItemPt;
            spans.push({
              text: gapText,
              bbox: {
                x: Math.max(0, gapX),
                y: Math.max(0, yBaselinePt - fontHeightPt * 0.85),
                width: Math.max(1, gapW),
                height: Math.max(1, fontHeightPt * 1.1)
              },
              fontSize: Math.round(fontHeightPt * 10) / 10,
              fontFamily: family,
              fontWeight: isBold ? 'bold' : 'normal',
              fontStyle: isItalic ? 'italic' : 'normal',
              color: '#111111',
              baselineY: yBaselinePt
            });
          }
        }
        const subX = xPt + (m.start / str.length) * widthItemPt;
        const subW = (m.s.length / str.length) * widthItemPt;
        spans.push({
          text: m.s,
          bbox: {
            x: Math.max(0, subX),
            y: Math.max(0, yBaselinePt - fontHeightPt * 0.85),
            width: Math.max(1, subW),
            height: Math.max(1, fontHeightPt * 1.1)
          },
          fontSize: Math.round(fontHeightPt * 10) / 10,
          fontFamily: family,
          fontWeight: isBold ? 'bold' : 'normal',
          fontStyle: isItalic ? 'italic' : 'normal',
          color: m.color,
          baselineY: yBaselinePt
        });
        lastIdx = m.end;
      }
      if (lastIdx < str.length) {
        const trailingText = str.substring(lastIdx);
        if (trailingText.trim()) {
          const trX = xPt + (lastIdx / str.length) * widthItemPt;
          const trW = (trailingText.length / str.length) * widthItemPt;
          spans.push({
            text: trailingText,
            bbox: {
              x: Math.max(0, trX),
              y: Math.max(0, yBaselinePt - fontHeightPt * 0.85),
              width: Math.max(1, trW),
              height: Math.max(1, fontHeightPt * 1.1)
            },
            fontSize: Math.round(fontHeightPt * 10) / 10,
            fontFamily: family,
            fontWeight: isBold ? 'bold' : 'normal',
            fontStyle: isItalic ? 'italic' : 'normal',
            color: '#111111',
            baselineY: yBaselinePt
          });
        }
      }
      continue;
    }

    // Find matching color from operator stream using sequential cursor with lookahead
    const trimmedStr = str.trim();
    const itemNorm = trimmedStr.replace(/\s+/g, ' ').toLowerCase();
    let spanColor = '#111111';

    let matchIdx = -1;
    for (let k = opCursor; k < Math.min(opCursor + 8, textOps.length); k++) {
      if (textOps[k].norm === itemNorm || textOps[k].norm.startsWith(itemNorm) || itemNorm.startsWith(textOps[k].norm)) {
        matchIdx = k;
        break;
      }
    }
    if (matchIdx >= 0) {
      spanColor = textOps[matchIdx].color;
      opCursor = matchIdx + 1;
    } else {
      // Global fallback search
      const fallback = textOps.find(tc => tc.norm === itemNorm || tc.norm.includes(itemNorm));
      if (fallback) {
        spanColor = fallback.color;
      }
    }

    spans.push({
      text: str,
      bbox: {
        x: Math.max(0, xPt),
        y: Math.max(0, yBaselinePt - fontHeightPt * 0.85),
        width: Math.max(1, widthItemPt),
        height: Math.max(1, fontHeightPt * 1.1)
      },
      fontSize: Math.round(fontHeightPt * 10) / 10,
      fontFamily: family,
      fontWeight: isBold ? 'bold' : 'normal',
      fontStyle: isItalic ? 'italic' : 'normal',
      color: spanColor,
      baselineY: yBaselinePt
    });
  }

  // 2. Extract Vector Shapes & Embedded Images from Operator List with CTM Tracking
  const shapes: PdfShape[] = [];
  const images: PdfImage[] = [];
  const fnArray = operatorList.fnArray;
  const argsArray = operatorList.argsArray;

  let currentCtm = [1, 0, 0, 1, 0, 0];
  const ctmStack: number[][] = [];

  let fillColor = '#000000';
  let strokeColor = '#000000';
  let lineWidthPt = 1;

  for (let i = 0; i < fnArray.length; i++) {
    const fn = fnArray[i];
    const args = argsArray[i];

    if (fn === 10) { // save graphics state
      ctmStack.push([...currentCtm]);
    } else if (fn === 11) { // restore graphics state
      if (ctmStack.length > 0) {
        currentCtm = ctmStack.pop()!;
      }
    } else if (fn === 12 && args) { // transform matrix
      currentCtm = multiplyMatrix(currentCtm, args);
    } else if (fn === 59 && args) { // setFillRGBColor
      fillColor = rgbToHex(args[0], args[1], args[2]);
    } else if (fn === 58 && args) { // setStrokeRGBColor
      strokeColor = rgbToHex(args[0], args[1], args[2]);
    } else if (fn === 57 && args) { // setFillGray
      const g = args[0] * 255;
      fillColor = rgbToHex(g, g, g);
    } else if (fn === 56 && args) { // setStrokeGray
      const g = args[0] * 255;
      strokeColor = rgbToHex(g, g, g);
    } else if (fn === 61 && args) { // setFillCMYKColor
      const c = args[0], m = args[1], y = args[2], k = args[3];
      fillColor = rgbToHex(255 * (1 - c) * (1 - k), 255 * (1 - m) * (1 - k), 255 * (1 - y) * (1 - k));
    } else if (fn === 60 && args) { // setStrokeCMYKColor
      const c = args[0], m = args[1], y = args[2], k = args[3];
      strokeColor = rgbToHex(255 * (1 - c) * (1 - k), 255 * (1 - m) * (1 - k), 255 * (1 - y) * (1 - k));
    } else if (fn === 2 && args) { // setLineWidth
      lineWidthPt = Math.max(0.5, args[0]);
    } else if (fn === 19 && args) { // rectangle: [rx, ry, rw, rh]
      const rx = args[0];
      const ry = args[1];
      const rw = args[2];
      const rh = args[3];

      const [p1x, p1y] = applyTransform(currentCtm, rx, ry);
      const [p2x, p2y] = applyTransform(currentCtm, rx + rw, ry + rh);

      const minX = Math.min(p1x, p2x);
      const maxX = Math.max(p1x, p2x);
      const minY = Math.min(p1y, p2y);
      const maxY = Math.max(p1y, p2y);

      const w = maxX - minX;
      const h = maxY - minY;
      const yTop = heightPt - maxY;

      const nextFn = fnArray[i + 1];
      const isFill = nextFn === 22 || nextFn === 23 || nextFn === 24 || nextFn === 25;
      const isStroke = nextFn === 20 || nextFn === 21 || nextFn === 24 || nextFn === 25;

      if (isFill && w > 0.5 && h > 0.5) {
        shapes.push({
          kind: 'fill',
          bbox: { x: minX, y: yTop, width: w, height: h },
          color: fillColor,
          lineWidth: 0
        });
      }
      if (isStroke && w > 0.5 && h > 0.5) {
        shapes.push({
          kind: 'stroke',
          bbox: { x: minX, y: yTop, width: w, height: h },
          color: strokeColor,
          lineWidth: lineWidthPt
        });
      }
    } else if (fn === 91 && args) { // constructPath: args[0] = ops, args[1] = data
      const pOps = args[0];
      const pData = args[1];
      let pIdx = 0;
      let curX = 0;
      let curY = 0;

      const nextFn = fnArray[i + 1];
      const isFill = nextFn === 22 || nextFn === 23 || nextFn === 24 || nextFn === 25 || nextFn === undefined;
      const isStroke = nextFn === 20 || nextFn === 21 || nextFn === 24 || nextFn === 25;

      for (let j = 0; j < pOps.length; j++) {
        const op = pOps[j];
        if (op === 13) { // moveTo
          curX = pData[pIdx++];
          curY = pData[pIdx++];
        } else if (op === 14) { // lineTo
          const nx = pData[pIdx++];
          const ny = pData[pIdx++];

          const [p1x, p1y] = applyTransform(currentCtm, curX, curY);
          const [p2x, p2y] = applyTransform(currentCtm, nx, ny);

          const yTop1 = heightPt - p1y;
          const yTop2 = heightPt - p2y;

          const dx = Math.abs(p2x - p1x);
          const dy = Math.abs(yTop2 - yTop1);

          if ((dx >= 10 && dy <= 2.5) || (dy >= 10 && dx <= 2.5)) {
            const minX = Math.min(p1x, p2x);
            const minY = Math.min(yTop1, yTop2);
            const w = Math.max(dx, lineWidthPt);
            const h = Math.max(dy, lineWidthPt);

            shapes.push({
              kind: 'stroke',
              bbox: { x: minX, y: minY, width: w, height: h },
              color: strokeColor,
              lineWidth: lineWidthPt
            });
          }
          curX = nx;
          curY = ny;
        } else if (op === 19) { // rectangle
          const rx = pData[pIdx++];
          const ry = pData[pIdx++];
          const rw = pData[pIdx++];
          const rh = pData[pIdx++];

          const [p1x, p1y] = applyTransform(currentCtm, rx, ry);
          const [p2x, p2y] = applyTransform(currentCtm, rx + rw, ry + rh);

          const minX = Math.min(p1x, p2x);
          const maxX = Math.max(p1x, p2x);
          const minY = Math.min(p1y, p2y);
          const maxY = Math.max(p1y, p2y);
          const w = maxX - minX;
          const h = maxY - minY;
          const topY = heightPt - maxY;

          if (isFill && w > 0.5 && h > 0.5) {
            shapes.push({
              kind: 'fill',
              bbox: { x: minX, y: topY, width: w, height: h },
              color: fillColor,
              lineWidth: 0
            });
          }
          if (isStroke && w > 0.5 && h > 0.5) {
            shapes.push({
              kind: 'stroke',
              bbox: { x: minX, y: topY, width: w, height: h },
              color: strokeColor,
              lineWidth: lineWidthPt
            });
          }
        }
      }
    } else if (fn === 85 && args) { // paintImageXObject: args[0] = imgName
      const imgName = args[0];
      const [p00x, p00y] = applyTransform(currentCtm, 0, 0);
      const [p10x, p10y] = applyTransform(currentCtm, 1, 0);
      const [p01x, p01y] = applyTransform(currentCtm, 0, 1);
      const [p11x, p11y] = applyTransform(currentCtm, 1, 1);

      const xs = [p00x, p10x, p01x, p11x];
      const ys = [p00y, p10y, p01y, p11y];
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const w = maxX - minX;
      const h = maxY - minY;
      const topY = heightPt - maxY;

      let imgObj: any = null;
      try {
        imgObj = await new Promise((resolve) => {
          const tid = setTimeout(() => resolve(null), 1000);
          try {
            if ((page as any).objs.has(imgName)) {
              (page as any).objs.get(imgName, (res: any) => {
                clearTimeout(tid);
                resolve(res);
              });
            } else if ((page as any).commonObjs && (page as any).commonObjs.has(imgName)) {
              (page as any).commonObjs.get(imgName, (res: any) => {
                clearTimeout(tid);
                resolve(res);
              });
            } else {
              (page as any).objs.get(imgName, (res: any) => {
                clearTimeout(tid);
                resolve(res);
              });
            }
          } catch {
            clearTimeout(tid);
            resolve(null);
          }
        });
      } catch {
        imgObj = null;
      }

      if (imgObj) {
        const dataUrl = convertPdfImageToDataUrl(imgObj);
        if (dataUrl && w > 2 && h > 2) {
          images.push({
            bbox: { x: minX, y: topY, width: w, height: h },
            dataUrl,
            width: w,
            height: h
          });
        }
      }
    } else if (fn === 86 && args) { // paintInlineImageXObject: args[0] = imgObj
      const [p00x, p00y] = applyTransform(currentCtm, 0, 0);
      const [p10x, p10y] = applyTransform(currentCtm, 1, 0);
      const [p01x, p01y] = applyTransform(currentCtm, 0, 1);
      const [p11x, p11y] = applyTransform(currentCtm, 1, 1);

      const xs = [p00x, p10x, p01x, p11x];
      const ys = [p00y, p10y, p01y, p11y];
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const w = maxX - minX;
      const h = maxY - minY;
      const topY = heightPt - maxY;

      const imgObj = args[0];
      if (imgObj) {
        const dataUrl = convertPdfImageToDataUrl(imgObj);
        if (dataUrl && w > 2 && h > 2) {
          images.push({
            bbox: { x: minX, y: topY, width: w, height: h },
            dataUrl,
            width: w,
            height: h
          });
        }
      }
    }
  }

  // 3. Raster fallback only when no embedded images and renderRaster requested
  if (images.length === 0 && options?.renderRaster && typeof document !== 'undefined') {
    try {
      const scale = 2.0;
      const renderViewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(renderViewport.width);
      canvas.height = Math.ceil(renderViewport.height);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;
        const dataUrl = canvas.toDataURL('image/png');
        images.push({
          bbox: { x: 0, y: 0, width: widthPt, height: heightPt },
          dataUrl,
          width: widthPt,
          height: heightPt
        });
      }
    } catch {
      // image rasterization fallback
    }
  }

  // 4. A picture of the complete page, for the mode that keeps the PDF as it is.
  let pageRaster: PdfPageRaster | undefined;
  if (options?.rasterScale) {
    pageRaster = (await renderPageToPng(page, options.rasterScale)) || undefined;
  }

  return {
    pageNumber: pageNum,
    widthPt,
    heightPt,
    orientation,
    spans,
    shapes,
    images,
    rawText: rawText.trim(),
    pageRaster
  };
}
