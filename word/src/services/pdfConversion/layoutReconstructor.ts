/**
 * Stage 4b: Layout Reconstruction
 * Groups text spans into lines, paragraphs, columns, and sections with correct reading order.
 * Recognizes headings, lists, blockquotes, and column splits.
 */
import { PdfLine, PdfParagraph, PdfSpan, Rect } from './types';

export function reconstructParagraphsAndLayout(
  spans: PdfSpan[],
  pageWidth: number,
  pageHeight: number
): PdfParagraph[] {
  if (spans.length === 0) return [];

  // 1. Detect multi-column layout
  const orderedSpans = orderSpansByReadingOrder(spans, pageWidth, pageHeight);

  // 2. Group sorted spans into horizontal lines
  const lines = groupSpansIntoLines(orderedSpans);

  // 3. Coalesce lines into paragraphs, headings, and lists
  return coalesceLinesIntoParagraphs(lines, pageWidth);
}

/**
 * Sorts spans respecting multi-column layouts (e.g. IEEE papers) and header/title blocks.
 */
function orderSpansByReadingOrder(spans: PdfSpan[], pageWidth: number, pageHeight: number): PdfSpan[] {
  if (spans.length <= 1) return spans;

  const midX = pageWidth / 2;
  const leftMargin = 72;
  const rightMargin = pageWidth - 72;

  // Check if page exhibits a two-column distribution
  let leftColCount = 0;
  let rightColCount = 0;
  let fullWidthCount = 0;

  for (const s of spans) {
    const isFullWidth = s.bbox.width > pageWidth * 0.55 || (s.bbox.x < midX - 40 && s.bbox.x + s.bbox.width > midX + 40);
    if (isFullWidth) {
      fullWidthCount++;
    } else if (s.bbox.x + s.bbox.width <= midX + 20) {
      leftColCount++;
    } else if (s.bbox.x >= midX - 20) {
      rightColCount++;
    }
  }

  const isTwoColumn = leftColCount >= 10 && rightColCount >= 10;

  if (!isTwoColumn) {
    // Normal single-column reading order: top-to-bottom, then left-to-right
    return [...spans].sort((a, b) => {
      const dy = a.baselineY - b.baselineY;
      if (Math.abs(dy) > 4) return dy;
      return a.bbox.x - b.bbox.x;
    });
  }

  // Multi-column sorting:
  // 1. Top full-width spans (titles, abstracts)
  // 2. Left column spans (top-to-bottom)
  // 3. Right column spans (top-to-bottom)
  // 4. Bottom full-width spans (footnotes)
  const topSpans: PdfSpan[] = [];
  const leftCol: PdfSpan[] = [];
  const rightCol: PdfSpan[] = [];
  const bottomSpans: PdfSpan[] = [];

  // Find the top threshold where column split begins
  let topFullWidthBottomY = 0;
  for (const s of spans) {
    const isFullWidth = s.bbox.width > pageWidth * 0.55 || (s.bbox.x < midX - 40 && s.bbox.x + s.bbox.width > midX + 40);
    if (isFullWidth && s.bbox.y < pageHeight * 0.35) {
      topFullWidthBottomY = Math.max(topFullWidthBottomY, s.bbox.y + s.bbox.height);
    }
  }

  for (const s of spans) {
    if (s.bbox.y < topFullWidthBottomY + 4) {
      topSpans.push(s);
    } else if (s.bbox.y > pageHeight * 0.9) {
      bottomSpans.push(s);
    } else if (s.bbox.x + s.bbox.width / 2 < midX) {
      leftCol.push(s);
    } else {
      rightCol.push(s);
    }
  }

  const sortByYThenX = (a: PdfSpan, b: PdfSpan) => {
    const dy = a.baselineY - b.baselineY;
    if (Math.abs(dy) > 4) return dy;
    return a.bbox.x - b.bbox.x;
  };

  topSpans.sort(sortByYThenX);
  leftCol.sort(sortByYThenX);
  rightCol.sort(sortByYThenX);
  bottomSpans.sort(sortByYThenX);

  return [...topSpans, ...leftCol, ...rightCol, ...bottomSpans];
}

/**
 * Groups ordered spans into cohesive horizontal lines.
 */
function groupSpansIntoLines(spans: PdfSpan[]): PdfLine[] {
  const lines: PdfLine[] = [];
  let currentSpans: PdfSpan[] = [];
  let currentBaseline = -1;

  for (const span of spans) {
    if (currentBaseline === -1) {
      currentSpans = [span];
      currentBaseline = span.baselineY;
    } else if (Math.abs(span.baselineY - currentBaseline) <= 3.5) {
      currentSpans.push(span);
    } else {
      if (currentSpans.length > 0) {
        lines.push(buildLineFromSpans(currentSpans));
      }
      currentSpans = [span];
      currentBaseline = span.baselineY;
    }
  }
  if (currentSpans.length > 0) {
    lines.push(buildLineFromSpans(currentSpans));
  }

  return lines;
}

function buildLineFromSpans(spans: PdfSpan[]): PdfLine {
  spans.sort((a, b) => a.bbox.x - b.bbox.x);

  const minX = Math.min(...spans.map(s => s.bbox.x));
  const minY = Math.min(...spans.map(s => s.bbox.y));
  const maxX = Math.max(...spans.map(s => s.bbox.x + s.bbox.width));
  const maxY = Math.max(...spans.map(s => s.bbox.y + s.bbox.height));

  const text = spans.reduce((out, span, index) => {
    const piece = span.text.trim();
    if (!piece) return out;
    if (!out) return piece;
    const previous = spans[index - 1];
    const gap = span.bbox.x - (previous.bbox.x + previous.bbox.width);
    const joinsHyphen = /[-‐‑]$/.test(out) || /^[-‐‑]/.test(piece);
    const likelyWordGap = gap > Math.max(1.25, Math.min(previous.fontSize, span.fontSize) * 0.16);
    return out + (likelyWordGap && !joinsHyphen ? ' ' : '') + piece;
  }, '').trim();

  // Detect list item
  const bulletMatch = text.match(/^([•\u2022\u25cf\u25cb\u25a0\-–—]|\d+[\.\)]|[a-zA-Z][\.\)])\s+/);
  const isListItem = Boolean(bulletMatch);
  const listBullet = bulletMatch ? bulletMatch[1] : undefined;

  return {
    bbox: {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY
    },
    spans,
    text,
    isListItem,
    listBullet
  };
}

/**
 * Coalesces lines into semantic paragraphs, headings, lists, and quotes.
 */
function coalesceLinesIntoParagraphs(lines: PdfLine[], pageWidth: number): PdfParagraph[] {
  const paragraphs: PdfParagraph[] = [];

  let currentLines: PdfLine[] = [];
  let prevLine: PdfLine | null = null;

  const flushParagraph = () => {
    if (currentLines.length === 0) return;

    const firstLine = currentLines[0];
    const allSpans = currentLines.flatMap(l => l.spans);
    const combinedText = currentLines.map(l => l.text).join(' ').trim();

    const minX = Math.min(...currentLines.map(l => l.bbox.x));
    const minY = Math.min(...currentLines.map(l => l.bbox.y));
    const maxX = Math.max(...currentLines.map(l => l.bbox.x + l.bbox.width));
    const maxY = Math.max(...currentLines.map(l => l.bbox.y + l.bbox.height));

    const avgFontSize = allSpans.reduce((sum, s) => sum + s.fontSize, 0) / Math.max(1, allSpans.length);
    const hasBold = allSpans.some(s => s.fontWeight === 'bold');
    const hasItalic = allSpans.some(s => s.fontStyle === 'italic');
    const primaryFamily = allSpans[0]?.fontFamily || 'Arial, sans-serif';
    const primaryColor = allSpans[0]?.color || '#111111';

    // Alignment detection
    const midPoint = (minX + maxX) / 2;
    let align: 'left' | 'center' | 'right' | 'justify' = 'left';
    if (Math.abs(midPoint - pageWidth / 2) < 25 && currentLines.length <= 2) {
      align = 'center';
    } else if (minX > pageWidth * 0.6) {
      align = 'right';
    }

    // Type classification
    let type: 'p' | 'h1' | 'h2' | 'h3' | 'li' | 'blockquote' = 'p';
    if (firstLine.isListItem) {
      type = 'li';
    } else if (avgFontSize >= 18 || (avgFontSize >= 16 && hasBold)) {
      type = 'h1';
    } else if (avgFontSize >= 14 || (avgFontSize >= 13 && hasBold)) {
      type = 'h2';
    } else if (avgFontSize >= 11.5 && hasBold && currentLines.length <= 2) {
      type = 'h3';
    } else if (hasItalic && minX >= 80 && currentLines.length >= 2) {
      type = 'blockquote';
    }

    paragraphs.push({
      type,
      bbox: {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY
      },
      lines: currentLines,
      text: combinedText,
      align,
      fontSize: Math.round(avgFontSize * 10) / 10,
      fontWeight: hasBold ? 'bold' : 'normal',
      fontStyle: hasItalic ? 'italic' : 'normal',
      fontFamily: primaryFamily,
      color: primaryColor,
      listType: firstLine.isListItem ? (/\d+/.test(firstLine.listBullet || '') ? 'number' : 'bullet') : undefined
    });

    currentLines = [];
    prevLine = null;
  };

  for (const line of lines) {
    if (!prevLine) {
      currentLines.push(line);
      prevLine = line;
      continue;
    }

    const dy = line.bbox.y - (prevLine.bbox.y + prevLine.bbox.height);
    const avgLineHeight = Math.max(prevLine.bbox.height, 12);

    // Heuristics to break paragraphs:
    // 1. Explicit list item starts new paragraph
    // 2. Headings (substantially larger font or standalone bold)
    // 3. Gap between lines is greater than 1.5x regular line height
    // 4. Significant indentation change (> 25pt)
    // 5. Significant font size change (>= 3pt) between lines
    const curFont = line.spans[0]?.fontSize || 11;
    const prevFont = prevLine.spans[0]?.fontSize || 11;
    const isBigGap = dy > avgLineHeight * 0.9;
    const isListItem = Boolean(line.isListItem);
    const isHeadingTransition = (curFont >= 14 && prevFont < 14) || (prevFont >= 14 && curFont < 14);
    const isFontShift = Math.abs(curFont - prevFont) >= 3;
    const isIndentShift = Math.abs(line.bbox.x - prevLine.bbox.x) > 30;

    if (isBigGap || isListItem || isHeadingTransition || isFontShift || isIndentShift) {
      flushParagraph();
    }

    currentLines.push(line);
    prevLine = line;
  }
  flushParagraph();

  return paragraphs;
}
