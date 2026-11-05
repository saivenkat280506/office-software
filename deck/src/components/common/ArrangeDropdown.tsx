import React, { useState } from 'react';

export interface ArrangeDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRect?: DOMRect | null;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onAlign: (type: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  onRotate: (deg: number) => void;
  onToggleSelectionPane: () => void;
}

export const ArrangeDropdown: React.FC<ArrangeDropdownProps> = ({
  isOpen,
  onClose,
  anchorRect,
  onBringToFront,
  onSendToBack,
  onBringForward,
  onSendBackward,
  onAlign,
  onRotate,
  onToggleSelectionPane
}) => {
  const [activeSubMenu, setActiveSubMenu] = useState<'align' | 'rotate' | null>(null);

  if (!isOpen) return null;

  let top = 135;
  let left = 550;
  if (anchorRect) {
    top = anchorRect.bottom + 2;
    left = Math.min(anchorRect.left, window.innerWidth - 270);
    left = Math.max(8, left);
  }

  return (
    <div
      className="office-arrange-popover"
      style={{
        position: 'fixed',
        top,
        left,
        backgroundColor: '#ffffff',
        border: '1px solid #d1d5db',
        borderRadius: 6,
        boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
        width: 260,
        zIndex: 9999,
        padding: '8px 0',
        fontFamily: 'Segoe UI, Aptos, sans-serif'
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* 1. Order Objects */}
      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', padding: '4px 16px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
        Order Objects
      </div>

      <button
        className="arrange-item"
        onClick={() => { onBringToFront(); onClose(); }}
        style={itemStyle}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="2" y="2" width="9" height="9" rx="1.5" stroke="#f59e0b" strokeWidth="1.2" fill="#fffbeb" />
            <rect x="5" y="5" width="9" height="9" rx="1.5" stroke="#0078d4" strokeWidth="1.5" fill="#ffffff" />
          </svg>
          Bring to Front
        </span>
        <span style={shortcutStyle}>⌘+Shift+F</span>
      </button>

      <button
        className="arrange-item"
        onClick={() => { onSendToBack(); onClose(); }}
        style={itemStyle}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="5" y="5" width="9" height="9" rx="1.5" stroke="#0078d4" strokeWidth="1.2" fill="#eff6ff" />
            <rect x="2" y="2" width="9" height="9" rx="1.5" stroke="#64748b" strokeWidth="1.5" fill="#ffffff" />
          </svg>
          Send to Back
        </span>
        <span style={shortcutStyle}>⌘+Shift+Option+[</span>
      </button>

      <button
        className="arrange-item"
        onClick={() => { onBringForward(); onClose(); }}
        style={itemStyle}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="2" y="2" width="8" height="8" rx="1" stroke="#f59e0b" strokeWidth="1.2" fill="#fffbeb" />
            <rect x="6" y="6" width="8" height="8" rx="1" stroke="#0078d4" strokeWidth="1.2" fill="#ffffff" />
          </svg>
          Bring Forward
        </span>
        <span style={shortcutStyle}>⌘+Shift+Option+F</span>
      </button>

      <button
        className="arrange-item"
        onClick={() => { onSendBackward(); onClose(); }}
        style={itemStyle}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="6" y="6" width="8" height="8" rx="1" stroke="#0078d4" strokeWidth="1.2" fill="#eff6ff" />
            <rect x="2" y="2" width="8" height="8" rx="1" stroke="#f59e0b" strokeWidth="1.2" fill="#ffffff" />
          </svg>
          Send Backward
        </span>
        <span style={shortcutStyle}>⌘+Shift+Option+B</span>
      </button>

      <div style={{ height: 1, backgroundColor: '#f1f5f9', margin: '6px 0' }} />

      {/* 2. Group Objects */}
      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', padding: '4px 16px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
        Group Objects
      </div>

      <button
        className="arrange-item"
        style={{ ...itemStyle, color: '#94a3b8', cursor: 'default' }}
        disabled
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="2" y="2" width="5" height="5" stroke="#94a3b8" strokeWidth="1" strokeDasharray="1.5 1.5" />
            <rect x="9" y="9" width="5" height="5" stroke="#94a3b8" strokeWidth="1" strokeDasharray="1.5 1.5" />
          </svg>
          Group
        </span>
      </button>

      <button
        className="arrange-item"
        style={{ ...itemStyle, color: '#94a3b8', cursor: 'default' }}
        disabled
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="3" y="3" width="10" height="10" stroke="#94a3b8" strokeWidth="1" strokeDasharray="1.5 1.5" />
          </svg>
          Ungroup
        </span>
      </button>

      <div style={{ height: 1, backgroundColor: '#f1f5f9', margin: '6px 0' }} />

      {/* 3. Position Objects */}
      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', padding: '4px 16px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
        Position Objects
      </div>

      {/* Align Submenu Trigger */}
      <div
        onMouseEnter={() => setActiveSubMenu('align')}
        style={{ position: 'relative' }}
      >
        <button
          className="arrange-item"
          style={itemStyle}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <line x1="2" y1="2" x2="2" y2="14" stroke="#0078d4" strokeWidth="1.5" strokeLinecap="round" />
              <rect x="4" y="4" width="8" height="3" fill="#0078d4" rx="0.5" />
              <rect x="4" y="9" width="5" height="3" fill="#0078d4" rx="0.5" />
            </svg>
            Align
          </span>
          <span style={{ fontSize: 11, color: '#64748b' }}>›</span>
        </button>

        {activeSubMenu === 'align' && (
          <div
            style={{
              position: 'absolute',
              left: '100%',
              top: -6,
              backgroundColor: '#ffffff',
              border: '1px solid #d1d5db',
              borderRadius: 6,
              boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
              width: 170,
              padding: '6px 0',
              zIndex: 10000
            }}
            onMouseLeave={() => setActiveSubMenu(null)}
          >
            {[
              { id: 'left', label: 'Align Left' },
              { id: 'center', label: 'Align Center' },
              { id: 'right', label: 'Align Right' },
              { id: 'top', label: 'Align Top' },
              { id: 'middle', label: 'Align Middle' },
              { id: 'bottom', label: 'Align Bottom' }
            ].map(a => (
              <button
                key={a.id}
                onClick={() => {
                  onAlign(a.id as any);
                  onClose();
                }}
                style={itemStyle}
              >
                {a.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Rotate Submenu Trigger */}
      <div
        onMouseEnter={() => setActiveSubMenu('rotate')}
        style={{ position: 'relative' }}
      >
        <button
          className="arrange-item"
          style={itemStyle}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M13 8A5 5 0 1 0 8 13" stroke="#0078d4" strokeWidth="1.5" strokeLinecap="round" />
              <polyline points="11,5 13.5,8 11,11" stroke="#0078d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Rotate
          </span>
          <span style={{ fontSize: 11, color: '#64748b' }}>›</span>
        </button>

        {activeSubMenu === 'rotate' && (
          <div
            style={{
              position: 'absolute',
              left: '100%',
              top: -6,
              backgroundColor: '#ffffff',
              border: '1px solid #d1d5db',
              borderRadius: 6,
              boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
              width: 170,
              padding: '6px 0',
              zIndex: 10000
            }}
            onMouseLeave={() => setActiveSubMenu(null)}
          >
            <button onClick={() => { onRotate(90); onClose(); }} style={itemStyle}>Rotate Right 90°</button>
            <button onClick={() => { onRotate(-90); onClose(); }} style={itemStyle}>Rotate Left 90°</button>
            <button onClick={() => { onRotate(180); onClose(); }} style={itemStyle}>Flip Vertical</button>
          </div>
        )}
      </div>

      <div style={{ height: 1, backgroundColor: '#f1f5f9', margin: '6px 0' }} />

      {/* Selection Pane */}
      <button
        className="arrange-item"
        onClick={() => { onToggleSelectionPane(); onClose(); }}
        style={itemStyle}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="2" y="2" width="12" height="12" rx="1.5" stroke="#f59e0b" strokeWidth="1.2" fill="none" />
            <line x1="8" y1="2" x2="8" y2="14" stroke="#0078d4" strokeWidth="1.2" />
          </svg>
          Selection Pane
        </span>
        <span style={shortcutStyle}>⌘+F10</span>
      </button>
    </div>
  );
};

const itemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  width: '100%',
  padding: '6px 16px',
  background: 'transparent',
  border: 'none',
  fontSize: 12.5,
  color: '#1e293b',
  cursor: 'pointer',
  textAlign: 'left',
  transition: 'background 0.1s ease'
};

const shortcutStyle: React.CSSProperties = {
  fontSize: 11,
  color: '#64748b',
  marginLeft: 'auto',
  paddingLeft: 12
};
