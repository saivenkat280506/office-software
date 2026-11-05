/**
 * Document Conversion Engine Client
 * Provides unified API for converting PDF, Markdown, HTML, ODT, RTF, LaTeX, and TXT
 * into Word-compatible DOCX with fidelity reporting.
 */

export interface PreservedElements {
  paragraphs: number;
  headings: number;
  tables: number;
  images: number;
  formulas: number;
  metadata_fields: number;
  lists?: number;
}

export interface FidelityReport {
  source_format: string;
  conversion_method: string;
  fallback_triggered: boolean;
  fidelity_score: number;
  preserved_elements: PreservedElements;
  approximations_or_dropped: string[];
  warnings: string[];
  needs_manual_review: boolean;
  manual_review_reason?: string | null;
  processing_time_ms: number;
  timestamp: string;
}

export interface ConversionEngineResult {
  success: boolean;
  filename: string;
  docxBlob?: Blob;
  docxBase64?: string;
  report: FidelityReport;
  errorMessage?: string;
}

export interface ConversionEngineOptions {
  formatHint?: string;
  password?: string;
  ocrLanguage?: string;
  minFidelityThreshold?: number;
  serviceUrl?: string;
}

const DEFAULT_SERVICE_URL = 'http://localhost:8000';

/**
 * Checks if the standalone conversion service is running.
 */
export async function checkConversionServiceHealth(
  serviceUrl: string = DEFAULT_SERVICE_URL
): Promise<{ online: boolean; dependencies?: any }> {
  try {
    const res = await fetch(`${serviceUrl}/health`, { method: 'GET', signal: AbortSignal.timeout(1500) });
    if (res.ok) {
      const data = await res.json();
      return { online: true, dependencies: data.dependencies };
    }
  } catch {
    // Offline or unreachable
  }
  return { online: false };
}

/**
 * Converts any supported document via the Conversion Engine service.
 */
export async function convertDocumentViaEngine(
  file: File | Blob,
  fileName: string = 'document',
  options: ConversionEngineOptions = {}
): Promise<ConversionEngineResult> {
  const serviceUrl = options.serviceUrl || DEFAULT_SERVICE_URL;

  const formData = new FormData();
  formData.append('file', file, fileName);

  if (options.formatHint) formData.append('format_hint', options.formatHint);
  if (options.password) formData.append('password', options.password);
  if (options.ocrLanguage) formData.append('ocr_language', options.ocrLanguage);
  if (options.minFidelityThreshold) {
    formData.append('min_fidelity_threshold', String(options.minFidelityThreshold));
  }

  const response = await fetch(`${serviceUrl}/convert`, {
    method: 'POST',
    body: formData
  });

  if (!response.ok) {
    const errorJson = await response.json().catch(() => ({ detail: response.statusText }));
    throw new Error(errorJson.detail || `Conversion engine error (${response.status})`);
  }

  const data = await response.json();
  
  let docxBlob: Blob | undefined;
  if (data.docx_base64) {
    const byteCharacters = atob(data.docx_base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    docxBlob = new Blob([byteArray], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });
  }

  return {
    success: data.success,
    filename: data.filename || `${fileName}.docx`,
    docxBlob,
    docxBase64: data.docx_base64,
    report: data.report,
    errorMessage: data.error_message
  };
}
