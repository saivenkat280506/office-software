import pptxgen from 'pptxgenjs';
import JSZip from 'jszip';
import { PresentationDocument, Slide, SlideObject, ShapeType } from '../types/document';

// Map logical pixels (standard 960x540) to PPTX inches (10 x 5.625 standard 16:9 widescreen)
const PIXELS_PER_INCH_X = 960 / 10; // 96 px/in
const PIXELS_PER_INCH_Y = 540 / 5.625; // 96 px/in

function toPptxHex(color?: string): string | undefined {
  if (!color || color === 'transparent') return undefined;
  if (color.startsWith('#')) {
    const clean = color.replace('#', '');
    if (clean.length === 3) {
      return clean.split('').map(c => c + c).join('');
    }
    return clean.slice(0, 6);
  }
  const rgbMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1], 10).toString(16).padStart(2, '0');
    const g = parseInt(rgbMatch[2], 10).toString(16).padStart(2, '0');
    const b = parseInt(rgbMatch[3], 10).toString(16).padStart(2, '0');
    return `${r}${g}${b}`;
  }
  return undefined;
}

export async function exportPresentationToPptx(doc: PresentationDocument): Promise<Blob> {
  const pres = new pptxgen();

  // Configure layout
  if (doc.content.aspectRatio === '4:3') {
    pres.layout = 'LAYOUT_4x3';
  } else {
    pres.layout = 'LAYOUT_16x9';
  }

  pres.title = doc.meta.title;

  doc.content.slides.forEach((slideData: Slide) => {
    const pptSlide = pres.addSlide();

    // Background
    if (slideData.background && slideData.background.value) {
      const bgVal = slideData.background.value;
      let hex = toPptxHex(bgVal);
      if (!hex && bgVal.includes('linear-gradient')) {
        const hexMatch = bgVal.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})/);
        if (hexMatch) {
          hex = toPptxHex('#' + hexMatch[1]);
        }
      }
      if (hex) {
        pptSlide.background = { color: hex };
      }
    }

    // Notes
    if (slideData.notes) {
      pptSlide.addNotes(slideData.notes);
    }

    // Sort objects by zIndex
    const sortedObjects = [...slideData.objects].sort((a, b) => a.zIndex - b.zIndex);

    sortedObjects.forEach((obj: SlideObject) => {
      const x = obj.x / PIXELS_PER_INCH_X;
      const y = obj.y / PIXELS_PER_INCH_Y;
      const w = obj.width / PIXELS_PER_INCH_X;
      const h = obj.height / PIXELS_PER_INCH_Y;

      if (obj.type === 'textbox') {
        const colorHex = toPptxHex(obj.fontColor) || 'ffffff';
        const fontFace = (obj.fontFamily || 'Segoe UI').split(',')[0].trim().replace(/["']/g, '') || 'Segoe UI';
        pptSlide.addText(obj.text || '', {
          x,
          y,
          w,
          h,
          fontSize: obj.fontSize ? Math.round(obj.fontSize * 0.75) : 16,
          fontFace,
          color: colorHex,
          bold: obj.fontWeight === '700' || obj.fontWeight === 'bold' || obj.fontWeight === '800',
          italic: obj.fontStyle === 'italic',
          align: (obj.textAlign as any) || 'left',
          valign: 'top',
          margin: 0,
          rotate: obj.rotation || 0
        });
      } else if (obj.type === 'shape') {
        const fillHex = toPptxHex(obj.fill);
        const lineHex = toPptxHex(obj.stroke);
        
        if (obj.iconId) {
          const iconColorHex = toPptxHex(obj.iconColor || obj.fill) || '38bdf8';
          let iconSymbol = '★';
          if (obj.iconId.includes('trend')) iconSymbol = '📈';
          else if (obj.iconId.includes('target')) iconSymbol = '🎯';
          else if (obj.iconId.includes('pie') || obj.iconId.includes('chart')) iconSymbol = '📊';
          else if (obj.iconId.includes('bar')) iconSymbol = '📊';

          pptSlide.addText(iconSymbol, {
            x,
            y,
            w,
            h,
            fontSize: 24,
            align: 'center',
            valign: 'middle',
            color: iconColorHex
          });
        } else {
          let shapeName = pres.ShapeType.rect;
          if (obj.shapeType === 'circle') shapeName = pres.ShapeType.ellipse;
          else if (obj.shapeType === 'rounded-rectangle') shapeName = pres.ShapeType.roundRect;
          else if (obj.shapeType === 'triangle') shapeName = pres.ShapeType.triangle;
          else if (obj.shapeType === 'star') shapeName = pres.ShapeType.star5;
          else if (obj.shapeType === 'right-arrow') shapeName = pres.ShapeType.rightArrow;
          else if (obj.shapeType === 'diamond') shapeName = pres.ShapeType.diamond;

          pptSlide.addShape(shapeName, {
            x,
            y,
            w,
            h,
            fill: fillHex ? { color: fillHex } : undefined,
            line: lineHex ? { color: lineHex, width: obj.strokeWidth || 1 } : undefined,
            rotate: obj.rotation || 0
          });

          // If shape has embedded text
          if (obj.text) {
            const textColor = toPptxHex(obj.fontColor) || 'ffffff';
            pptSlide.addText(obj.text, {
              x,
              y,
              w,
              h,
              fontSize: obj.fontSize ? Math.round(obj.fontSize * 0.75) : 14,
              color: textColor,
              align: (obj.textAlign as any) || 'center',
              valign: 'middle',
              bold: obj.fontWeight === '700' || obj.fontWeight === 'bold',
              rotate: obj.rotation || 0
            });
          }
        }
      } else if (obj.type === 'image' && obj.src) {
        pptSlide.addImage({
          data: obj.src,
          x,
          y,
          w,
          h,
          rotate: obj.rotation || 0
        });
      } else if (obj.type === 'table' && obj.tableData) {
        const rows = obj.tableData.map((row) =>
          row.map((cellText) => ({
            text: cellText,
            options: { fontSize: 12, border: { pt: 1, color: 'CCCCCC' } }
          }))
        );
        pptSlide.addTable(rows, { x, y, w, h });
      }
    });
  });

  const blob = await pres.write({ outputType: 'blob' });
  return blob as Blob;
}

function xmlChildrenByName(parent: Element, name: string): Element[] {
  return Array.from(parent.children).filter(child => child.localName === name || child.tagName === name || child.tagName.endsWith(`:${name}`));
}

function xmlDescendant(parent: Element, name: string): Element | null {
  return Array.from(parent.getElementsByTagNameNS('*', name))[0] || parent.querySelector(name) || parent.querySelector(`a\\:${name}`);
}

function xmlAttr(element: Element | null, name: string): string {
  if (!element) return '';
  return element.getAttribute(name) ||
    element.getAttribute(`a:${name}`) ||
    element.getAttribute(`p:${name}`) ||
    element.getAttribute(`r:${name}`) ||
    element.getAttribute(`c:${name}`) ||
    '';
}

function normalizeZipPath(baseFile: string, target: string): string {
  const base = baseFile.split('/').slice(0, -1);
  const parts = [...base, ...target.split('/')];
  const result: string[] = [];
  parts.forEach(part => {
    if (!part || part === '.') return;
    if (part === '..') result.pop();
    else result.push(part);
  });
  return result.join('/');
}

function parseRelationships(xml: string, baseFile: string): Map<string, string> {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const map = new Map<string, string>();
  Array.from(doc.getElementsByTagName('*')).forEach((el) => {
    if (!el.tagName.endsWith('Relationship')) return;
    const id = el.getAttribute('Id');
    const target = el.getAttribute('Target');
    if (id && target) map.set(id, normalizeZipPath(baseFile, target));
  });
  return map;
}

// PowerPoint colour scheme names (dk1/lt1/dk2/lt2/accent1-6/tx1/bg1/...) mapped to the
// theme that actually ships inside the file. The theme lives in ppt/theme/theme1.xml and
// differs per document: the Office 2007 theme uses accent1=4F81BD, the Office 2013 theme
// uses accent1=4472C4. Resolving the real theme is what keeps imported slides coloured
// the way the author designed them.
const DEFAULT_SCHEME_COLORS: Record<string, string> = {
  dk1: '#000000', lt1: '#ffffff', dk2: '#1f1f1f', lt2: '#f2f2f2',
  tx1: '#000000', bg1: '#ffffff', accent1: '#4472c4', accent2: '#ed7d31',
  accent3: '#a5a5a5', accent4: '#ffc000', accent5: '#5b9bd5', accent6: '#70ad47',
  hlink: '#0563c1', folHlink: '#954f72'
};

type SchemeColors = Record<string, string>;

function parseThemeColors(themeXml: string | null | undefined): SchemeColors {
  const colors: SchemeColors = { ...DEFAULT_SCHEME_COLORS };
  if (!themeXml) return colors;
  try {
    const doc = new DOMParser().parseFromString(themeXml, 'application/xml');
    const scheme = doc.getElementsByTagNameNS('*', 'clrScheme')[0];
    if (!scheme) return colors;
    Array.from(scheme.children).forEach(slot => {
      const name = slot.localName || slot.tagName.split(':').pop();
      if (!name) return;
      const srgb = slot.getElementsByTagNameNS('*', 'srgbClr')[0];
      if (srgb) {
        const val = srgb.getAttribute('val');
        if (val) colors[name] = `#${val.toUpperCase()}`;
        return;
      }
      const sys = slot.getElementsByTagNameNS('*', 'sysClr')[0];
      if (sys) {
        const last = sys.getAttribute('lastClr');
        if (last) colors[name] = `#${last.toUpperCase()}`;
        return;
      }
      // A slot may reference another slot (e.g. tx1 -> dk1) instead of carrying a literal.
      const ref = slot.getElementsByTagNameNS('*', 'schemeClr')[0];
      if (ref) {
        const target = ref.getAttribute('val');
        if (target && colors[target]) colors[name] = colors[target];
      }
    });
  } catch {
    // A malformed theme must not break the import; the defaults stay in place.
  }
  return colors;
}

function pptxColor(parent: Element | null, fallback = 'transparent', theme?: SchemeColors): string {
  const color = parent ? xmlDescendant(parent, 'srgbClr') : null;
  if (color) return `#${xmlAttr(color, 'val')}`;
  const scheme = parent ? xmlDescendant(parent, 'schemeClr') : null;
  const schemeName = scheme ? xmlAttr(scheme, 'val') : '';
  const schemeColors = theme || DEFAULT_SCHEME_COLORS;
  return schemeColors[schemeName] || fallback;
}

const PPTX_ALIGNMENT: Record<string, 'left' | 'center' | 'right' | 'justify'> = {
  l: 'left', ctr: 'center', r: 'right', just: 'justify'
};

/**
 * Placeholder inheritance.
 *
 * A slide's placeholder shape (`<p:ph>`) usually carries no `<a:xfrm>` and no
 * font size of its own: PowerPoint resolves the geometry from the slide layout,
 * which in turn inherits from the slide master. Without that resolution every
 * placeholder is drawn at the canvas origin, so the title, the slide number and
 * the footer are piled on top of each other in the top-left corner.
 */
interface PlaceholderInfo {
  xfrm?: { x: number; y: number; cx: number; cy: number } | null;
  lstStyle?: Element | null;
}

function placeholderKey(ph: Element): string {
  const type = xmlAttr(ph, 'type') || 'body';
  const idx = xmlAttr(ph, 'idx') || '0';
  return `${type}|${idx}`;
}

function parsePlaceholders(xml: string | undefined, parser: DOMParser): Map<string, PlaceholderInfo> {
  const map = new Map<string, PlaceholderInfo>();
  if (!xml) return map;
  let doc: Document;
  try {
    doc = parser.parseFromString(xml, 'application/xml');
  } catch {
    return map;
  }
  const spTree = xmlDescendant(doc.documentElement, 'spTree');
  if (!spTree) return map;
  Array.from(spTree.children).forEach(child => {
    if ((child.localName || child.tagName.split(':').pop()) !== 'sp') return;
    const ph = xmlDescendant(child, 'ph');
    if (!ph) return;
    const info: PlaceholderInfo = {};
    const xfrm = xmlDescendant(child, 'xfrm');
    const off = xfrm ? xmlDescendant(xfrm, 'off') : null;
    const ext = xfrm ? xmlDescendant(xfrm, 'ext') : null;
    if (off && ext) {
      info.xfrm = {
        x: Number(xmlAttr(off, 'x')) || 0,
        y: Number(xmlAttr(off, 'y')) || 0,
        cx: Number(xmlAttr(ext, 'cx')) || 0,
        cy: Number(xmlAttr(ext, 'cy')) || 0
      };
    }
    const txBody = xmlDescendant(child, 'txBody');
    info.lstStyle = txBody ? xmlDescendant(txBody, 'lstStyle') : null;
    const key = placeholderKey(ph);
    map.set(key, info);
    // A placeholder without an index inherits from the placeholder of the same
    // type with index 0.
    const type = key.split('|')[0];
    if (!map.has(`${type}|0`)) map.set(`${type}|0`, info);
  });
  return map;
}

function resolvePlaceholder(map: Map<string, PlaceholderInfo>, key: string): PlaceholderInfo | undefined {
  return map.get(key) || map.get(`${key.split('|')[0]}|0`);
}

/** The default font size a list style defines (lstStyle/lvl1pPr/defRPr@sz). */
function listStyleSize(lstStyle: Element | null | undefined): number | undefined {
  if (!lstStyle) return undefined;
  const lvl1 = xmlDescendant(lstStyle, 'lvl1pPr');
  const defRPr = lvl1 ? xmlDescendant(lvl1, 'defRPr') : null;
  const size = defRPr ? Number(xmlAttr(defRPr, 'sz')) : NaN;
  return Number.isFinite(size) && size > 0 ? size : undefined;
}

function parseMasterTextStyles(xml: string | undefined, parser: DOMParser): { title?: number; body?: number; other?: number } {
  const result: { title?: number; body?: number; other?: number } = {};
  if (!xml) return result;
  let doc: Document;
  try {
    doc = parser.parseFromString(xml, 'application/xml');
  } catch {
    return result;
  }
  const txStyles = xmlDescendant(doc.documentElement, 'txStyles');
  if (!txStyles) return result;
  (['titleStyle', 'bodyStyle', 'otherStyle'] as const).forEach(tag => {
    const size = listStyleSize(xmlDescendant(txStyles, tag));
    if (size) (result as Record<string, number>)[tag.replace('Style', '')] = size;
  });
  return result;
}

/**
 * Reads the PowerPoint text-body properties that change how the text has to be laid out:
 *  - wrap="none"    -> the text must not wrap inside the box
 *  - normAutofit    -> PowerPoint shrinks overflowing text; the saved fontScale is what
 *                      PowerPoint draws, so it is carried over verbatim (see DeckCraft's
 *                      crates/text/src/layout.rs, which draws a saved scale as-is and only
 *                      refits text that changed).
 *  - spAutoFit      -> the shape grows to fit its text, so the text is never clipped.
 *  - lnSpc          -> the paragraph's own line spacing. PowerPoint stores the shape
 *                      height for that spacing, so ignoring it made titles overflow
 *                      their box and get cut off.
 *  - lIns/rIns/tIns/bIns -> the real text insets, instead of the editor's generic padding.
 */
function parseTextBodyProps(shape: Element, emuToPx: number): {
  textWrap?: boolean;
  textFitScale?: number;
  textLineReduction?: number;
  textPadding?: string;
  textLineSpacing?: number;
  textShapeAutoFit?: boolean;
} {
  const bodyPr = xmlDescendant(shape, 'bodyPr');
  if (!bodyPr) return {};

  const result: ReturnType<typeof parseTextBodyProps> = {};

  const wrap = xmlAttr(bodyPr, 'wrap');
  if (wrap) result.textWrap = wrap !== 'none';

  const inset = (name: string, dflt: number): number => {
    const raw = Number(xmlAttr(bodyPr, name));
    const emu = Number.isFinite(raw) && raw >= 0 ? raw : dflt;
    return Math.round(emu * emuToPx * 100) / 100;
  };
  const l = inset('lIns', 91440);
  const r = inset('rIns', 91440);
  const t = inset('tIns', 45720);
  const b = inset('bIns', 45720);
  result.textPadding = `${t}px ${r}px ${b}px ${l}px`;

  const normAutofit = xmlDescendant(bodyPr, 'normAutofit');
  if (normAutofit) {
    const fontScale = Number(xmlAttr(normAutofit, 'fontScale'));
    if (Number.isFinite(fontScale) && fontScale > 0) {
      result.textFitScale = Math.min(1, Math.max(0.1, fontScale / 100000));
    }
    const lineReduction = Number(xmlAttr(normAutofit, 'lnSpcReduction'));
    if (Number.isFinite(lineReduction) && lineReduction > 0) {
      result.textLineReduction = Math.min(0.2, Math.max(0, lineReduction / 100000));
    }
  }

  // `<a:spAutoFit/>` means the shape is resized to its text, so the text must stay
  // fully visible even when the stored height was computed with another font.
  if (xmlDescendant(bodyPr, 'spAutoFit')) {
    result.textShapeAutoFit = true;
  }

  return result;
}

function parsePptxText(shape: Element, fontScale: number, theme?: SchemeColors, inheritedSizeHundredths?: number): {
  text: string;
  fontSize: number;
  color: string;
  fontFamily: string;
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right' | 'justify';
  textLineSpacing?: number;
} {
  const textBody = xmlDescendant(shape, 'txBody');
  if (!textBody) return { text: '', fontSize: Math.round(18 * fontScale), color: '#1e293b', fontFamily: 'Aptos, Calibri, sans-serif', bold: false, italic: false, align: 'left' };
  const paragraphs = Array.from(textBody.getElementsByTagNameNS('*', 'p'));
  const lines = paragraphs.map((paragraph) => {
    const runs = Array.from(paragraph.getElementsByTagNameNS('*', 'r'));
    const directTexts = runs.length > 0
      ? runs.map(run => xmlDescendant(run, 't')?.textContent || '').join('')
      : Array.from(paragraph.getElementsByTagNameNS('*', 't')).map(node => node.textContent || '').join('');
    return directTexts;
  });
  const firstRun = textBody.getElementsByTagNameNS('*', 'r')[0] || textBody;
  const runProps = xmlDescendant(firstRun, 'rPr') || xmlDescendant(firstRun, 'defRPr');
  // A run without its own size takes the size the placeholder inherits from
  // the layout or the master.
  const sizeHundredths = Number(xmlAttr(runProps, 'sz')) || inheritedSizeHundredths || 1800;
  const color = pptxColor(runProps ? xmlDescendant(runProps, 'solidFill') : null, '#1e293b', theme);
  const latin = runProps ? xmlDescendant(runProps, 'latin') : null;
  const typeface = xmlAttr(latin, 'typeface') || 'Aptos';

  // Paragraph alignment: a text body with one alignment uses it; mixed bodies use the
  // most common one so the dominant block still reads correctly.
  const alignments = paragraphs
    .map(p => PPTX_ALIGNMENT[xmlAttr(xmlDescendant(p, 'pPr'), 'algn')])
    .filter(Boolean) as Array<'left' | 'center' | 'right' | 'justify'>;
  let align: 'left' | 'center' | 'right' | 'justify' = 'left';
  if (alignments.length > 0) {
    const tally = alignments.reduce<Record<string, number>>((acc, a) => {
      acc[a] = (acc[a] || 0) + 1;
      return acc;
    }, {});
    align = alignments.slice().sort((a, b) => (tally[b] || 0) - (tally[a] || 0))[0];
  }

  // The paragraph's own line pitch (`<a:lnSpc>` inside `<a:pPr>`). PowerPoint sizes
  // the shape for that pitch, so drawing the text with a generic line-height made
  // titles overflow their box and lose their last line.
  const renderedFontSize = Math.max(6, Math.min(96, Math.round((sizeHundredths / 100) * fontScale)));
  let textLineSpacing: number | undefined;
  const firstParaProps = paragraphs.length > 0 ? xmlDescendant(paragraphs[0], 'pPr') : null;
  const lnSpc = firstParaProps ? xmlDescendant(firstParaProps, 'lnSpc') : null;
  if (lnSpc) {
    const spcPts = xmlDescendant(lnSpc, 'spcPts');
    const spcPct = xmlDescendant(lnSpc, 'spcPct');
    if (spcPts) {
      // spcPts is hundredths of a point; fontScale converts points to canvas pixels.
      const points = Number(xmlAttr(spcPts, 'val')) / 100;
      if (Number.isFinite(points) && points > 0) {
        textLineSpacing = Math.round(points * fontScale * 100) / 100;
      }
    } else if (spcPct) {
      // spcPct is thousandths of a percent of the font size.
      const percent = Number(xmlAttr(spcPct, 'val')) / 1000;
      if (Number.isFinite(percent) && percent > 0) {
        textLineSpacing = Math.round(renderedFontSize * percent / 100 * 100) / 100;
      }
    }
  }

  return {
    text: lines.join('\n').replace(/\u000b/g, '\n'),
    // Points -> canvas pixels. The canvas is 960px wide, so a 13.333in (16:9) slide is
    // 72px/inch and 1pt == 1px, while a 10in (4:3) slide is 96px/inch. The previous
    // hardcoded 96/72 factor made every 16:9 deck render its text a third too large,
    // which overflowed the boxes and made slides read incorrectly.
    fontSize: renderedFontSize,
    color,
    // Keep a browser-safe fallback. Imported presentations may name a font
    // that is not installed on the host, and a bare unknown family falls back
    // to the browser's serif default, visibly changing slide alignment.
    fontFamily: `${typeface}, Arial, sans-serif`,
    bold: xmlAttr(runProps, 'b') === '1' || xmlAttr(runProps, 'b') === 'true',
    italic: xmlAttr(runProps, 'i') === '1' || xmlAttr(runProps, 'i') === 'true',
    align,
    textLineSpacing
  };
}

function parsePptxGeometry(
  shape: Element,
  sourceW: number,
  sourceH: number,
  canvasH: number,
  inheritedXfrm?: { x: number; y: number; cx: number; cy: number } | null
) {
  const xfrm = xmlDescendant(shape, 'xfrm');
  const off = xfrm ? xmlDescendant(xfrm, 'off') : null;
  const ext = xfrm ? xmlDescendant(xfrm, 'ext') : null;
  const sx = 960 / sourceW;
  const sy = canvasH / sourceH;
  // A placeholder without its own transform uses the layout's (and the
  // master's) position.
  const source = off && ext
    ? {
      x: Number(xmlAttr(off, 'x')) || 0,
      y: Number(xmlAttr(off, 'y')) || 0,
      cx: Number(xmlAttr(ext, 'cx')) || 0,
      cy: Number(xmlAttr(ext, 'cy')) || 0
    }
    : inheritedXfrm;
  const x = source ? source.x : 0;
  const y = source ? source.y : 0;
  const cx = source && source.cx ? source.cx : sourceW * 0.25;
  const cy = source && source.cy ? source.cy : sourceH * 0.25;
  const rotation = Number(xmlAttr(xfrm, 'rot')) / 60000 || 0;
  return { x: x * sx, y: y * sy, width: cx * sx, height: cy * sy, rotation };
}

function parseShapeType(shape: Element): SlideObject['shapeType'] {
  const geometry = xmlDescendant(shape, 'prstGeom');
  const preset = geometry ? xmlAttr(geometry, 'prst') : '';
  const map: Record<string, SlideObject['shapeType']> = {
    rect: 'rectangle', roundRect: 'rounded-rectangle', ellipse: 'circle', triangle: 'triangle',
    star5: 'star', rightArrow: 'right-arrow', diamond: 'diamond', wedgeRoundRectCallout: 'speech-bubble'
  };
  return map[preset] || 'rectangle';
}

async function zipImageAsDataUri(zip: JSZip, path: string): Promise<string | undefined> {
  const entry = zip.files[path];
  if (!entry) return undefined;
  const bytes = await entry.async('uint8array');
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  const base64 = typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');
  const mime = /\.jpe?g$/i.test(path) ? 'image/jpeg' : /\.gif$/i.test(path) ? 'image/gif' : 'image/png';
  return `data:${mime};base64,${base64}`;
}

export async function importPresentationFile(file: File): Promise<{ slides: Slide[]; title: string; aspectRatio: '16:9' | '4:3' }> {
  const fileNameWithoutExt = file.name.replace(/\.[^/.]+$/, '');
  const zip = await new JSZip().loadAsync(file);
  const parser = new DOMParser();
  const presentationXml = await zip.files['ppt/presentation.xml']?.async('text');
  const presentationRels = await zip.files['ppt/_rels/presentation.xml.rels']?.async('text');
  const presentationDoc = presentationXml ? parser.parseFromString(presentationXml, 'application/xml') : null;
  const sizeElement = presentationDoc ? xmlDescendant(presentationDoc.documentElement, 'sldSz') : null;
  const sourceW = Number(xmlAttr(sizeElement, 'cx')) || 12192000;
  const sourceH = Number(xmlAttr(sizeElement, 'cy')) || 6858000;
  const aspectRatio: '16:9' | '4:3' = sourceW / sourceH > 1.5 ? '16:9' : '4:3';
  const canvasH = aspectRatio === '16:9' ? 540 : 720;

  // Canvas pixels per inch for THIS slide. The canvas is 960px wide, so a 13.333in
  // 16:9 slide is 72px/inch (1pt == 1px) while a 10in 4:3 slide is 96px/inch.
  // Font sizes must use the same scale as the shape geometry, otherwise the text and
  // its box disagree and the text overflows.
  const pxPerInch = 960 / (sourceW / 914400);
  const fontScale = pxPerInch / 72;
  const emuToPx = 960 / sourceW;

  // The document's own theme decides the scheme colours (accent1, tx1, ...). Resolving
  // the real theme keeps imported slides coloured the way their author designed them.
  const themeXml = await zip.files['ppt/theme/theme1.xml']?.async('text');
  const theme = parseThemeColors(themeXml);

  const relMap = presentationRels ? parseRelationships(presentationRels, 'ppt/presentation.xml') : new Map<string, string>();
  const orderedSlides: string[] = [];
  const slideIds = presentationDoc ? Array.from(presentationDoc.getElementsByTagNameNS('*', 'sldId')) : [];
  slideIds.forEach((slideId) => {
    const target = relMap.get(xmlAttr(slideId, 'id'));
    if (target) orderedSlides.push(target);
  });
  if (orderedSlides.length === 0) {
    orderedSlides.push(...Object.keys(zip.files).filter(name => /^ppt\/slides\/slide\d+\.xml$/i.test(name)).sort((a, b) => Number(a.match(/(\d+)\.xml$/)?.[1]) - Number(b.match(/(\d+)\.xml$/)?.[1])));
  }

  const parsedSlides: Slide[] = [];
  for (let slideIndex = 0; slideIndex < orderedSlides.length; slideIndex++) {
    const slidePath = orderedSlides[slideIndex];
    const slideXml = await zip.files[slidePath]?.async('text');
    if (!slideXml) continue;
    const slideDoc = parser.parseFromString(slideXml, 'application/xml');
    // Preserve an explicit slide background.  Without this, every imported
    // slide was reconstructed with a white canvas, which made dark title,
    // section, and closing slides lose their design and rendered text become
    // effectively invisible after a round trip.
    const slideBgPr = xmlDescendant(slideDoc.documentElement, 'bgPr');
    const importedBackground = slideBgPr
      ? pptxColor(xmlDescendant(slideBgPr, 'solidFill'), '#ffffff', theme)
      : '#ffffff';
    const slideRelsPath = slidePath.replace(/\/([^/]+)$/, '/_rels/$1.rels');
    const slideRelsXml = await zip.files[slideRelsPath]?.async('text');
    const slideRels = slideRelsXml ? parseRelationships(slideRelsXml, slidePath) : new Map<string, string>();

    // Resolve the slide layout, and through it the slide master. Placeholders
    // inherit their position and default text size from there. The relationship
    // targets are already resolved to full paths inside the package.
    const layoutPath = Array.from(slideRels.entries()).find(([, target]) => target.includes('slideLayout'))?.[1];
    let layoutPlaceholders = new Map<string, PlaceholderInfo>();
    let masterPlaceholders = new Map<string, PlaceholderInfo>();
    let masterTextStyles: { title?: number; body?: number; other?: number } = {};
    if (layoutPath) {
      const layoutXml = await zip.files[layoutPath]?.async('text');
      layoutPlaceholders = parsePlaceholders(layoutXml, parser);

      const layoutRelsPath = layoutPath.replace(/\/([^/]+)$/, '/_rels/$1.rels');
      const layoutRelsXml = await zip.files[layoutRelsPath]?.async('text');
      const layoutRels = layoutRelsXml ? parseRelationships(layoutRelsXml, layoutPath) : new Map<string, string>();
      const masterPath = Array.from(layoutRels.entries()).find(([, target]) => target.includes('slideMaster'))?.[1];
      if (masterPath) {
        const masterXml = await zip.files[masterPath]?.async('text');
        masterPlaceholders = parsePlaceholders(masterXml, parser);
        masterTextStyles = parseMasterTextStyles(masterXml, parser);
      }
    }

    const objects: SlideObject[] = [];
    const spTree = xmlDescendant(slideDoc.documentElement, 'spTree');
    const children = spTree ? Array.from(spTree.children) : [];

    for (const child of children) {
      const kind = child.localName || child.tagName.split(':').pop();
      if (kind === 'sp') {
        // Placeholder inheritance: the shape's own transform wins, then the
        // layout's, then the master's.
        const ph = xmlDescendant(child, 'ph');
        const phKey = ph ? placeholderKey(ph) : null;
        const layoutPh = phKey ? resolvePlaceholder(layoutPlaceholders, phKey) : undefined;
        const masterPh = phKey ? resolvePlaceholder(masterPlaceholders, phKey) : undefined;
        const inheritedXfrm = (layoutPh?.xfrm || masterPh?.xfrm) || null;
        const phType = ph ? (xmlAttr(ph, 'type') || 'body') : '';
        const styleKind = phType === 'title' || phType === 'ctrTitle' ? 'title'
          : (phType === 'body' || phType === 'subTitle' || phType === 'obj' ? 'body' : 'other');
        const ownLstStyle = (() => {
          const txBody = xmlDescendant(child, 'txBody');
          return txBody ? xmlDescendant(txBody, 'lstStyle') : null;
        })();
        const inheritedSize = listStyleSize(ownLstStyle)
          ?? listStyleSize(layoutPh?.lstStyle)
          ?? masterTextStyles[styleKind as 'title' | 'body' | 'other'];

        const text = parsePptxText(child, fontScale, theme, inheritedSize);
        const bodyProps = parseTextBodyProps(child, emuToPx);
        // Only inspect the shape properties. Searching the whole `<p:sp>`
        // subtree also finds text-run fills and makes ordinary text boxes
        // look like large colored rectangles in the editor.
        const spPr = xmlDescendant(child, 'spPr');
        const geometry = spPr ? xmlDescendant(spPr, 'prstGeom') : null;
        const solidFill = spPr ? xmlDescendant(spPr, 'solidFill') : null;
        const line = spPr ? xmlDescendant(spPr, 'ln') : null;
        const lineFill = line ? xmlDescendant(line, 'solidFill') : null;
        const bounds = parsePptxGeometry(child, sourceW, sourceH, canvasH, inheritedXfrm);
        const isTextBox = !solidFill && !lineFill;
        objects.push({
          id: `obj_import_${slideIndex}_${objects.length}`,
          type: isTextBox ? 'textbox' : 'shape',
          shapeType: isTextBox ? undefined : parseShapeType(child),
          ...bounds,
          zIndex: objects.length + 1,
          fill: solidFill ? pptxColor(solidFill, '#ffffff', theme) : 'transparent',
          stroke: lineFill ? pptxColor(lineFill, '#000000', theme) : 'transparent',
          strokeWidth: lineFill ? Math.max(0.5, (Number(xmlAttr(line, 'w')) || 12700) / 12700) : 0,
          opacity: 1,
          text: text.text,
          fontSize: text.fontSize,
          fontFamily: text.fontFamily,
          fontColor: text.color,
          fontWeight: text.bold ? '700' : '400',
          fontStyle: text.italic ? 'italic' : 'normal',
          textAlign: text.align,
          textLineSpacing: text.textLineSpacing,
          ...bodyProps
        });
      } else if (kind === 'pic') {
        const bounds = parsePptxGeometry(child, sourceW, sourceH, canvasH);
        const blip = xmlDescendant(child, 'blip');
        const target = blip ? slideRels.get(xmlAttr(blip, 'embed')) : undefined;
        const src = target ? await zipImageAsDataUri(zip, target) : undefined;
        if (src) {
          objects.push({ id: `obj_import_${slideIndex}_${objects.length}`, type: 'image', ...bounds, zIndex: objects.length + 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 1, src });
        }
      } else if (kind === 'graphicFrame') {
        const bounds = parsePptxGeometry(child, sourceW, sourceH, canvasH);
        const table = xmlDescendant(child, 'tbl');
        if (table) {
          const rows = Array.from(table.getElementsByTagNameNS('*', 'tr')).map(row =>
            Array.from(row.getElementsByTagNameNS('*', 'tc')).map(cell =>
              Array.from(cell.getElementsByTagNameNS('*', 't')).map(t => t.textContent || '').join('')
            )
          );
          objects.push({ id: `obj_import_${slideIndex}_${objects.length}`, type: 'table', ...bounds, zIndex: objects.length + 1, fill: '#ffffff', stroke: '#cbd5e1', strokeWidth: 1, opacity: 1, tableData: rows });
        } else {
          const text = parsePptxText(child, fontScale, theme);
          if (text.text) objects.push({ id: `obj_import_${slideIndex}_${objects.length}`, type: 'textbox', ...bounds, zIndex: objects.length + 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 1, text: text.text, fontSize: text.fontSize, fontFamily: text.fontFamily, fontColor: text.color, fontWeight: '400', textAlign: text.align, textLineSpacing: text.textLineSpacing, ...parseTextBodyProps(child, emuToPx) });
        }
      }
    }

    const notesTarget = Array.from(slideRels.entries()).find(([, target]) => target.includes('notesSlides/'))?.[1];
    let notes = '';
    if (notesTarget && zip.files[notesTarget]) {
      const notesDoc = parser.parseFromString(await zip.files[notesTarget].async('text'), 'application/xml');
      // A notes slide also carries the slide-number and footer placeholders. Only the
      // author's own body text is speaker notes.
      const notesShapes = Array.from(notesDoc.getElementsByTagNameNS('*', 'sp'));
      const chunks: string[] = [];
      notesShapes.forEach(sp => {
        const phType = xmlAttr(xmlDescendant(sp, 'ph'), 'type');
        if (phType === 'sldImg' || phType === 'sldNum' || phType === 'hdr' || phType === 'ftr' || phType === 'dt') return;
        Array.from(sp.getElementsByTagNameNS('*', 't')).forEach(t => {
          const value = (t.textContent || '').trim();
          if (value) chunks.push(value);
        });
      });
      notes = chunks.join('\n');
    }
    if (objects.length === 0) objects.push({ id: `obj_import_${slideIndex}_empty`, type: 'textbox', x: 80, y: 180, width: 800, height: 120, rotation: 0, zIndex: 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 1, text: `Slide ${slideIndex + 1}`, fontSize: 32, fontColor: '#64748b', fontWeight: '600', textAlign: 'center' });
    parsedSlides.push({ id: `slide_imported_${slideIndex + 1}`, layout: slideIndex === 0 ? 'title' : 'title-content', background: { type: 'color', value: importedBackground }, objects, notes, transition: 'fade' });
  }

  if (parsedSlides.length === 0) {
    parsedSlides.push({ id: 'slide_imported_1', layout: 'title', background: { type: 'color', value: '#ffffff' }, objects: [{ id: 'obj_import_0', type: 'textbox', x: 80, y: 200, width: 800, height: 100, rotation: 0, zIndex: 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 1, text: fileNameWithoutExt, fontSize: 40, fontWeight: '700', fontColor: '#0f6cbd', textAlign: 'center' }], notes: '', transition: 'fade' });
  }
  return { slides: parsedSlides, title: fileNameWithoutExt, aspectRatio };
}
