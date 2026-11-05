/**
 * Stage 2: PDF Classification
 * Analyzes pages to classify content type (text-rich, scanned, mixed)
 * and determines if OCR is needed on specific pages.
 */
import * as pdfjsLib from 'pdfjs-dist';
import { PdfClassificationResult } from './types';

export async function classifyPdfPages(pdf: pdfjsLib.PDFDocumentProxy): Promise<PdfClassificationResult> {
  const numPages = pdf.numPages;
  const pageTypes: Array<'text' | 'scanned' | 'mixed'> = [];
  const pagesNeedingOcr: number[] = [];

  let totalTextChars = 0;
  let totalImagesCount = 0;
  let scannedPagesCount = 0;

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    const ops = await page.getOperatorList();

    let pageCharCount = 0;
    for (const item of textContent.items) {
      if ('str' in item) {
        pageCharCount += item.str.trim().length;
      }
    }
    totalTextChars += pageCharCount;

    // Count image paint operations in operator list
    let imagePaints = 0;
    const fnArray = ops.fnArray;
    const OPS: any = ((pdfjsLib as any).OPS) || {};
    const paintImageOps = [
      OPS.paintImageXObject || 85,
      OPS.paintInlineImageXObject || 86,
      OPS.paintImageXObjectGroup || 84,
      OPS.paintImageMaskXObject || 83
    ];

    for (let i = 0; i < fnArray.length; i++) {
      if (paintImageOps.includes(fnArray[i])) {
        imagePaints++;
      }
    }
    totalImagesCount += imagePaints;

    // Classification heuristic:
    // If a page has fewer than 25 characters of digital text, but contains image paint operations
    // or zero vector shapes/text, it is considered scanned.
    if (pageCharCount < 25 && imagePaints > 0) {
      pageTypes.push('scanned');
      pagesNeedingOcr.push(pageNum);
      scannedPagesCount++;
    } else if (pageCharCount >= 25 && imagePaints > 0) {
      pageTypes.push('mixed');
    } else {
      pageTypes.push('text');
    }
  }

  const isScanned = scannedPagesCount > 0 && scannedPagesCount >= Math.ceil(numPages / 2);
  const isTextDominant = totalTextChars > 50 && scannedPagesCount === 0;

  return {
    isScanned,
    isTextDominant,
    hasTables: false, // will be confirmed by table detector
    pagesNeedingOcr,
    pageTypes
  };
}
