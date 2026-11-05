import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Presentation,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  RotateCcw,
  Sparkles,
  Layers
} from 'lucide-react';
import { PresentationDocument } from '../../types/document';
import { validatePdfFile } from '../../services/pdfService';
import { convertPdfToDeck } from '../../services/pdfToDeckService';

interface PdfConversionDialogProps {
  isOpen: boolean;
  initialFile?: File | null;
  onClose: () => void;
  onSuccess: (convertedDoc: PresentationDocument) => void;
  theme?: 'light' | 'dark';
}

export const PdfConversionDialog: React.FC<PdfConversionDialogProps> = ({
  isOpen,
  initialFile = null,
  onClose,
  onSuccess
}) => {
  const [file, setFile] = useState<File | null>(initialFile);
  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);

  // Execution state
  const [status, setStatus] = useState<'idle' | 'converting' | 'completed' | 'error'>('idle');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [progressStage, setProgressStage] = useState<string>('');
  const [result, setResult] = useState<PresentationDocument | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialFile) {
      setFile(initialFile);
      handleFileSelected(initialFile);
    }
  }, [initialFile]);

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
    setProgressPercent(15);
    setProgressStage('Parsing PDF vector structures & layouts...');

    try {
      const progressTimer = setInterval(() => {
        setProgressPercent((p) => Math.min(88, p + 12));
      }, 250);

      const converted = await convertPdfToDeck(file);
      clearInterval(progressTimer);

      setProgressPercent(100);
      setProgressStage('Conversion complete!');
      setResult(converted);
      setStatus('completed');
    } catch (err: any) {
      console.error('PDF to Deck conversion failed', err);
      setErrorMessage(err.message || 'An error occurred during presentation conversion.');
      setStatus('error');
    }
  };

  const handleConfirmOpen = () => {
    if (result) {
      onSuccess(result);
      onClose();
    }
  };

  const brandColor = 'var(--ppt-brand, #d83b01)';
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
        backgroundColor: '#ffffff',
        color: '#1e293b',
        width: 620,
        maxWidth: '92vw',
        maxHeight: '90vh',
        borderRadius: 10,
        boxShadow: '0 20px 48px rgba(0, 0, 0, 0.28), 0 2px 8px rgba(0,0,0,0.12)',
        border: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif"
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 22px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#fafafa'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              background: 'linear-gradient(135deg, #d83b01 0%, #ea580c 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <Presentation size={18} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Convert PDF to Presentation</h2>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                Reconstruct slides, typography, background themes, and vector graphics
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#64748b',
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
          {status === 'idle' && (
            <div>
              {!file ? (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: '2px dashed #cbd5e1',
                    borderRadius: 8,
                    padding: '36px 20px',
                    textAlign: 'center',
                    backgroundColor: '#f8fafc',
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#d83b01';
                    e.currentTarget.style.backgroundColor = '#fff7ed';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#cbd5e1';
                    e.currentTarget.style.backgroundColor = '#f8fafc';
                  }}
                >
                  <UploadCloud size={40} color="#d83b01" style={{ marginBottom: 10 }} />
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#1e293b', marginBottom: 4 }}>
                    Choose a PDF document or drag it here
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    Supports multi-page slides, technical briefs, reports, and pitch decks
                  </div>
                </div>
              ) : (
                <div style={{
                  padding: 16,
                  borderRadius: 8,
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 36,
                      height: 36,
                      borderRadius: 6,
                      backgroundColor: '#fff7ed',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#d83b01'
                    }}>
                      <FileCheck size={20} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: '#1e293b' }}>{file.name}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        {formatFileSize(file.size)} {pageCount > 0 ? `· ${pageCount} Pages` : ''}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setFile(null);
                      setPageCount(0);
                    }}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 4,
                      border: '1px solid #cbd5e1',
                      background: '#fff',
                      cursor: 'pointer',
                      fontSize: 12
                    }}
                  >
                    Change
                  </button>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                style={{ display: 'none' }}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileSelected(e.target.files[0]);
                  }
                }}
              />

              {validationError && (
                <div style={{
                  marginTop: 14,
                  padding: '10px 14px',
                  borderRadius: 6,
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: 13
                }}>
                  <AlertCircle size={18} />
                  <span>{validationError}</span>
                </div>
              )}

              {file && !validationError && (
                <div style={{
                  marginTop: 18,
                  padding: 14,
                  borderRadius: 6,
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  fontSize: 12,
                  color: '#166534',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10
                }}>
                  <CheckCircle2 size={18} color="#16a34a" />
                  <span>Ready to convert {pageCount} PDF pages into widescreen 16:9 slides with editable text and native shapes.</span>
                </div>
              )}
            </div>
          )}

          {status === 'converting' && (
            <div style={{ padding: '30px 10px', textAlign: 'center' }}>
              <div style={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                backgroundColor: '#fff7ed',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#d83b01',
                marginBottom: 16
              }}>
                <Sparkles size={26} />
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 6px', color: '#1e293b' }}>
                Reconstructing Presentation...
              </h3>
              <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px' }}>
                {progressStage}
              </p>

              <div style={{
                height: 8,
                backgroundColor: '#f1f5f9',
                borderRadius: 4,
                overflow: 'hidden',
                maxWidth: 440,
                margin: '0 auto 10px'
              }}>
                <div style={{
                  height: '100%',
                  width: `${progressPercent}%`,
                  backgroundColor: '#d83b01',
                  transition: 'width 0.25s ease'
                }} />
              </div>
              <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>{progressPercent}%</span>
            </div>
          )}

          {status === 'completed' && result && (
            <div style={{ padding: '24px 10px', textAlign: 'center' }}>
              <div style={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                backgroundColor: '#f0fdf4',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#16a34a',
                marginBottom: 14
              }}>
                <CheckCircle2 size={28} />
              </div>
              <h3 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 6px', color: '#1e293b' }}>
                Presentation Successfully Converted!
              </h3>
              <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px' }}>
                Generated <strong>{result.content.slides.length} {result.content.slides.length === 1 ? 'slide' : 'slides'}</strong> from PDF with full editable layers.
              </p>

              <div style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '12px 18px',
                display: 'inline-flex',
                gap: 20,
                fontSize: 12,
                color: '#475569'
              }}>
                <div><strong>Title:</strong> {result.meta.title}</div>
                <div><strong>Slides:</strong> {result.content.slides.length}</div>
                <div><strong>Ratio:</strong> {result.content.aspectRatio}</div>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div style={{ padding: '24px 10px', textAlign: 'center' }}>
              <div style={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                backgroundColor: '#fef2f2',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#dc2626',
                marginBottom: 14
              }}>
                <AlertCircle size={28} />
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 6px', color: '#1e293b' }}>
                Conversion Failed
              </h3>
              <p style={{ fontSize: 13, color: '#dc2626', margin: '0 0 20px' }}>
                {errorMessage}
              </p>
              <button
                onClick={() => setStatus('idle')}
                style={{
                  padding: '8px 18px',
                  borderRadius: 4,
                  backgroundColor: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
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
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'flex-end',
          gap: 10,
          backgroundColor: '#fafafa'
        }}>
          {status !== 'converting' && (
            <button
              onClick={onClose}
              style={{
                padding: '7px 16px',
                borderRadius: 4,
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#475569',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 500
              }}
            >
              Cancel
            </button>
          )}

          {status === 'idle' && (
            <button
              onClick={handleStartConversion}
              disabled={!file || Boolean(validationError) || isValidating}
              style={{
                padding: '7px 20px',
                borderRadius: 4,
                border: 'none',
                backgroundColor: (!file || Boolean(validationError) || isValidating) ? '#cbd5e1' : '#d83b01',
                color: '#ffffff',
                cursor: (!file || Boolean(validationError) || isValidating) ? 'not-allowed' : 'pointer',
                fontSize: 13,
                fontWeight: 600
              }}
            >
              Convert to Presentation
            </button>
          )}

          {status === 'completed' && (
            <button
              onClick={handleConfirmOpen}
              style={{
                padding: '7px 22px',
                borderRadius: 4,
                border: 'none',
                backgroundColor: '#d83b01',
                color: '#ffffff',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600
              }}
            >
              Open Presentation
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
