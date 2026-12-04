/**
 * Stage 9: Modular PDF Conversion Pipeline Coordinator
 * Coordinates validation, classification, extraction, table detection, OCR,
 * IR construction, quality validation, and adaptation with real progress & cancellation.
 */
import * as pdfjsLib from 'pdfjs-dist';
import {
  ConvertedPdfDocument,
  PdfConversionOptions,
  PdfConversionProgress,
  PdfDocumentIR,
  PdfPageIR
} from './types';
import { validatePdfFile } from './validator';
import { classifyPdfPages } from './classifier';
import { extractPageContent } from './extractor';
import { detectTablesOnPage } from './tableDetector';
import { reconstructParagraphsAndLayout } from './layoutReconstructor';
import { performLocalOcr } from './ocrService';
import { adaptIrToWordDocument } from './nativeAdapter';

/**
 * Resolution of the page picture used by the "exactly as the PDF" mode.
 * 2x the PDF's own point size is about 144 DPI - sharp on screen and in
 * print, while keeping the document a sane size.
 */
const EXACT_PAGE_RASTER_SCALE = 2;

export async function runPdfConversionPipeline(
  file: File | Uint8Array,
  fileName: string = 'document.pdf',
  options: PdfConversionOptions = { mode: 'editable-flow' },
  onProgress?: (progress: PdfConversionProgress) => void
): Promise<ConvertedPdfDocument> {
  const signal = options.signal;
  const warnings: string[] = [];

  const reportProgress = (
    stage: PdfConversionProgress['stage'],
    stageName: string,
    percent: number,
    currentPage?: number,
    totalPages?: number,
    message?: string
  ) => {
    if (onProgress) {
      onProgress({ stage, stageName, percent, currentPage, totalPages, message });
    }
  };

  if (signal?.aborted) {
    throw new Error('PDF conversion was cancelled by user.');
  }

  // --- STAGE 1: VALIDATION ---
  reportProgress('validating', 'Validating PDF signature and integrity...', 5);
  const validation = await validatePdfFile(file, fileName);
  if (!validation.isValid) {
    throw new Error(validation.error || 'Invalid or unreadable PDF document.');
  }
  if (signal?.aborted) throw new Error('PDF conversion was cancelled by user.');

  // Load PDF with pdfjs-dist
  let arrayBuffer: ArrayBuffer;
  if (file instanceof File) {
    arrayBuffer = await file.arrayBuffer();
  } else {
    const copy = new Uint8Array(file.byteLength);
    copy.set(file);
    arrayBuffer = copy.buffer;
  }

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    useSystemFonts: true
  });
  const pdf = await loadingTask.promise;
  const numPages = options.maxPages ? Math.min(options.maxPages, pdf.numPages) : pdf.numPages;

  // --- STAGE 2: CLASSIFICATION ---
  reportProgress('classifying', 'Classifying document layout and text distribution...', 15, 0, numPages);
  const classification = await classifyPdfPages(pdf);
  if (signal?.aborted) throw new Error('PDF conversion was cancelled by user.');

  if (classification.isScanned && !options.enableOcr) {
    warnings.push('This document appears to be scanned or image-based. Enable OCR to extract editable text.');
  }

  // --- STAGE 3 & 4: EXTRACTION & RECONSTRUCTION PER PAGE ---
  const pagesIR: PdfPageIR[] = [];
  let totalWordsCount = 0;
  let ocrUsed = false;
  const ocrLangs: string[] = [];

  let detectedSize: 'Letter' | 'A4' | 'Legal' = 'Letter';
  let detectedOrientation: 'portrait' | 'landscape' = 'portrait';

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    if (signal?.aborted) throw new Error('PDF conversion was cancelled by user.');

    const pagePercent = Math.round(15 + (pageNum / numPages) * 60);
    reportProgress(
      'extracting',
      `Extracting text geometry and vector graphics (Page ${pageNum} of ${numPages})...`,
      pagePercent,
      pageNum,
      numPages
    );

    const isPageScanned = classification.pageTypes[pageNum - 1] === 'scanned';
    const pdfPage = await pdf.getPage(pageNum);
    const extraction = await extractPageContent(pdfPage, pageNum, {
      renderRaster: isPageScanned || Boolean(options.enableOcr),
      // The mode that keeps the PDF as it is needs a picture of every page,
      // not only of the scanned ones.
      rasterScale: options.mode === 'exact-fidelity' ? EXACT_PAGE_RASTER_SCALE : undefined
    });

    // Page dimension detection
    if (pageNum === 1) {
      detectedOrientation = extraction.orientation;
      const w = extraction.widthPt;
      const h = extraction.heightPt;
      if (Math.abs(w - 595.28) < 15 && Math.abs(h - 841.89) < 15) {
        detectedSize = 'A4';
      } else if (Math.abs(w - 612) < 15 && Math.abs(h - 1008) < 15) {
        detectedSize = 'Legal';
      } else {
        detectedSize = 'Letter';
      }
    }

    let pageSpans = extraction.spans;
    let pageRawText = extraction.rawText;
    const pageWarnings: string[] = [];

    // --- STAGE 5: SELECTIVE OCR ---
    if ((isPageScanned || pageSpans.length === 0) && options.enableOcr) {
      reportProgress(
        'ocr',
        `Performing local OCR on scanned Page ${pageNum}...`,
        pagePercent,
        pageNum,
        numPages
      );
      try {
        if (extraction.images.length > 0 && extraction.images[0].dataUrl) {
          const ocrRes = await performLocalOcr(
            extraction.images[0].dataUrl,
            options.ocrLanguage || 'eng',
            extraction.widthPt,
            extraction.heightPt,
            signal
          );
          ocrUsed = true;
          ocrLangs.push(options.ocrLanguage || 'eng');
          if (ocrRes.warnings.length > 0) pageWarnings.push(...ocrRes.warnings);

          // If OCR produced text, use OCR paragraphs
          if (ocrRes.text) {
            pageRawText = ocrRes.text;
            pageSpans = ocrRes.paragraphs.flatMap(p => p.lines.flatMap(l => l.spans));
          }
        }
      } catch (ocrErr: any) {
        pageWarnings.push(`OCR failed on page ${pageNum}: ${ocrErr.message}`);
      }
    }

    // --- STAGE 4: TABLE DETECTION ---
    reportProgress(
      'reconstructing',
      `Analyzing layout, columns, and tables (Page ${pageNum} of ${numPages})...`,
      pagePercent,
      pageNum,
      numPages
    );

    const { tables, consumedSpanIndices } = detectTablesOnPage(
      extraction.shapes,
      pageSpans,
      extraction.widthPt,
      extraction.heightPt
    );

    // Remaining unconsumed spans belong to regular text flow
    const unconsumedSpans = pageSpans.filter((_, idx) => !consumedSpanIndices.has(idx));

    // --- STAGE 4b: LAYOUT RECONSTRUCTION ---
    const paragraphs = reconstructParagraphsAndLayout(
      unconsumedSpans,
      extraction.widthPt,
      extraction.heightPt
    );

    // The extraction API's raw text follows content-stream order and can join
    // positioned glyph fragments with spaces that do not exist in the PDF.
    // For selectable text, use the geometry-reconstructed reading order as
    // the document text so audits and exports see the same words as the editor.
    const textBlocks = [
      ...paragraphs.map(paragraph => ({ y: paragraph.bbox.y, text: paragraph.text })),
      ...tables.map(table => ({
        y: table.bbox.y,
        text: table.rows.map(row => row.cells.map(cell => cell.text).join('\t')).join('\n')
      }))
    ].filter(block => block.text.trim()).sort((a, b) => a.y - b.y);
    if (textBlocks.length > 0) pageRawText = textBlocks.map(block => block.text).join('\n');

    const pageWords = pageRawText.split(/\s+/).filter(Boolean).length;
    totalWordsCount += pageWords;

    pagesIR.push({
      pageNumber: pageNum,
      widthPt: extraction.widthPt,
      heightPt: extraction.heightPt,
      orientation: extraction.orientation,
      paragraphs,
      tables,
      images: extraction.images,
      shapes: extraction.shapes,
      isScanned: isPageScanned,
      rawText: pageRawText,
      rawSpans: pageSpans,
      warnings: pageWarnings,
      pageRaster: extraction.pageRaster
    });
  }

  // --- STAGE 6 & 7: ASSEMBLE IR & ADAPT TO NATIVE WORD MODEL ---
  reportProgress('adapting', 'Adapting to native Word document model...', 90);

  const documentIR: PdfDocumentIR = {
    title: validation.title || fileName.replace(/\.[^/.]+$/, ''),
    pages: pagesIR,
    totalWords: totalWordsCount,
    totalPages: numPages,
    warnings,
    detectedPageSize: detectedSize,
    detectedOrientation,
    metadata: {
      hasOcr: ocrUsed,
      ocrLanguagesUsed: Array.from(new Set(ocrLangs))
    }
  };

  const convertedDoc = adaptIrToWordDocument(documentIR, options.mode);

  reportProgress('complete', 'Conversion complete!', 100);
  return convertedDoc;
}
