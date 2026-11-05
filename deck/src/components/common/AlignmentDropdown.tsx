import React from 'react';

export interface AlignmentDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRect?: DOMRect | null;
  currentAlign?: 'left' | 'center' | 'right' | 'justify';
  currentVerticalAlign?: 'top' | 'middle' | 'bottom';
  onSelectAlign: (align: 'left' | 'center' | 'right' | 'justify') => void;
  onSelectVerticalAlign: (vAlign: 'top' | 'middle' | 'bottom') => void;
}

export const AlignmentDropdown: React.FC<AlignmentDropdownProps> = ({
  isOpen,
  onClose,
  anchorRect,
  currentAlign = 'left',
  currentVerticalAlign = 'top',
  onSelectAlign,
  onSelectVerticalAlign
}) => {
  if (!isOpen) return null;

  let top = 135;
  let left = 240;
  if (anchorRect) {
    top = anchorRect.bottom + 2;
    left = Math.min(anchorRect.left, window.innerWidth - 220);
    left = Math.max(8, left);
  }

  return (
    <div
      className="office-alignment-popover"
      style={{
        position: 'fixed',
        top,
        left,
        backgroundColor: '#ffffff',
        border: '1px solid #d1d5db',
        borderRadius: 6,
        boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
        width: 200,
        zIndex: 9999,
        padding: '12px 14px',
        fontFamily: 'Segoe UI, Aptos, sans-serif'
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', marginBottom: 10 }}>
        Alignment
      </div>

      {/* 1. Horizontal Alignment */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        {/* Left Align */}
        <button
          onClick={() => {
            onSelectAlign('left');
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 38,
            height: 38,
            borderRadius: 4,
            border: currentAlign === 'left' ? '2px solid #71717a' : '1px solid transparent',
            backgroundColor: currentAlign === 'left' ? '#f4f4f5' : 'transparent',
            cursor: 'pointer'
          }}
          title="Align Left"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <line x1="2" y1="5" x2="18" y2="5" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="2" y1="9" x2="13" y2="9" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="2" y1="13" x2="16" y2="13" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="2" y1="17" x2="11" y2="17" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>

        {/* Center Align */}
        <button
          onClick={() => {
            onSelectAlign('center');
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 38,
            height: 38,
            borderRadius: 4,
            border: currentAlign === 'center' ? '2px solid #71717a' : '1px solid transparent',
            backgroundColor: currentAlign === 'center' ? '#f4f4f5' : 'transparent',
            cursor: 'pointer'
          }}
          title="Align Center"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <line x1="3" y1="5" x2="17" y2="5" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="5" y1="9" x2="15" y2="9" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="2" y1="13" x2="18" y2="13" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="6" y1="17" x2="14" y2="17" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>

        {/* Right Align */}
        <button
          onClick={() => {
            onSelectAlign('right');
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 38,
            height: 38,
            borderRadius: 4,
            border: currentAlign === 'right' ? '2px solid #71717a' : '1px solid transparent',
            backgroundColor: currentAlign === 'right' ? '#f4f4f5' : 'transparent',
            cursor: 'pointer'
          }}
          title="Align Right"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <line x1="2" y1="5" x2="18" y2="5" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="7" y1="9" x2="18" y2="9" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="4" y1="13" x2="18" y2="13" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="9" y1="17" x2="18" y2="17" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>

        {/* Justify */}
        <button
          onClick={() => {
            onSelectAlign('justify');
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 38,
            height: 38,
            borderRadius: 4,
            border: currentAlign === 'justify' ? '2px solid #71717a' : '1px solid transparent',
            backgroundColor: currentAlign === 'justify' ? '#f4f4f5' : 'transparent',
            cursor: 'pointer'
          }}
          title="Justify"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <line x1="2" y1="5" x2="18" y2="5" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="2" y1="9" x2="18" y2="9" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="2" y1="13" x2="18" y2="13" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="2" y1="17" x2="18" y2="17" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div style={{ height: 1, backgroundColor: '#e2e8f0', margin: '12px 0' }} />

      {/* 2. Vertical Alignment */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: 6 }}>
        {/* Top Align */}
        <button
          onClick={() => {
            onSelectVerticalAlign('top');
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 42,
            height: 42,
            borderRadius: 4,
            border: currentVerticalAlign === 'top' ? '2px solid #71717a' : '1px solid transparent',
            backgroundColor: currentVerticalAlign === 'top' ? '#f4f4f5' : 'transparent',
            cursor: 'pointer'
          }}
          title="Top Align"
        >
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            <rect x="2.5" y="2.5" width="17" height="17" rx="3" stroke="#334155" strokeWidth="1.4" />
            <line x1="6" y1="6.5" x2="16" y2="6.5" stroke="#0078d4" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>

        {/* Middle Align */}
        <button
          onClick={() => {
            onSelectVerticalAlign('middle');
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 42,
            height: 42,
            borderRadius: 4,
            border: currentVerticalAlign === 'middle' ? '2px solid #71717a' : '1px solid transparent',
            backgroundColor: currentVerticalAlign === 'middle' ? '#f4f4f5' : 'transparent',
            cursor: 'pointer'
          }}
          title="Middle Align"
        >
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            <rect x="2.5" y="2.5" width="17" height="17" rx="3" stroke="#334155" strokeWidth="1.4" />
            <line x1="6" y1="11" x2="16" y2="11" stroke="#0078d4" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>

        {/* Bottom Align */}
        <button
          onClick={() => {
            onSelectVerticalAlign('bottom');
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 42,
            height: 42,
            borderRadius: 4,
            border: currentVerticalAlign === 'bottom' ? '2px solid #71717a' : '1px solid transparent',
            backgroundColor: currentVerticalAlign === 'bottom' ? '#f4f4f5' : 'transparent',
            cursor: 'pointer'
          }}
          title="Bottom Align"
        >
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            <rect x="2.5" y="2.5" width="17" height="17" rx="3" stroke="#334155" strokeWidth="1.4" />
            <line x1="6" y1="15.5" x2="16" y2="15.5" stroke="#0078d4" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
};
