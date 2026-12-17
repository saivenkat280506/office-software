import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Layers,
  Settings2,
  Eye,
  FileEdit,
  Table as TableIcon
} from 'lucide-react';
import {
  ConvertedPdfDocument,
  PdfConversionMode,
  PdfConversionProgress,
  validatePdfFile,
  convertPdfToWord
} from '../../services/pdfToWordService';

interface PdfConversionDialogProps {
  isOpen: boolean;
  initialFile?: File | null;
  onClose: () => void;
  onSuccess: (convertedDoc: ConvertedPdfDocument) => void;
  theme?: 'light' | 'dark';
}

export const PdfConversionDialog: React.FC<PdfConversionDialogProps> = ({
  isOpen,
  initialFile = null,
  onClose,
  onSuccess,
  theme = 'light'
}) => {
  const [file, setFile] = useState<File | null>(initialFile);
  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);

  // Settings
  const [mode, setMode] = useState<PdfConversionMode>('extract-text');
  const [enableOcr, setEnableOcr] = useState<boolean>(false);
  const [ocrLanguage, setOcrLanguage] = useState<string>('eng');

  // Execution state
  const [status, setStatus] = useState<'idle' | 'converting' | 'completed' | 'error'>('idle');
  const [progress, setProgress] = useState<PdfConversionProgress | null>(null);
  const [result, setResult] = useState<ConvertedPdfDocument | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-validate whenever file changes
  useEffect(() => {
    if (initialFile) {
      setFile(initialFile);
      handleFileSelected(initialFile);
    }
  }, [initialFile]);

  // The dialog stays mounted while it is closed, so its state has to be reset
  // when it is opened again. Otherwise the second PDF opens onto the result
  // of the first one.
  useEffect(() => {
    if (isOpen) {
      setStatus('idle');
      setResult(null);
      setErrorMessage(null);
      setProgress(null);
      setValidationError(null);
      setPageCount(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFileSelected = async (selectedFile: File) => {
    setFile(selectedFile);
    setValidationError(null);
    setResult(null);
    setStatus('idle');
    setIsValidating(true);

    try {
      const val = await validatePdfFile(selectedFile, selectedFile.name);
      if (!val.isValid) {
        setValidationError(val.error || 'Invalid PDF file.');
        setPageCount(0);
      } else {
        setPageCount(val.pageCount);
      }
    } catch (e: any) {
      setValidationError(e?.message || 'Error validating PDF.');
    } finally {
      setIsValidating(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const dropped = e.dataTransfer.files[0];
      if (dropped.name.toLowerCase().endsWith('.pdf')) {
        handleFileSelected(dropped);
      } else {
        setValidationError('Please select a valid .pdf file.');
      }
    }
  };

  const handleStartConversion = async () => {
    if (!file) return;

    setStatus('converting');
    setErrorMessage(null);
    setProgress({
      stage: 'validating',
      stageName: 'Starting conversion pipeline...',
      percent: 0
    });

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const converted = await convertPdfToWord(
        file,
        {
          mode,
          enableOcr,
          ocrLanguage,
          signal: controller.signal
        },
        (p) => setProgress(p)
      );

      setResult(converted);
      setStatus('completed');
    } catch (err: any) {
      if (controller.signal.aborted) {
        setStatus('idle');
        setProgress(null);
      } else {
        console.error('PDF conversion failed', err);
        setErrorMessage(err.message || 'An error occurred during conversion.');
        setStatus('error');
      }
    } finally {
      abortControllerRef.current = null;
    }
  };

  const handleCancelConversion = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStatus('idle');
    setProgress(null);
  };

  const handleConfirmOpen = () => {
    if (result) {
      onSuccess(result);
      onClose();
    }
  };

  const brandColor = '#0f6cbd';
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.55)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10000,
      backdropFilter: 'blur(3px)'
    }}>
      <div style={{
        backgroundColor: 'var(--bg-surface, #ffffff)',
        color: 'var(--text-primary, #1e1e1e)',
        width: 660,
        maxWidth: '92vw',
        maxHeight: '90vh',
        borderRadius: 10,
        boxShadow: '0 20px 48px rgba(0, 0, 0, 0.28), 0 2px 8px rgba(0,0,0,0.12)',
        border: '1px solid var(--border-subtle, #d2d0ce)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif"
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 22px',
          borderBottom: '1px solid var(--border-subtle, #e1dfdd)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: 'var(--bg-surface-alt, #faf9f8)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              background: 'linear-gradient(135deg, #0f6cbd 0%, #0078d4 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <FileText size={18} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Convert PDF to Word</h2>
              <span style={{ fontSize: 12, color: 'var(--text-secondary, #605e5c)' }}>
                Extract the text into a tidy document, or keep every page exactly as the PDF drew it
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-secondary, #605e5c)',
              padding: 6,
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
          {/* STATE 1: IDLE / CONFIGURATION */}
          {status === 'idle' && (
            <div>
              {/* File Dropzone / Selected info */}
              {!file ? (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: '2px dashed var(--border-subtle, #0f6cbd)',
                    borderRadius: 8,
                    padding: '36px 20px',
                    textAlign: 'center',
                    backgroundColor: 'var(--bg-surface-alt, #f3f9fd)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    marginBottom: 18
                  }}
                >
                  <UploadCloud size={40} color={brandColor} style={{ margin: '0 auto 10px', display: 'block' }} />
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                    Choose a PDF file or drag & drop here
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                    Supports multi-page documents, reports, receipts, academic papers, and scanned files
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileSelected(e.target.files[0]);
                      }
                    }}
                  />
                </div>
              ) : (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  backgroundColor: 'var(--bg-surface-alt, #f8f9fa)',
                  border: '1px solid var(--border-subtle, #e1dfdd)',
                  borderRadius: 8,
                  marginBottom: 18
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <FileText size={28} color="#c42b1c" />
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{file.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {formatFileSize(file.size)} • {isValidating ? 'Validating...' : `${pageCount} page(s)`}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setFile(null);
                      setValidationError(null);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: brandColor,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Change File
                  </button>
                </div>
              )}

              {/* Validation Error Alert */}
              {validationError && (
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '10px 14px',
                  backgroundColor: '#fde7e9',
                  border: '1px solid #f9c0c4',
                  borderRadius: 6,
                  color: '#a80000',
                  fontSize: 13,
                  marginBottom: 16
                }}>
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                  <div>{validationError}</div>
                </div>
              )}

              {/* Conversion Mode Selection */}
              <div style={{ marginBottom: 18 }}>
                <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 8 }}>
                  Conversion Mode
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {/* Mode A: Extract the text */}
                  <div
                    onClick={() => setMode('extract-text')}
                    style={{
                      border: mode === 'extract-text' ? `2px solid ${brandColor}` : '1px solid var(--border-subtle, #d2d0ce)',
                      borderRadius: 8,
                      padding: 14,
                      backgroundColor: mode === 'extract-text' ? 'rgba(15, 108, 189, 0.05)' : 'var(--bg-surface)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 13.5 }}>
                        <FileEdit size={16} color={brandColor} />
                        Extract the text
                      </div>
                      <span style={{
                        fontSize: 10,
                        fontWeight: 700,
                        backgroundColor: '#0f6cbd',
                        color: '#fff',
                        padding: '1px 6px',
                        borderRadius: 3
                      }}>
                        DEFAULT
                      </span>
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.45 }}>
                      Turns the PDF into tidy, flowing Word content: paragraphs, headings, lists and real editable tables. Best for rewriting, copying and everyday editing.
                    </p>
                  </div>

                  {/* Mode B: Keep the PDF as it is */}
                  <div
                    onClick={() => setMode('exact-fidelity')}
                    style={{
                      border: mode === 'exact-fidelity' ? `2px solid ${brandColor}` : '1px solid var(--border-subtle, #d2d0ce)',
                      borderRadius: 8,
                      padding: 14,
                      backgroundColor: mode === 'exact-fidelity' ? 'rgba(15, 108, 189, 0.05)' : 'var(--bg-surface)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 13.5 }}>
                        <Eye size={16} color={brandColor} />
                        Keep it exactly as the PDF
                      </div>
                      <span style={{
                        fontSize: 10,
                        fontWeight: 600,
                        backgroundColor: 'var(--bg-surface-alt, #e1dfdd)',
                        color: 'var(--text-primary)',
                        padding: '1px 6px',
                        borderRadius: 3
                      }}>
                        EXACT
                      </span>
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.45 }}>
                      Every page is reproduced the way the PDF draws it — fonts, spacing, rules, colours and images — page for page. The text stays selectable on top.
                    </p>
                  </div>
                </div>
              </div>

              {/* OCR Option */}
              <div style={{
                padding: '12px 16px',
                backgroundColor: 'var(--bg-surface-alt, #f8f9fa)',
                border: '1px solid var(--border-subtle, #e1dfdd)',
                borderRadius: 8,
                marginBottom: 16
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                    <input
                      type="checkbox"
                      checked={enableOcr}
                      onChange={(e) => setEnableOcr(e.target.checked)}
                      style={{ width: 16, height: 16, accentColor: brandColor }}
                    />
                    <span>Enable Local OCR for Scanned Pages / Bitmaps</span>
                  </label>
                  {enableOcr && (
                    <select
                      value={ocrLanguage}
                      onChange={(e) => setOcrLanguage(e.target.value)}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 4,
                        border: '1px solid var(--border-subtle, #d2d0ce)',
                        fontSize: 12,
                        backgroundColor: 'var(--bg-surface)'
                      }}
                    >
                      <option value="eng">English (eng)</option>
                      <option value="osd">Script & Orientation (osd)</option>
                    </select>
                  )}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={14} color="#107c10" />
                  <span>Offline Tesseract Engine — 100% processed locally on this device.</span>
                </div>
              </div>
            </div>
          )}

          {/* STATE 2: CONVERTING (REAL PROGRESS & CANCELLATION) */}
          {status === 'converting' && (
            <div style={{ padding: '24px 10px', textAlign: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8, color: 'var(--text-primary)' }}>
                {progress?.stageName || 'Processing PDF...'}
              </div>

              {progress?.currentPage && progress?.totalPages && (
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
                  Page {progress.currentPage} of {progress.totalPages}
                </div>
              )}

              {/* Real Progress Bar */}
              <div style={{
                width: '100%',
                height: 8,
                backgroundColor: 'var(--bg-surface-alt, #e1dfdd)',
                borderRadius: 4,
                overflow: 'hidden',
                margin: '16px 0 24px'
              }}>
                <div style={{
                  width: `${progress?.percent || 5}%`,
                  height: '100%',
                  backgroundColor: brandColor,
                  borderRadius: 4,
                  transition: 'width 0.25s ease'
                }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <button
                  onClick={handleCancelConversion}
                  style={{
                    padding: '8px 20px',
                    borderRadius: 4,
                    border: '1px solid var(--border-subtle, #d2d0ce)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    fontSize: 13,
                    fontWeight: 500,
                    cursor: 'pointer'
                  }}
                >
                  Cancel Conversion
                </button>
              </div>
            </div>
          )}

          {/* STATE 3: COMPLETED SUMMARY */}
          {status === 'completed' && result && (
            <div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 16px',
                backgroundColor: '#dff6dd',
                border: '1px solid #b6e9b4',
                borderRadius: 6,
                color: '#107c10',
                fontSize: 14,
                fontWeight: 600,
                marginBottom: 18
              }}>
                <CheckCircle2 size={20} />
                <span>PDF successfully converted into a Word document!</span>
              </div>

              {/* Metrics Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 12,
                marginBottom: 18,
                textAlign: 'center'
              }}>
                <div style={{ padding: '12px 8px', backgroundColor: 'var(--bg-surface-alt, #f8f9fa)', borderRadius: 6, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: brandColor }}>{result.pageCount}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Pages</div>
                </div>
                <div style={{ padding: '12px 8px', backgroundColor: 'var(--bg-surface-alt, #f8f9fa)', borderRadius: 6, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: brandColor }}>{result.wordCount}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Words</div>
                </div>
                <div style={{ padding: '12px 8px', backgroundColor: 'var(--bg-surface-alt, #f8f9fa)', borderRadius: 6, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: brandColor }}>{result.tableCount || 0}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Tables</div>
                </div>
                <div style={{ padding: '12px 8px', backgroundColor: 'var(--bg-surface-alt, #f8f9fa)', borderRadius: 6, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: brandColor }}>{result.conversionMode === 'exact-fidelity' ? 'Fidelity' : 'Flow'}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Mode</div>
                </div>
              </div>

              {/* Warnings / Diagnostics */}
              {result.warnings && result.warnings.length > 0 && (
                <div style={{
                  padding: '10px 14px',
                  backgroundColor: '#fff4ce',
                  border: '1px solid #ffe380',
                  borderRadius: 6,
                  fontSize: 12,
                  marginBottom: 16
                }}>
                  <div style={{ fontWeight: 600, color: '#795b00', marginBottom: 4 }}>Conversion Diagnostics:</div>
                  <ul style={{ margin: 0, paddingLeft: 18, color: '#795b00' }}>
                    {result.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* STATE 4: ERROR */}
          {status === 'error' && (
            <div style={{ padding: '16px 8px', textAlign: 'center' }}>
              <AlertCircle size={36} color="#c42b1c" style={{ margin: '0 auto 12px', display: 'block' }} />
              <div style={{ fontSize: 15, fontWeight: 600, color: '#c42b1c', marginBottom: 6 }}>
                Conversion Failed
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', maxWidth: 460, margin: '0 auto 20px' }}>
                {errorMessage}
              </p>
              <button
                onClick={() => setStatus('idle')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 18px',
                  borderRadius: 4,
                  border: 'none',
                  backgroundColor: brandColor,
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <RotateCcw size={14} /> Try Again
              </button>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div style={{
          padding: '14px 22px',
          borderTop: '1px solid var(--border-subtle, #e1dfdd)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 12,
          backgroundColor: 'var(--bg-surface-alt, #faf9f8)'
        }}>
          {status === 'idle' && (
            <>
              <button
                onClick={onClose}
                style={{
                  padding: '7px 16px',
                  borderRadius: 4,
                  border: '1px solid var(--border-subtle, #d2d0ce)',
                  backgroundColor: 'var(--bg-surface, #ffffff)',
                  color: 'var(--text-primary)',
                  fontSize: 13,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                disabled={!file || Boolean(validationError) || isValidating}
                onClick={handleStartConversion}
                style={{
                  padding: '7px 20px',
                  borderRadius: 4,
                  border: 'none',
                  backgroundColor: (!file || Boolean(validationError) || isValidating) ? '#c8c6c4' : brandColor,
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: (!file || Boolean(validationError) || isValidating) ? 'not-allowed' : 'pointer'
                }}
              >
                Convert to Word
              </button>
            </>
          )}

          {status === 'completed' && (
            <>
              <button
                onClick={() => setStatus('idle')}
                style={{
                  padding: '7px 16px',
                  borderRadius: 4,
                  border: '1px solid var(--border-subtle, #d2d0ce)',
                  backgroundColor: 'var(--bg-surface, #ffffff)',
                  color: 'var(--text-primary)',
                  fontSize: 13,
                  cursor: 'pointer'
                }}
              >
                Convert Another
              </button>
              <button
                onClick={handleConfirmOpen}
                style={{
                  padding: '7px 20px',
                  borderRadius: 4,
                  border: 'none',
                  backgroundColor: brandColor,
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Open in Editor
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
