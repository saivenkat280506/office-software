import {
  Document,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  Packer,
  PageBreak,
  ImageRun,
  AlignmentType,
  ShadingType,
  UnderlineType,
  FrameAnchorType,
  FrameWrap,
  HeightRule,
  LevelFormat,
  LineRuleType,
  HorizontalPositionRelativeFrom,
  VerticalPositionRelativeFrom,
  TextWrappingType,
  Header,
  Footer,
  PageNumber,
  Tab,
  TabStopType
} from 'docx';
import JSZip from 'jszip';
import { DOMParser as XmlDOMParser } from '@xmldom/xmldom';
import { WordDocument, WordPageSettings, WordHeaderFooter } from '../types/document';

const PX_PER_INCH = 96;
const TWIPS_PER_PX = 1440 / PX_PER_INCH; // 15
const EMU_PER_PX = 9525;

export interface ImportedDocx {
  html: string;
  rawText: string;
  title: string;
  wordCount: number;
  settings: WordPageSettings;
  header?: import('../types/document').WordHeaderFooter;
  footer?: import('../types/document').WordHeaderFooter;
}

const DEFAULT_WORD_PAGE_SETTINGS: WordPageSettings = {
  size: 'Letter',
  orientation: 'portrait',
  margins: { top: 1, bottom: 1, left: 1, right: 1 }
};

function parseDocxPageSettings(documentXml: string): WordPageSettings {
  // Word stores page geometry in twips (1/1440 inch). The last sectPr is the
  // effective section for a normal document. Keep this deliberately tolerant
  // because Word, LibreOffice and Google Docs serialize the attributes in
  // different orders and sometimes use single quotes.
  const sections = Array.from(documentXml.matchAll(/<w:sectPr\b[\s\S]*?<\/w:sectPr>/gi));
  const sectionXml = sections.at(-1)?.[0] || documentXml;
  const readTwips = (name: string, fallback: number) => {
    const match = sectionXml.match(new RegExp(`w:${name}\\s*=\\s*["']([\\d.]+)["']`, 'i'));
    const value = match ? Number(match[1]) : NaN;
    return Number.isFinite(value) && value > 0 ? value : fallback;
  };

  const sizeMatch = sectionXml.match(/<w:pgSz\b([^>]*)\/?>(?:<\/w:pgSz>)?/i);
  const sizeAttrs = sizeMatch?.[1] || '';
  const readSizeAttr = (name: string, fallback: number) => {
    const match = sizeAttrs.match(new RegExp(`w:${name}\\s*=\\s*["']([\\d.]+)["']`, 'i'));
    const value = match ? Number(match[1]) : NaN;
    return Number.isFinite(value) && value > 0 ? value : fallback;
  };

  const widthTwips = readSizeAttr('w', 12240);
  const heightTwips = readSizeAttr('h', 15840);
  const explicitOrientation = sizeAttrs.match(/w:orient\s*=\s*["'](landscape|portrait)["']/i)?.[1]?.toLowerCase();
  const orientation: WordPageSettings['orientation'] = explicitOrientation === 'landscape' || widthTwips > heightTwips
    ? 'landscape'
    : 'portrait';

  const longEdge = Math.max(widthTwips, heightTwips);
  const shortEdge = Math.min(widthTwips, heightTwips);
  let size: WordPageSettings['size'] = 'Letter';
  if (Math.abs(shortEdge - 11906) < 140 && Math.abs(longEdge - 16838) < 180) size = 'A4';
  else if (Math.abs(shortEdge - 12240) < 140 && Math.abs(longEdge - 20160) < 220) size = 'Legal';

  const marginMatch = sectionXml.match(/<w:pgMar\b([^>]*)\/?>(?:<\/w:pgMar>)?/i);
  const marginAttrs = marginMatch?.[1] || '';
  const readMargin = (name: string, fallback: number) => {
    const match = marginAttrs.match(new RegExp(`w:${name}\\s*=\\s*["']([\\d.]+)["']`, 'i'));
    const value = match ? Number(match[1]) / 1440 : fallback;
    return Number.isFinite(value) && value >= 0 ? Math.min(3, Math.max(0, value)) : fallback;
  };

  return {
    size,
    orientation,
    margins: {
      top: readMargin('top', 1),
      bottom: readMargin('bottom', 1),
      left: readMargin('left', 1),
      right: readMargin('right', 1)
    }
  };
}

function stylePx(style: CSSStyleDeclaration, prop: keyof CSSStyleDeclaration, fallback = 0): number {
  const v = parseFloat(String(style[prop] ?? ''));
  return Number.isNaN(v) ? fallback : v;
}

function cssLengthToTwips(value: string | undefined, fallback = 0): number {
  if (!value) return fallback;
  const match = value.trim().match(/^(-?[\d.]+)\s*(pt|px|in|cm|mm)?$/i);
  if (!match) return fallback;
  const amount = Number(match[1]);
  const unit = (match[2] || 'pt').toLowerCase();
  const factor = unit === 'pt' ? 20 : unit === 'px' ? 15 : unit === 'in' ? 1440 : unit === 'cm' ? 1440 / 2.54 : 1440 / 25.4;
  return Math.round(amount * factor);
}

function paragraphSpacingFromStyle(style: CSSStyleDeclaration, fallback: { before: number; after: number }): { before: number; after: number; line?: number; lineRule?: typeof LineRuleType.AT_LEAST } {
  const before = cssLengthToTwips(style.marginTop, fallback.before);
  const after = cssLengthToTwips(style.marginBottom, fallback.after);
  const lineValue = (style.lineHeight || '').trim();
  if (/pt$/i.test(lineValue)) return { before, after, line: cssLengthToTwips(lineValue), lineRule: LineRuleType.AT_LEAST };
  const ratio = Number(lineValue);
  const line = Number.isFinite(ratio) && ratio > 0 ? Math.round(ratio * 240) : undefined;
  return { before, after, ...(line ? { line } : {}) };
}

function htmlColorToDocxHex(color: string): string | undefined {
  if (!color) return undefined;
  const rgb = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) {
    return [rgb[1], rgb[2], rgb[3]].map(v => parseInt(v, 10).toString(16).padStart(2, '0')).join('');
  }
  const hex = color.replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(hex)) return hex;
  if (/^[0-9a-fA-F]{3}$/.test(hex)) return hex.split('').map(c => c + c).join('');
  return undefined;
}

function firstFontFamily(familyCss: string | undefined | null): string | undefined {
  if (!familyCss) return undefined;
  const first = familyCss.split(',')[0] || '';
  const name = first.replace(/^['"]|['"]$/g, '').trim();
  return name || undefined;
}

/**
 * Converts one exact-layout page container (from the PDF converter) into
 * absolutely positioned docx paragraphs / images so the exported DOCX matches
 * the PDF geometry 1:1.
 *
 * - Extracted vector shapes (data-office-shape) become absolute frame
 *   paragraphs with exact width/height: fills use paragraph shading,
 *   strokes use paragraph borders sized to the original line width.
 * - Each line segment (data-office-seg) becomes ONE frame paragraph
 *   positioned at the segment's exact x/y; its inner runs (data-office-run)
 *   become individual TextRuns so Word aligns them on a shared baseline, and
 *   gap spacers (office-gap) become space runs preserving word spacing.
 */
function appendExactPageChildren(el: Element, children: (Paragraph | Table)[]): void {
  const pageWAttr = parseFloat(el.getAttribute('data-page-w') || '') || 0;
  // A page that was reproduced from a picture already shows its text in the
  // image. The text layer is still written into the document, but as hidden
  // text: the file keeps the words (they can be found and copied) while the
  // picture stays the only thing that is printed.
  const hasPagePicture = el.getAttribute('data-page-raster') === '1';

  Array.from(el.children).forEach((child) => {
    const tag = child.tagName.toLowerCase();

    if (tag === 'img') {
      const src = child.getAttribute('src') || '';
      if (!src) return;
      const style = (child as HTMLElement).style;
      const leftPx = stylePx(style, 'left');
      const topPx = stylePx(style, 'top');
      const widthPx = stylePx(style, 'width', 100);
      const heightPx = stylePx(style, 'height', 100);
      const isJpeg = /image\/jpe?g/i.test(src);
      children.push(
        new Paragraph({
          children: [
            new ImageRun({
              type: isJpeg ? 'jpg' : 'png',
              data: src,
              transformation: {
                width: Math.round(widthPx),
                height: Math.round(heightPx)
              },
              floating: {
                horizontalPosition: {
                  relative: HorizontalPositionRelativeFrom.PAGE,
                  offset: Math.round(leftPx * EMU_PER_PX)
                },
                verticalPosition: {
                  relative: VerticalPositionRelativeFrom.PAGE,
                  offset: Math.round(topPx * EMU_PER_PX)
                },
                wrap: { type: TextWrappingType.NONE },
                behindDocument: false,
                allowOverlap: true
              }
            })
          ]
        })
      );
      return;
    }

    // Extracted vector shape -> absolute frame with exact size.
    // Fill shapes use paragraph shading; stroke shapes use paragraph borders.
    if (child.getAttribute('data-office-shape') === '1') {
      const style = (child as HTMLElement).style;
      const leftPx = stylePx(style, 'left');
      const topPx = stylePx(style, 'top');
      const widthPx = stylePx(style, 'width', 1);
      const heightPx = stylePx(style, 'height', 1);
      const frameW = Math.max(1, Math.round(widthPx * TWIPS_PER_PX));
      const frameH = Math.max(1, Math.round(heightPx * TWIPS_PER_PX));
      const frame = {
        type: 'absolute' as const,
        position: {
          x: Math.round(leftPx * TWIPS_PER_PX),
          y: Math.round(topPx * TWIPS_PER_PX)
        },
        width: frameW,
        height: frameH,
        anchor: {
          horizontal: FrameAnchorType.PAGE,
          vertical: FrameAnchorType.PAGE
        },
        wrap: FrameWrap.NONE,
        rule: HeightRule.EXACT,
        anchorLock: true
      };
      // Exact line box = full frame height so shading/borders cover the shape
      const spacing = { before: 0, after: 0, line: frameH, lineRule: LineRuleType.EXACT };

      const kind = child.getAttribute('data-shape-kind') || 'fill';
      if (kind === 'fill') {
        const raw = String((style as CSSStyleDeclaration).backgroundColor || style.background || '');
        const fillHex = htmlColorToDocxHex(raw);
        if (fillHex) {
          children.push(
            new Paragraph({
              frame,
              spacing,
              shading: { type: ShadingType.CLEAR, color: 'auto', fill: fillHex }
            })
          );
        }
        return;
      }

      // Stroke shape: border width/color parsed from the border shorthand
      // (fake DOM) or longhands (real DOM)
      const borderRaw = String(style.border || '');
      const bwMatch = borderRaw.match(/([\d.]+)px/);
      const bcMatch = borderRaw.match(/(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))/);
      let borderPx = bwMatch ? parseFloat(bwMatch[1]) : stylePx(style, 'borderTopWidth', 1);
      if (!Number.isFinite(borderPx) || borderPx <= 0) borderPx = 1;
      let borderColRaw = bcMatch ? bcMatch[1] : String(style.borderTopColor || '');
      const borderHex = htmlColorToDocxHex(borderColRaw) || '000000';
      // docx border size is in eighths of a point; px -> pt is * 0.75
      const borderSize = Math.max(2, Math.min(96, Math.round(borderPx * 0.75 * 8)));
      const edge = { style: BorderStyle.SINGLE, size: borderSize, color: borderHex };
      children.push(
        new Paragraph({
          frame,
          spacing,
          border: { top: edge, bottom: edge, left: edge, right: edge }
        })
      );
      return;
    }

    if (child.getAttribute('data-office-seg') === '1') {
      const style = (child as HTMLElement).style;
      const leftPx = stylePx(style, 'left');
      const topPx = stylePx(style, 'top');
      const segFontPx = stylePx(style, 'fontSize', 12);
      const segFamily = firstFontFamily(style.fontFamily);
      const segColorHex = htmlColorToDocxHex(style.color || '');

      let lastSizePx = segFontPx;
      let lastFont = segFamily;
      const runs: TextRun[] = [];

      Array.from(child.children).forEach((inner) => {
        const innerStyle = (inner as HTMLElement).style;
        const cls = (inner as HTMLElement).className || '';
        if (cls.indexOf('office-gap') !== -1) {
          const gapPx = stylePx(innerStyle, 'width');
          const perSpace = Math.max(0.5, lastSizePx * 0.278);
          const n = Math.min(16, Math.max(1, Math.round(gapPx / perSpace)));
          if (n > 0) {
            runs.push(
              new TextRun({
                text: ' '.repeat(n),
                size: Math.round(lastSizePx * 1.5),
                ...(lastFont ? { font: lastFont } : {}),
                ...(hasPagePicture ? { vanish: true } : {})
              })
            );
          }
          return;
        }
        const text = inner.textContent || '';
        if (!text) return;
        const sizePx = stylePx(innerStyle, 'fontSize', segFontPx);
        const family = firstFontFamily(innerStyle.fontFamily) || segFamily;
        const weight = innerStyle.fontWeight;
        const bold = weight === 'bold' || parseInt(weight, 10) >= 600;
        const italic = innerStyle.fontStyle === 'italic' || innerStyle.fontStyle === 'oblique';
        const colorHex = htmlColorToDocxHex(innerStyle.color || '') || segColorHex;
        runs.push(
          new TextRun({
            text,
            size: Math.round(sizePx * 1.5), // px -> half-points (px * 0.75pt * 2)
            ...(family ? { font: family } : {}),
            ...(bold ? { bold: true } : {}),
            ...(italic ? { italics: true } : {}),
            ...(colorHex ? { color: colorHex } : {}),
            ...(hasPagePicture ? { vanish: true } : {})
          })
        );
        lastSizePx = sizePx;
        if (family) lastFont = family;
      });

      if (runs.length === 0) {
        const text = child.textContent || '';
        if (!text.trim()) return;
        runs.push(
          new TextRun({
            text,
            size: Math.round(segFontPx * 1.5),
            ...(segFamily ? { font: segFamily } : {}),
            ...(segColorHex ? { color: segColorHex } : {})
          })
        );
      }

      // Frame spans to the page edge so substitute-font widths never wrap a
      // line that fit in the PDF (wrapping would stack lines out of position).
      const frameWidthPx =
        pageWAttr > 0
          ? Math.max(1, pageWAttr - leftPx)
          : Math.max(1, stylePx(style, 'width') + 40);

      children.push(
        new Paragraph({
          frame: {
            type: 'absolute',
            position: {
              x: Math.round(leftPx * TWIPS_PER_PX),
              y: Math.round(topPx * TWIPS_PER_PX)
            },
            width: Math.round(frameWidthPx * TWIPS_PER_PX),
            anchor: {
              horizontal: FrameAnchorType.PAGE,
              vertical: FrameAnchorType.PAGE
            },
            wrap: FrameWrap.NONE,
            rule: 'auto',
            anchorLock: true
          },
          spacing: { before: 0, after: 0 },
          children: runs
        })
      );
      return;
    }

    const text = child.textContent || '';
    if (!text.trim()) return;
    const legacyStyle = (child as HTMLElement).style;
    const legacyLeftPx = stylePx(legacyStyle, 'left');
    const legacyTopPx = stylePx(legacyStyle, 'top');
    const legacyFontSizePx = stylePx(legacyStyle, 'fontSize', 12);
    const legacyWidthPx = stylePx(legacyStyle, 'width');
    const weight = legacyStyle.fontWeight;
    const bold = weight === 'bold' || parseInt(weight, 10) >= 600;
    const italic = legacyStyle.fontStyle === 'italic' || legacyStyle.fontStyle === 'oblique';
    const colorHex = htmlColorToDocxHex(legacyStyle.color || '');
    const family = firstFontFamily(legacyStyle.fontFamily);

    children.push(
      new Paragraph({
        frame: {
          type: 'absolute',
          position: {
            x: Math.round(legacyLeftPx * TWIPS_PER_PX),
            y: Math.round(legacyTopPx * TWIPS_PER_PX)
          },
          ...(legacyWidthPx > 0 ? { width: Math.round(legacyWidthPx * TWIPS_PER_PX) } : {}),
          anchor: {
            horizontal: FrameAnchorType.PAGE,
            vertical: FrameAnchorType.PAGE
          },
          wrap: FrameWrap.NONE,
          rule: 'auto'
        },
        children: [
          new TextRun({
            text,
            size: Math.round(legacyFontSizePx * 1.5), // px -> half-points (px * 0.75pt * 2)
            bold,
            italics: italic,
            ...(family ? { font: family } : {}),
            ...(colorHex ? { color: colorHex } : {})
          })
        ]
      })
    );
  });
}

function parseImageData(src: string): { data: Uint8Array | string; type: 'png' | 'jpg' | 'gif' | 'bmp' } | null {
  if (!src) return null;
  const match = src.match(/^data:image\/([a-zA-Z+]+);base64,(.+)$/);
  if (match) {
    const rawType = match[1].toLowerCase();
    const type = rawType.includes('png') ? 'png' : 'jpg';
    try {
      const binaryString = atob(match[2]);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      return { data: bytes, type };
    } catch {
      return { data: src, type };
    }
  }
  const isJpeg = /image\/jpe?g/i.test(src) || /\.jpe?g(\?.*)?$/i.test(src);
  return { data: src, type: isJpeg ? 'jpg' : 'png' };
}

function getElementAlignment(el: HTMLElement, parentAlign?: (typeof AlignmentType)[keyof typeof AlignmentType]): (typeof AlignmentType)[keyof typeof AlignmentType] {
  const raw = (el.style?.textAlign || el.getAttribute('align') || '').toLowerCase().trim();
  if (raw === 'center') return AlignmentType.CENTER;
  if (raw === 'right') return AlignmentType.RIGHT;
  if (raw === 'justify') return AlignmentType.JUSTIFIED;
  if (raw === 'left' || raw === 'start') return AlignmentType.LEFT;
  return parentAlign || AlignmentType.LEFT;
}

function parseBorderEdge(borderStr: string): { style: (typeof BorderStyle)[keyof typeof BorderStyle]; size: number; color: string } | undefined {
  if (!borderStr || borderStr === 'none' || borderStr === '0') return undefined;
  const wMatch = borderStr.match(/([\d.]+)px/);
  const px = wMatch ? parseFloat(wMatch[1]) : 1;
  const cMatch = borderStr.match(/(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))/);
  const hex = cMatch ? htmlColorToDocxHex(cMatch[1]) : 'CBD5E1';
  // docx border size is in eighths of a point (1px ~ 0.75pt, 0.75 * 8 = 6 eighths)
  const eighths = Math.max(4, Math.min(96, Math.round(px * 6)));
  return {
    style: BorderStyle.SINGLE,
    size: eighths,
    color: hex || 'CBD5E1'
  };
}

function extractElementBorders(el: HTMLElement) {
  const style = el.style;
  if (!style) return undefined;
  const borderAll = style.border;
  const borderLeft = style.borderLeft;
  const borderTop = style.borderTop;
  const borderRight = style.borderRight;
  const borderBottom = style.borderBottom;

  if (borderLeft && borderLeft !== 'none' && (!borderAll || borderLeft !== borderAll)) {
    const leftEdge = parseBorderEdge(borderLeft);
    if (leftEdge) {
      return { left: leftEdge };
    }
  }

  if (borderAll && borderAll !== 'none') {
    const edge = parseBorderEdge(borderAll);
    if (edge) {
      return { top: edge, bottom: edge, left: edge, right: edge };
    }
  }

  const res: any = {};
  if (borderTop && borderTop !== 'none') res.top = parseBorderEdge(borderTop);
  if (borderBottom && borderBottom !== 'none') res.bottom = parseBorderEdge(borderBottom);
  if (borderLeft && borderLeft !== 'none') res.left = parseBorderEdge(borderLeft);
  if (borderRight && borderRight !== 'none') res.right = parseBorderEdge(borderRight);

  return Object.keys(res).length > 0 ? res : undefined;
}

function extractElementShading(el: HTMLElement) {
  const style = el.style;
  if (!style) return undefined;
  const bg = style.backgroundColor || style.background;
  if (!bg) return undefined;
  const hex = htmlColorToDocxHex(bg);
  if (hex && hex.toLowerCase() !== 'ffffff') {
    return { type: ShadingType.CLEAR, fill: hex };
  }
  return undefined;
}

interface InlineStyleContext {
  bold?: boolean;
  italics?: boolean;
  superScript?: boolean;
  subScript?: boolean;
  color?: string;
  size?: number; // in half-points (pt * 2)
  font?: string;
  underline?: boolean;
  strike?: boolean;
}

function parseInlineRuns(node: Node, ctx: InlineStyleContext = {}): TextRun[] {
  const runs: TextRun[] = [];

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent || '';
    if (text) {
      runs.push(
        new TextRun({
          text,
          bold: ctx.bold,
          italics: ctx.italics,
          superScript: ctx.superScript,
          subScript: ctx.subScript,
          color: ctx.color,
          size: ctx.size,
          font: ctx.font,
          underline: ctx.underline ? { type: UnderlineType.SINGLE } : undefined,
          strike: ctx.strike
        })
      );
    }
    return runs;
  }

  if (node.nodeType === Node.ELEMENT_NODE) {
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'br') {
      runs.push(new TextRun({ break: 1 }));
      return runs;
    }

    // Pictures inside table cells and text lines travel with their runs.
    if (tag === 'img') {
      const picture = imageRun(el as HTMLImageElement);
      if (picture) runs.push(picture as unknown as TextRun);
      return runs;
    }

    const field = el.getAttribute('data-page-field');
    if (field) {
      runs.push(new TextRun({ children: [field === 'NUMPAGES' ? PageNumber.TOTAL_PAGES : PageNumber.CURRENT], bold: ctx.bold, italics: ctx.italics, color: ctx.color, size: ctx.size, font: ctx.font }));
      return runs;
    }

    const nextCtx: InlineStyleContext = { ...ctx };

    if (tag === 'strong' || tag === 'b') nextCtx.bold = true;
    if (tag === 'em' || tag === 'i') nextCtx.italics = true;
    if (tag === 'sup') {
      nextCtx.superScript = true;
      nextCtx.subScript = false;
    }
    if (tag === 'sub') {
      nextCtx.subScript = true;
      nextCtx.superScript = false;
    }
    if (tag === 'u') nextCtx.underline = true;
    if (tag === 's' || tag === 'strike' || tag === 'del') nextCtx.strike = true;

    const style = el.style;
    if (style) {
      if (style.fontWeight === 'bold' || parseInt(style.fontWeight || '0', 10) >= 600) {
        nextCtx.bold = true;
      }
      if (style.fontStyle === 'italic' || style.fontStyle === 'oblique') {
        nextCtx.italics = true;
      }
      if (style.textDecoration && style.textDecoration.includes('underline')) {
        nextCtx.underline = true;
      }
      if (style.textDecoration && style.textDecoration.includes('line-through')) {
        nextCtx.strike = true;
      }
      const colorHex = htmlColorToDocxHex(style.color);
      if (colorHex) {
        nextCtx.color = colorHex;
      }
      const font = firstFontFamily(style.fontFamily);
      if (font) {
        nextCtx.font = font;
      }
      if (style.verticalAlign === 'super') {
        nextCtx.superScript = true;
        nextCtx.subScript = false;
      } else if (style.verticalAlign === 'sub') {
        nextCtx.subScript = true;
        nextCtx.superScript = false;
      }
      if (style.fontSize) {
        const ptMatch = style.fontSize.match(/([\d.]+)pt/i);
        if (ptMatch) {
          nextCtx.size = Math.round(parseFloat(ptMatch[1]) * 2);
        } else {
          const pxMatch = style.fontSize.match(/([\d.]+)px/i);
          if (pxMatch) {
            nextCtx.size = Math.round(parseFloat(pxMatch[1]) * 0.75 * 2);
          }
        }
      }
    }

    for (const child of Array.from(el.childNodes)) {
      runs.push(...parseInlineRuns(child, nextCtx));
    }
  }

  return runs;
}

function serializeHtmlTableToDocx(tableEl: HTMLElement): Table {
  const rows: TableRow[] = [];
  const trs = Array.from(tableEl.querySelectorAll('tr'));

  trs.forEach((tr, rIdx) => {
    const cells: TableCell[] = [];
    const thtds = Array.from(tr.querySelectorAll('th, td')) as HTMLElement[];
    const trBgHex = htmlColorToDocxHex((tr as HTMLElement).style.backgroundColor || (tr as HTMLElement).style.background);

    thtds.forEach((cellEl) => {
      const isHeader = cellEl.tagName.toLowerCase() === 'th' || rIdx === 0;
      const cellBgHex = htmlColorToDocxHex(cellEl.style.backgroundColor || cellEl.style.background) || trBgHex || (isHeader ? 'F1F5F9' : undefined);

      const align = getElementAlignment(cellEl, isHeader ? AlignmentType.LEFT : undefined);
      const isCellBold = isHeader || cellEl.style.fontWeight === '600' || cellEl.style.fontWeight === 'bold' || (tr as HTMLElement).style.fontWeight === '600';
      const cellColorHex = htmlColorToDocxHex(cellEl.style.color) || htmlColorToDocxHex((tr as HTMLElement).style.color);

      const runs = parseInlineRuns(cellEl, {
        bold: isCellBold,
        color: cellColorHex || (isHeader && cellBgHex && !cellBgHex.startsWith('f') ? 'FFFFFF' : undefined),
        size: 19 // 9.5pt default for table cells
      });

      const cellParagraph = new Paragraph({
        alignment: align,
        children: runs.length > 0 ? runs : [new TextRun({ text: cellEl.textContent || '', bold: isCellBold })],
        spacing: { before: 80, after: 80 }
      });

      cells.push(
        new TableCell({
          children: [cellParagraph],
          shading: cellBgHex ? { fill: cellBgHex } : undefined,
          borders: {
            top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
            left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
            right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' }
          }
        })
      );
    });

    if (cells.length > 0) {
      rows.push(
        new TableRow({
          children: cells,
          cantSplit: true,
          tableHeader: rIdx === 0
        })
      );
    }
  });

  return new Table({
    rows,
    width: { size: 100, type: WidthType.PERCENTAGE }
  });
}

/** The picture of an `img` element as a run, usable wherever text can be. */
function imageRun(imgEl: HTMLImageElement): ImageRun | undefined {
  const parsed = parseImageData(imgEl.getAttribute('src') || '');
  if (!parsed) return undefined;
  // Fits standard US Letter / A4 printable width (468 pt) without overflowing page margins
  const width = stylePx(imgEl.style, 'width', parseFloat(imgEl.getAttribute('width') || '') || 0) || 450;
  const height = stylePx(imgEl.style, 'height', parseFloat(imgEl.getAttribute('height') || '') || 0) || 245;
  return new ImageRun({
    type: parsed.type,
    data: parsed.data as any,
    transformation: {
      width: Math.max(1, Math.min(2000, width)),
      height: Math.max(1, Math.min(2000, height))
    }
  });
}

function serializeImageElement(imgEl: HTMLImageElement, captionText?: string): Paragraph[] {
  const src = imgEl.getAttribute('src') || '';
  if (!src) return [];
  const parsed = parseImageData(src);
  if (!parsed) return [];

  const result: Paragraph[] = [];
  try {
    const imgRun = imageRun(imgEl)!;

    result.push(
      new Paragraph({
        children: [imgRun],
        alignment: AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 160, after: 60 }
      })
    );

    if (captionText && captionText.trim()) {
      result.push(
        new Paragraph({
          children: [
            new TextRun({
              text: captionText.trim(),
              italics: true,
              size: 19, // 9.5pt
              color: '475569'
            })
          ],
          alignment: AlignmentType.CENTER,
          spacing: { after: 160 }
        })
      );
    }
  } catch (err) {
    console.warn('Failed to serialize ImageRun:', err);
  }
  return result;
}

interface BlockContext {
  alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
  shading?: { type: (typeof ShadingType)[keyof typeof ShadingType]; fill: string };
  borders?: any;
  fontColor?: string;
  fontSizePt?: number;
  fontFamily?: string;
  listLevel?: number;
}

function convertElementToDocxBlocks(el: HTMLElement, parentContext: BlockContext = {}): (Paragraph | Table)[] {
  const tagName = el.tagName.toLowerCase();
  const children: (Paragraph | Table)[] = [];

  // Exact-layout PDF pages
  if (el.getAttribute('data-office-exact') === '1' || el.classList.contains('office-pdf-exact')) {
    appendExactPageChildren(el, children);
    return children;
  }

  // Explicit user-inserted page break
  if (el.getAttribute('data-explicit-break') === '1' || el.classList.contains('office-explicit-page-break')) {
    return [new Paragraph({ children: [new PageBreak()] })];
  }
  // Ignore synthetic auto page-breaks from web canvas rendering so Word paginates naturally
  if (el.classList.contains('office-page-break') || (el.getAttribute('style') || '').includes('page-break')) {
    return [];
  }

  // Direct Table
  if (tagName === 'table') {
    return [serializeHtmlTableToDocx(el)];
  }

  // Direct Image
  if (tagName === 'img') {
    return serializeImageElement(el as HTMLImageElement);
  }

  // Preserve imported list semantics and nested levels on DOCX export.
  if (tagName === 'ul' || tagName === 'ol') {
    const blocks: (Paragraph | Table)[] = [];
    const listId = el.getAttribute('data-docx-num') || `list_${Math.random().toString(36).slice(2)}`;
    const ref = `imported_${listId.replace(/[^a-zA-Z0-9_-]/g, '_')}_${tagName}`;
    const listLevel = Math.min(8, parentContext.listLevel || 0);
    const numFormat = tagName === 'ul' ? LevelFormat.BULLET : (
      (el.style.listStyleType === 'lower-alpha' ? LevelFormat.LOWER_LETTER :
        el.style.listStyleType === 'upper-alpha' ? LevelFormat.UPPER_LETTER :
          el.style.listStyleType === 'lower-roman' ? LevelFormat.LOWER_ROMAN :
            el.style.listStyleType === 'upper-roman' ? LevelFormat.UPPER_ROMAN : LevelFormat.DECIMAL)
    );
    const listItems = Array.from(el.children).filter(child => child.tagName.toLowerCase() === 'li') as HTMLElement[];
    const markerTemplate = listItems[0]?.getAttribute('data-docx-marker') || '';
    const numberText = tagName === 'ul'
      ? (markerTemplate && !markerTemplate.includes('%') ? markerTemplate : el.style.listStyleType === 'circle' ? '○' : el.style.listStyleType === 'square' ? '▪' : '•')
      : (markerTemplate.includes('%') ? markerTemplate : `%${listLevel + 1}.`);
    const levels = Array.from({ length: 9 }, (_, idx) => ({
      level: idx,
      format: numFormat,
      text: idx === listLevel ? numberText : `%${idx + 1}.`,
      alignment: AlignmentType.START,
      style: { paragraph: { indent: { left: 720 * (idx + 1), hanging: 360 } } }
    }));
    listItems.forEach(li => {
      const liContent = li.cloneNode(true) as HTMLElement;
      Array.from(liContent.querySelectorAll('ul,ol')).forEach(nested => nested.remove());
      const runs = parseInlineRuns(liContent, {});
      const text = liContent.textContent || '';
      const children = runs.length ? runs : [new TextRun({ text })];
      blocks.push(new Paragraph({
        children,
        numbering: { reference: { reference: ref, levels }, level: listLevel }
      }));
      Array.from(li.children).filter(child => ['ul', 'ol'].includes(child.tagName.toLowerCase())).forEach(nested => {
        blocks.push(...convertElementToDocxBlocks(nested as HTMLElement, { ...parentContext, listLevel: listLevel + 1 }));
      });
    });
    return blocks;
  }

  // Headings h1 - h6 (always keepNext and keepLines to prevent orphan headings alone at page bottom)
  if (/^h[1-6]$/.test(tagName)) {
    const levelNum = parseInt(tagName.charAt(1), 10);
    const headingMap: Record<number, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
      1: HeadingLevel.HEADING_1,
      2: HeadingLevel.HEADING_2,
      3: HeadingLevel.HEADING_3,
      4: HeadingLevel.HEADING_4,
      5: HeadingLevel.HEADING_5,
      6: HeadingLevel.HEADING_6
    };
    const defaultSizes: Record<number, number> = { 1: 40, 2: 28, 3: 24, 4: 22, 5: 20, 6: 18 };
    const defaultSpacings: Record<number, { before: number; after: number }> = {
      1: { before: 240, after: 120 },
      2: { before: 200, after: 100 },
      3: { before: 160, after: 80 },
      4: { before: 140, after: 60 },
      5: { before: 120, after: 60 },
      6: { before: 100, after: 40 }
    };

    const align = getElementAlignment(el, parentContext.alignment);
    const styleColor = htmlColorToDocxHex(el.style?.color);
    const runs = parseInlineRuns(el, {
      bold: true,
      size: defaultSizes[levelNum],
      color: styleColor || (levelNum <= 2 ? '0F6CBD' : undefined)
    });

    return [
      new Paragraph({
        heading: headingMap[levelNum] || HeadingLevel.HEADING_1,
        alignment: align,
        keepNext: true,
        keepLines: true,
        // A heading that sits on a coloured band keeps that band as its
        // shading, so light text stays readable in the exported document.
        shading: parentContext.shading,
        spacing: paragraphSpacingFromStyle(el.style, defaultSpacings[levelNum] || { before: 200, after: 100 }),
        children: runs.length > 0 ? runs : [new TextRun({ text: el.textContent || '' })]
      })
    ];
  }

  // Check if container element contains images or tables wrapped inside
  const innerImg = el.querySelector('img');
  const innerTable = el.querySelector('table');

  // A text line keeps its own words and every picture through its runs.
  if (innerImg && !innerTable && el.children.length <= 3 && !/^(p|h[1-6])$/.test(tagName) && el.querySelectorAll('img').length === 1) {
    // Wrapper div for image + caption
    const captionEl = el.querySelector('p, span, figcaption');
    const captionText = captionEl && captionEl !== innerImg ? captionEl.textContent || '' : '';
    return serializeImageElement(innerImg as HTMLImageElement, captionText);
  }

  if (innerTable && el.children.length <= 3) {
    // Wrapper div for table + caption
    const tableResult = serializeHtmlTableToDocx(innerTable);
    const results: (Paragraph | Table)[] = [tableResult];
    const captionEl = el.querySelector('p, span, figcaption');
    if (captionEl && captionEl !== innerTable) {
      const captionRuns = parseInlineRuns(captionEl, { italics: true, size: 18, color: '64748B' });
      results.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: captionRuns.length > 0 ? captionRuns : [new TextRun({ text: captionEl.textContent || '' })],
          spacing: { before: 60, after: 180 }
        })
      );
    }
    return results;
  }

  // Paragraph <p>
  if (tagName === 'p') {
    const align = getElementAlignment(el, parentContext.alignment);
    const shading = extractElementShading(el) || parentContext.shading;
    const borders = extractElementBorders(el) || parentContext.borders;

    const baseCtx: InlineStyleContext = {};
    if (el.style) {
      const col = htmlColorToDocxHex(el.style.color);
      if (col) baseCtx.color = col;
      if (el.style.fontWeight === 'bold' || parseInt(el.style.fontWeight || '0', 10) >= 600) {
        baseCtx.bold = true;
      }
      if (el.style.fontStyle === 'italic') baseCtx.italics = true;
      if (el.style.fontSize) {
        const ptMatch = el.style.fontSize.match(/([\d.]+)pt/i);
        if (ptMatch) baseCtx.size = Math.round(parseFloat(ptMatch[1]) * 2);
      }
    }

    const runs = parseInlineRuns(el, baseCtx);
    const pText = el.textContent || '';
    if (!pText.trim() && runs.length === 0) {
      return [];
    }

    return [
      new Paragraph({
        alignment: align,
        shading,
        border: borders,
        spacing: paragraphSpacingFromStyle(el.style, { before: 0, after: 120 }),
        indent: {
          ...(cssLengthToTwips(el.style.marginLeft) ? { left: cssLengthToTwips(el.style.marginLeft) } : {}),
          ...(cssLengthToTwips(el.style.textIndent) ? { firstLine: cssLengthToTwips(el.style.textIndent) } : {})
        },
        children: runs.length > 0 ? runs : [new TextRun({ text: pText })]
      })
    ];
  }

  // Container elements: <div>, <blockquote>, <section>, <article>
  const selfShading = extractElementShading(el);
  const selfBorders = extractElementBorders(el);
  const selfAlign = getElementAlignment(el, parentContext.alignment);

  const nextContext: BlockContext = {
    alignment: selfAlign,
    shading: selfShading || parentContext.shading,
    borders: selfBorders || parentContext.borders
  };

  // Check if this container has block-level children (p, h1-h6, div, table, ul, ol, img)
  const blockChildren = Array.from(el.children).filter(child =>
    /^(p|h[1-6]|div|table|ul|ol|img|blockquote|section)$/i.test(child.tagName)
  );

  if (blockChildren.length > 0) {
    const collected: (Paragraph | Table)[] = [];
    Array.from(el.children).forEach(child => {
      collected.push(...convertElementToDocxBlocks(child as HTMLElement, nextContext));
    });
    return collected;
  }

  // Otherwise, it's a styled container containing inline text/nodes (e.g. math equation box or callout text)
  const runs = parseInlineRuns(el, {});
  const directText = el.textContent || '';
  if (!directText.trim() && runs.length === 0) {
    return [];
  }

  return [
    new Paragraph({
      alignment: selfAlign,
      shading: nextContext.shading,
      border: nextContext.borders,
      spacing: { before: 100, after: 120 },
      children: runs.length > 0 ? runs : [new TextRun({ text: directText })]
    })
  ];
}

const LIST_DECIMAL_REFERENCE = 'office-decimal-list';

/**
 * Rebuilds the header/footer the canvas shows into real Word header/footer
 * parts. Before this the export silently dropped both, so opening a saved file
 * in Word lost the header and footer that were still visible in our editor.
 */
function buildHeaderFooterParagraphs(
  hf: WordHeaderFooter | undefined,
  printableWidthTwips: number
): Paragraph[] {
  if (!hf) return [];
  const text = hf.text || '';
  if (!text && !hf.showPageNumber) return [];

  const pageNumberRuns = (): TextRun[] => hf.showPageNumber
    ? [new TextRun({ children: [PageNumber.CURRENT] })]
    : [];

  if (hf.align === 'split') {
    const parts = text.split('|');
    const left = (parts[0] || '').trim();
    const middle = (parts[1] || '').trim();
    const right = (parts[2] || '').trim();
    const children: TextRun[] = [];
    if (left) children.push(new TextRun({ text: left }));
    children.push(new TextRun({ children: [new Tab()] }));
    if (middle) children.push(new TextRun({ text: middle }));
    children.push(new TextRun({ children: [new Tab()] }));
    if (right) children.push(new TextRun({ text: right }));
    if (hf.showPageNumber) {
      if (right) children.push(new TextRun({ text: ' ' }));
      children.push(...pageNumberRuns());
    }
    return [
      new Paragraph({
        tabStops: [
          { type: TabStopType.CENTER, position: Math.round(printableWidthTwips / 2) },
          { type: TabStopType.RIGHT, position: Math.max(1, Math.round(printableWidthTwips) - 20) }
        ],
        children
      })
    ];
  }

  const children: TextRun[] = [];
  if (text) children.push(new TextRun({ text }));
  if (hf.showPageNumber) {
    if (text) children.push(new TextRun({ text: ' ' }));
    children.push(...pageNumberRuns());
  }
  if (children.length === 0) return [];
  const alignment = hf.align === 'center'
    ? AlignmentType.CENTER
    : hf.align === 'right'
      ? AlignmentType.RIGHT
      : AlignmentType.LEFT;
  return [new Paragraph({ alignment, children })];
}

export async function exportWordToDocx(doc: WordDocument): Promise<Blob> {
  const container = document.createElement('div');
  container.innerHTML = doc.content.html;

  const children: (Paragraph | Table)[] = [];
  let hasExactPages = false;
  let exactPageCount = 0;
  let pendingPageBreak = false;

  // Process all child elements into docx primitives
  Array.from(container.children).forEach((el) => {
    const isExplicitBreak = el.getAttribute('data-explicit-break') === '1' || el.classList.contains('office-explicit-page-break');
    if (el.getAttribute('data-office-exact') === '1' || el.classList.contains('office-pdf-exact')) {
      hasExactPages = true;
      if (exactPageCount > 0 && !pendingPageBreak) children.push(new Paragraph({ children: [new PageBreak()] }));
      exactPageCount++;
      appendExactPageChildren(el, children);
      pendingPageBreak = false;
      return;
    }
    const blocks = convertElementToDocxBlocks(el as HTMLElement);
    children.push(...blocks);
    pendingPageBreak = isExplicitBreak;
  });

  // Fallback if no child elements
  if (children.length === 0) {
    children.push(
      new Paragraph({
        text: doc.content.rawText || 'Empty Document'
      })
    );
  }

  const serializeHeaderFooter = (value: WordDocument['content']['header'], html = value?.html): Header | undefined => {
    if (!value?.enabled) return undefined;
    const content: (Paragraph | Table)[] = [];
    if (html && typeof document !== 'undefined') {
      const wrapper = document.createElement('div'); wrapper.innerHTML = html;
      Array.from(wrapper.children).forEach(node => content.push(...convertElementToDocxBlocks(node as HTMLElement)));
    }
    if (!content.length) content.push(new Paragraph({ children: [new TextRun(value.text || '')] }));
    return new Header({ children: content });
  };
  const serializeFooter = (value: WordDocument['content']['footer'], html = value?.html): Footer | undefined => {
    if (!value?.enabled) return undefined;
    const content: (Paragraph | Table)[] = [];
    if (html && typeof document !== 'undefined') {
      const wrapper = document.createElement('div'); wrapper.innerHTML = html;
      Array.from(wrapper.children).forEach(node => content.push(...convertElementToDocxBlocks(node as HTMLElement)));
    }
    if (!content.length) content.push(...buildHeaderFooterParagraphs(value, printableWidthTwips));
    else if (value.showPageNumber && !html?.includes('data-page-field')) {
      const last = content[content.length - 1];
      const field = new TextRun({ children: [PageNumber.CURRENT] });
      if (last instanceof Paragraph) last.addChildElement(field);
      else content.push(new Paragraph({ children: [field] }));
    }
    if (!content.length) content.push(new Paragraph({}));
    return new Footer({ children: content });
  };

  // Exact PDF pages are positioned relative to the page edge -> zero margins,
  // and the page box must match the PDF's physical size.
  const size = doc.content.settings.size;
  const orientation = doc.content.settings.orientation;
  const pageWidthTwips = size === 'A4' ? 11906 : 12240; // A4 width / Letter & Legal width
  const pageHeightTwips = size === 'A4' ? 16838 : size === 'Legal' ? 20160 : 15840;
  const swap = orientation === 'landscape';
  const finalWidth = swap ? pageHeightTwips : pageWidthTwips;
  const finalHeight = swap ? pageWidthTwips : pageHeightTwips;
  const marginTwips = hasExactPages
    ? { top: 0, bottom: 0, left: 0, right: 0 }
    : {
        top: Math.round(doc.content.settings.margins.top * 1440), // 1 inch = 1440 twips
        bottom: Math.round(doc.content.settings.margins.bottom * 1440),
        left: Math.round(doc.content.settings.margins.left * 1440),
        right: Math.round(doc.content.settings.margins.right * 1440)
      };
  const printableWidthTwips = Math.max(600, finalWidth - marginTwips.left - marginTwips.right);

  const docxDocument = new Document({
    numbering: {
      config: [
        {
          reference: LIST_DECIMAL_REFERENCE,
          levels: [
            { level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT },
            { level: 1, format: LevelFormat.LOWER_LETTER, text: '%2.', alignment: AlignmentType.LEFT },
            { level: 2, format: LevelFormat.LOWER_ROMAN, text: '%3.', alignment: AlignmentType.LEFT }
          ]
        }
      ]
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: finalWidth,
              height: finalHeight,
              orientation: orientation === 'landscape' ? 'landscape' : 'portrait'
            },
            margin: marginTwips
          }
        },
        headers: doc.content.header?.enabled ? {
          default: serializeHeaderFooter(doc.content.header)!,
          ...(doc.content.header.firstPageHtml ? { first: serializeHeaderFooter(doc.content.header, doc.content.header.firstPageHtml)! } : {}),
          ...(doc.content.header.evenPageHtml ? { even: serializeHeaderFooter(doc.content.header, doc.content.header.evenPageHtml)! } : {})
        } : undefined,
        footers: doc.content.footer?.enabled ? {
          default: serializeFooter(doc.content.footer)!,
          ...(doc.content.footer.firstPageHtml ? { first: serializeFooter(doc.content.footer, doc.content.footer.firstPageHtml)! } : {}),
          ...(doc.content.footer.evenPageHtml ? { even: serializeFooter(doc.content.footer, doc.content.footer.evenPageHtml)! } : {})
        } : undefined,
        children
      }
    ]
  });

  return await Packer.toBlob(docxDocument);
}

interface DocxRunStyle {
  font?: string;
  sizePt?: number;
  color?: string;
  bold?: boolean;
  italic?: boolean;
}

interface DocxStyleInfo extends DocxRunStyle {
  name: string;
  basedOn?: string;
}

const DOCX_DEFAULT_STYLE_KEY = '__docDefaults__';

function parseDocxThemeFonts(themeXml: string | undefined | null): { major?: string; minor?: string } {
  const read = (name: 'majorFont' | 'minorFont'): string | undefined => {
    const match = themeXml?.match(
      new RegExp(`<a:${name}\\b[\\s\\S]*?<a:latin\\b[^>]*typeface\\s*=\\s*"([^"]+)"`, 'i')
    );
    const typeface = match?.[1];
    return typeface && !typeface.startsWith('+') ? typeface : undefined;
  };
  return { major: read('majorFont'), minor: read('minorFont') };
}

/**
 * Resolves the theme colour aliases a document uses instead of literal RGB
 * (`w:themeColor="accent1"`, `text1`, `background1`, ...).
 */
function parseDocxThemeColors(themeXml: string | undefined | null): Record<string, string> {
  const colors: Record<string, string> = {};
  if (!themeXml) return colors;
  const scheme = themeXml.match(/<a:clrScheme\b[\s\S]*?<\/a:clrScheme>/i)?.[0] || '';
  const slotRegex = /<a:(dk1|lt1|dk2|lt2|accent[1-6]|hlink|folHlink)\b[^>]*>([\s\S]*?)<\/a:\1>/gi;
  let match: RegExpExecArray | null;
  while ((match = slotRegex.exec(scheme)) !== null) {
    const slot = match[2];
    const srgb = slot.match(/<a:srgbClr\b[^>]*val\s*=\s*"([0-9A-Fa-f]{6})"/i)?.[1];
    const sys = slot.match(/<a:sysClr\b[^>]*lastClr\s*=\s*"([0-9A-Fa-f]{6})"/i)?.[1];
    const value = srgb || sys;
    if (value) colors[match[1]] = `#${value.toUpperCase()}`;
  }
  const alias: Record<string, string> = {
    dark1: 'dk1', light1: 'lt1', dark2: 'dk2', light2: 'lt2',
    text1: 'dk1', background1: 'lt1', text2: 'dk2', background2: 'lt2',
    hyperlink: 'hlink', followedhyperlink: 'folHlink'
  };
  Object.entries(alias).forEach(([from, to]) => {
    if (colors[to]) colors[from] = colors[to];
  });
  return colors;
}

/**
 * Reads the run properties a `<w:rPr>` block (or a style definition) carries.
 *
 * Word rarely stores a literal typeface: a normal document says
 * `w:asciiTheme="minorHAnsi"` and the real family lives in the package's theme.
 * Resolving that alias keeps the source document's body font instead of falling
 * back to the editor default.
 */
function parseDocxRunProps(
  block: string,
  themeFonts?: { major?: string; minor?: string },
  themeColors?: Record<string, string>
): DocxRunStyle {
  const style: DocxRunStyle = {};
  const fontMatch = block.match(/<w:rFonts\b[^>]*w:ascii\s*=\s*"([^"]+)"/i)
    || block.match(/<w:rFonts\b[^>]*w:hAnsi\s*=\s*"([^"]+)"/i);
  if (fontMatch) {
    style.font = fontMatch[1];
  } else {
    const themeMatch = block.match(/<w:rFonts\b[^>]*w:(?:asciiTheme|hAnsiTheme)\s*=\s*"([^"]+)"/i);
    if (themeMatch) {
      const alias = themeMatch[1].toLowerCase();
      if (alias.startsWith('major')) style.font = themeFonts?.major;
      else if (alias.startsWith('minor')) style.font = themeFonts?.minor;
    }
  }
  const sizeMatch = block.match(/<w:sz\b[^>]*w:val\s*=\s*"(\d+)"/i);
  if (sizeMatch) style.sizePt = Number(sizeMatch[1]) / 2;
  const colorMatch = block.match(/<w:color\b[^>]*w:val\s*=\s*"([0-9A-Fa-f]{6})"/i);
  if (colorMatch) {
    style.color = `#${colorMatch[1]}`;
  } else {
    const themeColor = block.match(/<w:color\b[^>]*w:themeColor\s*=\s*"([^"]+)"/i)?.[1]?.toLowerCase();
    if (themeColor && themeColors?.[themeColor]) style.color = themeColors[themeColor];
  }
  const boldMatch = block.match(/<w:b\b([^>]*)>/i);
  if (boldMatch) style.bold = !/w:val\s*=\s*"(?:0|false|off)"/i.test(boldMatch[1]);
  const italicMatch = block.match(/<w:i\b([^>]*)>/i);
  if (italicMatch) style.italic = !/w:val\s*=\s*"(?:0|false|off)"/i.test(italicMatch[1]);
  return style;
}

/**
 * Reads the styles a document defines in word/styles.xml.
 *
 * Mammoth only reproduces structure (headings, lists, emphasis). The body font,
 * body size, and the colour/size of custom paragraph styles are dropped, so a
 * Word document authored in Georgia 11pt opened in the canvas with the editor's
 * default font. These values are read here and applied to the imported blocks.
 *
 * `basedOn` chains are resolved (a custom style may inherit from Normal, which
 * may inherit from the document defaults), and `w:docDefaults` is kept under a
 * sentinel key so unstyled paragraphs still get the source document's body text.
 */
function parseDocxStyles(
  stylesXml: string | undefined | null,
  themeFonts?: { major?: string; minor?: string },
  themeColors?: Record<string, string>
): Map<string, DocxStyleInfo> {
  const styles = new Map<string, DocxStyleInfo>();
  if (!stylesXml) return styles;

  const defaultProps = (() => {
    const defaultsBlock = stylesXml.match(/<w:docDefaults\b[\s\S]*?<\/w:docDefaults>/i)?.[0] || '';
    const rPrDefault = defaultsBlock.match(/<w:rPrDefault\b[^>]*>([\s\S]*?)<\/w:rPrDefault>/i)?.[1] || '';
    return parseDocxRunProps(rPrDefault, themeFonts, themeColors);
  })();
  styles.set(DOCX_DEFAULT_STYLE_KEY, { name: 'defaults', ...defaultProps });

  const blocks = stylesXml.match(/<w:style\b[\s\S]*?<\/w:style>/g) || [];
  const raw = new Map<string, DocxStyleInfo>();

  blocks.forEach(block => {
    const idMatch = block.match(/<w:style\b[^>]*w:styleId\s*=\s*"([^"]+)"/);
    if (!idMatch) return;
    const id = idMatch[1];
    const nameMatch = block.match(/<w:name\s+[^>]*w:val\s*=\s*"([^"]+)"/);
    const basedOnMatch = block.match(/<w:basedOn\s+[^>]*w:val\s*=\s*"([^"]+)"/);
    // Only the style's own <w:rPr>, not nested table/paragraph conditional blocks.
    const rPrMatch = block.match(/<w:rPr\b[^>]*>([\s\S]*?)<\/w:rPr>/i);
    raw.set(id, {
      name: nameMatch ? nameMatch[1].trim().toLowerCase() : id.toLowerCase(),
      basedOn: basedOnMatch ? basedOnMatch[1] : undefined,
      ...(rPrMatch ? parseDocxRunProps(rPrMatch[1], themeFonts, themeColors) : {})
    });
  });

  const resolve = (id: string, seen = new Set<string>()): DocxStyleInfo | undefined => {
    if (seen.has(id)) return undefined;
    seen.add(id);
    const own = raw.get(id);
    if (!own) return undefined;
    const parent = own.basedOn ? resolve(own.basedOn, seen) : styles.get(DOCX_DEFAULT_STYLE_KEY);
    const merged: DocxStyleInfo = { name: own.name };
    const source = [styles.get(DOCX_DEFAULT_STYLE_KEY), parent, own];
    source.forEach(entry => {
      if (!entry) return;
      if (entry.font !== undefined) merged.font = entry.font;
      if (entry.sizePt !== undefined) merged.sizePt = entry.sizePt;
      if (entry.color !== undefined) merged.color = entry.color;
      if (entry.bold !== undefined) merged.bold = entry.bold;
      if (entry.italic !== undefined) merged.italic = entry.italic;
    });
    return merged;
  };

  raw.forEach((_info, id) => {
    const resolved = resolve(id);
    if (resolved) styles.set(id, resolved);
  });

  return styles;
}

function xmlChildren(el: any, local: string): any[] {
  if (!el) return [];
  return Array.from(el.childNodes || []).filter((child: any) => child.nodeType === 1 && child.localName === local);
}

function xmlDesc(el: any, local: string): any[] {
  if (!el) return [];
  const descendants = el.getElementsByTagNameNS?.('*', local) || el.getElementsByTagName?.(`w:${local}`) || [];
  return Array.from(descendants).filter((child: any) => child.nodeType === 1);
}

function xmlVal(el: any): string | undefined {
  return el?.getAttributeNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main', 'val') || el?.getAttribute('w:val') || undefined;
}

function repairUnknownXmlEntities(xml: string): string {
  return xml.replace(/&([A-Za-z][A-Za-z0-9._:-]*);/g, (entity, name: string) =>
    ['amp', 'lt', 'gt', 'quot', 'apos'].includes(name) ? entity : `&amp;${name};`
  );
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function escapeAttribute(value: string): string {
  // Every attribute written here is double quoted, so apostrophes stay readable.
  return escapeHtml(value);
}

function ooxmlHtml(documentXml: string, stylesXml: string, relsXml: string, media: Map<string, string>, numberingXml = '', themeXml = ''): { html: string; rawText: string } {
  const parser = typeof DOMParser !== 'undefined' ? new DOMParser() : new XmlDOMParser();
  const xml = parser.parseFromString(repairUnknownXmlEntities(documentXml), 'application/xml');
  const styleDoc = parser.parseFromString(repairUnknownXmlEntities(stylesXml || '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>'), 'application/xml');
  const relDoc = parser.parseFromString(repairUnknownXmlEntities(relsXml || '<Relationships/>'), 'application/xml');
  const rels = new Map<string, string>();
  Array.from(relDoc.getElementsByTagName('*')).filter(e => e.localName === 'Relationship').forEach(e => rels.set(e.getAttribute('Id') || '', e.getAttribute('Target') || ''));
  const styleMap = new Map<string, any>();
  xmlDesc(styleDoc.documentElement, 'style').forEach(s => styleMap.set(s.getAttribute('w:styleId') || s.getAttribute('styleId') || '', s));
  const defaults = xmlDesc(styleDoc.documentElement, 'docDefaults')[0];
  const numberingDoc = parser.parseFromString(repairUnknownXmlEntities(numberingXml || '<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>'), 'application/xml');
  const numbering = new Map<string, { type: string; format: string; text: string; styleId?: string }>();
  const abstract = new Map<string, Map<string, { type: string; format: string; text: string }>>();
  xmlDesc(numberingDoc.documentElement, 'abstractNum').forEach(a => {
    const levels = new Map<string, { type: string; format: string; text: string }>();
    xmlChildren(a, 'lvl').forEach(l => {
      const level = xmlVal(xmlChildren(l, 'ilvl')[0]) || '0';
      levels.set(level, { type: xmlVal(xmlChildren(l, 'numFmt')[0]) || 'bullet', format: xmlVal(xmlChildren(l, 'numFmt')[0]) || 'bullet', text: xmlVal(xmlChildren(l, 'lvlText')[0]) || '•' });
    });
    abstract.set(a.getAttribute('w:abstractNumId') || a.getAttribute('abstractNumId') || '', levels);
  });
  const numAbstract = new Map<string, string>();
  xmlDesc(numberingDoc.documentElement, 'num').forEach(n => {
    const id = n.getAttribute('w:numId') || n.getAttribute('numId') || '';
    const aid = xmlVal(xmlChildren(n, 'abstractNumId')[0]) || '';
    numAbstract.set(id, aid);
    const styleId = xmlVal(xmlChildren(n, 'pStyle')[0]);
    const levels = new Map(abstract.get(aid) || []);
    xmlChildren(n, 'lvlOverride').forEach(o => { const il = o.getAttribute('w:ilvl') || '0'; const lvl = xmlChildren(o, 'lvl')[0]; if (lvl) levels.set(il, { type: xmlVal(xmlChildren(lvl, 'numFmt')[0]) || 'bullet', format: xmlVal(xmlChildren(lvl, 'numFmt')[0]) || 'bullet', text: xmlVal(xmlChildren(lvl, 'lvlText')[0]) || '•' }); });
    levels.forEach((v, il) => numbering.set(`${id}:${il}`, { ...v, styleId }));
  });
  const styleNumbering = new Map<string, { type: string; format: string; text: string; numId?: string }>();
  xmlDesc(numberingDoc.documentElement, 'abstractNum').forEach(a => {
    const sid = xmlVal(xmlChildren(a, 'numStyleLink')[0]); if (!sid) return;
    const abstractId = a.getAttribute('w:abstractNumId') || a.getAttribute('abstractNumId') || '';
    const linkedStyle = styleMap.get(sid);
    const styleNumPr = linkedStyle && xmlChildren(xmlChildren(linkedStyle, 'pPr')[0], 'numPr')[0];
    const styleNumId = styleNumPr && xmlVal(xmlChildren(styleNumPr, 'numId')[0]);
    const linkedNum = styleNumId || Array.from(numAbstract.entries()).find(([, value]) => value === abstractId)?.[0];
    const linkedAbstractId = styleNumId ? numAbstract.get(styleNumId) || abstractId : abstractId;
    const levels = abstract.get(linkedAbstractId) || abstract.get(abstractId);
    const lvl = xmlChildren(a, 'lvl')[0];
    const fallbackFormat = xmlVal(xmlChildren(lvl, 'numFmt')[0]) || 'bullet';
    const styleLevel = levels?.get('0') || (lvl ? { type: fallbackFormat, format: fallbackFormat, text: xmlVal(xmlChildren(lvl, 'lvlText')[0]) || '•' } : undefined);
    if (linkedNum) levels?.forEach((v, il) => numbering.set(`${linkedNum}:${il}`, { ...v, styleId: sid }));
    if (styleLevel) styleNumbering.set(sid, { ...styleLevel, numId: linkedNum });
  });
  const styleChain = (styleId: string | undefined): any[] => {
    const chain: any[] = []; const seen = new Set<string>(); let current = styleId;
    while (current && !seen.has(current)) {
      seen.add(current); const style = styleMap.get(current); if (!style) break;
      chain.unshift(style); current = xmlVal(xmlChildren(style, 'basedOn')[0]);
    }
    return chain;
  };
  const styleProp = (rPrs: any[], names: string[]): any => {
    for (let i = rPrs.length - 1; i >= 0; i--) for (const name of names) {
      const prop = xmlChildren(rPrs[i], name)[0]; if (prop) return prop;
    }
    return undefined;
  };
  // OOXML on/off properties may be present only to switch a style off.
  const isOn = (el: any): boolean => Boolean(el) && !['0', 'false', 'off', 'none'].includes(xmlVal(el) || '');
  const cssFromRPr = (rPrs: any[]): string[] => {
    const props: string[] = [];
    const fonts = styleProp(rPrs, ['rFonts']);
    const font = fonts?.getAttribute('w:ascii') || fonts?.getAttribute('w:hAnsi') || fonts?.getAttribute('w:eastAsia') || (fonts?.getAttribute('w:asciiTheme')?.includes('major') ? themeFonts.major : fonts?.getAttribute('w:asciiTheme') ? themeFonts.minor : '');
    if (font) props.push(`font-family:'${font.replace(/[\u0000-\u001f<>'";\\]/g, '')}'`);
    const size = xmlVal(styleProp(rPrs, ['sz'])); if (size) props.push(`font-size:${Number(size) / 2}pt`);
    const color = xmlVal(styleProp(rPrs, ['color'])); if (color && color !== 'auto' && /^[\da-f]{6}$/i.test(color)) props.push(`color:#${color}`);
    const bold = styleProp(rPrs, ['b']); if (bold) props.push(`font-weight:${isOn(bold) ? 'bold' : 'normal'}`);
    const italic = styleProp(rPrs, ['i']); if (italic) props.push(`font-style:${isOn(italic) ? 'italic' : 'normal'}`);
    if (isOn(styleProp(rPrs, ['u']))) props.push('text-decoration:underline');
    const verticalAlign = xmlVal(styleProp(rPrs, ['vertAlign']));
    if (verticalAlign === 'superscript') props.push('vertical-align:super');
    if (verticalAlign === 'subscript') props.push('vertical-align:sub');
    return props;
  };
  let themeFonts: Record<string, string> = {};
  if (themeXml) { const t = parser.parseFromString(repairUnknownXmlEntities(themeXml), 'application/xml'); const scheme = xmlDesc(t.documentElement, 'fontScheme')[0]; if (scheme) { const major = xmlChildren(scheme, 'majorFont')[0]; const minor = xmlChildren(scheme, 'minorFont')[0]; themeFonts = { major: xmlChildren(major, 'latin')[0]?.getAttribute('typeface') || '', minor: xmlChildren(minor, 'latin')[0]?.getAttribute('typeface') || '' }; } }
  const rawParts: string[] = [];
  const renderRun = (run: any, paragraphRPr: any[] = []): string => {
    const rp = xmlChildren(run, 'rPr')[0];
    const charStyleId = xmlVal(xmlChildren(rp, 'rStyle')[0]);
    const charRPr = styleChain(charStyleId).map(s => xmlChildren(s, 'rPr')[0]).filter(Boolean);
    const props = cssFromRPr([...paragraphRPr, ...charRPr, ...(rp ? [rp] : [])]);
    const hi = rp && xmlChildren(rp, 'highlight')[0];
    if (xmlVal(hi) && /^[a-z]{3,20}$/i.test(xmlVal(hi)!)) props.push(`background-color:${xmlVal(hi)}`);
    let text = '';
    Array.from(run.children || run.childNodes || []).filter((node: any) => node.nodeType === 1).forEach((node: any) => {
      // pdf2docx nests hyperlinks inside a run; their text would otherwise be lost.
      if (node.localName === 'hyperlink') text += xmlChildren(node, 'r').map((linked: any) => renderRun(linked, paragraphRPr)).join('');
      else if (node.localName === 't' || node.localName === 'delText') text += escapeHtml(node.textContent || '');
      else if (node.localName === 'tab') text += '<span class="docx-tab" style="white-space:pre">&#9;</span>';
      else if (node.localName === 'br' || node.localName === 'cr') text += node.getAttribute('w:type') === 'page' ? '<span class="office-explicit-page-break" data-explicit-break="1"></span>' : '<br>';
      else if (node.localName === 'drawing' || node.localName === 'pict') {
        const blip = xmlDesc(node, 'blip')[0];
        const rid = blip?.getAttribute('r:embed') || blip?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed');
        const target = rid && rels.get(rid);
        const path: string = target ? (target.startsWith('/') ? target.slice(1) : `word/${target}`).replace('word/word/', 'word/') : '';
        const src = path && media.get(path);
        if (src) {
          const extent = xmlDesc(node, 'extent')[0];
          let w = Number(extent?.getAttribute('cx') || 0) / 9525;
          let h = Number(extent?.getAttribute('cy') || 0) / 9525;
          const anchor = xmlDesc(node, 'anchor')[0];
          // Keep images inside a standard printable page body. Preserve aspect ratio
          // and let CSS scale down further for narrower margins or landscape layouts.
          const maxWidth = anchor ? 240 : 600;
          const maxHeight = anchor ? 280 : 720;
          const scale = Math.min(1, maxWidth / (w || maxWidth), maxHeight / (h || maxHeight));
          w *= scale; h *= scale;
          const wrap = anchor && (xmlDesc(anchor, 'wrapSquare')[0] || xmlDesc(anchor, 'wrapTight')[0] || xmlDesc(anchor, 'wrapThrough')[0]);
          const horizontal = anchor && xmlDesc(anchor, 'positionH')[0];
          const horizontalAlignment = horizontal && xmlDesc(horizontal, 'align')[0]?.textContent?.trim().toLowerCase();
          const floatStyle = wrap ? (horizontalAlignment === 'right' ? 'float:right;margin:2px 0 6px 10px;' : 'float:left;margin:2px 10px 6px 0;') : '';
          text += `<img src="${src}"${w ? ` width="${w}"` : ''}${h ? ` height="${h}"` : ''} style="${w ? `width:${w}px;` : ''}${h ? `height:${h}px;` : ''}max-width:100%;${floatStyle}"/>`;
        }
        const tx = xmlDesc(node, 'txbxContent')[0];
        if (tx) text += Array.from(tx.getElementsByTagNameNS('*', 'p')).map(p => renderParagraph(p)).join('');
      }
    });
    if (isOn(rp && xmlChildren(rp, 'b')[0])) text = `<strong>${text}</strong>`;
    if (isOn(rp && xmlChildren(rp, 'i')[0])) text = `<em>${text}</em>`;
    return props.length ? `<span style="${escapeAttribute(props.join(';'))}">${text}</span>` : text;
  };
  const renderParagraph = (p: any): string => {
    const pPr = xmlChildren(p, 'pPr')[0];
    const pstyle = pPr && xmlChildren(pPr, 'pStyle')[0];
    const sid = xmlVal(pstyle);
    const st = sid ? styleMap.get(sid) : undefined;
    const pChain = styleChain(sid);
    const pStyleRPr = pChain.map(s => xmlChildren(s, 'rPr')[0]).filter(Boolean);
    const defaultsRPr = xmlDesc(defaults, 'rPrDefault').flatMap(d => xmlChildren(d, 'rPr'));
    const inheritedRPr = [...defaultsRPr, ...pStyleRPr];
    const defaultsPPr = xmlDesc(defaults, 'pPrDefault').flatMap(d => xmlChildren(d, 'pPr'));
    const pStylePPrs = pChain.map(s => xmlChildren(s, 'pPr')[0]).filter(Boolean);
    const pProps = [...defaultsPPr, ...pStylePPrs, ...(pPr ? [pPr] : [])];
    const pProp = (name: string) => {
      for (let i = pProps.length - 1; i >= 0; i--) { const value = xmlChildren(pProps[i], name)[0]; if (value) return value; }
      return undefined;
    };
    const styleProps: string[] = [];
    const pAlign = xmlVal(pProp('jc'));
    if (pAlign) styleProps.push(`text-align: ${pAlign === 'both' || pAlign === 'distribute' ? 'justify' : pAlign}`);
    const spacing = pProp('spacing');
    if (spacing?.getAttribute('w:before')) styleProps.push(`margin-top:${Number(spacing.getAttribute('w:before')) / 20}pt`);
    if (spacing?.getAttribute('w:after')) styleProps.push(`margin-bottom:${Number(spacing.getAttribute('w:after')) / 20}pt`);
    const line = Number(spacing?.getAttribute('w:line') || 0);
    if (line) styleProps.push(['exact', 'atLeast'].includes(spacing.getAttribute('w:lineRule') || '') ? `line-height:${line / 20}pt` : `line-height:${line / 240}`);
    const ind = pProp('ind');
    if (ind?.getAttribute('w:left')) styleProps.push(`margin-left:${Number(ind.getAttribute('w:left')) / 20}pt`);
    if (ind?.getAttribute('w:firstLine')) styleProps.push(`text-indent:${Number(ind.getAttribute('w:firstLine')) / 20}pt`);
    const pChildren: any[] = Array.from(p.childNodes || []).filter((c: any) => c.nodeType === 1);
    let content = pChildren.filter(c => c.localName === 'r' || c.localName === 'hyperlink' || c.localName === 'smartTag' || c.localName === 'sdt').map(c => c.localName === 'r' ? renderRun(c, inheritedRPr) : xmlDesc(c, 'r').map((x: any) => renderRun(x, inheritedRPr)).join('')).join('');
    const outline = xmlVal(pProp('outlineLvl'));
    const inheritedStyleNames = pChain.map(s => `${xmlVal(xmlChildren(s, 'name')[0]) || ''} ${s.getAttribute('w:styleId') || s.getAttribute('styleId') || ''}`).join(' ');
    const heading = /heading\s*([1-6])/i.exec(inheritedStyleNames);
    const title = /\btitle\b/i.test(inheritedStyleNames);
    const level = heading ? Number(heading[1]) : outline !== undefined ? Math.min(6, Number(outline) + 1) : title ? 1 : 0;
    const tag = level ? `h${level}` : 'p';
    styleProps.push(...cssFromRPr(inheritedRPr));
    const numberingPr = pPr && xmlChildren(pPr, 'numPr')[0];
    let numId = numberingPr && xmlVal(xmlChildren(numberingPr, 'numId')[0]);
    const styleList = pProp('numPr');
    if (!numId && styleList) numId = xmlVal(xmlChildren(styleList, 'numId')[0]);
    const styleNum = [...pChain].reverse().map(s => styleNumbering.get(s.getAttribute('w:styleId') || s.getAttribute('styleId') || '')).find(Boolean);
    if (!numId && styleNum?.numId) numId = styleNum.numId;
    if (!numId && styleNum) numId = `style:${sid}`;
    const ilvl = (numberingPr && xmlVal(xmlChildren(numberingPr, 'ilvl')[0])) || (styleList && xmlVal(xmlChildren(styleList, 'ilvl')[0])) || '0';
    const num = numId ? numbering.get(`${numId}:${ilvl}`) || (styleNum ? { ...styleNum, styleId: sid } : { type: 'bullet', format: 'bullet', text: '•' }) : undefined;
    const result = `<${tag}${num ? ` data-docx-num="${escapeAttribute(numId || '')}" data-docx-level="${ilvl}" data-docx-format="${escapeAttribute(num.format)}" data-docx-marker="${escapeAttribute(num.text)}"` : ''}${title ? ' class="office-doc-title"' : ''}${styleProps.length ? ` style="${escapeAttribute(styleProps.join(';'))}"` : ''}>${content || '<br>'}</${tag}>`;
    rawParts.push((p.textContent || '').replace(/\s+/g, ' ').trim());
    return result;
  };
  const body = xmlDesc(xml.documentElement, 'body')[0] || xml.documentElement;
  if (!body) return { html: '', rawText: '' };
  const blocks: any[] = Array.from(body.childNodes || []).filter((e: any) => e.nodeType === 1 && ['p', 'tbl', 'sectPr'].includes(e.localName));
  let html = blocks.map(block => {
    if (block.localName === 'p') {
      const p = renderParagraph(block);
      const pPr = xmlChildren(block, 'pPr')[0];
      const section = pPr && xmlChildren(pPr, 'sectPr')[0];
      const sectType = section && xmlVal(xmlChildren(section, 'type')[0]);
      const breakBefore = Boolean((pPr && xmlChildren(pPr, 'pageBreakBefore').length) ||
        xmlDesc(block, 'br').some(br => br.getAttribute('w:type') === 'page'));
      if (breakBefore) return '<div class="office-explicit-page-break" data-explicit-break="1"></div>' + p;
      // A section break belongs to the paragraph mark: the current paragraph
      // ends on this page and the following section begins on the next one.
      if (section && sectType !== 'continuous') return p + '<div class="office-explicit-page-break" data-explicit-break="1"></div>';
      return p;
    }
    if (block.localName === 'tbl') {
      const props = xmlChildren(block, 'tblPr')[0];
      const borders = props && xmlChildren(props, 'tblBorders')[0];
      const borderCss = ['top', 'right', 'bottom', 'left'].map(side => {
        const border = borders && xmlChildren(borders, side)[0];
        if (!border || xmlVal(border) === 'nil' || xmlVal(border) === 'none') return `border-${side}:none`;
        const rawColor = border.getAttribute('w:color') || '000000';
        const color = /^[0-9a-f]{6}$/i.test(rawColor) ? `#${rawColor}` : '#000000';
        const style = xmlVal(border) === 'dashed' ? 'dashed' : xmlVal(border) === 'dotted' ? 'dotted' : 'solid';
        return `border-${side}:${Math.max(0.25, Math.min(12, Number(border.getAttribute('w:sz') || 4) / 8))}pt ${style} ${color}`;
      }).join(';');
      const rowEls = xmlChildren(block, 'tr');
      const rows = rowEls.map((row, rowIndex) => `<tr>${xmlChildren(row, 'tc').map((cell, cellIndex) => {
        const tcpr = xmlChildren(cell, 'tcPr')[0]; const grid = tcpr && xmlChildren(tcpr, 'gridSpan')[0];
        const shade = tcpr && xmlChildren(tcpr, 'shd')[0]; const margins = tcpr && xmlChildren(tcpr, 'tcMar')[0];
        const vmerge = tcpr && xmlChildren(tcpr, 'vMerge')[0];
        if (vmerge && (xmlVal(vmerge) || 'continue') === 'continue') return '';
        const fill = shade?.getAttribute('w:fill') || '';
        const css = /^[0-9a-f]{6}$/i.test(fill) ? `background-color:#${fill}` : '';
        const tcBorders = tcpr && xmlChildren(tcpr, 'tcBorders')[0];
        const cBorderCss = ['top', 'right', 'bottom', 'left'].map(side => {
          const b = tcBorders && xmlChildren(tcBorders, side)[0];
          if (!b) return `border-${side}:1px solid #cbd5e1`;
          if (xmlVal(b) === 'nil' || xmlVal(b) === 'none') return `border-${side}:none`;
          const raw = b.getAttribute('w:color') || '000000';
          return `border-${side}:${Math.max(0.25, Number(b.getAttribute('w:sz') || 4) / 8)}pt solid #${/^[0-9a-f]{6}$/i.test(raw) ? raw : '000000'}`;
        }).join(';');
        const numeric = xmlChildren(cell, 'p').map(p => p.textContent || '').join('').trim();
      const align = /^(?:[$€£¥₹])?\s*[-+]?\d[\d,.]*\s*[%xX]?$/.test(numeric) ? 'text-align:right;' : '';
        const cs = grid && /^\d+$/.test(grid.getAttribute('w:val') || '') ? ` colspan="${grid.getAttribute('w:val')}"` : '';
        let rowSpan = 1;
        if (vmerge && xmlVal(vmerge) === 'restart') {
          for (let ri = rowIndex + 1; ri < rowEls.length; ri++) {
            const nextCell = xmlChildren(rowEls[ri], 'tc')[cellIndex];
            const nextMerge = nextCell && xmlChildren(xmlChildren(nextCell, 'tcPr')[0], 'vMerge')[0];
            if (!nextMerge || (xmlVal(nextMerge) && xmlVal(nextMerge) !== 'continue')) break;
            rowSpan++;
          }
        }
        const rs = rowSpan > 1 ? ` rowspan="${rowSpan}"` : '';
        const marginCss = margins ? ['top', 'right', 'bottom', 'left'].map(side => {
          const raw = xmlChildren(margins, side)[0]; const val = raw && Number(raw.getAttribute('w:w'));
          return Number.isFinite(val) ? `padding-${side}:${val / 20}pt` : '';
        }).filter(Boolean).join(';') : 'padding:5pt 10pt';
        return `<td${cs}${rs} style="${escapeAttribute(`${cBorderCss};${marginCss};vertical-align:top;${align}${css ? `${css};` : ''}`)}">${xmlChildren(cell, 'p').map(renderParagraph).join('')}</td>`;
      }).join('')}</tr>`).join('');
      const columns = xmlChildren(xmlChildren(block, 'tblGrid')[0] || block, 'gridCol').map(c => `<col style="width:${Number(c.getAttribute('w:w') || 0) / 20}pt">`).join('');
      const tblWidth = props && xmlChildren(props, 'tblW')[0];
      const widthType = tblWidth?.getAttribute('w:type') || 'dxa';
      const widthValue = Number(tblWidth?.getAttribute('w:w') || 0);
      const tableWidth = widthValue > 0 ? widthType === 'pct' ? `${Math.min(100, widthValue / 50)}%` : `${widthValue / 20}pt` : '100%';
      return `<table style="border-collapse: collapse; table-layout: fixed; margin: 16px auto; width: ${tableWidth}; ${borderCss}">${columns ? `<colgroup>${columns}</colgroup>` : ''}${rows}</table>`;
    }
    return '';
  }).join('');
  // Turn numbered paragraphs into real nested lists. Keeping consecutive numbering
  // runs grouped lets the editor and the DOCX exporter recognize their semantics.
  const listRuns = html.match(/(?:<(?:p|h[1-6])\b[^>]*data-docx-num="[^"]+"[^>]*>[\s\S]*?<\/(?:p|h[1-6])>)+/g) || [];
  for (const run of listRuns) {
    const entries = run.match(/<(p|h[1-6])\b([^>]*)>([\s\S]*?)<\/\1>/g) || [];
    if (!entries.length) continue;
    const items = entries.map(entry => {
      const attrs = entry.match(/^<(?:p|h[1-6])\b([^>]*)>/)?.[1] || '';
      const marker = attrs.match(/data-docx-marker="([^"]*)"/)?.[1] || '';
      const level = Number(attrs.match(/data-docx-level="(\d+)"/)?.[1] || '0');
      const format = attrs.match(/data-docx-format="([^"]+)"/)?.[1] || 'bullet';
      const numId = attrs.match(/data-docx-num="([^"]+)"/)?.[1] || '';
      const content = entry.replace(/^<(?:p|h[1-6])\b[^>]*>/, '').replace(/<\/(?:p|h[1-6])>$/, '');
      const tag = format === 'bullet' ? 'ul' : 'ol';
      const listStyle = format === 'bullet' ? 'disc' : format === 'lowerLetter' ? 'lower-alpha' : format === 'upperLetter' ? 'upper-alpha' : format === 'lowerRoman' ? 'lower-roman' : format === 'upperRoman' ? 'upper-roman' : 'decimal';
      return { marker, level: Math.max(0, Math.min(8, level)), format, numId, tag, listStyle, content };
    });
    const renderLists = (start: number, level: number): { html: string; next: number } => {
      let index = start; const first = items[index];
      let out = `<${first.tag} data-docx-num="${escapeAttribute(first.numId)}" style="list-style-type:${first.listStyle}">`;
      while (index < items.length) {
        const item = items[index];
        if (item.level < level || item.level !== level || item.tag !== first.tag || item.numId !== first.numId) break;
        out += `<li data-docx-marker="${escapeAttribute(item.marker)}">${item.content}`;
        index++;
        while (index < items.length && items[index].level > level) {
          const nested = renderLists(index, items[index].level);
          out += nested.html; index = nested.next;
        }
        out += '</li>';
      }
      return { html: `${out}</${first.tag}>`, next: index };
    };
    let out = ''; let cursor = 0;
    while (cursor < items.length) {
      const rootLevel = items[cursor].level;
      const rendered = renderLists(cursor, rootLevel); out += rendered.html;
      cursor = rendered.next > cursor ? rendered.next : cursor + 1;
    }
    html = html.replace(run, out);
  }
  // Pull plain text in XML document order rather than reconstructing it from
  // rendered blocks (drawing text boxes can be nested between run siblings).
  const orderedText = xmlDesc(xml.documentElement, 't').map(t => t.textContent || '').join(' ');
  return { html, rawText: orderedText.replace(/\s+/g, ' ').trim() || rawParts.filter(Boolean).join('\n') };
}

export async function importDocxFile(file: File): Promise<ImportedDocx> {
  const arrayBuffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) throw new Error('DOCX is missing word/document.xml');
  const documentXml = await docFile.async('text');
  const stylesXml = await zip.file('word/styles.xml')?.async('text') || '';
  const relsXml = await zip.file('word/_rels/document.xml.rels')?.async('text') || '';
  const media = new Map<string, string>();
  const b64 = (bytes: Uint8Array) => {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  };
  for (const path of Object.keys(zip.files).filter(p => p.startsWith('word/media/') && !zip.files[p].dir)) {
    const bytes = await zip.file(path)!.async('uint8array');
    const ext = path.split('.').pop()?.toLowerCase();
    const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'gif' ? 'image/gif' : ext === 'svg' ? 'image/svg+xml' : 'image/png';
    media.set(path, `data:${mime};base64,${b64(bytes)}`);
  }
  const numberingXml = await zip.file('word/numbering.xml')?.async('text') || '';
  const themeXml = await zip.file('word/theme/theme1.xml')?.async('text') || '';
  const converted = ooxmlHtml(documentXml, stylesXml, relsXml, media, numberingXml, themeXml);
  const settings = parseDocxPageSettings(documentXml);
  const rawText = converted.rawText;
  const wordCount = rawText.trim().split(/\s+/).filter(Boolean).length;
  const relParser = typeof DOMParser !== 'undefined' ? new DOMParser() : new XmlDOMParser();
  const relDoc = relParser.parseFromString(repairUnknownXmlEntities(relsXml || '<Relationships/>'), 'application/xml');
  const targets = new Map<string, string>();
  Array.from(relDoc.getElementsByTagName('*')).filter(e => e.localName === 'Relationship').forEach(e => targets.set(e.getAttribute('Id') || '', e.getAttribute('Target') || ''));
  const docParser = typeof DOMParser !== 'undefined' ? new DOMParser() : new XmlDOMParser();
  const docDom = docParser.parseFromString(repairUnknownXmlEntities(documentXml), 'application/xml');
  const allSections = Array.from(docDom.getElementsByTagNameNS('*', 'sectPr'));
  const headerRefs = allSections.flatMap(s => xmlChildren(s, 'headerReference'));
  const footerRefs = allSections.flatMap(s => xmlChildren(s, 'footerReference'));
  const extractHF = async (refs: any[], kind: 'header' | 'footer'): Promise<import('../types/document').WordHeaderFooter | undefined> => {
    if (!refs.length) return undefined;
    const renderedByType = new Map<string, { html: string; text: string; hasPageNumber: boolean; align: 'left' | 'center' | 'right' }>();
    for (const ref of refs) {
      const id = ref.getAttribute('r:id') || ref.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const target = id && targets.get(id);
      // Targets are relative to word/, or absolute ("/word/header1.xml") as some writers emit.
      const path = target ? (target.startsWith('/') ? target.slice(1) : `word/${target}`).replace('word/word/', 'word/') : '';
      const sourceXml: string | undefined = path ? await zip.file(path)?.async('text') : undefined;
      if (!sourceXml) continue;
      // Tag the cached result of each page field so the canvas can number every
      // page and the export can write a live field back in the same spot.
      const hasPageNumber = /<w:instrText[^>]*>[^<]*\bPAGE\b|<w:fldSimple[^>]*w:instr="\s*PAGE\b/i.test(sourceXml);
      const tag = (field: string, chunk: string) => chunk.replace(/(<w:t(?:\s[^>]*)?>)([^<]*)(<\/w:t>)/, `$1\uE000${field.toUpperCase()}\uE001$2\uE002$3`);
      const xml = sourceXml
        .replace(/<w:fldSimple[^>]*w:instr="\s*(PAGE|NUMPAGES)\b[^"]*"[^>]*>[\s\S]*?<\/w:fldSimple>/gi, (chunk, field) => tag(field, chunk.replace(/^<w:fldSimple[^>]*>|<\/w:fldSimple>$/g, '')))
        .replace(/\b(PAGE|NUMPAGES)\b[^<]*<\/w:instrText>[\s\S]*?w:fldCharType="separate"[\s\S]*?<w:t(?:\s[^>]*)?>[^<]*<\/w:t>/gi, (chunk, field) => {
          const at = chunk.lastIndexOf('<w:t');
          return chunk.slice(0, at) + tag(field, chunk.slice(at));
        });
      const withFields = (html: string) => html.replace(/\uE000(\w+)\uE001([^\uE002]*)\uE002/g, '<span data-page-field="$1">$2</span>');
      const d = docParser.parseFromString(repairUnknownXmlEntities(xml), 'application/xml');
      const text = Array.from(d.getElementsByTagNameNS('*', 't')).map((t: any) => t.textContent || '').join('').replace(/\uE000\w+\uE001|\uE002/g, '');
      const relPath = path.replace(/\.xml$/, '.xml.rels').replace(`word/${kind}`, `word/_rels/${kind}`);
      const hfRels = await zip.file(relPath)?.async('text') || '';
      const rendered = ooxmlHtml(xml, stylesXml, hfRels, media, numberingXml, themeXml);
      const jc = d.getElementsByTagNameNS('*', 'jc')[0] as any;
      const value = jc ? jc.getAttribute('w:val') || jc.getAttribute('val') : '';
      const align = value === 'center' ? 'center' : value === 'right' || value === 'end' ? 'right' : 'left';
      renderedByType.set(ref.getAttribute('w:type') || 'default', { html: withFields(rendered.html), text: text.trim(), hasPageNumber, align });
    }
    const standard = renderedByType.get('default') || renderedByType.values().next().value;
    if (!standard) return { enabled: true, text: '' };
    return {
      enabled: true,
      text: [...renderedByType.values()].map(v => v.text).join(' '),
      html: renderedByType.get('default')?.html || standard.html,
      firstPageHtml: renderedByType.get('first')?.html,
      evenPageHtml: renderedByType.get('even')?.html,
      showPageNumber: [...renderedByType.values()].some(v => v.hasPageNumber),
      align: standard.align
    };
  };
  const [header, footer] = await Promise.all([extractHF(headerRefs, 'header'), extractHF(footerRefs, 'footer')]);
  return { html: converted.html || `<p>${escapeHtml(rawText || 'Document content imported.')}</p>`, rawText, title: file.name.replace(/\.[^/.]+$/, ''), wordCount, settings, header, footer };
}
