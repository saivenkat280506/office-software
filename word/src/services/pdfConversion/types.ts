/**
 * Production PDF-to-Word Conversion Engine
 * Core Types & Intermediate Representation (IR)
 */

/**
 * How a PDF becomes a Word document.
 *
 * - 'editable-flow'  the document engine (pdf2docx) rebuilds the file; tables
 *                    and typography survive, headings arrive as formatted text.
 * - 'extract-text'   the text is read from the PDF and rebuilt as tidy blocks:
 *                    real headings, paragraphs, lists and editable tables.
 * - 'exact-fidelity' every page is reproduced exactly as the PDF draws it.
 */
export type PdfConversionMode = 'editable-flow' | 'extract-text' | 'exact-fidelity';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfConversionOptions {
  mode: PdfConversionMode;
  enableOcr?: boolean;
  ocrLanguage?: string;
  signal?: AbortSignal;
  maxPages?: number;
}

export interface PdfConversionProgress {
  stage: 'validating' | 'classifying' | 'extracting' | 'reconstructing' | 'ocr' | 'adapting' | 'complete';
  stageName: string;
  percent: number; // 0 to 100
  currentPage?: number;
  totalPages?: number;
  message?: string;
}

export interface PdfValidationResult {
  isValid: boolean;
  error?: string;
  pageCount: number;
  isEncrypted: boolean;
  fileSize: number;
  title?: string;
}

export interface PdfClassificationResult {
  isScanned: boolean;
  isTextDominant: boolean;
  hasTables: boolean;
  pagesNeedingOcr: number[];
  pageTypes: Array<'text' | 'scanned' | 'mixed'>;
}

export interface PdfSpan {
  text: string;
  bbox: Rect;
  fontSize: number;
  fontFamily: string;
  fontWeight: 'normal' | 'bold' | string;
  fontStyle: 'normal' | 'italic' | string;
  color: string;
  baselineY: number;
}

export interface PdfLine {
  bbox: Rect;
  spans: PdfSpan[];
  text: string;
  isListItem?: boolean;
  listBullet?: string;
}

export interface PdfCell {
  rowIndex: number;
  colIndex: number;
  rowSpan: number;
  colSpan: number;
  bbox: Rect;
  text: string;
  paragraphs: PdfParagraph[];
  borderColor?: string;
  backgroundColor?: string;
  isHeader?: boolean;
}

export interface PdfTable {
  bbox: Rect;
  rows: { cells: PdfCell[] }[];
  colWidths: number[];
  hasBorders: boolean;
  isKeyValue?: boolean;
  rowCount: number;
  colCount: number;
}

export interface PdfParagraph {
  type: 'p' | 'h1' | 'h2' | 'h3' | 'li' | 'blockquote';
  bbox: Rect;
  lines: PdfLine[];
  text: string;
  align: 'left' | 'center' | 'right' | 'justify';
  listType?: 'bullet' | 'number';
  listNumber?: number;
  fontSize: number;
  fontWeight: string;
  fontStyle: string;
  fontFamily: string;
  color: string;
}

export interface PdfImage {
  bbox: Rect;
  dataUrl: string;
  width: number;
  height: number;
  caption?: string;
}

export interface PdfShape {
  kind: 'fill' | 'stroke';
  bbox: Rect;
  color: string;
  lineWidth: number;
}

export interface PdfPageRaster {
  /** The whole page drawn as a PNG. */
  dataUrl: string;
  widthPx: number;
  heightPx: number;
}

export interface PdfPageIR {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  orientation: 'portrait' | 'landscape';
  paragraphs: PdfParagraph[];
  tables: PdfTable[];
  images: PdfImage[];
  shapes: PdfShape[];
  isScanned: boolean;
  rawText: string;
  rawSpans?: PdfSpan[];
  warnings: string[];
  /** A picture of the complete page - the basis of the "exactly as the PDF" mode. */
  pageRaster?: PdfPageRaster;
}

export interface PdfDocumentIR {
  title: string;
  pages: PdfPageIR[];
  totalWords: number;
  totalPages: number;
  warnings: string[];
  detectedPageSize: 'Letter' | 'A4' | 'Legal';
  detectedOrientation: 'portrait' | 'landscape';
  metadata: {
    author?: string;
    creationDate?: string;
    producer?: string;
    hasOcr: boolean;
    ocrLanguagesUsed: string[];
  };
}

export interface ConvertedPdfDocument {
  title: string;
  html: string;
  rawText: string;
  pageCount: number;
  wordCount: number;
  paragraphCount?: number;
  tableCount?: number;
  imageCount?: number;
  warnings?: string[];
  conversionMode: PdfConversionMode;
  header?: { enabled: boolean; text?: string; align?: 'left' | 'center' | 'right' | 'split'; showPageNumber?: boolean };
  footer?: { enabled: boolean; text?: string; align?: 'left' | 'center' | 'right' | 'split'; showPageNumber?: boolean };
  settings?: {
    size: 'A4' | 'Letter' | 'Legal';
    orientation: 'portrait' | 'landscape';
    margins: { top: number; bottom: number; left: number; right: number };
  };
}
