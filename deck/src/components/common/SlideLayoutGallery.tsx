import React from 'react';
import { SlideLayoutType } from '../../types/document';

export interface SlideLayoutItem {
  id: SlideLayoutType;
  label: string;
  renderPreview: () => React.ReactNode;
}

export const SLIDE_LAYOUT_ITEMS: SlideLayoutItem[] = [
  {
    id: 'title',
    label: 'Title Slide',
    renderPreview: () => (
      <svg width="68" height="42" viewBox="0 0 68 42" fill="none">
        <rect width="68" height="42" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
        {/* Title placeholder */}
        <rect x="12" y="14" width="44" height="6" rx="1" fill="#4472c4" />
        {/* Subtitle placeholder */}
        <rect x="18" y="23" width="32" height="4" rx="0.5" fill="#94a3b8" />
      </svg>
    )
  },
  {
    id: 'title-content',
    label: 'Title and Content',
    renderPreview: () => (
      <svg width="68" height="42" viewBox="0 0 68 42" fill="none">
        <rect width="68" height="42" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
        {/* Title bar */}
        <rect x="6" y="5" width="40" height="5" rx="1" fill="#4472c4" />
        {/* Large body */}
        <rect x="6" y="13" width="56" height="23" rx="1" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="0.75" />
        <line x1="10" y1="18" x2="48" y2="18" stroke="#94a3b8" strokeWidth="1" strokeLinecap="round" />
        <line x1="10" y1="23" x2="42" y2="23" stroke="#94a3b8" strokeWidth="1" strokeLinecap="round" />
        <line x1="10" y1="28" x2="52" y2="28" stroke="#94a3b8" strokeWidth="1" strokeLinecap="round" />
      </svg>
    )
  },
  {
    id: 'section-header',
    label: 'Section Header',
    renderPreview: () => (
      <svg width="68" height="42" viewBox="0 0 68 42" fill="none">
        <rect width="68" height="42" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
        <rect x="8" y="16" width="42" height="6" rx="1" fill="#4472c4" />
        <rect x="8" y="25" width="30" height="4" rx="0.5" fill="#94a3b8" />
      </svg>
    )
  },
  {
    id: 'two-content',
    label: 'Two Content',
    renderPreview: () => (
      <svg width="68" height="42" viewBox="0 0 68 42" fill="none">
        <rect width="68" height="42" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
        <rect x="6" y="5" width="40" height="5" rx="1" fill="#4472c4" />
        {/* Two side-by-side columns */}
        <rect x="6" y="13" width="26" height="23" rx="1" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="0.75" />
        <rect x="36" y="13" width="26" height="23" rx="1" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="0.75" />
      </svg>
    )
  },
  {
    id: 'comparison',
    label: 'Comparison',
    renderPreview: () => (
      <svg width="68" height="42" viewBox="0 0 68 42" fill="none">
        <rect width="68" height="42" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
        <rect x="6" y="4" width="40" height="4" rx="1" fill="#4472c4" />
        {/* Column 1 header and box */}
        <rect x="6" y="10" width="26" height="3" rx="0.5" fill="#64748b" />
        <rect x="6" y="15" width="26" height="21" rx="1" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.75" />
        {/* Column 2 header and box */}
        <rect x="36" y="10" width="26" height="3" rx="0.5" fill="#64748b" />
        <rect x="36" y="15" width="26" height="21" rx="1" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.75" />
      </svg>
    )
  },
  {
    id: 'title-only',
    label: 'Title Only',
    renderPreview: () => (
      <svg width="68" height="42" viewBox="0 0 68 42" fill="none">
        <rect width="68" height="42" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
        <rect x="6" y="6" width="45" height="5" rx="1" fill="#4472c4" />
      </svg>
    )
  },
  {
    id: 'blank',
    label: 'Blank',
    renderPreview: () => (
      <svg width="68" height="42" viewBox="0 0 68 42" fill="none">
        <rect width="68" height="42" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
      </svg>
    )
  },
  {
    id: 'content-caption',
    label: 'Content with Caption',
    renderPreview: () => (
      <svg width="68" height="42" viewBox="0 0 68 42" fill="none">
        <rect width="68" height="42" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
        <rect x="6" y="5" width="34" height="4" rx="1" fill="#4472c4" />
        <rect x="6" y="11" width="34" height="25" rx="1" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="0.75" />
        <rect x="44" y="11" width="18" height="4" rx="0.5" fill="#64748b" />
        <rect x="44" y="17" width="18" height="19" rx="0.5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.5" />
      </svg>
    )
  },
  {
    id: 'picture-caption',
    label: 'Picture with Caption',
    renderPreview: () => (
      <svg width="68" height="42" viewBox="0 0 68 42" fill="none">
        <rect width="68" height="42" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
        <rect x="8" y="5" width="52" height="23" rx="1" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="0.75" />
        <circle cx="22" cy="14" r="3" fill="#94a3b8" />
        <polygon points="12,24 24,16 34,24" fill="#64748b" />
        <rect x="8" y="31" width="52" height="5" rx="0.5" fill="#94a3b8" />
      </svg>
    )
  }
];

interface SlideLayoutGalleryProps {
  currentLayout?: SlideLayoutType;
  onSelectLayout: (layout: SlideLayoutType) => void;
  onClose: () => void;
  title?: string;
  anchorRect?: DOMRect | null;
}

export const SlideLayoutGallery: React.FC<SlideLayoutGalleryProps> = ({
  currentLayout,
  onSelectLayout,
  onClose,
  title = 'Office Theme',
  anchorRect
}) => {
  let top = 135;
  let left = 120;
  if (anchorRect) {
    top = anchorRect.bottom + 2;
    left = Math.min(anchorRect.left, window.innerWidth - 320);
    left = Math.max(8, left);
  }

  return (
    <div
      className="ppt-layout-gallery-popover"
      style={{
        position: 'fixed',
        top,
        left,
        backgroundColor: '#ffffff',
        border: '1px solid #d1d5db',
        borderRadius: 6,
        boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
        width: 300,
        zIndex: 9999,
        padding: '10px 12px',
        fontFamily: 'Segoe UI, Aptos, sans-serif'
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #edebe9' }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#605e5c', textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {title}
        </span>
        <button
          onClick={onClose}
          style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 13, color: '#605e5c' }}
        >
          ✕
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 10,
          maxHeight: 380,
          overflowY: 'auto'
        }}
      >
        {SLIDE_LAYOUT_ITEMS.map((item) => {
          const isActive = currentLayout === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectLayout(item.id);
                onClose();
              }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '6px 4px',
                border: isActive ? '2px solid #d83b01' : '1px solid #e2e8f0',
                borderRadius: 4,
                backgroundColor: isActive ? '#fff6f3' : '#f8fafc',
                cursor: 'pointer',
                transition: 'all 0.12s ease',
                outline: 'none'
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = '#f1f5f9';
                  e.currentTarget.style.borderColor = '#94a3b8';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = '#f8fafc';
                  e.currentTarget.style.borderColor = '#e2e8f0';
                }
              }}
              title={item.label}
            >
              <div style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.06))' }}>
                {item.renderPreview()}
              </div>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? '#d83b01' : '#334155',
                  marginTop: 5,
                  textAlign: 'center',
                  lineHeight: 1.2
                }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
