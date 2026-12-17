/**
 * Stage 4: Table Detection
 * Detects bordered and columnar tables from vector path geometry and text alignments.
 * Reconstructs genuine semantic table grids (rows, cells, column widths).
 */
import { PdfCell, PdfLine, PdfParagraph, PdfShape, PdfSpan, PdfTable, Rect } from './types';

interface DetectedGrid {
  bbox: Rect;
  xCoords: number[];
  yCoords: number[];
  hasBorders: boolean;
  isKeyValue?: boolean;
}

/**
 * Detects tables from vector borders and structured columnar text.
 * Returns the detected tables and the set of text spans that belong to those tables.
 */
export function detectTablesOnPage(
  shapes: PdfShape[],
  textSpans: PdfSpan[],
  pageWidth: number,
  pageHeight: number
): { tables: PdfTable[]; consumedSpanIndices: Set<number> } {
  const tables: PdfTable[] = [];
  const consumedSpanIndices = new Set<number>();

  // 1. Detect grids from vector border shapes (strokes & thin fills)
  const grids = findBorderedGrids(shapes, pageWidth, pageHeight);

  // 2. Also detect unbordered tabular blocks if not overlapping existing grids
  const alignmentGrids = findAlignmentGrids(textSpans, grids, pageWidth, pageHeight);
  grids.push(...alignmentGrids);

  // 3. Receipts and transaction confirmations often use a single outer
  // rectangle with repeated `label : value` rows instead of drawing a full
  // cell grid. Detect that pattern explicitly so editable-flow conversion
  // produces a real label/colon/value table rather than a paragraph of concatenated
  // fields.
  // A key/value form can have one outer border but no internal grid lines.
  // Replace any coarse rectangle/alignment grid that covers the same block;
  // otherwise its single wide cell layout wins and merges labels with values.
  const keyValueGrids = findKeyValueGrids(textSpans, grids, pageWidth, pageHeight);
  for (const keyValueGrid of keyValueGrids) {
    for (let i = grids.length - 1; i >= 0; i--) {
      const grid = grids[i];
      const overlapW = Math.max(0, Math.min(grid.bbox.x + grid.bbox.width, keyValueGrid.bbox.x + keyValueGrid.bbox.width) - Math.max(grid.bbox.x, keyValueGrid.bbox.x));
      const overlapH = Math.max(0, Math.min(grid.bbox.y + grid.bbox.height, keyValueGrid.bbox.y + keyValueGrid.bbox.height) - Math.max(grid.bbox.y, keyValueGrid.bbox.y));
      const smallerArea = Math.min(grid.bbox.width * grid.bbox.height, keyValueGrid.bbox.width * keyValueGrid.bbox.height);
      if (smallerArea > 0 && (overlapW * overlapH) / smallerArea >= 0.65) grids.splice(i, 1);
    }
    grids.push(keyValueGrid);
  }

  // 3. For each detected grid, populate cells with corresponding text spans
  for (const grid of grids) {
    const rowCount = grid.yCoords.length - 1;
    const colCount = grid.xCoords.length - 1;

    if (rowCount < 1 || colCount < 2) continue;

    const rows: { cells: PdfCell[] }[] = [];
    let tableHasAnyText = false;
    const candidateConsumed = new Set<number>();

    for (let r = 0; r < rowCount; r++) {
      const y0 = grid.yCoords[r];
      const y1 = grid.yCoords[r + 1];
      const cells: PdfCell[] = [];

      for (let c = 0; c < colCount; c++) {
        const x0 = grid.xCoords[c];
        const x1 = grid.xCoords[c + 1];
        const cellBox: Rect = {
          x: x0,
          y: y0,
          width: Math.max(10, x1 - x0),
          height: Math.max(10, y1 - y0)
        };

        // Find spans falling inside this cell
        const cellSpans: PdfSpan[] = [];
        textSpans.forEach((span, idx) => {
          if (consumedSpanIndices.has(idx) || candidateConsumed.has(idx)) return;
          const spanMidX = span.bbox.x + span.bbox.width / 2;
          const spanMidY = span.bbox.y + span.bbox.height / 2;

          // Check if span center is inside cell bounds (with small tolerance)
          if (
            spanMidX >= x0 - 2 &&
            spanMidX <= x1 + 2 &&
            spanMidY >= y0 - 3 &&
            spanMidY <= y1 + 3
          ) {
            cellSpans.push(span);
            candidateConsumed.add(idx);
          }
        });

        if (cellSpans.length > 0) tableHasAnyText = true;

        // Group cell spans into lines and paragraphs
        cellSpans.sort((a, b) => {
          const dy = a.baselineY - b.baselineY;
          if (Math.abs(dy) > 3) return dy;
          return a.bbox.x - b.bbox.x;
        });

        const cellText = cellSpans.map(s => s.text).join(' ').trim();
        const cellLines: PdfLine[] = [];
        if (cellSpans.length > 0) {
          cellLines.push({
            bbox: cellBox,
            spans: cellSpans,
            text: cellText
          });
        }

        const cellParagraphs: PdfParagraph[] = cellLines.length > 0 ? [{
          type: 'p',
          bbox: cellBox,
          lines: cellLines,
          text: cellText,
          align: 'left',
          fontSize: cellSpans[0]?.fontSize || 10,
          fontWeight: cellSpans[0]?.fontWeight || 'normal',
          fontStyle: cellSpans[0]?.fontStyle || 'normal',
          fontFamily: cellSpans[0]?.fontFamily || 'Arial, sans-serif',
          color: cellSpans[0]?.color || '#111111'
        }] : [];

        cells.push({
          rowIndex: r,
          colIndex: c,
          rowSpan: 1,
          colSpan: 1,
          bbox: cellBox,
          text: cellText,
          paragraphs: cellParagraphs,
          isHeader: !grid.isKeyValue && r === 0 && cellSpans.some(s => s.fontWeight === 'bold')
        });
      }
      rows.push({ cells });
    }

    // Only keep if the table actually contains text in cells
    if (tableHasAnyText) {
      candidateConsumed.forEach(idx => consumedSpanIndices.add(idx));

      const colWidths: number[] = [];
      for (let c = 0; c < colCount; c++) {
        colWidths.push(grid.xCoords[c + 1] - grid.xCoords[c]);
      }

      tables.push({
        bbox: grid.bbox,
        rows,
        colWidths,
        hasBorders: grid.hasBorders,
        isKeyValue: grid.isKeyValue,
        rowCount,
        colCount
      });
    }
  }

  return { tables, consumedSpanIndices };
}

/**
 * Finds grid rectangles from horizontal and vertical vector border lines.
 */
function findBorderedGrids(shapes: PdfShape[], pageWidth: number, pageHeight: number): DetectedGrid[] {
  const grids: DetectedGrid[] = [];

  const hLines: Rect[] = [];
  const vLines: Rect[] = [];

  for (const s of shapes) {
    const { x, y, width, height } = s.bbox;
    // Discard off-page vector graphics
    if (x < -2 || y < -2 || x > pageWidth + 2 || y > pageHeight + 2) continue;

    // Horizontal line: wide and thin
    if (width >= 35 && height <= 3) {
      hLines.push(s.bbox);
    }
    // Vertical line: tall and narrow
    else if (height >= 15 && width <= 3) {
      vLines.push(s.bbox);
    }
  }

  if (hLines.length < 2) return grids;

  // Cluster nearby horizontal lines by Y
  hLines.sort((a, b) => a.y - b.y);
  const yClusters: { y: number; minX: number; maxX: number }[] = [];
  for (const line of hLines) {
    const existing = yClusters.find(c => Math.abs(c.y - line.y) <= 4);
    if (existing) {
      existing.minX = Math.min(existing.minX, line.x);
      existing.maxX = Math.max(existing.maxX, line.x + line.width);
    } else {
      yClusters.push({ y: line.y, minX: line.x, maxX: line.x + line.width });
    }
  }
  yClusters.sort((a, b) => a.y - b.y);

  // Group consecutive horizontal lines that overlap horizontally (3 or more lines)
  let currentGroup: { y: number; minX: number; maxX: number }[] = [];
  for (let i = 0; i < yClusters.length; i++) {
    const c = yClusters[i];
    if (currentGroup.length === 0) {
      currentGroup.push(c);
    } else {
      const prev = currentGroup[currentGroup.length - 1];
      const dy = c.y - prev.y;
      const overlapX = Math.min(c.maxX, prev.maxX) - Math.max(c.minX, prev.minX);
      // Consecutive rows are typically 10pt to 65pt apart and share horizontal span
      if (dy >= 10 && dy <= 65 && overlapX >= 40) {
        currentGroup.push(c);
      } else {
        if (currentGroup.length >= 3) {
          processYGroup(currentGroup, vLines, grids);
        }
        currentGroup = [c];
      }
    }
  }
  if (currentGroup.length >= 3) {
    processYGroup(currentGroup, vLines, grids);
  }

  return grids;
}

function processYGroup(
  yGroup: { y: number; minX: number; maxX: number }[],
  vLines: Rect[],
  grids: DetectedGrid[]
) {
  const topY = yGroup[0].y;
  const bottomY = yGroup[yGroup.length - 1].y;
  const minX = Math.max(...yGroup.map(c => c.minX));
  const maxX = Math.min(...yGroup.map(c => c.maxX));

  if (maxX - minX < 50) return;

  // Find vertical lines spanning between topY and bottomY
  const spanningV = vLines.filter(vl => {
    return vl.x >= minX - 5 && vl.x <= maxX + 5 &&
           vl.y <= topY + 20 && (vl.y + vl.height) >= bottomY - 20;
  });

  const xCoords: number[] = [minX];
  spanningV.forEach(vl => {
    if (!xCoords.some(x => Math.abs(x - vl.x) <= 6)) {
      xCoords.push(vl.x);
    }
  });
  if (!xCoords.some(x => Math.abs(x - maxX) <= 6)) {
    xCoords.push(maxX);
  }
  xCoords.sort((a, b) => a - b);

  if (xCoords.length >= 2) {
    grids.push({
      bbox: {
        x: xCoords[0],
        y: topY,
        width: xCoords[xCoords.length - 1] - xCoords[0],
        height: bottomY - topY
      },
      xCoords,
      yCoords: yGroup.map(c => c.y),
      hasBorders: true
    });
  }
}

interface SpanCluster {
  x: number;
  endX: number;
  text: string;
  spans: PdfSpan[];
}

/**
 * Detects columnar alignment tables without explicit full borders.
 * Requires genuine horizontal gutter whitespace between columns and consistent
 * multi-column alignment across at least 3 consecutive rows.
 */
function findAlignmentGrids(
  textSpans: PdfSpan[],
  existingGrids: DetectedGrid[],
  pageWidth: number,
  pageHeight: number
): DetectedGrid[] {
  const grids: DetectedGrid[] = [];
  // Group spans into lines by baseline
  const linesMap = new Map<number, PdfSpan[]>();
  for (const span of textSpans) {
    // Skip spans already inside a bordered grid. A grid with a single column
    // never becomes a table, so it must not hide the text from the alignment
    // detector below.
    const insideGrid = existingGrids.some(g =>
      g.xCoords.length >= 3 &&
      g.yCoords.length >= 2 &&
      span.bbox.x >= g.bbox.x &&
      span.bbox.x + span.bbox.width <= g.bbox.x + g.bbox.width &&
      span.bbox.y >= g.bbox.y &&
      span.bbox.y + span.bbox.height <= g.bbox.y + g.bbox.height
    );
    if (insideGrid) continue;

    let key = Array.from(linesMap.keys()).find(k => Math.abs(k - span.baselineY) <= 3);
    if (key === undefined) {
      key = span.baselineY;
      linesMap.set(key, []);
    }
    linesMap.get(key)!.push(span);
  }

  const sortedBaselines = Array.from(linesMap.keys()).sort((a, b) => a - b);
  const multiColLines: { y: number; clusters: SpanCluster[] }[] = [];

  for (const y of sortedBaselines) {
    // Exclude header and footer single lines
    if (y < 45 || y > pageHeight - 45) continue;

    const rawSpans = linesMap.get(y)!.sort((a, b) => a.bbox.x - b.bbox.x);
    const clusters: SpanCluster[] = [];
    let curCluster: SpanCluster | null = null;

    for (const s of rawSpans) {
      if (!curCluster) {
        curCluster = { x: s.bbox.x, endX: s.bbox.x + s.bbox.width, text: s.text, spans: [s] };
      } else {
        const gap = s.bbox.x - curCluster.endX;
        // Words separated by standard space (< 18pt) belong to the same cell/phrase
        if (gap < 18) {
          curCluster.endX = Math.max(curCluster.endX, s.bbox.x + s.bbox.width);
          curCluster.text += ' ' + s.text;
          curCluster.spans.push(s);
        } else {
          clusters.push(curCluster);
          curCluster = { x: s.bbox.x, endX: s.bbox.x + s.bbox.width, text: s.text, spans: [s] };
        }
      }
    }
    if (curCluster) clusters.push(curCluster);

    // Only lines with at least 2 distinct clusters separated by gutters count as multi-column
    if (clusters.length >= 2) {
      multiColLines.push({ y, clusters });
    }
  }

  if (multiColLines.length < 3) return grids;

  // Group consecutive multi-column lines into candidate table blocks
  let block: { y: number; clusters: SpanCluster[] }[] = [];
  for (let i = 0; i < multiColLines.length; i++) {
    const item = multiColLines[i];
    if (block.length === 0) {
      block.push(item);
    } else {
      const prev = block[block.length - 1];
      const dy = item.y - prev.y;
      if (dy >= 10 && dy <= 38) {
        block.push(item);
      } else {
        if (block.length >= 3) {
          validateAndBuildAlignmentGrid(block, grids, pageWidth);
        }
        block = [item];
      }
    }
  }
  if (block.length >= 3) {
    validateAndBuildAlignmentGrid(block, grids, pageWidth);
  }

  return grids;
}

function validateAndBuildAlignmentGrid(
  block: { y: number; clusters: SpanCluster[] }[],
  grids: DetectedGrid[],
  pageWidth: number
) {
  // Find distinct column channel start positions
  const allX = block.flatMap(l => l.clusters.map(c => c.x));
  const channels: { mean: number; items: number[] }[] = [];

  for (const x of allX) {
    const existing = channels.find(ch => Math.abs(ch.mean - x) <= 16);
    if (existing) {
      existing.items.push(x);
      existing.mean = existing.items.reduce((a, b) => a + b, 0) / existing.items.length;
    } else {
      channels.push({ mean: x, items: [x] });
    }
  }

  // Filter channels that appear in at least 45% of lines in the block
  const validChannels = channels.filter(ch => ch.items.length >= Math.ceil(block.length * 0.45));
  validChannels.sort((a, b) => a.mean - b.mean);

  if (validChannels.length < 2) return;

  // Verify that channels have distinct horizontal spacing (at least 35pt apart)
  for (let i = 1; i < validChannels.length; i++) {
    if (validChannels[i].mean - validChannels[i - 1].mean < 35) return;
  }

  const minX = Math.max(36, validChannels[0].mean - 6);
  const maxX = Math.min(pageWidth - 36, Math.max(...block.flatMap(l => l.clusters.map(c => c.endX))) + 6);

  const xCoords = [minX, ...validChannels.slice(1).map(c => c.mean), maxX];
  const baselines = block.map(l => l.y);
  const yCoords = [baselines[0] - 12];
  for (let i = 1; i < baselines.length; i++) {
    yCoords.push((baselines[i - 1] + baselines[i]) / 2);
  }
  yCoords.push(baselines[baselines.length - 1] + 12);

  grids.push({
    bbox: {
      x: minX,
      y: yCoords[0],
      width: maxX - minX,
      height: yCoords[yCoords.length - 1] - yCoords[0]
    },
    xCoords,
    yCoords,
    hasBorders: false
  });
}

function findKeyValueGrids(
  textSpans: PdfSpan[],
  existingGrids: DetectedGrid[],
  pageWidth: number,
  pageHeight: number
): DetectedGrid[] {
  const lines = new Map<number, PdfSpan[]>();
  for (const span of textSpans) {
    if (span.text.trim() === ':') continue;
    let key = Array.from(lines.keys()).find(y => Math.abs(y - span.baselineY) <= 3);
    if (key === undefined) {
      key = span.baselineY;
      lines.set(key, []);
    }
    lines.get(key)!.push(span);
  }

  const rows = Array.from(lines.entries())
    .map(([y, spans]) => ({ y, spans: spans.sort((a, b) => a.bbox.x - b.bbox.x) }))
    .filter(row => row.y >= 45 && row.y <= pageHeight - 45);

  if (rows.length < 3) return [];

  // A key/value form has a highly repeated left label start and a repeated
  // colon/value channel to its right. Use rounded bins to tolerate minor PDF
  // font positioning drift.
  const xFrequency = new Map<number, number>();
  for (const row of rows) {
    const seen = new Set<number>();
    for (const span of row.spans) {
      const x = Math.round(span.bbox.x / 5) * 5;
      if (!seen.has(x)) {
        xFrequency.set(x, (xFrequency.get(x) || 0) + 1);
        seen.add(x);
      }
    }
  }

  const leftCandidates = [...xFrequency.entries()]
    .filter(([, count]) => count >= Math.max(3, Math.ceil(rows.length * 0.45)))
    .sort((a, b) => b[1] - a[1])
    .map(([x]) => x);

  for (const leftBin of leftCandidates) {
    const candidateRows = rows.filter(row => {
      const label = row.spans.find(span => Math.abs(span.bbox.x - leftBin) <= 8);
      if (!label) return false;

      const colon = textSpans.find(span =>
        span.text.trim() === ':' && Math.abs(span.baselineY - row.y) <= 3 && span.bbox.x > label.bbox.x + label.bbox.width + 20
      );
      if (!colon) return false;

      // Values may be empty; the repeated colon channel is the stronger
      // signal and still supports blank fields in a form or receipt.
      return true;
    });

    if (candidateRows.length < 3) continue;

    const colonSpans = textSpans.filter(span =>
      span.text.trim() === ':' && candidateRows.some(row => Math.abs(row.y - span.baselineY) <= 3)
    );
    if (colonSpans.length < 3) continue;

    const colonX = colonSpans.reduce((sum, span) => sum + span.bbox.x, 0) / colonSpans.length;
    const maxX = Math.max(
      ...candidateRows.flatMap(row => row.spans.map(span => span.bbox.x + span.bbox.width)),
      colonX + 12
    );
    let minX = Math.max(0, leftBin - 8);
    const dividerX = Math.min(maxX - 20, colonX - 10);
    if (dividerX <= minX + 25 || maxX <= dividerX + 20) continue;

    const sortedRows = [...candidateRows].sort((a, b) => a.y - b.y);
    const yCoords = [sortedRows[0].y - 12];
    for (let i = 1; i < sortedRows.length; i++) {
      yCoords.push((sortedRows[i - 1].y + sortedRows[i].y) / 2);
    }
    yCoords.push(sortedRows[sortedRows.length - 1].y + 12);

    let bbox = {
      x: minX,
      y: yCoords[0],
      width: Math.min(pageWidth - minX, maxX + 8 - minX),
      height: yCoords[yCoords.length - 1] - yCoords[0]
    };
    const enclosingBorder = existingGrids.find(grid => {
      if (!grid.hasBorders) return false;
      const overlapW = Math.max(0, Math.min(grid.bbox.x + grid.bbox.width, bbox.x + bbox.width) - Math.max(grid.bbox.x, bbox.x));
      const overlapH = Math.max(0, Math.min(grid.bbox.y + grid.bbox.height, bbox.y + bbox.height) - Math.max(grid.bbox.y, bbox.y));
      return bbox.width * bbox.height > 0 && (overlapW * overlapH) / (bbox.width * bbox.height) >= 0.85;
    });
    if (enclosingBorder) {
      minX = enclosingBorder.bbox.x;
      bbox = { ...enclosingBorder.bbox };
    }

    const valueStarts = sortedRows.flatMap(row => row.spans)
      .filter(span => span.bbox.x > colonX + 12)
      .map(span => span.bbox.x);
    const valueX = valueStarts.length
      ? valueStarts.reduce((sum, x) => sum + x, 0) / valueStarts.length
      : colonX + 24;
    const colonRight = Math.max(colonX + 8, Math.min(valueX - 8, colonX + 14));
    const rightEdge = bbox.x + bbox.width;
    const leftEdge = bbox.x;
    return [{
      bbox,
      xCoords: [leftEdge, dividerX, colonRight, rightEdge],
      yCoords,
      hasBorders: false,
      isKeyValue: true
    }];
  }

  return [];
}
