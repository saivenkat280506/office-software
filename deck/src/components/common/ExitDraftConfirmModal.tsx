import React, { useEffect } from 'react';
import { Save, Trash2, X, Clock, AlertTriangle } from 'lucide-react';

interface ExitDraftConfirmModalProps {
  isOpen: boolean;
  docTitle: string;
  appType?: 'word' | 'deck';
  onSaveAndExit: () => void | Promise<void>;
  onDiscardAndExit: () => void | Promise<void>;
  onCancel: () => void;
}

export const ExitDraftConfirmModal: React.FC<ExitDraftConfirmModalProps> = ({
  isOpen,
  docTitle,
  appType = 'deck',
  onSaveAndExit,
  onDiscardAndExit,
  onCancel
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      } else if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        onSaveAndExit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel, onSaveAndExit]);

  if (!isOpen) return null;

  const brandColor = appType === 'word' ? 'var(--word-brand, #0f6cbd)' : 'var(--ppt-brand, #d83b01)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-dialog-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        animation: 'fadeIn 0.15s ease'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 480,
          backgroundColor: 'var(--bg-surface, #ffffff)',
          color: 'var(--text-primary, #1e293b)',
          borderRadius: 10,
          border: '1px solid var(--border-subtle, #e2e8f0)',
          boxShadow: '0 24px 48px -12px rgba(0, 0, 0, 0.28), 0 0 0 1px rgba(0, 0, 0, 0.04)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          animation: 'scaleIn 0.18s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        {/* Header bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 20px 12px',
          borderBottom: '1px solid var(--border-subtle, #f1f5f9)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              backgroundColor: `${brandColor}18`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: brandColor
            }}>
              <Clock size={18} />
            </div>
            <h3 id="exit-dialog-title" style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
              Save changes to draft?
            </h3>
          </div>

          <button
            onClick={onCancel}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-tertiary, #94a3b8)',
              padding: 4,
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title="Cancel and continue editing"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content body */}
        <div style={{ padding: '20px 22px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: 'var(--text-primary)' }}>
            Do you want to save your recent changes to <strong>"{docTitle}"</strong> before closing?
          </p>
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: '10px 14px',
            backgroundColor: 'var(--bg-surface-alt, #f8fafc)',
            borderRadius: 6,
            border: '1px solid var(--border-subtle, #e2e8f0)',
            fontSize: 12,
            color: 'var(--text-secondary, #64748b)',
            lineHeight: 1.45
          }}>
            <AlertTriangle size={15} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              If you exit without saving, any draft changes made in this session will be discarded. Saving will keep your presentation safe in your local drafts.
            </span>
          </div>
        </div>

        {/* Footer actions */}
        <div style={{
          padding: '14px 20px',
          backgroundColor: 'var(--bg-surface-alt, #f8fafc)',
          borderTop: '1px solid var(--border-subtle, #e2e8f0)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 10
        }}>
          <button
            onClick={onCancel}
            style={{
              padding: '8px 16px',
              backgroundColor: 'var(--bg-surface, #ffffff)',
              color: 'var(--text-primary, #334155)',
              border: '1px solid var(--border-subtle, #cbd5e1)',
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            Cancel
          </button>

          <button
            onClick={onDiscardAndExit}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              backgroundColor: '#fee2e2',
              color: '#dc2626',
              border: '1px solid #fca5a5',
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            title="Discard unsaved changes and close"
          >
            <Trash2 size={14} />
            Don't Save
          </button>

          <button
            onClick={onSaveAndExit}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 18px',
              backgroundColor: brandColor,
              color: '#ffffff',
              border: 'none',
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              transition: 'all 0.15s ease'
            }}
            title="Save changes to draft and close"
          >
            <Save size={14} />
            Save Draft
          </button>
        </div>
      </div>
    </div>
  );
};
