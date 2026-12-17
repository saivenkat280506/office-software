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

function xmlDirectChild(parent: Element, name: string): Element | null {
  return Array.from(parent.children).find(child =>
    child.localName === name || child.tagName === name || child.tagName.endsWith(`:${name}`)
  ) || null;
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
type ThemeFonts = { major?: string; minor?: string };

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

/** The heading/body typefaces the presentation's own theme declares. */
function parseThemeFonts(themeXml: string | null | undefined): ThemeFonts {
  const fonts: ThemeFonts = {};
  if (!themeXml) return fonts;
  try {
    const doc = new DOMParser().parseFromString(themeXml, 'application/xml');
    const read = (kind: 'majorFont' | 'minorFont'): string | undefined => {
      const group = doc.getElementsByTagNameNS('*', kind)[0];
      if (!group) return undefined;
      const latin = Array.from(group.children).find(child => (child.localName || '') === 'latin');
      const typeface = latin?.getAttribute('typeface') || '';
      return typeface && !typeface.startsWith('+') ? typeface : undefined;
    };
    fonts.major = read('majorFont');
    fonts.minor = read('minorFont');
  } catch {
    // The defaults below are used when the theme is unreadable.
  }
  return fonts;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[r, g, b].map(v => clamp(v).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = l * 255;
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number): number => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue2rgb(p, q, h + 1 / 3) * 255, hue2rgb(p, q, h) * 255, hue2rgb(p, q, h - 1 / 3) * 255];
}

/**
 * PowerPoint writes most theme colours through modifiers (`lumMod`, `lumOff`,
 * `tint`, `shade`, `satMod`) instead of literal RGB. Ignoring them made a slide
 * that uses "accent1, lighter 40%" render as the unmodified accent — a visible
 * difference from the file. This applies the same HSL transforms PowerPoint does.
 */
function applyColorTransforms(hex: string, colorEl: Element | null): string {
  if (!colorEl) return hex;
  let [r, g, b] = hexToRgb(hex);
  let [h, s, l] = rgbToHsl(r, g, b);
  let changed = false;

  const readPercent = (name: string): number | undefined => {
    const el = Array.from(colorEl.children).find(child => (child.localName || '') === name);
    if (!el) return undefined;
    const value = Number(el.getAttribute('val'));
    return Number.isFinite(value) ? value / 100000 : undefined;
  };

  const lumMod = readPercent('lumMod');
  if (lumMod !== undefined) { l = Math.max(0, Math.min(1, l * lumMod)); changed = true; }
  const lumOff = readPercent('lumOff');
  if (lumOff !== undefined) { l = Math.max(0, Math.min(1, l + lumOff)); changed = true; }
  const satMod = readPercent('satMod');
  if (satMod !== undefined) { s = Math.max(0, Math.min(1, s * satMod)); changed = true; }
  const tint = readPercent('tint');
  if (tint !== undefined) { s = Math.max(0, s * tint); l = l + (1 - l) * (1 - tint); changed = true; }
  const shade = readPercent('shade');
  if (shade !== undefined) { s = s * shade; l = l * shade; changed = true; }

  if (!changed) return hex;
  [r, g, b] = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

const PRESET_COLORS: Record<string, string> = {
  black: '#000000', white: '#FFFFFF', red: '#FF0000', green: '#008000',
  blue: '#0000FF', yellow: '#FFFF00', cyan: '#00FFFF', magenta: '#FF00FF'
};

function pptxColor(parent: Element | null, fallback = 'transparent', theme?: SchemeColors): string {
  if (!parent) return fallback;
  const srgb = xmlDescendant(parent, 'srgbClr');
  if (srgb) {
    const val = xmlAttr(srgb, 'val');
    if (/^[0-9a-f]{6}$/i.test(val)) return applyColorTransforms(`#${val.toUpperCase()}`, srgb);
  }
  const scheme = xmlDescendant(parent, 'schemeClr');
  if (scheme) {
    const schemeName = xmlAttr(scheme, 'val');
    const base = (theme || DEFAULT_SCHEME_COLORS)[schemeName];
    if (base) return applyColorTransforms(base, scheme);
  }
  const sys = xmlDescendant(parent, 'sysClr');
  if (sys) {
    const last = xmlAttr(sys, 'lastClr');
    if (/^[0-9a-f]{6}$/i.test(last)) return `#${last.toUpperCase()}`;
  }
  const preset = xmlDescendant(parent, 'prstClr');
  if (preset) {
    const name = xmlAttr(preset, 'val').toLowerCase();
    if (PRESET_COLORS[name]) return PRESET_COLORS[name];
  }
  return fallback;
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

function parsePptxText(shape: Element, fontScale: number, theme?: SchemeColors, inheritedSizeHundredths?: number, themeFonts?: ThemeFonts): {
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

  // Reads the paragraph's own text in document order. A plain `a:t` join loses
  // explicit line breaks (`a:br`) and the cached value of slide-number fields.
  const paragraphText = (paragraph: Element): string => {
    let out = '';
    const visit = (node: Element) => {
      Array.from(node.children).forEach(child => {
        const name = child.localName || child.tagName.split(':').pop();
        if (name === 't') out += child.textContent || '';
        else if (name === 'br') out += '\n';
        else if (name === 'r' || name === 'fld') visit(child);
      });
    };
    visit(paragraph);
    return out;
  };

  // Bullet characters are drawing semantics, not text, so a plain text join
  // drops them and every bulleted paragraph becomes an unbulleted line.
  const numberingCounters: number[] = [];
  const lines = paragraphs.map((paragraph) => {
    let line = paragraphText(paragraph);
    const pPr = xmlDirectChild(paragraph, 'pPr');
    if (pPr) {
      const level = Math.max(0, Math.min(8, Number(xmlAttr(pPr, 'lvl')) || 0));
      const hasNone = Boolean(xmlDescendant(pPr, 'buNone'));
      const buChar = xmlDescendant(pPr, 'buChar');
      const buAutoNum = xmlDescendant(pPr, 'buAutoNum');
      const indent = '    '.repeat(level);
      if (!hasNone && buChar) {
        const bullet = xmlAttr(buChar, 'char') || '•';
        line = `${indent}${bullet} ${line}`;
      } else if (!hasNone && buAutoNum) {
        numberingCounters[level] = (numberingCounters[level] || 0) + 1;
        for (let deeper = level + 1; deeper < numberingCounters.length; deeper++) numberingCounters[deeper] = 0;
        const style = xmlAttr(buAutoNum, 'type') || 'arabicPeriod';
        const number = numberingCounters[level];
        const label = /roman/i.test(style)
          ? number.toString()
          : /alpha|letter/i.test(style)
            ? String.fromCharCode(64 + Math.min(26, number))
            : String(number);
        const suffix = /ParenR|parenR/i.test(style) ? ')' : '.';
        line = `${indent}${label}${suffix} ${line}`;
      }
    }
    return line;
  });

  const firstRun = textBody.getElementsByTagNameNS('*', 'r')[0] || textBody;
  const runProps = xmlDescendant(firstRun, 'rPr') || xmlDescendant(firstRun, 'defRPr');
  // A run without its own size takes the size the placeholder inherits from
  // the layout or the master.
  const sizeHundredths = Number(xmlAttr(runProps, 'sz')) || inheritedSizeHundredths || 1800;
  const color = pptxColor(runProps ? xmlDescendant(runProps, 'solidFill') : null, (theme && (theme.tx1 || theme.dk1)) || '#1e293b', theme);
  const latin = runProps ? xmlDescendant(runProps, 'latin') : null;
  const rawTypeface = xmlAttr(latin, 'typeface');
  let typeface = rawTypeface;
  if (/^\+mj/i.test(rawTypeface)) typeface = themeFonts?.major || 'Calibri Light';
  else if (/^\+mn/i.test(rawTypeface)) typeface = themeFonts?.minor || 'Calibri';
  else if (!rawTypeface) typeface = themeFonts?.minor || 'Aptos';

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

type EmuBounds = { x: number; y: number; cx: number; cy: number };
type BoundsTransform = (bounds: EmuBounds) => EmuBounds;

function parsePptxGeometry(
  shape: Element,
  sourceW: number,
  sourceH: number,
  canvasH: number,
  inheritedXfrm?: { x: number; y: number; cx: number; cy: number } | null,
  transform?: BoundsTransform
) {
  const xfrm = xmlDescendant(shape, 'xfrm');
  const off = xfrm ? xmlDescendant(xfrm, 'off') : null;
  const ext = xfrm ? xmlDescendant(xfrm, 'ext') : null;
  const sx = 960 / sourceW;
  const sy = canvasH / sourceH;
  // A placeholder without its own transform uses the layout's (and the
  // master's) position.
  let source: EmuBounds | null | undefined = off && ext
    ? {
      x: Number(xmlAttr(off, 'x')) || 0,
      y: Number(xmlAttr(off, 'y')) || 0,
      cx: Number(xmlAttr(ext, 'cx')) || 0,
      cy: Number(xmlAttr(ext, 'cy')) || 0
    }
    : inheritedXfrm;
  if (source && transform) source = transform(source);
  const x = source ? source.x : 0;
  const y = source ? source.y : 0;
  const cx = source && source.cx ? source.cx : sourceW * 0.25;
  const cy = source && source.cy ? source.cy : sourceH * 0.25;
  const rotation = Number(xmlAttr(xfrm, 'rot')) / 60000 || 0;
  return { x: x * sx, y: y * sy, width: cx * sx, height: cy * sy, rotation };
}

type FlatShape = { kind: string; element: Element; transform?: BoundsTransform };

/**
 * Maps a group shape's child coordinate space onto the slide.
 *
 * `<p:grpSp>` stores the group's own box (`off`/`ext`) and the coordinate system
 * its children were authored in (`chOff`/`chExt`). Without this mapping every
 * shape inside a group was drawn at the group's raw child coordinates, which put
 * grouped diagrams and icons nowhere near the position PowerPoint shows them.
 */
function parseGroupTransform(group: Element): BoundsTransform | undefined {
  const grpSpPr = xmlDescendant(group, 'grpSpPr');
  const xfrm = grpSpPr ? xmlDescendant(grpSpPr, 'xfrm') : null;
  if (!xfrm) return undefined;
  const off = xmlDescendant(xfrm, 'off');
  const ext = xmlDescendant(xfrm, 'ext');
  const chOff = xmlDescendant(xfrm, 'chOff');
  const chExt = xmlDescendant(xfrm, 'chExt');
  if (!off || !ext || !chOff || !chExt) return undefined;
  const ox = Number(xmlAttr(off, 'x')) || 0;
  const oy = Number(xmlAttr(off, 'y')) || 0;
  const ex = Number(xmlAttr(ext, 'cx')) || 0;
  const ey = Number(xmlAttr(ext, 'cy')) || 0;
  const cx = Number(xmlAttr(chOff, 'x')) || 0;
  const cy = Number(xmlAttr(chOff, 'y')) || 0;
  const cw = Number(xmlAttr(chExt, 'cx')) || 0;
  const ch = Number(xmlAttr(chExt, 'cy')) || 0;
  if (cw <= 0 || ch <= 0) return undefined;
  return (bounds) => ({
    x: ox + (bounds.x - cx) * (ex / cw),
    y: oy + (bounds.y - cy) * (ey / ch),
    cx: bounds.cx * (ex / cw),
    cy: bounds.cy * (ey / ch)
  });
}

/** Flattens a shape tree, composing group transforms, for slide/layout/master content. */
function collectShapes(parent: Element, transform?: BoundsTransform): FlatShape[] {
  const shapes: FlatShape[] = [];
  Array.from(parent.children).forEach(child => {
    const kind = child.localName || child.tagName.split(':').pop() || '';
    if (kind === 'grpSp') {
      const inner = parseGroupTransform(child);
      const composed = inner && transform
        ? (bounds: EmuBounds) => transform(inner(bounds))
        : inner || transform;
      shapes.push(...collectShapes(child, composed));
    } else if (kind === 'sp' || kind === 'pic' || kind === 'graphicFrame' || kind === 'cxnSp') {
      shapes.push({ kind, element: child, transform });
    }
  });
  return shapes;
}

/**
 * The effective background colour of a slide, layout or master.
 *
 * PowerPoint resolves `<p:bg>` slide -> layout -> master. Only an explicit slide
 * background used to be read, so every imported deck whose design lived on the
 * layout/master got a plain white canvas instead of the authored background.
 */
function parseBackgroundColor(root: Element | null, theme: SchemeColors): string | undefined {
  if (!root) return undefined;
  const cSld = xmlDescendant(root, 'cSld');
  const bg = cSld ? xmlDescendant(cSld, 'bg') : null;
  if (!bg) return undefined;

  const bgPr = xmlDescendant(bg, 'bgPr');
  if (bgPr) {
    const solid = xmlDescendant(bgPr, 'solidFill');
    if (solid) {
      const color = pptxColor(solid, '', theme);
      if (color && color !== 'transparent') return color;
    }
    // A gradient background is flattened to its first stop: the canvas model
    // holds a single colour, and a white canvas is a worse approximation than
    // the dominant stop's colour.
    const gradient = xmlDescendant(bgPr, 'gradFill');
    if (gradient) {
      const color = pptxColor(gradient, '', theme);
      if (color && color !== 'transparent') return color;
    }
  }

  // `<p:bgRef idx="1001">` points into the theme's fill/background style lists;
  // the scheme colour child is the practical colour to use.
  const bgRef = xmlDescendant(bg, 'bgRef');
  if (bgRef) {
    const color = pptxColor(bgRef, '', theme);
    if (color && color !== 'transparent') return color;
  }
  return undefined;
}

interface ShapeRenderContext {
  slideIndex: number;
  objects: SlideObject[];
  sourceW: number;
  sourceH: number;
  canvasH: number;
  emuToPx: number;
  fontScale: number;
  theme: SchemeColors;
  themeFonts: ThemeFonts;
  zip: JSZip;
  rels: Map<string, string>;
}

/**
 * Turns one DrawingML shape into the canvas object model. It is shared by slide
 * content (including grouped shapes) and by non-placeholder decoration shapes
 * carried by the slide layout and master, so lines, pictures and tables all
 * survive import no matter which part they live in.
 */
async function appendShapeObject(
  ctx: ShapeRenderContext,
  kind: string,
  element: Element,
  options: {
    transform?: BoundsTransform;
    inheritedXfrm?: { x: number; y: number; cx: number; cy: number } | null;
    inheritedSize?: number;
    skipPlaceholders?: boolean;
    rels?: Map<string, string>;
  } = {}
): Promise<void> {
  const rels = options.rels || ctx.rels;
  const nextId = () => `obj_import_${ctx.slideIndex}_${ctx.objects.length}`;

  if (kind === 'sp') {
    if (options.skipPlaceholders && xmlDescendant(element, 'ph')) return;
    const text = parsePptxText(element, ctx.fontScale, ctx.theme, options.inheritedSize, ctx.themeFonts);
    const bodyProps = parseTextBodyProps(element, ctx.emuToPx);
    // Only inspect the shape properties. Searching the whole `<p:sp>` subtree
    // also finds text-run fills and makes ordinary text boxes look like large
    // coloured rectangles in the editor.
    const spPr = xmlDescendant(element, 'spPr');
    const solidFill = spPr ? xmlDescendant(spPr, 'solidFill') : null;
    const line = spPr ? xmlDescendant(spPr, 'ln') : null;
    const lineFill = line ? xmlDescendant(line, 'solidFill') : null;
    const hasText = Boolean(text.text && text.text.trim());
    if (options.skipPlaceholders && !hasText && !solidFill && !lineFill) return;
    const bounds = parsePptxGeometry(element, ctx.sourceW, ctx.sourceH, ctx.canvasH, options.inheritedXfrm, options.transform);
    const isTextBox = !solidFill && !lineFill;
    ctx.objects.push({
      id: nextId(),
      type: isTextBox ? 'textbox' : 'shape',
      shapeType: isTextBox ? undefined : parseShapeType(element),
      ...bounds,
      zIndex: ctx.objects.length + 1,
      fill: solidFill ? pptxColor(solidFill, '#ffffff', ctx.theme) : 'transparent',
      stroke: lineFill ? pptxColor(lineFill, '#000000', ctx.theme) : 'transparent',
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
    return;
  }

  if (kind === 'pic') {
    const bounds = parsePptxGeometry(element, ctx.sourceW, ctx.sourceH, ctx.canvasH, undefined, options.transform);
    const blip = xmlDescendant(element, 'blip');
    const target = blip ? rels.get(xmlAttr(blip, 'embed')) : undefined;
    const src = target ? await zipImageAsDataUri(ctx.zip, target) : undefined;
    if (src) {
      ctx.objects.push({ id: nextId(), type: 'image', ...bounds, zIndex: ctx.objects.length + 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 1, src });
    }
    return;
  }

  if (kind === 'graphicFrame') {
    const bounds = parsePptxGeometry(element, ctx.sourceW, ctx.sourceH, ctx.canvasH, undefined, options.transform);
    const table = xmlDescendant(element, 'tbl');
    if (table) {
      const rows = Array.from(table.getElementsByTagNameNS('*', 'tr')).map(row =>
        Array.from(row.getElementsByTagNameNS('*', 'tc')).map(cell =>
          Array.from(cell.getElementsByTagNameNS('*', 't')).map(t => t.textContent || '').join('')
        )
      );
      ctx.objects.push({ id: nextId(), type: 'table', ...bounds, zIndex: ctx.objects.length + 1, fill: '#ffffff', stroke: '#cbd5e1', strokeWidth: 1, opacity: 1, tableData: rows });
    } else {
      const text = parsePptxText(element, ctx.fontScale, ctx.theme, undefined, ctx.themeFonts);
      if (text.text) ctx.objects.push({ id: nextId(), type: 'textbox', ...bounds, zIndex: ctx.objects.length + 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 1, text: text.text, fontSize: text.fontSize, fontFamily: text.fontFamily, fontColor: text.color, fontWeight: '400', textAlign: text.align, textLineSpacing: text.textLineSpacing, ...parseTextBodyProps(element, ctx.emuToPx) });
    }
    return;
  }

  if (kind === 'cxnSp') {
    // A connector (`<p:cxnSp>`) is a line between two points. The canvas model
    // has no polyline, so the bounding box is drawn as a thin rotated rectangle
    // along the diagonal. Ignoring connectors dropped every divider and arrow in
    // imported diagrams.
    const spPr = xmlDescendant(element, 'spPr');
    const line = spPr ? xmlDescendant(spPr, 'ln') : null;
    const lineFill = line ? xmlDescendant(line, 'solidFill') : null;
    const bounds = parsePptxGeometry(element, ctx.sourceW, ctx.sourceH, ctx.canvasH, undefined, options.transform);
    if (bounds.width < 0.5 && bounds.height < 0.5) return;
    const stroke = lineFill ? pptxColor(lineFill, ctx.theme.tx1 || '#000000', ctx.theme) : (ctx.theme.tx1 || '#000000');
    const thickness = Math.max(2, Math.round(((Number(xmlAttr(line, 'w')) || 12700) / 12700) * ctx.fontScale));
    const xfrm = xmlDescendant(element, 'xfrm');
    const flipH = /^(1|true)$/i.test(xmlAttr(xfrm, 'flipH'));
    const flipV = /^(1|true)$/i.test(xmlAttr(xfrm, 'flipV'));
    let angle = (Math.atan2(bounds.height, bounds.width) * 180) / Math.PI;
    if (flipV) angle = -angle;
    if (flipH) angle = 180 - angle;
    const length = Math.hypot(bounds.width, bounds.height);
    const centerX = bounds.x + bounds.width / 2;
    const centerY = bounds.y + bounds.height / 2;
    ctx.objects.push({
      id: nextId(),
      type: 'shape',
      shapeType: 'rectangle',
      x: centerX - length / 2,
      y: centerY - thickness / 2,
      width: length,
      height: thickness,
      rotation: angle,
      zIndex: ctx.objects.length + 1,
      fill: stroke,
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1
    });
  }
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
  const theme = parseThemeColors(themeXml);
  const themeFonts = parseThemeFonts(themeXml);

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
    // Preserve an explicit slide background, and fall back to the layout's and
    // then the master's background. Without that fallback every imported deck
    // whose design lived on the layout/master got a plain white canvas, which
    // made dark title, section, and closing slides lose their design.
    const slideRelsPath = slidePath.replace(/\/([^/]+)$/, '/_rels/$1.rels');
    const slideRelsXml = await zip.files[slideRelsPath]?.async('text');
    const slideRels = slideRelsXml ? parseRelationships(slideRelsXml, slidePath) : new Map<string, string>();

    // Resolve the slide layout, and through it the slide master. Placeholders
    // inherit their position and default text size from there, and non-placeholder
    // decoration shapes on the layout/master belong to the slide's design too.
    // The relationship targets are already resolved to full paths inside the package.
    const layoutPath = Array.from(slideRels.entries()).find(([, target]) => target.includes('slideLayout'))?.[1];
    let layoutPlaceholders = new Map<string, PlaceholderInfo>();
    let masterPlaceholders = new Map<string, PlaceholderInfo>();
    let masterTextStyles: { title?: number; body?: number; other?: number } = {};
    let layoutDoc: Document | null = null;
    let layoutRels = new Map<string, string>();
    let layoutDecorations: FlatShape[] = [];
    let masterDoc: Document | null = null;
    let masterRels = new Map<string, string>();
    let masterDecorations: FlatShape[] = [];
    if (layoutPath) {
      const layoutXml = await zip.files[layoutPath]?.async('text');
      layoutPlaceholders = parsePlaceholders(layoutXml, parser);
      if (layoutXml) {
        layoutDoc = parser.parseFromString(layoutXml, 'application/xml');
        const layoutSpTree = xmlDescendant(layoutDoc.documentElement, 'spTree');
        if (layoutSpTree) layoutDecorations = collectShapes(layoutSpTree);
      }

      const layoutRelsPath = layoutPath.replace(/\/([^/]+)$/, '/_rels/$1.rels');
      const layoutRelsXml = await zip.files[layoutRelsPath]?.async('text');
      layoutRels = layoutRelsXml ? parseRelationships(layoutRelsXml, layoutPath) : new Map<string, string>();
      const masterPath = Array.from(layoutRels.entries()).find(([, target]) => target.includes('slideMaster'))?.[1];
      if (masterPath) {
        const masterXml = await zip.files[masterPath]?.async('text');
        masterPlaceholders = parsePlaceholders(masterXml, parser);
        masterTextStyles = parseMasterTextStyles(masterXml, parser);
        if (masterXml) {
          masterDoc = parser.parseFromString(masterXml, 'application/xml');
          const masterSpTree = xmlDescendant(masterDoc.documentElement, 'spTree');
          if (masterSpTree) masterDecorations = collectShapes(masterSpTree);
        }
        const masterRelsPath = masterPath.replace(/\/([^/]+)$/, '/_rels/$1.rels');
        const masterRelsXml = await zip.files[masterRelsPath]?.async('text');
        masterRels = masterRelsXml ? parseRelationships(masterRelsXml, masterPath) : new Map<string, string>();
      }
    }

    const importedBackground = parseBackgroundColor(slideDoc.documentElement, theme)
      || parseBackgroundColor(layoutDoc?.documentElement || null, theme)
      || parseBackgroundColor(masterDoc?.documentElement || null, theme)
      || '#ffffff';

    const objects: SlideObject[] = [];
    const spTree = xmlDescendant(slideDoc.documentElement, 'spTree');
    const ctx: ShapeRenderContext = {
      slideIndex, objects, sourceW, sourceH, canvasH, emuToPx, fontScale, theme, themeFonts, zip, rels: slideRels
    };

    // The master's decoration is the bottom layer, then the layout's; slide
    // content is drawn above both, as PowerPoint does.
    for (const decoration of masterDecorations) {
      await appendShapeObject(ctx, decoration.kind, decoration.element, {
        transform: decoration.transform,
        skipPlaceholders: true,
        rels: masterRels
      });
    }
    for (const decoration of layoutDecorations) {
      await appendShapeObject(ctx, decoration.kind, decoration.element, {
        transform: decoration.transform,
        skipPlaceholders: true,
        rels: layoutRels
      });
    }

    const slideShapes = spTree ? collectShapes(spTree) : [];
    for (const shape of slideShapes) {
      // Placeholder inheritance: the shape's own transform wins, then the
      // layout's, then the master's.
      const ph = xmlDescendant(shape.element, 'ph');
      const phKey = ph ? placeholderKey(ph) : null;
      const layoutPh = phKey ? resolvePlaceholder(layoutPlaceholders, phKey) : undefined;
      const masterPh = phKey ? resolvePlaceholder(masterPlaceholders, phKey) : undefined;
      const inheritedXfrm = ph ? (layoutPh?.xfrm || masterPh?.xfrm) || null : null;
      const phType = ph ? (xmlAttr(ph, 'type') || 'body') : '';
      const styleKind = phType === 'title' || phType === 'ctrTitle' ? 'title'
        : (phType === 'body' || phType === 'subTitle' || phType === 'obj' ? 'body' : 'other');
      const ownLstStyle = (() => {
        const txBody = xmlDescendant(shape.element, 'txBody');
        return txBody ? xmlDescendant(txBody, 'lstStyle') : null;
      })();
      const inheritedSize = listStyleSize(ownLstStyle)
        ?? listStyleSize(layoutPh?.lstStyle)
        ?? masterTextStyles[styleKind as 'title' | 'body' | 'other'];

      await appendShapeObject(ctx, shape.kind, shape.element, {
        transform: shape.transform,
        inheritedXfrm,
        inheritedSize
      });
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
  const importedTheme: PresentationTheme = {
    id: 'imported',
    name: 'Imported Theme',
    fontHeading: themeFonts.major ? `${themeFonts.major}, Arial, sans-serif` : 'Segoe UI, sans-serif',
    fontBody: themeFonts.minor ? `${themeFonts.minor}, Arial, sans-serif` : 'Segoe UI, sans-serif',
    colorPrimary: theme.accent1 || '#d83b01',
    colorSecondary: theme.accent2 || '#ea580c',
    colorAccent: theme.accent6 || theme.accent1 || '#0f6cbd',
    colorBackground: theme.bg1 || theme.lt1 || '#ffffff',
    colorSurface: theme.lt2 || theme.bg2 || '#f8fafc',
    colorText: theme.tx1 || theme.dk1 || '#1e293b'
  };
  return { slides: parsedSlides, title: fileNameWithoutExt, aspectRatio, theme: importedTheme };
}
