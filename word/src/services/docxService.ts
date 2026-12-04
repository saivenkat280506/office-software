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
  LineRuleType,
  HorizontalPositionRelativeFrom,
  VerticalPositionRelativeFrom,
  TextWrappingType,
  Header,
  Footer,
  PageNumber,
  TabStopType,
  Tab,
  LevelFormat
} from 'docx';
import mammoth from 'mammoth';
import JSZip from 'jszip';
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
  header?: WordHeaderFooter;
  footer?: WordHeaderFooter;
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

function serializeImageElement(imgEl: HTMLImageElement, captionText?: string): Paragraph[] {
  const src = imgEl.getAttribute('src') || '';
  if (!src) return [];
  const parsed = parseImageData(src);
  if (!parsed) return [];

  const result: Paragraph[] = [];
  try {
    // Fits standard US Letter / A4 printable width (468 pt) without overflowing page margins
    const imgRun = new ImageRun({
      type: parsed.type,
      data: parsed.data as any,
      transformation: {
        width: 450,
        height: 245
      }
    });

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
        spacing: defaultSpacings[levelNum] || { before: 200, after: 100 },
        children: runs.length > 0 ? runs : [new TextRun({ text: el.textContent || '' })]
      })
    ];
  }

  // Unordered / Ordered Lists
  if (tagName === 'ul' || tagName === 'ol') {
    const listParagraphs: (Paragraph | Table)[] = [];
    const ordered = tagName === 'ol';
    Array.from(el.children).forEach((li) => {
      // Nested lists are emitted separately below; without removing them first
      // their text would also appear in the parent item.
      const ownContent = li.cloneNode(true) as HTMLElement;
      Array.from(ownContent.children).forEach(child => {
        if (/^(ul|ol)$/i.test(child.tagName)) child.remove();
      });
      const runs = parseInlineRuns(ownContent);
      listParagraphs.push(
        new Paragraph({
          children: runs.length > 0 ? runs : [new TextRun({ text: li.textContent || '' })],
          ...(ordered
            ? { numbering: { reference: LIST_DECIMAL_REFERENCE, level: 0 } }
            : { bullet: { level: 0 } }),
          spacing: { after: 80 }
        })
      );
      // A nested list inside an item is still part of the document; keep its
      // text instead of dropping it with the wrapper element.
      Array.from(li.children).forEach(child => {
        if (/^(ul|ol)$/i.test(child.tagName)) {
          listParagraphs.push(...convertElementToDocxBlocks(child as HTMLElement, parentContext));
        }
      });
    });
    return listParagraphs;
  }

  // Check if container element contains images or tables wrapped inside
  const innerImg = el.querySelector('img');
  const innerTable = el.querySelector('table');

  if (innerImg && !innerTable && el.children.length <= 3) {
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
        spacing: { after: 120 },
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

  // Process all child elements into docx primitives
  Array.from(container.children).forEach((el) => {
    if (el.getAttribute('data-office-exact') === '1' || el.classList.contains('office-pdf-exact')) {
      hasExactPages = true;
      appendExactPageChildren(el, children);
      return;
    }
    const blocks = convertElementToDocxBlocks(el as HTMLElement);
    children.push(...blocks);
  });

  // Fallback if no child elements
  if (children.length === 0) {
    children.push(
      new Paragraph({
        text: doc.content.rawText || 'Empty Document'
      })
    );
  }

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
  const headerParagraphs = buildHeaderFooterParagraphs(doc.content.header, printableWidthTwips);
  const footerParagraphs = buildHeaderFooterParagraphs(doc.content.footer, printableWidthTwips);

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
        ...(headerParagraphs.length > 0
          ? { headers: { default: new Header({ children: headerParagraphs }) } }
          : {}),
        ...(footerParagraphs.length > 0
          ? { footers: { default: new Footer({ children: footerParagraphs }) } }
          : {}),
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

interface ParsedDocxHeaderFooter {
  text: string;
  showPageNumber: boolean;
  align: 'left' | 'center' | 'right' | 'split';
}

interface DocxTableStyle {
  widthPercent?: number;
  borderColor?: string;
  cells: Array<Array<{ shading?: string; widthPercent?: number }>>;
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, '&');
}

function xmlAttribute(tag: string, name: string): string {
  const match = tag.match(new RegExp(`${name.replace(':', '\\:')}\\s*=\\s*"([^"]*)"`, 'i'));
  return match ? decodeXmlEntities(match[1]) : '';
}

function resolveDocxPartPath(target: string): string {
  if (!target) return '';
  const base = 'word';
  const parts = `${base}/${target}`.split('/');
  const result: string[] = [];
  parts.forEach(part => {
    if (!part || part === '.') return;
    if (part === '..') result.pop();
    else result.push(part);
  });
  return result.join('/');
}

/**
 * Reads one header/footer part. Word stores these as ordinary WordprocessingML
 * bodies; the canvas model only has one line of text plus a page-number switch,
 * so paragraphs are joined with " | " (the model's split alignment renders the
 * three columns) and PAGE/NUMPAGES fields become `showPageNumber`.
 *
 * The cached result of a page field ("1", "2", ...) is deliberately dropped:
 * keeping it would print "Page 1 1" because the canvas draws the live number too.
 */
function parseDocxHeaderFooterPart(xml: string): ParsedDocxHeaderFooter {
  let showPageNumber = false;

  // A simple field (<w:fldSimple>) carries its instruction as an attribute and
  // its cached result as child runs. Drop the whole element for page fields.
  let working = xml.replace(/<w:fldSimple\b[^>]*w:instr\s*=\s*"([^"]*)"[^>]*>[\s\S]*?<\/w:fldSimple>/gi, (_match, instr) => {
    if (/\b(?:PAGE|NUMPAGES)\b/i.test(instr)) showPageNumber = true;
    return '';
  });

  const paragraphs = working.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
  const rendered: Array<{ text: string; align: 'left' | 'center' | 'right' }> = [];

  paragraphs.forEach(paragraphXml => {
    const pPr = paragraphXml.match(/<w:pPr\b[^>]*>([\s\S]*?)<\/w:pPr>/i)?.[1] || '';
    const jc = pPr.match(/<w:jc\b[^>]*w:val\s*=\s*"([^"]+)"/i)?.[1]?.toLowerCase() || '';
    const align: 'left' | 'center' | 'right' = jc === 'center'
      ? 'center'
      : jc === 'right' || jc === 'end'
        ? 'right'
        : 'left';

    let text = '';
    let suppressCachedField = false;
    const runs = paragraphXml.match(/<w:r\b[\s\S]*?<\/w:r>/g) || [];
    runs.forEach(run => {
      const instr = run.match(/<w:instrText\b[^>]*>([\s\S]*?)<\/w:instrText>/i)?.[1] || '';
      if (instr && /\b(?:PAGE|NUMPAGES)\b/i.test(instr)) showPageNumber = true;

      const fieldType = run.match(/<w:fldChar\b[^>]*w:fldCharType\s*=\s*"([^"]+)"/i)?.[1];
      if (fieldType === 'begin') {
        suppressCachedField = false;
        return;
      }
      if (fieldType === 'separate') {
        suppressCachedField = true;
        return;
      }
      if (fieldType === 'end') {
        suppressCachedField = false;
        return;
      }
      if (suppressCachedField) return;

      const tokens = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:tab\b[^>]*\/?>|<w:br\b[^>]*\/?>/gi;
      let token: RegExpExecArray | null;
      while ((token = tokens.exec(run)) !== null) {
        if (token[1] !== undefined) text += decodeXmlEntities(token[1]);
        else if (/^<w:tab/i.test(token[0])) text += '\t';
        else text += '\n';
      }
    });

    text = text.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim();
    if (text || /\b(?:PAGE|NUMPAGES)\b/i.test(pPr)) {
      rendered.push({ text, align });
    }
  });

  const nonEmpty = rendered.filter(entry => entry.text);
  if (nonEmpty.length === 0) {
    if (!showPageNumber) return { text: '', showPageNumber: false, align: 'left' };
    const align = rendered[0]?.align || 'center';
    return { text: '', showPageNumber: true, align };
  }

  if (nonEmpty.length === 1) {
    return { text: nonEmpty[0].text, showPageNumber, align: nonEmpty[0].align };
  }

  // Multiple paragraphs: the canvas model has one line. Keep the author's
  // column intent (left / centre / right) through its split alignment.
  return {
    text: nonEmpty.map(entry => entry.text).join(' | '),
    showPageNumber,
    align: 'split'
  };
}

async function parseDocxHeaderFooter(
  zip: JSZip,
  documentXml: string
): Promise<{ header?: ParsedDocxHeaderFooter; footer?: ParsedDocxHeaderFooter }> {
  const relsXml = await zip.file('word/_rels/document.xml.rels')?.async('text');
  const rels = new Map<string, string>();
  if (relsXml) {
    const relationshipRegex = /<Relationship\b[^>]*\/?>/gi;
    let match: RegExpExecArray | null;
    while ((match = relationshipRegex.exec(relsXml)) !== null) {
      const id = xmlAttribute(match[0], 'Id');
      const target = xmlAttribute(match[0], 'Target');
      if (id && target) rels.set(id, resolveDocxPartPath(target));
    }
  }

  // A document may have several sections. The last sectPr is the effective one
  // for a normal document, which is also what parseDocxPageSettings uses.
  const sections = Array.from(documentXml.matchAll(/<w:sectPr\b[\s\S]*?<\/w:sectPr>/gi));
  const sectionXml = sections.at(-1)?.[0] || documentXml;

  const pickPart = async (kind: 'header' | 'footer'): Promise<ParsedDocxHeaderFooter | undefined> => {
    const refs: Array<{ type: string; id: string }> = [];
    const referenceRegex = new RegExp(`<w:${kind}Reference\\b[^>]*\\/?>`, 'gi');
    let match: RegExpExecArray | null;
    while ((match = referenceRegex.exec(sectionXml)) !== null) {
      refs.push({ type: xmlAttribute(match[0], 'w:type') || 'default', id: xmlAttribute(match[0], 'r:id') });
    }
    if (refs.length === 0) return undefined;
    const chosen = refs.find(ref => ref.type === 'default') || refs.find(ref => ref.type === 'first') || refs[0];
    const partPath = rels.get(chosen.id);
    if (!partPath) return undefined;
    const partXml = await zip.file(partPath)?.async('text');
    if (!partXml) return undefined;
    const parsed = parseDocxHeaderFooterPart(partXml);
    return parsed.text || parsed.showPageNumber ? parsed : undefined;
  };

  return {
    header: await pickPart('header'),
    footer: await pickPart('footer')
  };
}

/**
 * Reads table-level formatting Mammoth drops: cell shading, column widths, and
 * the table border colour. Cells are returned in document order; merged cells
 * are skipped entirely because the HTML cell count no longer matches the XML.
 */
function parseDocxTableStyles(documentXml: string): DocxTableStyle[] {
  const tables: DocxTableStyle[] = [];
  const tableBlocks = documentXml.match(/<w:tbl\b[\s\S]*?<\/w:tbl>/g) || [];

  tableBlocks.forEach(tableXml => {
    const tblPr = tableXml.match(/<w:tblPr\b[^>]*>([\s\S]*?)<\/w:tblPr>/i)?.[1] || '';
    const widthMatch = tblPr.match(/<w:tblW\b[^>]*w:w\s*=\s*"(\d+)"[^>]*w:type\s*=\s*"([^"]+)"/i)
      || tblPr.match(/<w:tblW\b[^>]*w:type\s*=\s*"([^"]+)"[^>]*w:w\s*=\s*"(\d+)"/i);
    let tableWidthTwips: number | undefined;
    let widthPercent: number | undefined;
    if (widthMatch) {
      const first = widthMatch[1];
      const second = widthMatch[2];
      const numeric = Number(/^\d+$/.test(first) ? first : second);
      const type = (/^\d+$/.test(first) ? second : first).toLowerCase();
      if (Number.isFinite(numeric) && numeric > 0) {
        if (type === 'pct') widthPercent = Math.min(100, numeric / 50);
        else if (type === 'dxa') tableWidthTwips = numeric;
      }
    }

    const borderColor = tblPr.match(/<w:(?:top|left|bottom|right|insideH|insideV)\b[^>]*w:color\s*=\s*"([0-9A-Fa-f]{6})"/i)?.[1];
    const merged = /<w:gridSpan\b|<w:vMerge\b|<w:hMerge\b/i.test(tableXml);
    const rows: Array<Array<{ shading?: string; widthPercent?: number }>> = [];

    const rowBlocks = tableXml.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || [];
    rowBlocks.forEach(rowXml => {
      const cells: Array<{ shading?: string; widthPercent?: number }> = [];
      const cellBlocks = rowXml.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) || [];
      cellBlocks.forEach(cellXml => {
        const tcPr = cellXml.match(/<w:tcPr\b[^>]*>([\s\S]*?)<\/w:tcPr>/i)?.[1] || '';
        const fill = tcPr.match(/<w:shd\b[^>]*w:fill\s*=\s*"([0-9A-Fa-f]{6})"/i)?.[1];
        const cellWidth = tcPr.match(/<w:tcW\b[^>]*w:w\s*=\s*"(\d+)"[^>]*w:type\s*=\s*"([^"]+)"/i)
          || tcPr.match(/<w:tcW\b[^>]*w:type\s*=\s*"([^"]+)"[^>]*w:w\s*=\s*"(\d+)"/i);
        let width: number | undefined;
        if (cellWidth) {
          const first = cellWidth[1];
          const second = cellWidth[2];
          const numeric = Number(/^\d+$/.test(first) ? first : second);
          const type = (/^\d+$/.test(first) ? second : first).toLowerCase();
          if (type === 'pct') width = Math.min(100, numeric / 50);
          else if (type === 'dxa' && tableWidthTwips && tableWidthTwips > 0) {
            width = Math.min(100, (numeric / tableWidthTwips) * 100);
          }
        }
        cells.push({
          shading: fill && fill.toLowerCase() !== 'auto' ? `#${fill}` : undefined,
          widthPercent: width
        });
      });
      rows.push(cells);
    });

    tables.push({ widthPercent, borderColor, cells: merged ? [] : rows });
  });

  return tables;
}

export async function importDocxFile(file: File): Promise<ImportedDocx> {
  const arrayBuffer = await file.arrayBuffer();
  let settings: WordPageSettings = { ...DEFAULT_WORD_PAGE_SETTINGS, margins: { ...DEFAULT_WORD_PAGE_SETTINGS.margins } };

  // 1. Extract raw OpenXML paragraph alignments and page breaks from word/document.xml
  const paragraphAlignments: Array<{ textSnippet: string; align: 'center' | 'right' | 'justify' | 'left' }> = [];
  // Headings, the Title style, and the document's own body/paragraph styles.
  const paragraphStyles: Array<{ textSnippet: string; name: string } & DocxRunStyle> = [];
  const breakSnippets: string[] = [];
  let header: ParsedDocxHeaderFooter | undefined;
  let footer: ParsedDocxHeaderFooter | undefined;
  let tableStyles: DocxTableStyle[] = [];
  try {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const docXmlStr = await zip.file('word/document.xml')?.async('text');
    if (docXmlStr) {
      settings = parseDocxPageSettings(docXmlStr);
      tableStyles = parseDocxTableStyles(docXmlStr);
      ({ header, footer } = await parseDocxHeaderFooter(zip, docXmlStr));
      const stylesXml = await zip.file('word/styles.xml')?.async('text');
      const themeXml = await zip.file('word/theme/theme1.xml')?.async('text');
      const docxThemeFonts = parseDocxThemeFonts(themeXml);
      const docxThemeColors = parseDocxThemeColors(themeXml);
      const docxStyles = parseDocxStyles(stylesXml, docxThemeFonts, docxThemeColors);
      const defaults = docxStyles.get(DOCX_DEFAULT_STYLE_KEY);
      const normalStyle = docxStyles.get('Normal') || defaults;
      const pMatches = docXmlStr.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
      for (const pXml of pMatches) {
        const jcMatch = pXml.match(/<w:jc\s+[^>]*w:val="([^"]+)"/);
        let align: 'center' | 'right' | 'justify' | 'left' = 'left';
        if (jcMatch) {
          const val = jcMatch[1].toLowerCase();
          if (val === 'center') align = 'center';
          else if (val === 'right') align = 'right';
          else if (val === 'both' || val === 'distribute') align = 'justify';
        }
        const textRuns = Array.from(pXml.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)).map(m => m[1]).join('').trim();
        if (textRuns) {
          const snippet = textRuns.slice(0, 40).toLowerCase().replace(/\s+/g, ' ');
          paragraphAlignments.push({
            textSnippet: snippet,
            align
          });

          // Resolve the paragraph style and the paragraph's own run formatting,
          // so the body font/size/colour survive the import instead of falling
          // back to the canvas defaults.
          const pStyleMatch = pXml.match(/<w:pStyle\s+[^>]*w:val="([^"]+)"/);
          const pPrBlock = pXml.match(/<w:pPr\b[^>]*>([\s\S]*?)<\/w:pPr>/i)?.[1] || '';
          const pPrRPr = pPrBlock.match(/<w:rPr\b[^>]*>([\s\S]*?)<\/w:rPr>/i)?.[1] || '';
          const firstRunRPr = pXml.match(/<w:r\b[^>]*>[\s\S]*?<w:rPr\b[^>]*>([\s\S]*?)<\/w:rPr>/i)?.[1] || '';
          const direct = parseDocxRunProps(pPrRPr || firstRunRPr, docxThemeFonts, docxThemeColors);
          const info = (pStyleMatch ? docxStyles.get(pStyleMatch[1]) : normalStyle) || normalStyle || defaults;
          if (!info) continue;
          const merged: { textSnippet: string; name: string } & DocxRunStyle = {
            textSnippet: snippet,
            name: info.name,
            font: direct.font ?? info.font,
            sizePt: direct.sizePt ?? info.sizePt,
            color: direct.color ?? info.color,
            bold: direct.bold ?? info.bold,
            italic: direct.italic ?? info.italic
          };
          if (merged.font || merged.sizePt !== undefined || merged.color || merged.bold || merged.italic) {
            paragraphStyles.push(merged);
          }
        }
      }

      // Extract section and page breaks from OpenXML to preserve multi-page sheet layout
      const sectRegex = /<w:sectPr\b|<w:br\s+[^>]*w:type="page"/g;
      const allSectMatches: number[] = [];
      let sMatch: RegExpExecArray | null;
      while ((sMatch = sectRegex.exec(docXmlStr)) !== null) {
        allSectMatches.push(sMatch.index);
      }
      // All section breaks except the trailing one at the very end of the document body
      allSectMatches.slice(0, -1).forEach(idx => {
        const beforeXml = docXmlStr.slice(Math.max(0, idx - 1500), idx);
        const textMatches = Array.from(beforeXml.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g))
          .map(m => m[1])
          .filter(t => t.trim());
        // Anchor on the paragraph immediately before the break. Joining the last two
        // runs produced a snippet that also matched an earlier block, which put the
        // break one block too early.
        const lastWord = textMatches.length ? textMatches[textMatches.length - 1].trim() : '';
        if (lastWord) {
          breakSnippets.push(lastWord.toLowerCase().replace(/\s+/g, ' '));
        }
      });
    }
  } catch (err) {
    console.warn('Could not read OpenXML alignments/breaks from DOCX zip:', err);
  }

  // 2. Convert with Mammoth (support both browser ArrayBuffer and Node.js Buffer)
  const mammothInput: any = (typeof Buffer !== 'undefined')
    ? { buffer: Buffer.from(arrayBuffer) }
    : { arrayBuffer };
  const result = await mammoth.convertToHtml(mammothInput);
  const rawTextResult = await mammoth.extractRawText(mammothInput);
  
  const rawText = rawTextResult.value || '';
  const words = rawText.trim().split(/\s+/).filter(Boolean).length;
  const fileNameWithoutExt = file.name.replace(/\.[^/.]+$/, '');

  let html = result.value;
  if (!html || !html.trim()) {
    html = `<p>${rawText || 'Document content imported.'}</p>`;
  }

  function isMatchingSnippet(text: string, snippet: string): boolean {
    if (!text || !snippet) return false;
    const tNorm = text.toLowerCase().replace(/[^\w\s]/g, '').trim();
    const sNorm = snippet.toLowerCase().replace(/[^\w\s]/g, '').trim();
    if (!tNorm || !sNorm) return false;
    return (
      tNorm === sNorm ||
      tNorm.startsWith(sNorm) ||
      sNorm.startsWith(tNorm) ||
      (sNorm.length >= 8 && tNorm.includes(sNorm)) ||
      (tNorm.length >= 8 && sNorm.includes(tNorm))
    );
  }

  // 3. Post-process HTML to restore paragraph alignments, center tables, and center images
  try {
    if (typeof DOMParser !== 'undefined') {
      const parser = new DOMParser();
      const docDom = parser.parseFromString(`<div>${html}</div>`, 'text/html');
      const container = docDom.body.firstElementChild;

      if (container) {
        // Restore paragraph and heading alignments
        const textBlockElements = container.querySelectorAll('p, h1, h2, h3, h4, h5, h6, blockquote');
        textBlockElements.forEach((el, idx) => {
          const rawElText = (el.textContent || '').trim();
          if (!rawElText) return;

          let matchedAlign: 'center' | 'right' | 'justify' | 'left' = 'left';
          const match = paragraphAlignments.find(p => p.align !== 'left' && isMatchingSnippet(rawElText, p.textSnippet));
          if (match) {
            matchedAlign = match.align;
          } else if (idx < paragraphAlignments.length && paragraphAlignments[idx].align !== 'left') {
            if (isMatchingSnippet(rawElText, paragraphAlignments[idx].textSnippet)) {
              matchedAlign = paragraphAlignments[idx].align;
            }
          }

          if (matchedAlign !== 'left') {
            const currentStyle = el.getAttribute('style') || '';
            el.setAttribute('style', `${currentStyle ? currentStyle + '; ' : ''}text-align: ${matchedAlign};`);
          }
        });

        // Restore the document's own body font, paragraph styles, heading sizes
        // and the Title style.
        if (paragraphStyles.length > 0) {
          const styledBlocks = Array.from(container.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li'));
          styledBlocks.forEach(el => {
            const rawElText = (el.textContent || '').trim();
            if (!rawElText) return;
            const match = paragraphStyles.find(s => isMatchingSnippet(rawElText, s.textSnippet));
            if (!match) return;

            const isTitle = /(^|\s)title(\s|$)/i.test(match.name);
            let target: HTMLElement = el as HTMLElement;

            // Mammoth renders the Word "Title" style as a plain paragraph. Promote it
            // to a heading so it gets the document Title look instead of body text.
            if (isTitle && el.tagName.toLowerCase() !== 'h1') {
              const h1 = docDom.createElement('h1');
              while (el.firstChild) h1.appendChild(el.firstChild);
              Array.from(el.attributes).forEach(attr => h1.setAttribute(attr.name, attr.value));
              el.replaceWith(h1);
              target = h1;
            }
            if (isTitle) target.classList.add('office-doc-title');

            const styleBits: string[] = [];
            if (match.sizePt) styleBits.push(`font-size: ${match.sizePt}pt;`);
            if (match.font) styleBits.push(`font-family: '${match.font.replace(/'/g, "\\'")}';`);
            if (match.color) styleBits.push(`color: ${match.color};`);
            if (match.bold) styleBits.push('font-weight: 700;');
            if (match.italic) styleBits.push('font-style: italic;');
            if (styleBits.length > 0) {
              const currentStyle = target.getAttribute('style') || '';
              target.setAttribute('style', `${currentStyle ? currentStyle + '; ' : ''}${styleBits.join(' ')}`);
            }
          });
        }

        // Restore and normalize table alignments & styling
        const tables = container.querySelectorAll('table');
        tables.forEach((tbl) => {
          const currentTblStyle = tbl.getAttribute('style') || '';
          tbl.setAttribute(
            'style',
            `${currentTblStyle ? currentTblStyle + '; ' : ''}border-collapse: collapse; margin: 16px auto; width: 100%; border: 1px solid #cbd5e1;`
          );

          // Detect columns that are entirely numeric in the body
          const rows = Array.from(tbl.querySelectorAll('tr'));
          const numericCols = new Set<number>();
          const colStats = new Map<number, { total: number; numeric: number }>();
          rows.forEach((row, rIdx) => {
            if (rIdx === 0) return;
            const cells = Array.from(row.querySelectorAll('td, th'));
            cells.forEach((c, cIdx) => {
              const txt = (c.textContent || '').trim();
              if (txt) {
                const stat = colStats.get(cIdx) || { total: 0, numeric: 0 };
                stat.total++;
                if (/^[\$€£¥]?\s*[-+]?\d[\d,]*\.?\d*\s*[%xX]?$/.test(txt)) {
                  stat.numeric++;
                }
                colStats.set(cIdx, stat);
              }
            });
          });
          colStats.forEach((stat, cIdx) => {
            if (stat.total > 0 && stat.numeric === stat.total) {
              numericCols.add(cIdx);
            }
          });

          // Header cells
          const headers = Array.from(tbl.querySelectorAll('th'));
          headers.forEach((th, cIdx) => {
            const cur = th.getAttribute('style') || '';
            const isNum = numericCols.has(cIdx);
            th.setAttribute(
              'style',
              `${cur ? cur + '; ' : ''}border: 1px solid #cbd5e1; padding: 6pt 10pt; background-color: #f1f5f9; font-weight: 700; text-align: ${isNum ? 'right' : 'left'};`
            );
          });

          // Body cells
          const cells = Array.from(tbl.querySelectorAll('td'));
          cells.forEach((td) => {
            const cur = td.getAttribute('style') || '';
            const txt = (td.textContent || '').trim();
            const isNumeric = /^[\$€£¥]?\s*[-+]?\d[\d,]*\.?\d*\s*[%xX]?$/.test(txt);
            const alignStyle = isNumeric ? 'text-align: right;' : 'text-align: left;';
            td.setAttribute(
              'style',
              `${cur ? cur + '; ' : ''}border: 1px solid #cbd5e1; padding: 5pt 10pt; vertical-align: top; ${alignStyle}`
            );
          });
        });

        // Apply the source table geometry and fills (Mammoth keeps the cells but
        // drops widths, shading and the original border colour).
        container.querySelectorAll('table').forEach((tbl, tableIndex) => {
          const source = tableStyles[tableIndex];
          if (!source) return;
          const tableBits: string[] = [];
          if (source.widthPercent) tableBits.push(`width: ${source.widthPercent.toFixed(2)}%;`);
          if (source.borderColor) tableBits.push(`border-color: #${source.borderColor};`);
          if (tableBits.length > 0) {
            const current = tbl.getAttribute('style') || '';
            tbl.setAttribute('style', `${current ? current + '; ' : ''}${tableBits.join(' ')}`);
          }

          const rows = Array.from(tbl.querySelectorAll('tr'));
          rows.forEach((row, rowIndex) => {
            const sourceRow = source.cells[rowIndex];
            if (!sourceRow) return;
            Array.from(row.children).forEach((cell, cellIndex) => {
              const sourceCell = sourceRow[cellIndex];
              if (!sourceCell) return;
              const bits: string[] = [];
              if (sourceCell.shading) bits.push(`background-color: ${sourceCell.shading};`);
              if (sourceCell.widthPercent) bits.push(`width: ${sourceCell.widthPercent.toFixed(2)}%;`);
              if (source.borderColor) bits.push(`border-color: #${source.borderColor};`);
              if (bits.length > 0) {
                const current = cell.getAttribute('style') || '';
                cell.setAttribute('style', `${current ? current + '; ' : ''}${bits.join(' ')}`);
              }
            });
          });
        });

        // Center images
        const images = Array.from(container.querySelectorAll('img'));
        images.forEach((img) => {
          const curImgStyle = img.getAttribute('style') || '';
          img.setAttribute(
            'style',
            `${curImgStyle ? curImgStyle + '; ' : ''}max-width: 100%; height: auto; display: block; margin: 12px auto; border-radius: 4px;`
          );
          const parentP = img.closest('p');
          if (parentP && parentP.textContent?.trim() === '') {
            parentP.setAttribute('style', 'text-align: center; margin: 14px 0;');
          }
        });

        // Insert explicit page breaks matching document sections.
        // The marker has to be the EXPLICIT variant: the canvas strips every
        // `office-page-break` div as a soft break before it paginates, so a real
        // Word page break marked that way was silently ignored and the document
        // never split into pages.
        if (breakSnippets.length > 0) {
          const allBlocks = Array.from(container.querySelectorAll('p, table, h1, h2, h3, h4, h5, h6, blockquote'));
          breakSnippets.forEach(snippet => {
            const found = allBlocks.find(b => {
              const bText = (b.textContent || '').toLowerCase().replace(/\s+/g, ' ');
              return isMatchingSnippet(bText, snippet);
            });
            if (!found) return;

            // Hoist the break to the top level. A break left inside a table cell can
            // never be honoured: the canvas paginates top-level blocks, and a break
            // inside a cell would cut the table in half.
            let anchor: Element = found;
            while (anchor.parentElement && anchor.parentElement !== container) {
              anchor = anchor.parentElement;
            }
            const next = anchor.nextElementSibling;
            if (next && (next.classList.contains('office-explicit-page-break') || next.getAttribute('data-explicit-break') === '1')) {
              return;
            }
            const breakEl = docDom.createElement('div');
            breakEl.className = 'office-explicit-page-break';
            breakEl.setAttribute('data-explicit-break', '1');
            breakEl.setAttribute('style', 'page-break-after: always; display: none;');
            anchor.after(breakEl);
          });
        }

        html = container.innerHTML;
      }
    } else {
      // Universal regex-based fallback for Node.js / non-browser test environments
      html = html.replace(/<table\b([^>]*)>/gi, (_m, attrs) => {
        const cleanAttrs = attrs.replace(/\s*style="[^"]*"/gi, '');
        return `<table style="border-collapse: collapse; margin: 16px auto; width: 100%; border: 1px solid #cbd5e1;"${cleanAttrs}>`;
      });
      html = html.replace(/<th\b([^>]*)>([\s\S]*?)<\/th>/gi, (_m, attrs, content) => {
        const cleanAttrs = attrs.replace(/\s*style="[^"]*"/gi, '');
        return `<th style="border: 1px solid #cbd5e1; padding: 6pt 10pt; background-color: #f1f5f9; font-weight: 700; text-align: left;"${cleanAttrs}>${content}</th>`;
      });
      html = html.replace(/<td\b([^>]*)>([\s\S]*?)<\/td>/gi, (_m, attrs, content) => {
        const txt = content.replace(/<[^>]+>/g, '').trim();
        const isNum = /^[\$€£¥]?\s*[-+]?\d[\d,]*\.?\d*\s*[%xX]?$/.test(txt);
        const cleanAttrs = attrs.replace(/\s*style="[^"]*"/gi, '');
        return `<td style="border: 1px solid #cbd5e1; padding: 5pt 10pt; vertical-align: top; text-align: ${isNum ? 'right' : 'left'};"${cleanAttrs}>${content}</td>`;
      });
      if (paragraphAlignments.length > 0) {
        html = html.replace(/<(p|h[1-6]|blockquote)\b([^>]*)>([\s\S]*?)<\/\1>/gi, (full, tag, attrs, content) => {
          const txt = content.replace(/<[^>]+>/g, '').trim();
          const match = paragraphAlignments.find(p => p.align !== 'left' && isMatchingSnippet(txt, p.textSnippet));
          if (match) {
            const cleanAttrs = attrs.replace(/\s*style="[^"]*"/gi, '');
            return `<${tag} style="text-align: ${match.align};"${cleanAttrs}>${content}</${tag}>`;
          }
          return full;
        });
      }
      html = html.replace(/<img\b([^>]*)>/gi, (_m, attrs) => {
        const cleanAttrs = attrs.replace(/\s*style="[^"]*"/gi, '');
        return `<img style="max-width: 100%; height: auto; display: block; margin: 12px auto; border-radius: 4px;"${cleanAttrs}>`;
      });
    }
  } catch (domErr) {
    console.warn('Alignment post-processing failed:', domErr);
  }

  return {
    html,
    rawText,
    title: fileNameWithoutExt,
    wordCount: words,
    settings,
    header: header ? {
      enabled: true,
      text: header.text,
      showPageNumber: header.showPageNumber,
      align: header.align
    } : undefined,
    footer: footer ? {
      enabled: true,
      text: footer.text,
      showPageNumber: footer.showPageNumber,
      align: footer.align
    } : undefined
  };
}
