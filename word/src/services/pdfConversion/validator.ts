/**
 * Stage 1: PDF Validation
 * Validates PDF signature, encryption, integrity, and readability.
 */
import * as pdfjsLib from 'pdfjs-dist';
import { PdfValidationResult } from './types';

// Ensure worker is configured if in browser
if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
  } catch {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
  }
}

export async function validatePdfFile(file: File | Uint8Array, fileName: string = 'document.pdf'): Promise<PdfValidationResult> {
  const fileSize = file instanceof File ? file.size : file.byteLength;

  if (fileSize === 0) {
    return {
      isValid: false,
      error: 'The selected PDF file is completely empty (0 bytes).',
      pageCount: 0,
      isEncrypted: false,
      fileSize: 0
    };
  }

  // 1. Check PDF Magic Header (%PDF-)
  let headerBytes: Uint8Array;
  if (file instanceof File) {
    const slice = file.slice(0, 1024);
    const buf = await slice.arrayBuffer();
    headerBytes = new Uint8Array(buf);
  } else {
    headerBytes = file.subarray(0, Math.min(1024, file.byteLength));
  }

  const headerStr = String.fromCharCode(...headerBytes);
  if (!headerStr.includes('%PDF-')) {
    return {
      isValid: false,
      error: 'Invalid file signature. The file does not appear to be a valid PDF document.',
      pageCount: 0,
      isEncrypted: false,
      fileSize
    };
  }

  // 2. Read whole buffer safely
  let arrayBuffer: ArrayBuffer;
  if (file instanceof File) {
    arrayBuffer = await file.arrayBuffer();
  } else {
    const copy = new Uint8Array(file.byteLength);
    copy.set(file);
    arrayBuffer = copy.buffer;
  }

  // 3. Test readability and encryption with pdfjs-dist
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer),
      useSystemFonts: true
    });

    const pdf = await loadingTask.promise;
    const pageCount = pdf.numPages;

    let title: string | undefined;
    try {
      const meta = await pdf.getMetadata();
      const info = meta.info as Record<string, any> | undefined;
      if (info && typeof info.Title === 'string' && info.Title.trim()) {
        title = info.Title.trim();
      }
    } catch {
      // metadata extraction is optional
    }

    if (!title) {
      title = fileName.replace(/\.[^/.]+$/, '');
    }

    if (pageCount === 0) {
      return {
        isValid: false,
        error: 'PDF contains 0 pages.',
        pageCount: 0,
        isEncrypted: false,
        fileSize,
        title
      };
    }

    return {
      isValid: true,
      pageCount,
      isEncrypted: false,
      fileSize,
      title
    };
  } catch (err: any) {
    const msg = (err && err.message) || String(err);
    const isEncrypted = err?.name === 'PasswordException' || msg.toLowerCase().includes('password') || msg.toLowerCase().includes('encrypted');

    if (isEncrypted) {
      return {
        isValid: false,
        error: 'The PDF is password-protected or encrypted. Please remove encryption to convert.',
        pageCount: 0,
        isEncrypted: true,
        fileSize
      };
    }

    return {
      isValid: false,
      error: `Malformed or unreadable PDF: ${msg}`,
      pageCount: 0,
      isEncrypted: false,
      fileSize
    };
  }
}
