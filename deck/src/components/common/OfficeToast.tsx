import React, { useEffect } from 'react';
import { X, CheckCircle, Info, AlertTriangle, Sparkles } from 'lucide-react';

export interface ToastMessage {
  id: string;
  title: string;
  message?: string;
  type?: 'info' | 'success' | 'warning' | 'office';
}

interface OfficeToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const OfficeToastContainer: React.FC<OfficeToastProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="office-toast-container"
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        pointerEvents: 'none'
      }}
    >
      {toasts.map((toast) => (
        <OfficeToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

const OfficeToastItem: React.FC<{ toast: ToastMessage; onDismiss: (id: string) => void }> = ({ toast, onDismiss }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const brandColor = toast.type === 'success' ? '#107c41' :
                     toast.type === 'warning' ? '#d97706' :
                     toast.type === 'office' ? '#d83b01' : '#0f6cbd';

  const IconComponent = toast.type === 'success' ? CheckCircle :
                        toast.type === 'warning' ? AlertTriangle :
                        toast.type === 'office' ? Sparkles : Info;

  return (
    <div
      className="office-toast-item"
      style={{
        pointerEvents: 'auto',
        backgroundColor: '#ffffff',
        color: '#242424',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.18), 0 2px 6px rgba(0, 0, 0, 0.08)',
        borderLeft: `4px solid ${brandColor}`,
        borderRadius: 6,
        padding: '12px 16px',
        width: 320,
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
        animation: 'slideInToast 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
        fontSize: 12,
        fontFamily: 'Segoe UI, Aptos, sans-serif'
      }}
    >
      <div style={{ color: brandColor, marginTop: 1, flexShrink: 0 }}>
        <IconComponent size={18} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 13, color: '#1f2937', marginBottom: 2 }}>
          {toast.title}
        </div>
        {toast.message && (
          <div style={{ color: '#64748b', lineHeight: 1.4, wordBreak: 'break-word' }}>
            {toast.message}
          </div>
        )}
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        style={{
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          color: '#94a3b8',
          padding: 2,
          marginLeft: 4,
          borderRadius: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
        title="Dismiss"
      >
        <X size={14} />
      </button>
    </div>
  );
};
