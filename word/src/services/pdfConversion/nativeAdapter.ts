/**
 * Stage 6 & 7: Native Document Adapter
 * Maps the structured Intermediate Representation (IR) into Word's native document model.
 * Produces:
 * - Mode A: Editable Layout (flowing semantic paragraphs, headings, lists, real <table> grids)
 * - Mode B: Maximum Visual Fidelity (coordinate-accurate positioned layout)
 */
import { ConvertedPdfDocument, PdfConversionMode, PdfDocumentIR, PdfPageIR, PdfParagraph, PdfShape, PdfTable, Rect } from './types';

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function adaptIrToWordDocument(
  ir: PdfDocumentIR,
  mode: PdfConversionMode = 'editable-flow'
): ConvertedPdfDocument {
  if (mode === 'exact-fidelity') {
    return adaptToExactFidelity(ir);
  }
  return adaptToEditableFlow(ir, mode);
}

/**
 * Mode A: Editable Layout (Default)
 * Converts IR into genuinely editable flowing paragraphs, headings, lists, and tables.
 */
function adaptToEditableFlow(ir: PdfDocumentIR, mode: PdfConversionMode = 'editable-flow'): ConvertedPdfDocument {
  const htmlParts: string[] = [];
  let fullRawText = '';
  let paragraphCount = 0;
  let tableCount = 0;
  let imageCount = 0;

  for (let pageIdx = 0; pageIdx < ir.pages.length; pageIdx++) {
    const page = ir.pages[pageIdx];

    if (pageIdx > 0) {
      // Natural page break between document pages
      htmlParts.push(mode === 'extract-text'
        ? '<div class="office-page-break office-explicit-page-break" data-explicit-break="1" style="page-break-after: always; display:none;"></div>'
        : '<div class="office-page-break" style="page-break-after: always; height: 1px;"></div>');
    }

    fullRawText += (page.rawText || '') + '\n\n';

    // Interleave tables and paragraphs in vertical order
    const elements: Array<{ y: number; bbox?: Rect; render: () => string }> = [];

    // A coloured band behind the text (a title bar, a callout) is kept as the
    // background of the text that sits on it. Without it, light text on a dark
    // band would be invisible once the page is rebuilt as flowing content.
    const bands = page.shapes.filter(
      s => s.kind === 'fill' && s.bbox.width >= page.widthPt * 0.5 && s.bbox.height >= 10
    );
    const bandOf = (bbox?: Rect) =>
      bands.find(b =>
        Boolean(bbox) &&
        bbox!.x >= b.bbox.x - 4 &&
        bbox!.x + bbox!.width <= b.bbox.x + b.bbox.width + 4 &&
        bbox!.y >= b.bbox.y - 4 &&
        bbox!.y + bbox!.height <= b.bbox.y + b.bbox.height + 4
      );

    // 1. Add Tables
    for (const table of page.tables) {
      tableCount++;
      elements.push({
        y: table.bbox.y,
        bbox: table.bbox,
        render: () => renderSemanticTable(table)
      });
    }

    // 2. Add Paragraphs / Headings / Lists
    let currentListType: 'bullet' | 'number' | null = null;
    let listItems: string[] = [];
    let listStartY = 0;

    const flushList = () => {
      if (listItems.length === 0 || !currentListType) return;
      const tag = currentListType === 'number' ? 'ol' : 'ul';
      const listHtml = `<${tag} style="margin: 8px 0 14px 28px; padding: 0; line-height: 1.6;">${listItems.join('')}</${tag}>`;
      elements.push({
        y: listStartY,
        render: () => listHtml
      });
      listItems = [];
      currentListType = null;
    };

    for (const para of page.paragraphs) {
      paragraphCount++;
      if (para.type === 'li') {
        const itemType = para.listType || 'bullet';
        if (currentListType && currentListType !== itemType) {
          flushList();
        }
        if (!currentListType) listStartY = para.bbox.y;
        currentListType = itemType;
        if (listItems.length === 0) listStartY = para.bbox.y;
        // Strip bullet prefix from text for native list
        listItems.push(`<li style="margin-bottom: 4px;">${renderFormattedSpans(para, true)}</li>`);
      } else {
        flushList();
        // Text that is light but has no coloured band behind it would be
        // invisible on the white page.
        const onBand = Boolean(bandOf(para.bbox));
        elements.push({
          y: para.bbox.y,
          bbox: para.bbox,
          render: () => renderSemanticParagraph(para, !onBand)
        });
      }
    }
    flushList();

    // 3. Add Embedded Images
    if (page.images.length > 0) {
      imageCount += page.images.length;
      for (const img of page.images) {
        elements.push({
          y: img.bbox.y,
          bbox: img.bbox,
          render: () =>
            `<div style="text-align: center; margin: 16px 0;">` +
            `<img src="${img.dataUrl}" alt="Document Image" style="width:${img.bbox.width.toFixed(2)}pt; height:${img.bbox.height.toFixed(2)}pt; max-width:100%; object-fit:contain; border: 1px solid #e1dfdd; border-radius: 4px; box-shadow: 0 4px 12px rgba(0,0,0,0.08);" />` +
            `</div>`
        });
      }
    }

    // Sort elements vertically to preserve reading order
    elements.sort((a, b) => a.y - b.y);

    // The content that sits on one band is kept together, with that band as
    // its background.
    let openBand: PdfShape | null = null;
    let bandElements: typeof elements = [];

    const closeBand = () => {
      if (openBand && bandElements.length > 0) {
        htmlParts.push(renderBandBlock(openBand, bandElements, page));
      }
      openBand = null;
      bandElements = [];
    };

    for (const el of elements) {
      const band = bandOf(el.bbox);
      if (band !== openBand) {
        closeBand();
        openBand = band ?? null;
      }
      if (openBand) {
        bandElements.push(el);
      } else {
        htmlParts.push(el.render());
      }
    }
    closeBand();
  }

  const cleanRawText = fullRawText.trim();
  const wordCount = cleanRawText ? cleanRawText.split(/\s+/).filter(Boolean).length : 0;
  const finalHtml = htmlParts.join('\n') || `<p>Document content imported from ${escapeHtml(ir.title)}.</p>`;

  return {
    title: ir.title,
    html: finalHtml,
    rawText: cleanRawText,
    pageCount: ir.totalPages,
    wordCount,
    paragraphCount,
    tableCount,
    imageCount,
    warnings: ir.warnings,
    conversionMode: mode,
    settings: {
      size: ir.detectedPageSize,
      orientation: ir.detectedOrientation,
      margins: { top: 1, bottom: 1, left: 1, right: 1 } // Standard 1-inch margins for flow mode
    }
  };
}

/**
 * True for a colour that is too light to be read on the white page.
 */
function isLightColour(colour: string): boolean {
  const match = /^#?([0-9a-f]{6})$/i.exec((colour || '').trim());
  if (!match) return false;
  const value = parseInt(match[1], 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return r > 232 && g > 232 && b > 232;
}

/**
 * Renders the content that sits on a coloured band with that band as its
 * background, so light text keeps the contrast it had in the PDF.
 */
function renderBandBlock(
  band: PdfShape,
  elements: Array<{ bbox?: Rect; render: () => string }>,
  page: PdfPageIR
): string {
  const scale = 794 / Math.max(1, page.widthPt);
  const first = elements[0].bbox;
  const last = elements[elements.length - 1].bbox;
  const padTop = Math.max(0, ((first?.y ?? band.bbox.y) - band.bbox.y) * scale);
  const padBottom = Math.max(0, (band.bbox.y + band.bbox.height - ((last?.y ?? 0) + (last?.height ?? 0))) * scale);
  const padLeft = Math.max(0, ((first?.x ?? band.bbox.x) - band.bbox.x) * scale);
  const padRight = Math.max(0, (band.bbox.x + band.bbox.width - ((last?.x ?? 0) + (last?.width ?? 0))) * scale);
  const inner = elements.map(e => e.render()).join('\n');
  return (
    `<div style="background-color: ${band.color}; ` +
    `padding: ${padTop.toFixed(1)}px ${padRight.toFixed(1)}px ${padBottom.toFixed(1)}px ${padLeft.toFixed(1)}px; ` +
    `margin: 0 0 18px 0;">${inner}</div>`
  );
}

/**
 * Renders a semantic paragraph, heading, or blockquote.
 * Light text that has no coloured band behind it is darkened so it stays
 * readable on the white page.
 */
function renderSemanticParagraph(para: PdfParagraph, lightAsDark: boolean = false): string {
  const content = renderFormattedSpans(para, false, lightAsDark);
  const paraColour = lightAsDark && isLightColour(para.color) ? '#111111' : para.color;
  const alignStyle = para.align !== 'left' ? `text-align: ${para.align};` : '';

  if (para.type === 'h1') {
    return `<h1 style="font-size: 24px; font-weight: 700; color: ${paraColour || '#111111'}; margin: 20px 0 10px 0; line-height: 1.25; ${alignStyle}">${content}</h1>`;
  }
  if (para.type === 'h2') {
    return `<h2 style="font-size: 18px; font-weight: 600; color: ${paraColour || '#1b1b1b'}; margin: 16px 0 8px 0; line-height: 1.3; ${alignStyle}">${content}</h2>`;
  }
  if (para.type === 'h3') {
    return `<h3 style="font-size: 14px; font-weight: 600; color: ${paraColour || '#2b2b2b'}; margin: 12px 0 6px 0; line-height: 1.35; ${alignStyle}">${content}</h3>`;
  }
  if (para.type === 'blockquote') {
    return `<blockquote style="border-left: 3px solid #0078d4; padding-left: 14px; margin: 12px 0; color: ${paraColour || '#444444'}; font-style: italic; ${alignStyle}">${content}</blockquote>`;
  }

  return `<p style="margin: 0 0 10px 0; line-height: 1.5; font-size: ${para.fontSize || 11}pt; color: ${paraColour || '#111111'}; ${alignStyle}">${content}</p>`;
}

/**
 * Formats inner spans with bold, italic, font family, and colors.
 * When stripBulletPrefix is true, removes leading list bullets/numbering from the first span.
 * When lightAsDark is true, a light span colour is replaced by the default text colour.
 */
function renderFormattedSpans(para: PdfParagraph, stripBulletPrefix: boolean = false, lightAsDark: boolean = false): string {
  if (para.lines.length === 0) {
    let text = para.text;
    if (stripBulletPrefix) {
      text = text.replace(/^([•\u2022\u25cf\u25cb\u25a0\-–—]|\d+[\.\)]|[a-zA-Z][\.\)])\s*/, '');
    }
    return escapeHtml(text);
  }

  const parts: string[] = [];
  let prefixStripped = !stripBulletPrefix;

  for (const line of para.lines) {
    for (const span of line.spans) {
      let text = span.text;
      if (!prefixStripped && text.trim().length > 0) {
        text = text.replace(/^([•\u2022\u25cf\u25cb\u25a0\-–—]|\d+[\.\)]|[a-zA-Z][\.\)])\s*/, '');
        prefixStripped = true;
        if (!text) continue;
      }
      let spanHtml = escapeHtml(text);
      if (span.fontWeight === 'bold') {
        spanHtml = `<strong>${spanHtml}</strong>`;
      }
      if (span.fontStyle === 'italic') {
        spanHtml = `<em>${spanHtml}</em>`;
      }
      const spanColour = lightAsDark && isLightColour(span.color) ? '#111111' : span.color;
      if (spanColour && spanColour !== '#111111' && spanColour !== '#000000') {
        spanHtml = `<span style="color:${spanColour};">${spanHtml}</span>`;
      }
      parts.push(spanHtml);
    }
  }

  return parts.join(' ').replace(/\s+/g, ' ');
}

/**
 * Renders a genuine semantic HTML table (<table border="1">) with colgroup percentages.
 */
function renderSemanticTable(table: PdfTable): string {
  const colCount = table.colCount || (table.rows[0]?.cells.length ?? 0);
  if (colCount === 0 || table.rows.length === 0) return '';

  let colgroupHtml = '';
  if (table.isKeyValue && colCount === 3) {
    colgroupHtml = '<colgroup><col style="width: 36%;"><col style="width: 5%;"><col style="width: 59%;"></colgroup>';
  } else if (table.colWidths && table.colWidths.length === colCount) {
    const totalW = table.colWidths.reduce((sum, w) => sum + w, 0);
    if (totalW > 0) {
      const colCols = table.colWidths.map(w => {
        const pct = Math.max(5, Math.round((w / totalW) * 1000) / 10);
        return `<col style="width: ${pct}%;">`;
      });
      colgroupHtml = `<colgroup>${colCols.join('')}</colgroup>`;
    }
  }

  const cellBorder = table.isKeyValue
    ? 'border: none;'
    : table.hasBorders
      ? 'border: 1px solid #d1d5db;'
      : 'border-bottom: 1px solid #e5e7eb; border-top: none; border-left: none; border-right: none;';
  const tableBorder = table.isKeyValue
    ? 'border: 1px solid #111111;'
    : table.hasBorders ? 'border: 1px solid #d1d5db;' : 'border: none;';

  const rowsHtml: string[] = [];

  for (let r = 0; r < table.rows.length; r++) {
    const row = table.rows[r];
    const cellsHtml: string[] = [];

    for (const cell of row.cells) {
      const isHeader = Boolean(cell.isHeader);
      const tag = isHeader ? 'th' : 'td';
      const cellText = cell.paragraphs.length > 0
        ? cell.paragraphs.map(p => renderFormattedSpans(p)).join('<br>')
        : escapeHtml(cell.text || '');

      const bgStyle = isHeader ? 'background-color: #f8fafc;' : (cell.backgroundColor ? `background-color: ${cell.backgroundColor};` : '');
      const fwStyle = isHeader ? 'font-weight: 600;' : '';
      const keyValueLabelStyle = table.isKeyValue && cell.colIndex === 0 ? 'font-weight: 700;' : '';
      const cellPadding = table.isKeyValue ? '2px 6px' : '8px 12px';
      const cellAlignment = table.isKeyValue && cell.colIndex === 1 ? 'center' : 'left';

      cellsHtml.push(
        `<${tag} style="${cellBorder} padding: ${cellPadding}; text-align: ${cellAlignment}; vertical-align: top; ${bgStyle} ${fwStyle} ${keyValueLabelStyle}">` +
        (cellText || '&nbsp;') +
        `</${tag}>`
      );
    }

    rowsHtml.push(`<tr>${cellsHtml.join('')}</tr>`);
  }

  return (
    `<table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 10.5pt; font-family: inherit; table-layout: fixed; ${tableBorder}">` +
    colgroupHtml +
    `<tbody>${rowsHtml.join('')}</tbody>` +
    `</table>`
  );
}

/**
 * Mode B: Maximum Visual Fidelity
 *
 * The page is reproduced the way the PDF draws it: the extracted page picture
 * is the page, and the extracted text sits on top of it as an invisible but
 * selectable layer. That keeps every detail - fonts, kerning, rules,
 * gradients, vector art - while the text can still be searched, selected and
 * copied. When no page picture is available the mode falls back to rebuilding
 * the page from its shapes, images and text.
 */
function adaptToExactFidelity(ir: PdfDocumentIR): ConvertedPdfDocument {
  let combinedHtml = '';
  let fullRawText = '';
  let imageCount = 0;

  for (let pageIdx = 0; pageIdx < ir.pages.length; pageIdx++) {
    const page = ir.pages[pageIdx];
    fullRawText += (page.rawText || '') + '\n';
    imageCount += page.images.length;

    if (pageIdx > 0) {
      combinedHtml += '<div class="office-page-break office-explicit-page-break" data-explicit-break="1" style="page-break-after: always; display:none;"></div>';
    }

    const isA4 = ir.detectedPageSize === 'A4';
    const targetWidth = isA4 ? 794 : 816;
    const scale = targetWidth / Math.max(1, page.widthPt);
    const targetHeight = Math.round(page.heightPt * scale);
    const containerStyle = `position:relative; width:${targetWidth}px; height:${targetHeight}px; overflow:hidden;`;

    const hasPagePicture = Boolean(page.pageRaster && page.pageRaster.dataUrl);

    // 1. The page itself (z-index 0)
    let backgroundHtml = '';
    if (hasPagePicture) {
      backgroundHtml =
        `<img data-office-page-image="1" src="${page.pageRaster!.dataUrl}" alt="Page ${page.pageNumber}" ` +
        `style="position:absolute;left:0px;top:0px;width:${targetWidth}px;height:${targetHeight}px;margin:0;padding:0;pointer-events:none;z-index:0;object-fit:fill;" />`;
    } else {
      // Vector shapes (z-index: 0, non-interactive background)
      backgroundHtml = page.shapes.map(s => {
        const leftPx = (s.bbox.x * scale).toFixed(2);
        const topPx = (s.bbox.y * scale).toFixed(2);
        const widthPx = (s.bbox.width * scale).toFixed(2);
        const heightPx = (s.bbox.height * scale).toFixed(2);
        const base = `position:absolute;left:${leftPx}px;top:${topPx}px;width:${widthPx}px;height:${heightPx}px;margin:0;padding:0;pointer-events:none;z-index:0;`;
        if (s.kind === 'fill') {
          return `<div data-office-shape="1" data-shape-kind="fill" style="${base}background:${s.color};"></div>`;
        }
        const borderPx = Math.max(1, s.lineWidth * scale);
        return `<div data-office-shape="1" data-shape-kind="stroke" style="${base}box-sizing:border-box;border:${borderPx}px solid ${s.color};"></div>`;
      }).join('');

      // Embedded images (z-index: 1, non-interactive overlay)
      if (page.images.length > 0) {
        backgroundHtml += page.images.map(img => {
          const leftPx = (img.bbox.x * scale).toFixed(2);
          const topPx = (img.bbox.y * scale).toFixed(2);
          const widthPx = (img.bbox.width * scale).toFixed(2);
          const heightPx = (img.bbox.height * scale).toFixed(2);
          return `<img src="${img.dataUrl}" alt="Page Image" style="position:absolute;left:${leftPx}px;top:${topPx}px;width:${widthPx}px;height:${heightPx}px;margin:0;padding:0;pointer-events:none;z-index:1;object-fit:contain;" />`;
        }).join('');
      }
    }

    // 2. Text Segments (z-index 2, interactive & editable)
    const segHtml: string[] = [];
    const allSpans = (page.rawSpans && page.rawSpans.length > 0)
      ? page.rawSpans
      : [
          ...page.paragraphs.flatMap(p => p.lines.flatMap(l => l.spans)),
          ...page.tables.flatMap(t => t.rows.flatMap(r => r.cells.flatMap(c => c.paragraphs.flatMap(p => p.lines.flatMap(l => l.spans)))))
        ];

    const sortedSpans = [...allSpans].sort((a, b) => {
      if (Math.abs(a.baselineY - b.baselineY) > 3) {
        return a.baselineY - b.baselineY;
      }
      return a.bbox.x - b.bbox.x;
    });

    for (const span of sortedSpans) {
      const leftPx = span.bbox.x * scale;
      const topPx = span.bbox.y * scale;
      const fontPx = span.fontSize * scale;

      // Over the page picture the text is already drawn. The layer on top is
      // transparent so the picture shows through, but the text can still be
      // selected and searched.
      const color = hasPagePicture ? 'transparent' : span.color;
      const runStyle = `font-size:${fontPx.toFixed(1)}px;color:${color};font-weight:${span.fontWeight === 'bold' ? '700' : '400'};font-style:${span.fontStyle};`;
      const segStyle = `position:absolute;left:${leftPx.toFixed(1)}px;top:${topPx.toFixed(1)}px;font-family:${span.fontFamily};line-height:1;white-space:pre;z-index:2;cursor:text;`;

      segHtml.push(
        `<div data-office-seg="1" style="${segStyle}">` +
        `<span data-office-run="1" style="${runStyle}">${escapeHtml(span.text)}</span>` +
        `</div>`
      );
    }

    combinedHtml +=
      `<div class="office-pdf-exact" data-office-exact="1"${hasPagePicture ? ' data-page-raster="1"' : ''} data-page-w="${targetWidth}" data-page-h="${targetHeight}" style="${containerStyle}">` +
      backgroundHtml +
      segHtml.join('') +
      `</div>`;
  }

  const cleanRawText = fullRawText.trim();
  const wordCount = cleanRawText ? cleanRawText.split(/\s+/).filter(Boolean).length : 0;

  return {
    title: ir.title,
    html: combinedHtml,
    rawText: cleanRawText,
    pageCount: ir.totalPages,
    wordCount,
    imageCount,
    warnings: ir.warnings,
    conversionMode: 'exact-fidelity',
    settings: {
      size: ir.detectedPageSize,
      orientation: ir.detectedOrientation,
      margins: { top: 0, bottom: 0, left: 0, right: 0 }
    }
  };
}
