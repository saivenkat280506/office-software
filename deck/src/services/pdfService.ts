import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as pdfjsLib from 'pdfjs-dist';

export interface PdfValidationResult {
  isValid: boolean;
  error?: string;
  pageCount: number;
  isEncrypted: boolean;
  fileSize: number;
  title?: string;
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

  // Check magic signature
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

  let arrayBuffer: ArrayBuffer;
  if (file instanceof File) {
    arrayBuffer = await file.arrayBuffer();
  } else {
    const copy = new Uint8Array(file.byteLength);
    copy.set(file);
    arrayBuffer = copy.buffer;
  }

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
    } catch {}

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

export async function exportWordElementToPdf(containerEl: HTMLElement, filename: string): Promise<void> {
  const pages = containerEl.querySelectorAll('.office-word-page');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter'
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();

  for (let i = 0; i < pages.length; i++) {
    const pageEl = pages[i] as HTMLElement;
    if (i > 0) pdf.addPage('letter', 'portrait');

    const canvas = await html2canvas(pageEl, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff'
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
  }

  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export async function exportAllSlidesToPdf(
  renderContainer: HTMLElement,
  filename: string
): Promise<Blob> {
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: [960, 540]
  });

  const hiddenContainer = document.getElementById('pdf-export-all-slides');
  const slideElements = hiddenContainer
    ? (Array.from(hiddenContainer.querySelectorAll('.pdf-slide-render-item')) as HTMLElement[])
    : [renderContainer];

  const targets = slideElements.length > 0 ? slideElements : [renderContainer];

  for (let i = 0; i < targets.length; i++) {
    const el = targets[i];
    if (i > 0) {
      pdf.addPage([960, 540], 'landscape');
    }

    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: null
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    pdf.addImage(imgData, 'JPEG', 0, 0, 960, 540);
  }

  // The blob is returned instead of calling jsPDF's own save(): that helper
  // clicks an anchor that is not attached to the document, and the desktop app
  // then stores the file under a generated name instead of the deck name.
  // The caller saves it through the app's own file pipeline.
  const blob = pdf.output('blob');

  if (typeof window !== 'undefined') {
    try {
      (window as any).__lastExportedPdfBlob = blob;
      (window as any).__lastExportedPdfName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
    } catch (e) {}
  }
  return blob;
}
