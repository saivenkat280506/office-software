/**
 * RTF-to-Word conversion for the editor.
 *
 * RTF stores paragraph alignment (`\qc`, `\qr`, `\qj`), bold/italic runs and
 * font sizes. Importing the file as plain text threw all of that away and
 * showed the raw control words in the document, so the file is converted to
 * DOCX first and then opened with the regular DOCX importer.
 */
import { importDocxFile, ImportedDocx } from './docxService';

export interface ConvertedRtfDocument {
  title: string;
  html: string;
  rawText: string;
  wordCount: number;
  settings?: ImportedDocx['settings'];
}

function base64ToFile(base64: string, filename: string): File {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new File([bytes], filename, {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  });
}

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
      resolve(res.includes(',') ? res.split(',')[1] : res);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Converts an RTF file into an editable document model.
 * Throws when no conversion engine is reachable, so the caller can fall back
 * to a plain text import instead of failing silently.
 */
export async function convertRtfToWord(file: File | Uint8Array): Promise<ConvertedRtfDocument> {
  const fileName = file instanceof File ? file.name : 'document.rtf';
  const title = fileName.replace(/\.[^/.]+$/, '');

  // Strategy 1: Electron IPC (desktop app)
  try {
    const electronAPI = (window as any).electronAPI;
    if (electronAPI?.convertRtfToDocx) {
      const b64 = await fileToBase64(file);
      const res = await electronAPI.convertRtfToDocx({ base64: b64, filename: fileName });
      if (res && res.success && res.docxBase64) {
        const imported = await importDocxFile(base64ToFile(res.docxBase64, `${title}.docx`));
        return {
          title: imported.title || title,
          html: imported.html,
          rawText: imported.rawText,
          wordCount: imported.wordCount,
          settings: imported.settings
        };
      }
    }
  } catch (err) {
    console.warn('Electron RTF conversion failed, trying the dev-server endpoint...', err);
  }

  // Strategy 2: local Vite dev server endpoint (/api/convert-rtf)
  try {
    const bodyPayload = file instanceof File ? file : new Blob([file as any], { type: 'application/rtf' });
    const response = await fetch('/api/convert-rtf', { method: 'POST', body: bodyPayload });
    if (response.ok) {
      const docxBlob = await response.blob();
      if (docxBlob.size > 0) {
        const imported = await importDocxFile(
          new File([docxBlob], `${title}.docx`, {
            type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          })
        );
        return {
          title: imported.title || title,
          html: imported.html,
          rawText: imported.rawText,
          wordCount: imported.wordCount,
          settings: imported.settings
        };
      }
    }
  } catch (err) {
    console.warn('Vite /api/convert-rtf endpoint failed:', err);
  }

  throw new Error('No RTF conversion engine is available.');
}
