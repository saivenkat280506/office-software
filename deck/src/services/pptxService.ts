import pptxgen from 'pptxgenjs';
import JSZip from 'jszip';
import { PresentationDocument, PresentationTheme, Slide, SlideObject, ShapeType } from '../types/document';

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
        const richRuns = obj.textRuns?.length ? obj.textRuns.flatMap((paragraph, pIndex) => [
          ...paragraph.map(run => run.break ? { text: '', options: { breakLine: true } } : { text: run.text, options: { bold: run.bold, italic: run.italic, color: toPptxHex(run.color) || undefined, fontFace: run.fontFamily, fontSize: run.fontSize ? Math.round(run.fontSize * 0.75) : undefined } }),
          ...(pIndex < obj.textRuns!.length - 1 ? [{ text: '', options: { breakLine: true } }] : [])
        ]) : undefined;
        pptSlide.addText(richRuns || obj.text || '', {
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
          rotate: obj.rotation || 0,
          flipH: obj.flipH,
          flipV: obj.flipV,
        });
      } else if (obj.type === 'table' && obj.tableData) {
        const rows = obj.tableData.map((row, rIdx) =>
          row.map((cellText, cIdx) => ({
            text: cellText,
            options: { fontSize: obj.tableCellStyles?.[rIdx]?.[cIdx]?.fontSize || 12, bold: obj.tableCellStyles?.[rIdx]?.[cIdx]?.bold, color: toPptxHex(obj.tableCellStyles?.[rIdx]?.[cIdx]?.color), fill: toPptxHex(obj.tableCellStyles?.[rIdx]?.[cIdx]?.fill) ? { color: toPptxHex(obj.tableCellStyles?.[rIdx]?.[cIdx]?.fill) } : undefined, border: { pt: 1, color: 'CCCCCC' } }
          }))
        );
        pptSlide.addTable(rows, { x, y, w, h, colW: obj.tableColumnWidths?.map(px => px / PIXELS_PER_INCH_X), rowH: obj.tableRowHeights?.map(px => px / PIXELS_PER_INCH_Y) });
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

export function normalizeZipPath(baseFile: string, target: string): string {
  // An absolute target ("/ppt/slides/slide1.xml") is rooted at the package, not
  // at the part that holds the relationship.
  const base = target.startsWith('/') ? [] : baseFile.split('/').slice(0, -1);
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
    const major = doc.getElementsByTagNameNS('*', 'majorFont')[0]?.getElementsByTagNameNS('*', 'latin')[0]?.getAttribute('typeface');
    const minor = doc.getElementsByTagNameNS('*', 'minorFont')[0]?.getElementsByTagNameNS('*', 'latin')[0]?.getAttribute('typeface');
    if (major) colors.__majorFont = major;
    if (minor) colors.__minorFont = minor;
  } catch {
    // A malformed theme must not break the import; the defaults stay in place.
  }
  return colors;
}

function pptxColor(parent: Element | null, fallback = 'transparent', theme?: SchemeColors): string {
  const color = parent ? xmlDescendant(parent, 'srgbClr') : null;
  if (color) return applyColorModifiers(xmlAttr(color, 'val'), color);
  const scheme = parent ? xmlDescendant(parent, 'schemeClr') : null;
  const schemeName = scheme ? xmlAttr(scheme, 'val') : '';
  const schemeColors = theme || DEFAULT_SCHEME_COLORS;
  return scheme ? applyColorModifiers(schemeColors[schemeName] || fallback, scheme) : schemeColors[schemeName] || fallback;
}

function applyColorModifiers(base: string, source: Element): string {
  const mods: Record<string, number> = {};
  Array.from(source.children).forEach(node => { const n = node.localName || node.tagName.split(':').pop() || ''; const v = Number(xmlAttr(node, 'val')); if (n && Number.isFinite(v)) mods[n] = v / 100000; });
  return applyColorMods(base, mods);
}

/**
 * Applies DrawingML colour modifiers (values already divided by 100000).
 * lumMod/lumOff act on HSL lightness, as PowerPoint does: scaling the RGB
 * channels instead leaves black unchanged ("Text 1, Lighter 50%" stayed
 * black) and over-saturates tints.
 */
export function applyColorMods(base: string, mods: Record<string, number>): string {
  if (!/^#?[0-9a-f]{6}$/i.test(base)) return base;
  let vals = base.replace('#', '').match(/../g)!.map(v => parseInt(v, 16));
  if (mods.shade !== undefined) vals = vals.map(c => c * mods.shade);
  if (mods.tint !== undefined) vals = vals.map(c => c + (255 - c) * mods.tint);
  if (mods.lumMod !== undefined || mods.lumOff !== undefined) {
    const [r, g, b] = vals.map(c => c / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, sat = 0;
    const l0 = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      sat = l0 > 0.5 ? d / (2 - max - min) : d / (max + min);
      h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h /= 6;
    }
    const l = Math.max(0, Math.min(1, l0 * (mods.lumMod ?? 1) + (mods.lumOff ?? 0)));
    if (sat === 0) {
      vals = [l, l, l].map(c => c * 255);
    } else {
      const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat;
      const p = 2 * l - q;
      const hue = (t: number) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      vals = [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)].map(c => c * 255);
    }
  }
  return `#${vals.map(c => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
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

function parseMasterTextStyles(xml: string | undefined, parser: DOMParser): { title?: number; body?: number; other?: number; titleList?: Element | null; bodyList?: Element | null; otherList?: Element | null } {
  const result: { title?: number; body?: number; other?: number; titleList?: Element | null; bodyList?: Element | null; otherList?: Element | null } = {};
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
    const style = xmlDescendant(txStyles, tag);
    const size = listStyleSize(style);
    if (size) (result as Record<string, number>)[tag.replace('Style', '')] = size;
    result[`${tag.replace('Style', '')}List` as 'titleList' | 'bodyList' | 'otherList'] = style;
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

function parsePptxText(shape: Element, fontScale: number, theme?: SchemeColors, inheritedSizeHundredths?: number, inheritedListStyles: Array<Element | null | undefined> = [], styleFontRef?: Element | null): {
  text: string;
  fontSize: number;
  color: string;
  fontFamily: string;
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right' | 'justify';
  textLineSpacing?: number;
  textRuns: NonNullable<SlideObject['textRuns']>;
  bulletStyle?: string;
  bulletNumbering?: string;
  paragraphBullets: NonNullable<SlideObject['paragraphBullets']>;
  paragraphStyles: NonNullable<SlideObject['paragraphStyles']>;
  verticalAlign?: 'top' | 'middle' | 'bottom';
} {
  const textBody = xmlDescendant(shape, 'txBody');
  if (!textBody) return { text: '', fontSize: Math.round(18 * fontScale), color: '#1e293b', fontFamily: 'Aptos, Calibri, sans-serif', bold: false, italic: false, align: 'left', textRuns: [], paragraphBullets: [], paragraphStyles: [] };
  const paragraphs = Array.from(textBody.getElementsByTagNameNS('*', 'p'));
  type TextRun = NonNullable<SlideObject['textRuns']>[number][number];
  const textRuns: TextRun[][] = paragraphs.map(paragraph => Array.from(paragraph.children).flatMap((node): TextRun[] => {
    const tag = node.localName || node.tagName.split(':').pop();
    if (tag === 'br') return [{ text: '', break: true }];
    if (tag !== 'r' && tag !== 'fld' && tag !== 'endParaRPr') return [];
    if (tag === 'endParaRPr') return [];
    const t = xmlDescendant(node, 't');
    let value = t?.textContent || '';
    if (tag === 'fld' && (xmlAttr(node, 'type') || '').includes('slidenum')) value = '__SLIDE_INDEX__';
    const rPr = xmlDescendant(node, 'rPr');
    const latinRun = rPr ? xmlDescendant(rPr, 'latin') : null;
    const rSize = Number(xmlAttr(rPr, 'sz'));
    return [{ text: value, bold: xmlAttr(rPr, 'b') === '1' || xmlAttr(rPr, 'b') === 'true', italic: xmlAttr(rPr, 'i') === '1' || xmlAttr(rPr, 'i') === 'true', color: pptxColor(rPr ? xmlDescendant(rPr, 'solidFill') : null, '', theme), fontFamily: xmlAttr(latinRun, 'typeface') || undefined, fontSize: rSize ? Math.round(rSize / 100 * fontScale) : undefined }];
  }));
  const lines = textRuns.map(runs => runs.map(r => r.break ? '\n' : r.text).join(''));
  const firstRun = textBody.getElementsByTagNameNS('*', 'r')[0] || textBody;
  const runProps = xmlDescendant(firstRun, 'rPr') || xmlDescendant(firstRun, 'defRPr');
  const firstPPr = paragraphs[0] ? xmlDescendant(paragraphs[0], 'pPr') : null;
  const ownListStyle = xmlDescendant(textBody, 'lstStyle');
  const firstLevel = Math.max(1, Math.min(9, (Number(xmlAttr(firstPPr, 'lvl')) || 0) + 1));
  const inheritedLevelStyle = inheritedListStyles.map(style => style ? xmlDescendant(style, `lvl${firstLevel}pPr`) : null).find(Boolean) || null;
  const defaultRunProps = (firstPPr && xmlDescendant(firstPPr, 'defRPr'))
    || (ownListStyle && xmlDescendant(xmlDescendant(ownListStyle, `lvl${firstLevel}pPr`) || ownListStyle, 'defRPr'))
    || (inheritedLevelStyle && xmlDescendant(inheritedLevelStyle, 'defRPr')) || null;
  // A run without its own size takes the size the placeholder inherits from
  // the layout or the master.
  const sizeHundredths = Number(xmlAttr(runProps, 'sz')) || inheritedSizeHundredths || 1800;
  const styleColor = defaultRunProps && xmlDescendant(defaultRunProps, 'solidFill')
    ? pptxColor(xmlDescendant(defaultRunProps, 'solidFill'), '#1e293b', theme)
    : styleFontRef && (xmlDescendant(styleFontRef, 'schemeClr') || xmlDescendant(styleFontRef, 'srgbClr')) ? pptxColor(styleFontRef, '#1e293b', theme) : '#1e293b';
  const color = pptxColor(runProps ? xmlDescendant(runProps, 'solidFill') : null, styleColor, theme);
  const latin = (runProps && xmlDescendant(runProps, 'latin')) || (defaultRunProps && xmlDescendant(defaultRunProps, 'latin'));
  const fontRefKind = xmlAttr(styleFontRef || null, 'idx').toLowerCase();
  const rawTypeface = xmlAttr(latin, 'typeface') || (fontRefKind === 'major' ? '+mj-lt' : fontRefKind === 'minor' ? '+mn-lt' : 'Aptos');
  const typeface = rawTypeface.startsWith('+mj') ? (theme?.__majorFont || 'Aptos Display') : rawTypeface.startsWith('+mn') ? (theme?.__minorFont || 'Aptos') : rawTypeface;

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
  const bullet = firstPPr ? xmlDescendant(firstPPr, 'buChar') : null;
  const numbering = firstPPr ? xmlDescendant(firstPPr, 'buAutoNum') : null;
  const paragraphStyles = paragraphs.map(paragraph => {
    const pPr = xmlDescendant(paragraph, 'pPr');
    const level = Math.max(1, Math.min(9, (Number(xmlAttr(pPr, 'lvl')) || 0) + 1));
    const levels = [ownListStyle, ...inheritedListStyles].filter(Boolean).map(style => xmlDescendant(style!, `lvl${level}pPr`));
    const candidates = [pPr, ...levels].filter(Boolean) as Element[];
    const firstValue = (name: string) => candidates.map(candidate => xmlAttr(candidate, name)).find(value => value !== '') || '';
    // EMU -> points -> canvas pixels, on the same scale as the slide's fonts.
    const emuToCanvas = (value: string) => Number.isFinite(Number(value)) ? Math.round(Number(value) / 12700 * fontScale * 100) / 100 : undefined;
    const marL = firstValue('marL');
    const indent = firstValue('indent');
    return {
      align: PPTX_ALIGNMENT[firstValue('algn')],
      marginLeft: marL ? emuToCanvas(marL) : undefined,
      indent: indent ? emuToCanvas(indent) : undefined
    };
  });
  const paragraphBullets = paragraphs.map((paragraph, paragraphIndex) => {
    const pPr = xmlDescendant(paragraph, 'pPr');
    const level = Math.max(1, Math.min(9, (Number(xmlAttr(pPr, 'lvl')) || 0) + 1));
    const levelTag = `lvl${level}pPr`;
    const levels = [ownListStyle, ...inheritedListStyles].filter(Boolean).map(style => xmlDescendant(style!, levelTag));
    const findInLevels = (tag: string) => levels.map(levelStyle => levelStyle ? xmlDescendant(levelStyle, tag) : null).find(Boolean) || null;
    const explicitNone = !!(pPr && xmlDescendant(pPr, 'buNone')) || !!findInLevels('buNone');
    const char = (pPr && xmlDescendant(pPr, 'buChar')) || findInLevels('buChar');
    const auto = (pPr && xmlDescendant(pPr, 'buAutoNum')) || findInLevels('buAutoNum');
    const buFont = (pPr && xmlDescendant(pPr, 'buFont')) || findInLevels('buFont');
    const buClr = (pPr && xmlDescendant(pPr, 'buClr')) || findInLevels('buClr');
    const color = buClr ? pptxColor(buClr, '', theme) : undefined;
    // PowerPoint preserves list properties on empty paragraphs but does not draw
    // a marker or consume an auto-numbering value for them.
    const hasText = textRuns[paragraphIndex]?.some(run => !run.break && run.text.trim()) || false;
    if (!hasText || explicitNone) return {};
    if (!char && !auto) return {};
    const rawChar = char ? xmlAttr(char, 'char') || '•' : undefined;
    const fontFamily = buFont ? xmlAttr(buFont, 'typeface') : undefined;
    // Wingdings uses legacy font slots for pictographs. Preserve the common
    // right-pointing bullet as a real Unicode glyph so it renders on systems
    // that do not have Wingdings installed.
    const mappedChar = rawChar === 'Ø' && /wingdings/i.test(fontFamily || '') ? '➢' : rawChar;
    return { char: mappedChar, numbering: auto ? xmlAttr(auto, 'type') || 'arabicPeriod' : undefined, color, fontFamily: mappedChar === rawChar ? fontFamily : undefined };
  });

  return {
    text: lines.map((line, i) => `${line}${i < lines.length - 1 ? '\n' : ''}`).join('').replace(/\u000b/g, '\n'),
    textRuns,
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
    bold: (xmlAttr(runProps, 'b') || xmlAttr(defaultRunProps, 'b')) === '1' || (xmlAttr(runProps, 'b') || xmlAttr(defaultRunProps, 'b')) === 'true',
    italic: (xmlAttr(runProps, 'i') || xmlAttr(defaultRunProps, 'i')) === '1' || (xmlAttr(runProps, 'i') || xmlAttr(defaultRunProps, 'i')) === 'true',
    align,
    textLineSpacing,
    bulletStyle: bullet ? xmlAttr(bullet, 'char') || '•' : undefined,
    bulletNumbering: numbering ? xmlAttr(numbering, 'type') || 'arabicPeriod' : undefined,
    paragraphBullets,
    paragraphStyles,
    verticalAlign: ({ t: 'top', ctr: 'middle', b: 'bottom' } as Record<string, 'top' | 'middle' | 'bottom'>)[xmlAttr(xmlDescendant(shape, 'bodyPr'), 'anchor')] || 'top'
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

/** Flatten DrawingML groups while applying each grpSp transform to child EMU bounds. */
function flattenGroupShapes(spTree: Element | null): Element[] {
  if (!spTree) return [];
  const output: Element[] = [];
  const visit = (parent: Element, map = { x: 0, y: 0, sx: 1, sy: 1 }) => {
    Array.from(parent.children).forEach(node => {
      const kind = node.localName || node.tagName.split(':').pop();
      if (kind !== 'grpSp') { if (['sp', 'cxnSp', 'pic', 'graphicFrame'].includes(kind || '')) output.push(node); return; }
      const xfrm = xmlDescendant(node, 'xfrm');
      const off = xfrm ? xmlDescendant(xfrm, 'off') : null;
      const ext = xfrm ? xmlDescendant(xfrm, 'ext') : null;
      const chOff = xfrm ? xmlDescendant(xfrm, 'chOff') : null;
      const chExt = xfrm ? xmlDescendant(xfrm, 'chExt') : null;
      if (off && ext && chOff && chExt) {
        const ox = Number(xmlAttr(off, 'x')) || 0, oy = Number(xmlAttr(off, 'y')) || 0;
        const ex = Number(xmlAttr(ext, 'cx')) || 1, ey = Number(xmlAttr(ext, 'cy')) || 1;
        const cx = Number(xmlAttr(chOff, 'x')) || 0, cy = Number(xmlAttr(chOff, 'y')) || 0;
        const ccx = Number(xmlAttr(chExt, 'cx')) || 1, ccy = Number(xmlAttr(chExt, 'cy')) || 1;
        // DrawingML maps the child coordinate rectangle [chOff, chOff+chExt]
        // into the group's destination rectangle [off, off+ext]. Fold that affine
        // transform into the parent map, including the scaled child-origin shift.
        const childScaleX = ex / ccx, childScaleY = ey / ccy;
        const next = { x: map.x + (ox - cx * childScaleX) * map.sx, y: map.y + (oy - cy * childScaleY) * map.sy, sx: map.sx * childScaleX, sy: map.sy * childScaleY };
        // Group members are direct children; recurse while carrying the accumulated transform.
        Array.from(node.children).forEach(child => {
          const childKind = child.localName || child.tagName.split(':').pop();
          if (childKind === 'nvGrpSpPr' || childKind === 'grpSpPr') return;
          if (childKind === 'grpSp') { visit(child, next); return; }
          if (['sp', 'cxnSp', 'pic', 'graphicFrame'].includes(childKind || '')) {
            const xf = xmlDescendant(child, 'xfrm'); const o = xf ? xmlDescendant(xf, 'off') : null; const e = xf ? xmlDescendant(xf, 'ext') : null;
            if (o && e) { const x = Number(xmlAttr(o, 'x')) || 0, y = Number(xmlAttr(o, 'y')) || 0, w = Number(xmlAttr(e, 'cx')) || 0, h = Number(xmlAttr(e, 'cy')) || 0; o.setAttribute('x', String(Math.round(next.x + x * next.sx))); o.setAttribute('y', String(Math.round(next.y + y * next.sy))); e.setAttribute('cx', String(Math.round(w * next.sx))); e.setAttribute('cy', String(Math.round(h * next.sy))); }
            output.push(child);
          }
        });
      } else visit(node, map);
    });
  };
  visit(spTree);
  return output;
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

export async function importPresentationFile(file: File): Promise<{ slides: Slide[]; title: string; aspectRatio: '16:9' | '4:3'; theme: PresentationTheme }> {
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
  const packageTheme = parseThemeColors(themeXml);
  let theme = packageTheme;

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
    theme = packageTheme;
    const slidePath = orderedSlides[slideIndex];
    const slideXml = await zip.files[slidePath]?.async('text');
    if (!slideXml) continue;
    const slideDoc = parser.parseFromString(slideXml, 'application/xml');
    // Preserve an explicit slide background.  Without this, every imported
    // slide was reconstructed with a white canvas, which made dark title,
    // section, and closing slides lose their design and rendered text become
    // effectively invisible after a round trip.
    const slideBgPr = xmlDescendant(slideDoc.documentElement, 'bgPr');
    const slideRelsPath = slidePath.replace(/\/([^/]+)$/, '/_rels/$1.rels');
    const slideRelsXml = await zip.files[slideRelsPath]?.async('text');
    const slideRels = slideRelsXml ? parseRelationships(slideRelsXml, slidePath) : new Map<string, string>();
    let importedBackground = slideBgPr ? pptxColor(xmlDescendant(slideBgPr, 'solidFill'), '#ffffff', theme) : '#ffffff';
    let backgroundImageSrc: string | undefined;
    if (slideBgPr) {
      const blip = xmlDescendant(slideBgPr, 'blip');
      const bgTarget = blip ? slideRels.get(xmlAttr(blip, 'embed')) : undefined;
      if (bgTarget) backgroundImageSrc = await zipImageAsDataUri(zip, bgTarget);
      const grad = xmlDescendant(slideBgPr, 'gradFill');
      if (grad) {
        const stops = Array.from(grad.getElementsByTagNameNS('*', 'gs')).map(gs => pptxColor(gs, '#ffffff', theme));
        if (stops.length) importedBackground = `linear-gradient(90deg, ${stops.join(', ')})`;
      }
    }

    // Resolve the slide layout, and through it the slide master. Placeholders
    // inherit their position and default text size from there. The relationship
    // targets are already resolved to full paths inside the package.
    const layoutPath = Array.from(slideRels.entries()).find(([, target]) => target.includes('slideLayout'))?.[1];
    let inheritedBackground = '';
    let layoutPlaceholders = new Map<string, PlaceholderInfo>();
    let masterPlaceholders = new Map<string, PlaceholderInfo>();
    let masterTextStyles: { title?: number; body?: number; other?: number; titleList?: Element | null; bodyList?: Element | null; otherList?: Element | null } = {};
    let layoutSpTree: Element | null = null;
    let masterSpTree: Element | null = null;
    let layoutShowsMasterShapes = true;
    let layoutRels = new Map<string, string>();
    let masterRels = new Map<string, string>();
    let showMasterShapes = xmlAttr(slideDoc.documentElement, 'showMasterSp') !== '0';
    if (layoutPath) {
      const layoutXml = await zip.files[layoutPath]?.async('text');
      if (layoutXml) {
        const layoutDoc = parser.parseFromString(layoutXml, 'application/xml');
        layoutSpTree = xmlDescendant(layoutDoc.documentElement, 'spTree');
        layoutShowsMasterShapes = xmlAttr(layoutDoc.documentElement, 'showMasterSp') !== '0';
        const bg = xmlDescendant(layoutDoc.documentElement, 'bg');
        const bgPr = bg ? xmlDescendant(bg, 'bgPr') : null;
        const bgRef = bg ? xmlDescendant(bg, 'bgRef') : null;
        if (bgPr) inheritedBackground = pptxColor(xmlDescendant(bgPr, 'solidFill') || bgPr, '#ffffff', theme);
        else if (bgRef) inheritedBackground = pptxColor(bgRef, '#ffffff', theme);
      }
      layoutPlaceholders = parsePlaceholders(layoutXml, parser);

      const layoutRelsPath = layoutPath.replace(/\/([^/]+)$/, '/_rels/$1.rels');
      const layoutRelsXml = await zip.files[layoutRelsPath]?.async('text');
      layoutRels = layoutRelsXml ? parseRelationships(layoutRelsXml, layoutPath) : new Map<string, string>();
      const masterPath = Array.from(layoutRels.entries()).find(([, target]) => target.includes('slideMaster'))?.[1];
      if (masterPath) {
        const masterXml = await zip.files[masterPath]?.async('text');
        if (masterXml) {
          const masterDoc = parser.parseFromString(masterXml, 'application/xml');
          masterSpTree = xmlDescendant(masterDoc.documentElement, 'spTree');
          showMasterShapes = showMasterShapes && layoutShowsMasterShapes;
          const masterRelsPath = masterPath.replace(/\/([^/]+)$/, '/_rels/$1.rels');
          const masterRelsXml = await zip.files[masterRelsPath]?.async('text');
          masterRels = masterRelsXml ? parseRelationships(masterRelsXml, masterPath) : new Map<string, string>();
          const masterThemePath = Array.from(masterRels.values()).find(target => /(?:^|\/)theme[^/]*\.xml$/i.test(target));
          if (masterThemePath && zip.files[masterThemePath]) theme = parseThemeColors(await zip.files[masterThemePath].async('text'));
        }
        if (!inheritedBackground && masterXml) {
          const masterDoc = parser.parseFromString(masterXml, 'application/xml');
          const bg = xmlDescendant(masterDoc.documentElement, 'bg');
          const bgPr = bg ? xmlDescendant(bg, 'bgPr') : null;
          const bgRef = bg ? xmlDescendant(bg, 'bgRef') : null;
          if (bgPr) inheritedBackground = pptxColor(xmlDescendant(bgPr, 'solidFill') || bgPr, '#ffffff', theme);
          else if (bgRef) inheritedBackground = pptxColor(bgRef, '#ffffff', theme);
        }
        masterPlaceholders = parsePlaceholders(masterXml, parser);
        masterTextStyles = parseMasterTextStyles(masterXml, parser);
      }
    }
    if (!slideBgPr && inheritedBackground) importedBackground = inheritedBackground;

    const objects: SlideObject[] = [];
    const spTree = xmlDescendant(slideDoc.documentElement, 'spTree');
    // PowerPoint paints the master first, then layout, then slide content. Most
    // layouts contain only placeholders; ordinary shapes and pictures on either
    // inherited part are still artwork and must be imported onto the canvas.
    const children = [
      ...(showMasterShapes ? flattenGroupShapes(masterSpTree).map(element => ({ element, rels: masterRels, inherited: true })) : []),
      ...flattenGroupShapes(layoutSpTree).map(element => ({ element, rels: layoutRels, inherited: true })),
      ...flattenGroupShapes(spTree).map(element => ({ element, rels: slideRels, inherited: false }))
    ];

    for (const sourceChild of children) {
      const child = sourceChild.element;
      const shapeRels = sourceChild.rels;
      if (sourceChild.inherited && xmlDescendant(child, 'ph')) continue;
      const kind = child.localName || child.tagName.split(':').pop();
      if (kind === 'cxnSp') {
        // A connector is a line between two corners of its box; the canvas draws
        // it as a thin rectangle rotated onto that diagonal, which keeps flips.
        const bounds = parsePptxGeometry(child, sourceW, sourceH, canvasH);
        if (bounds.width < 0.5 && bounds.height < 0.5) continue;
        const spPr = xmlDescendant(child, 'spPr');
        const line = spPr ? xmlDescendant(spPr, 'ln') : null;
        const lineFill = line ? xmlDescendant(line, 'solidFill') : null;
        const stroke = lineFill ? pptxColor(lineFill, '#000000', theme) : '#000000';
        const thickness = Math.max(2, Math.round((Number(xmlAttr(line, 'w')) || 12700) / 12700 * fontScale));
        const xfrm = xmlDescendant(child, 'xfrm');
        let angle = Math.atan2(bounds.height, bounds.width) * 180 / Math.PI;
        if (xmlAttr(xfrm, 'flipV') === '1') angle = -angle;
        if (xmlAttr(xfrm, 'flipH') === '1') angle = 180 - angle;
        const length = Math.hypot(bounds.width, bounds.height);
        objects.push({ id: `obj_import_${slideIndex}_${objects.length}`, type: 'shape', shapeType: 'rectangle', x: bounds.x + (bounds.width - length) / 2, y: bounds.y + (bounds.height - thickness) / 2, width: length, height: thickness, rotation: angle + bounds.rotation, zIndex: objects.length + 1, fill: stroke, stroke: 'transparent', strokeWidth: 0, opacity: 1 });
        continue;
      }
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

        const inheritedLists = [layoutPh?.lstStyle, masterTextStyles[`${styleKind}List` as 'titleList' | 'bodyList' | 'otherList']];
        const styleFontRef = xmlDescendant(xmlDescendant(child, 'style') || child, 'fontRef');
        const text = parsePptxText(child, fontScale, theme, inheritedSize, inheritedLists, styleFontRef);
        const bodyProps = parseTextBodyProps(child, emuToPx);
        // Only inspect the shape properties. Searching the whole `<p:sp>`
        // subtree also finds text-run fills and makes ordinary text boxes
        // look like large colored rectangles in the editor.
        const spPr = xmlDescendant(child, 'spPr');
        const geometry = spPr ? xmlDescendant(spPr, 'prstGeom') : null;
        const noFill = spPr ? xmlChildrenByName(spPr, 'noFill')[0] : null;
        const solidFill = spPr ? xmlChildrenByName(spPr, 'solidFill')[0] : null;
        const line = spPr ? xmlChildrenByName(spPr, 'ln')[0] : null;
        const lineFill = line ? xmlChildrenByName(line, 'solidFill')[0] : null;
        const bounds = parsePptxGeometry(child, sourceW, sourceH, canvasH, inheritedXfrm);
        const isTextBox = !solidFill && !lineFill;
        // A vertical flip turns a shape's text upside down without mirroring it.
        // On outlines that look the same either way that is a half turn, which
        // the object's rotation can express for shape and text together.
        const flipsText = !!text.text.trim() && xmlAttr(xmlDescendant(child, 'xfrm'), 'flipV') === '1'
          && ['rect', 'roundRect', 'ellipse', ''].includes(xmlAttr(geometry, 'prst'));
        if (flipsText) bounds.rotation = (bounds.rotation + 180) % 360;
        objects.push({
          id: `obj_import_${slideIndex}_${objects.length}`,
          type: isTextBox ? 'textbox' : 'shape',
          shapeType: isTextBox ? undefined : parseShapeType(child),
          ...bounds,
          zIndex: objects.length + 1,
          fill: noFill || !solidFill ? 'transparent' : pptxColor(solidFill, '#ffffff', theme),
          stroke: lineFill ? pptxColor(lineFill, '#000000', theme) : 'transparent',
          strokeWidth: lineFill ? Math.max(0.5, (Number(xmlAttr(line, 'w')) || 12700) / 12700) : 0,
          opacity: 1,
          text: text.text.replaceAll('__SLIDE_INDEX__', String(slideIndex + 1)),
          // Imported empty shapes must remain visually empty; the editor's generic
          // prompt is only for newly created placeholders, not source artwork.
          suppressPlaceholderPrompt: !text.text.trim(),
          textRuns: text.textRuns.map(paragraph => paragraph.map(run => ({ ...run, text: run.text.replaceAll('__SLIDE_INDEX__', String(slideIndex + 1)) }))),
          bulletStyle: text.bulletStyle,
          bulletNumbering: text.bulletNumbering,
          paragraphBullets: text.paragraphBullets,
          paragraphStyles: text.paragraphStyles,
          verticalAlign: text.verticalAlign,
          flipH: !flipsText && xmlAttr(xmlDescendant(child, 'xfrm'), 'flipH') === '1',
          flipV: !flipsText && xmlAttr(xmlDescendant(child, 'xfrm'), 'flipV') === '1',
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
        const target = blip ? shapeRels.get(xmlAttr(blip, 'embed')) : undefined;
        const src = target ? await zipImageAsDataUri(zip, target) : undefined;
        if (src) {
          const srcRect = xmlDescendant(child, 'srcRect');
          const pct = (key: string) => Math.max(0, Math.min(100, (Number(xmlAttr(srcRect, key)) || 0) / 1000));
          objects.push({ id: `obj_import_${slideIndex}_${objects.length}`, type: 'image', ...bounds, zIndex: objects.length + 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 1, src, flipH: xmlAttr(xmlDescendant(child, 'xfrm'), 'flipH') === '1', flipV: xmlAttr(xmlDescendant(child, 'xfrm'), 'flipV') === '1', crop: srcRect ? { left: pct('l'), top: pct('t'), right: pct('r'), bottom: pct('b') } : undefined });
        }
      } else if (kind === 'graphicFrame') {
        const bounds = parsePptxGeometry(child, sourceW, sourceH, canvasH);
        const table = xmlDescendant(child, 'tbl');
        if (table) {
          const tableRows = Array.from(table.getElementsByTagNameNS('*', 'tr'));
          const rows = tableRows.map(row => Array.from(row.getElementsByTagNameNS('*', 'tc')).map(cell => Array.from(cell.getElementsByTagNameNS('*', 'p')).map(p => Array.from(p.getElementsByTagNameNS('*', 't')).map(t => t.textContent || '').join('')).join('\n')));
          const tableStyleId = xmlAttr(xmlDescendant(table, 'tableStyleId'), 'val').toUpperCase();
          const tableProps = xmlDescendant(table, 'tblPr');
          const firstRowHeader = xmlAttr(tableProps, 'firstRow') !== '0';
          // The built-in Medium Style 2 - Accent 1 is the package default. Some
          // PowerPoint producers omit its tableStyleId, leaving only firstRow=1.
          const isMediumAccent1 = tableStyleId.includes('5C22544A-7EE6-4342-B048-85BDC9FD1C3A') || (!tableStyleId && xmlAttr(tableProps, 'firstRow') === '1');
          const accent = theme.accent1 || '#4472C4';
          const tint = (hex: string, amount: number) => {
            const rgb = hex.replace('#', '').match(/../g)?.map(v => parseInt(v, 16)) || [68, 114, 196];
            return `#${rgb.map(v => Math.round(v + (255 - v) * amount).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
          };
          const tableCellStyles = tableRows.map(row => Array.from(row.getElementsByTagNameNS('*', 'tc')).map(cell => {
            const tcPr = xmlDescendant(cell, 'tcPr');
            // Only a cell's tcPr (or table style) can set its background. A run
            // solidFill is text colour and must never be used as a cell fill.
            // Border lines carry their own solidFill, so only a direct child counts.
            const fill = tcPr ? Array.from(tcPr.children).find(node => node.localName === 'solidFill') || null : null;
            const pPr = xmlDescendant(cell, 'pPr');
            const rPr = xmlDescendant(cell, 'rPr') || xmlDescendant(cell, 'defRPr');
            const sz = Number(xmlAttr(rPr, 'sz'));
            const isHeader = isMediumAccent1 && firstRowHeader && tableRows.indexOf(row) === 0;
            const baseFill = isHeader ? accent : isMediumAccent1 ? tint(accent, tableRows.indexOf(row) % 2 ? 0.78 : 0.88) : undefined;
            return { fill: fill ? pptxColor(fill, '#ffffff', theme) : baseFill, color: isHeader ? '#FFFFFF' : rPr ? pptxColor(xmlDescendant(rPr, 'solidFill'), '', theme) : undefined, bold: isHeader ? true : rPr ? xmlAttr(rPr, 'b') === '1' || xmlAttr(rPr, 'b') === 'true' : undefined, fontSize: sz ? Math.round(sz / 100 * fontScale) : undefined, align: PPTX_ALIGNMENT[xmlAttr(pPr, 'algn')] };
          }));
          const tableColumnWidths = Array.from(table.getElementsByTagNameNS('*', 'gridCol')).map(col => (Number(xmlAttr(col, 'w')) || 0) * 960 / sourceW);
          const tableRowHeights = tableRows.map(row => (Number(xmlAttr(row, 'h')) || 0) * canvasH / sourceH);
          objects.push({ id: `obj_import_${slideIndex}_${objects.length}`, type: 'table', ...bounds, zIndex: objects.length + 1, fill: '#ffffff', stroke: '#cbd5e1', strokeWidth: 1, opacity: 1, tableData: rows, tableCellStyles, tableColumnWidths, tableRowHeights });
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
    parsedSlides.push({ id: `slide_imported_${slideIndex + 1}`, layout: slideIndex === 0 ? 'title' : 'title-content', background: { type: importedBackground.includes('gradient') ? 'gradient' : 'color', value: importedBackground, imageSrc: backgroundImageSrc }, objects, notes, transition: 'fade' });
  }

  if (parsedSlides.length === 0) {
    parsedSlides.push({ id: 'slide_imported_1', layout: 'title', background: { type: 'color', value: '#ffffff' }, objects: [{ id: 'obj_import_0', type: 'textbox', x: 80, y: 200, width: 800, height: 100, rotation: 0, zIndex: 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 1, text: fileNameWithoutExt, fontSize: 40, fontWeight: '700', fontColor: '#0f6cbd', textAlign: 'center' }], notes: '', transition: 'fade' });
  }
  const themePart = Object.keys(zip.files).filter(name => /^ppt\/theme\/theme\d+\.xml$/.test(name)).sort()[0];
  const themeDoc = themePart ? parser.parseFromString(await zip.files[themePart].async('text'), 'application/xml') : null;
  const themeFont = (slot: 'majorFont' | 'minorFont') => {
    const font = themeDoc ? xmlDescendant(themeDoc.documentElement, slot) : null;
    const face = font ? xmlAttr(xmlDescendant(font, 'latin'), 'typeface') : '';
    return face ? `${face}, Arial, sans-serif` : 'Segoe UI, sans-serif';
  };
  const colors = parseThemeColors(themePart ? await zip.files[themePart].async('text') : null);
  const importedTheme: PresentationTheme = {
    id: 'imported',
    name: 'Imported Theme',
    fontHeading: themeFont('majorFont'),
    fontBody: themeFont('minorFont'),
    colorPrimary: colors.accent1,
    colorSecondary: colors.accent2,
    colorAccent: colors.accent6,
    colorBackground: colors.bg1,
    colorSurface: colors.lt2,
    colorText: colors.tx1
  };
  return { slides: parsedSlides, title: fileNameWithoutExt, aspectRatio, theme: importedTheme };
}
