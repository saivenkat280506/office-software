import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { WordPageSettings } from '../types/document';

export async function exportWordElementToPdf(
  containerEl: HTMLElement,
  filename: string,
  settings?: WordPageSettings
): Promise<void> {
  const pages = Array.from(containerEl.querySelectorAll('.office-word-page')) as HTMLElement[];
  if (pages.length === 0) return;

  const firstPage = pages[0];
  const format = settings?.size === 'A4'
    ? 'a4'
    : settings?.size === 'Legal'
      ? 'legal'
      : firstPage.classList.contains('a4') ? 'a4' : 'letter';
  const orientation = settings?.orientation || (firstPage.classList.contains('landscape') ? 'landscape' : 'portrait');

  const pdf = new jsPDF({
    orientation,
    unit: 'pt',
    format
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();

  for (let i = 0; i < pages.length; i++) {
    const pageEl = pages[i];
    if (i > 0) pdf.addPage(format, orientation);

    const canvas = await html2canvas(pageEl, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      onclone: (clonedDoc: Document) => {
        const pagesContainer = clonedDoc.querySelector('.word-pages-container') as HTMLElement;
        if (pagesContainer) {
          pagesContainer.style.transform = 'none';
        }
      }
    });

    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
  }

  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export async function exportAllSlidesToPdf(
  renderContainer: HTMLElement,
  filename: string
): Promise<void> {
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: [960, 540]
  });

  // Capture slide element
  const canvas = await html2canvas(renderContainer, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff'
  });

  const imgData = canvas.toDataURL('image/jpeg', 0.95);
  pdf.addImage(imgData, 'JPEG', 0, 0, 960, 540);
  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
