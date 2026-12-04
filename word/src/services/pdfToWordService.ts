/**
 * Production-Quality PDF-to-Word Conversion Service
 * Integrates industry-standard pdf2docx engine (PyMuPDF + python-docx) with
 * client-side Mammoth/OpenXML import and graceful client-side fallback.
 */
import {
  ConvertedPdfDocument,
  PdfConversionOptions,
  PdfConversionProgress
} from './pdfConversion/types';
import { runPdfConversionPipeline } from './pdfConversion/pipeline';
import { importDocxFile } from './docxService';
import * as pdfjsLib from 'pdfjs-dist';

export * from './pdfConversion/types';
export * from './pdfConversion/validator';
export * from './pdfConversion/classifier';
export * from './pdfConversion/ocrService';
export * from './pdfConversion/tableDetector';
export * from './pdfConversion/extractor';
export * from './pdfConversion/layoutReconstructor';
export * from './pdfConversion/nativeAdapter';
export * from './pdfConversion/pipeline';

function report(
  onProgress: ((p: PdfConversionProgress) => void) | undefined,
  stage: PdfConversionProgress['stage'],
  stageName: string,
  percent: number,
  message?: string
) {
  onProgress?.({
    stage,
    stageName,
    percent,
    message: message || stageName
  });
}

/** Detect pdf2docx's nested/merged-cell output that Mammoth cannot represent
 * as a stable editable table. Complex transaction forms are reconstructed
 * from the source PDF's text geometry instead of opening a scrambled table.
 */
export function shouldUseNativePdfLayout(html: string): boolean {
  const hasNestedTables = /<table\b[^>]*>[\s\S]*?<table\b/i.test(html);
  const mergedCellCount = (html.match(/\browspan\s*=/gi) || []).length;
  const rowCount = (html.match(/<tr\b/gi) || []).length;
  return hasNestedTables && mergedCellCount >= 3 && rowCount >= 8;
}

export interface PdfTextQuality {
  sourceWordCount: number;
  importedWordCount: number;
  sourceCoverage: number;
  pages: number;
  textPages: number;
}

function wordTokens(text: string): string[] {
  return text.toLocaleLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) || [];
}

function calculateTokenCoverage(sourceTokens: string[], importedText: string): number {
  if (sourceTokens.length === 0) return 1;
  const importedCounts = new Map<string, number>();
  for (const token of wordTokens(importedText)) importedCounts.set(token, (importedCounts.get(token) || 0) + 1);
  let matched = 0;
  for (const token of sourceTokens) {
    const available = importedCounts.get(token) || 0;
    if (available > 0) {
      matched++;
      importedCounts.set(token, available - 1);
    }
  }
  return matched / sourceTokens.length;
}

export function calculatePdfTextCoverage(sourceText: string, importedText: string): number {
  return calculateTokenCoverage(wordTokens(sourceText), importedText);
}

/**
 * Compare the generated DOCX text with text independently extracted from the
 * source PDF. This catches successful-but-lossy conversions that used to be
 * accepted silently. Coverage is multiset-based so repeated words matter.
 */
export async function auditPdfDocxText(
  file: File | Uint8Array,
  importedText: string,
  maxPages?: number
): Promise<PdfTextQuality> {
  const bytes = file instanceof File ? new Uint8Array(await file.arrayBuffer()) : new Uint8Array(file);
  const pdf = await pdfjsLib.getDocument({ data: bytes, useSystemFonts: true }).promise;
  const pageLimit = Math.min(pdf.numPages, maxPages || pdf.numPages);
  const sourceTokens: string[] = [];
  let sourceWordCount = 0;
  let textPages = 0;

  try {
    for (let pageNumber = 1; pageNumber <= pageLimit; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items.map(item => 'str' in item ? item.str : '').join(' ');
      const tokens = wordTokens(pageText);
      if (tokens.length > 0) textPages++;
      sourceWordCount += tokens.length;
      for (const token of tokens) sourceTokens.push(token);
    }
  } finally {
    await pdf.destroy();
  }

  const importedTokens = wordTokens(importedText);

  return {
    sourceWordCount,
    importedWordCount: importedTokens.length,
    sourceCoverage: calculateTokenCoverage(sourceTokens, importedText),
    pages: pageLimit,
    textPages
  };
}

function countHtml(html: string, tag: string): number {
  return (html.match(new RegExp(`<${tag}\\b`, 'gi')) || []).length;
}

async function buildDocxConversion(
  docxFile: File,
  sourceFile: File | Uint8Array,
  fileName: string,
  options: PdfConversionOptions,
  onProgress?: (progress: PdfConversionProgress) => void
): Promise<ConvertedPdfDocument> {
  const cleanTitle = fileName.replace(/\.[^/.]+$/, '');
  const imported = await importDocxFile(docxFile);
  const quality = await auditPdfDocxText(sourceFile, imported.rawText, options.maxPages);

  if (shouldUseNativePdfLayout(imported.html) ||
      (options.enableOcr && quality.textPages < quality.pages) ||
      (quality.sourceWordCount >= 20 && quality.sourceCoverage < 0.82)) {
    report(onProgress, 'reconstructing', 'Repairing conversion quality', 80,
      'The DOCX conversion lost source content or produced unstable tables; rebuilding from PDF page geometry...');
    const rebuilt = await runPdfConversionPipeline(sourceFile, fileName, options, onProgress);
    if (quality.sourceCoverage < 0.82 && quality.sourceWordCount >= 20) {
      rebuilt.warnings = [...(rebuilt.warnings || []),
        `The DOCX conversion preserved ${Math.round(quality.sourceCoverage * 100)}% of source text; the document was rebuilt from PDF geometry.`];
    }
    return rebuilt;
  }

  const warnings: string[] = [];
  if (quality.textPages < quality.pages) {
    warnings.push(`${quality.pages - quality.textPages} page(s) contain no extractable text. Enable OCR for scanned pages.`);
  }
  if (quality.sourceWordCount >= 20 && quality.sourceCoverage < 0.97) {
    warnings.push(`Text audit found ${Math.round((1 - quality.sourceCoverage) * 100)}% of source words missing from the editable DOCX.`);
  }

  report(onProgress, 'complete', 'Complete', 100, 'Conversion completed successfully.');
  return {
    title: cleanTitle,
    html: imported.html,
    rawText: imported.rawText,
    pageCount: quality.pages,
    wordCount: imported.wordCount,
    paragraphCount: countHtml(imported.html, 'p'),
    tableCount: countHtml(imported.html, 'table'),
    imageCount: countHtml(imported.html, 'img'),
    warnings,
    conversionMode: 'editable-flow',
    settings: imported.settings
  };
}

// Helper to convert base64 to File
function base64ToFile(base64: string, filename: string): File {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], filename, {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  });
}

// Helper to convert File/Uint8Array to base64
async function fileToBase64(file: File | Uint8Array): Promise<string> {
  if (file instanceof Uint8Array) {
    let binary = '';
    const chunk = 8192;
    for (let i = 0; i < file.length; i += chunk) {
      binary += String.fromCharCode.apply(null, Array.from(file.subarray(i, i + chunk)));
    }
    return btoa(binary);
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = reader.result as string;
      const b64 = res.includes(',') ? res.split(',')[1] : res;
      resolve(b64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Converts a PDF file into a Word Document.
 * Uses pdf2docx (most popular GitHub engine) for real tables, headings, and flowable paragraphs,
 * with seamless fallback to client-side pipeline.
 */
export async function convertPdfToWord(
  file: File | Uint8Array,
  options: PdfConversionOptions = { mode: 'editable-flow' },
  onProgress?: (progress: PdfConversionProgress) => void
): Promise<ConvertedPdfDocument> {
  const fileName = file instanceof File ? file.name : 'document.pdf';
  const cleanTitle = fileName.replace(/\.[^/.]+$/, '');

  // Visual Fidelity is an explicit geometry-preserving mode. Do not send it
  // through the desktop/server DOCX flow path, which can flatten coordinates
  // into ordinary paragraphs and tables before the selected mode is applied.
  if (options.mode === 'exact-fidelity') {
    report(onProgress, 'validating', 'Preparing visual-fidelity conversion', 5, 'Preserving page geometry directly from the source PDF...');
    return runPdfConversionPipeline(file, fileName, options, onProgress);
  }

  // "Extract the text" rebuilds the document from the PDF's own structure, so
  // the headings, paragraphs, lists and tables arrive as real editable blocks
  // instead of the flattened paragraphs the document engine produces.
  let extractedText: ConvertedPdfDocument | null = null;
  if (options.mode === 'extract-text') {
    report(onProgress, 'extracting', 'Extracting the text and its structure', 35, 'Reading headings, paragraphs, lists and tables from the PDF...');
    extractedText = await runPdfConversionPipeline(file, fileName, options, onProgress);
    if (extractedText.wordCount > 0 && (extractedText.paragraphCount || 0) > 0) {
      return extractedText;
    }
    // The PDF carries no selectable text (a scan, for instance). The document
    // engine still recovers some of those, so it gets its turn below.
    report(onProgress, 'extracting', 'Looking for a text layer', 45, 'This PDF has no selectable text - trying the document engine...');
  }

  report(onProgress, 'validating', 'Validating PDF', 15, 'Initializing high-fidelity PDF to Word converter (pdf2docx)...');

  // Strategy 1: Electron IPC (Desktop App)
  try {
    const electronAPI = (window as any).electronAPI;
    if (electronAPI?.convertPdfToDocx) {
      report(onProgress, 'extracting', 'Extracting Layout', 45, 'Converting PDF layout, tables & text with pdf2docx engine...');

      const b64 = await fileToBase64(file);
      const res = await electronAPI.convertPdfToDocx({ base64: b64, filename: fileName });
      if (res && res.success && res.docxBase64) {
        report(onProgress, 'adapting', 'Adapting Document', 85, 'Importing generated DOCX into Word editor model...');

        const docxFile = base64ToFile(res.docxBase64, res.filename || `${cleanTitle}.docx`);
        return await buildDocxConversion(docxFile, file, fileName, options, onProgress);
      }
    }
  } catch (electronErr) {
    console.warn('Electron pdf2docx IPC failed, trying HTTP conversion endpoints...', electronErr);
  }

  // Strategy 2: Local Vite Dev Server endpoint (/api/convert-pdf)
  try {
    report(onProgress, 'extracting', 'Extracting Layout', 50, 'Processing PDF layout and tables via pdf2docx engine...');

    const bodyPayload = file instanceof File ? file : new Blob([file as any], { type: 'application/pdf' });
    const response = await fetch('/api/convert-pdf', {
      method: 'POST',
      body: bodyPayload
    });

    if (response.ok) {
      const docxBlob = await response.blob();
      if (docxBlob.size > 0) {
        report(onProgress, 'adapting', 'Adapting Document', 85, 'Importing converted DOCX into Word editor model...');

        const docxFile = new File([docxBlob], `${cleanTitle}.docx`, {
          type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        });
        return await buildDocxConversion(docxFile, file, fileName, options, onProgress);
      }
    }
  } catch (apiErr) {
    console.warn('Vite /api/convert-pdf endpoint failed, checking FastAPI backend...', apiErr);
  }

  // Strategy 3: Dedicated FastAPI Backend (http://127.0.0.1:8000/convert)
  try {
    const formData = new FormData();
    const pdfBlob = file instanceof File ? file : new Blob([file as any], { type: 'application/pdf' });
    formData.append('file', pdfBlob, fileName);

    const apiRes = await fetch('http://127.0.0.1:8000/convert', {
      method: 'POST',
      body: formData
    });

    if (apiRes.ok) {
      const data = await apiRes.json();
      if (data.success && data.docx_base64) {
        report(onProgress, 'adapting', 'Adapting Document', 90, 'Importing converted DOCX into Word editor model...');

        const docxFile = base64ToFile(data.docx_base64, `${cleanTitle}.docx`);
        return await buildDocxConversion(docxFile, file, fileName, options, onProgress);
      }
    }
  } catch (backendErr) {
    console.warn('FastAPI backend conversion failed, falling back to client-side pipeline...', backendErr);
  }

  // Strategy 4: Fallback client-side pipeline
  return extractedText ?? await runPdfConversionPipeline(file, fileName, options, onProgress);
}
