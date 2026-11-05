import React from 'react';

export interface BulletsDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRect?: DOMRect | null;
  currentBulletStyle?: string;
  onSelectBullet: (bulletSymbol: string) => void;
}

export const BULLET_PRESETS = [
  { id: 'none', label: 'None', symbol: '' },
  { id: 'disc', label: 'Solid Circle', symbol: '•' },
  { id: 'circle', label: 'Hollow Circle', symbol: '○' },
  { id: 'square', label: 'Solid Square', symbol: '■' },
  { id: 'hollow-square', label: 'Hollow Square', symbol: '□' },
  { id: 'diamond', label: 'Diamond', symbol: '❖' },
  { id: 'arrow', label: 'Arrowhead', symbol: '➢' },
  { id: 'check', label: 'Checkmark', symbol: '✓' }
];

export const MULTI_LEVEL_PRESETS = [
  {
    id: 'standard-multilevel',
    label: 'Standard Multi-Level',
    symbols: ['•', '○', '■'],
    render: () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 13, lineHeight: 1 }}>•</span>
          <div style={{ width: 44, height: 2, backgroundColor: '#94a3b8', borderRadius: 1 }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingLeft: 8 }}>
          <span style={{ fontSize: 13, lineHeight: 1 }}>○</span>
          <div style={{ width: 38, height: 2, backgroundColor: '#cbd5e1', borderRadius: 1 }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingLeft: 16 }}>
          <span style={{ fontSize: 11, lineHeight: 1 }}>■</span>
          <div style={{ width: 34, height: 2, backgroundColor: '#94a3b8', borderRadius: 1 }} />
        </div>
      </div>
    )
  },
  {
    id: 'diamond-multilevel',
    label: 'Diamond Multi-Level',
    symbols: ['❖', '➢', '■'],
    render: () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 11, lineHeight: 1 }}>❖</span>
          <div style={{ width: 44, height: 2, backgroundColor: '#94a3b8', borderRadius: 1 }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingLeft: 8 }}>
          <span style={{ fontSize: 11, lineHeight: 1 }}>➢</span>
          <div style={{ width: 38, height: 2, backgroundColor: '#cbd5e1', borderRadius: 1 }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingLeft: 16 }}>
          <span style={{ fontSize: 11, lineHeight: 1 }}>■</span>
          <div style={{ width: 34, height: 2, backgroundColor: '#94a3b8', borderRadius: 1 }} />
        </div>
      </div>
    )
  },
  {
    id: 'check-multilevel',
    label: 'Checkmark Multi-Level',
    symbols: ['□', '➢', '✓'],
    render: () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 11, lineHeight: 1 }}>□</span>
          <div style={{ width: 44, height: 2, backgroundColor: '#94a3b8', borderRadius: 1 }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingLeft: 8 }}>
          <span style={{ fontSize: 11, lineHeight: 1 }}>➢</span>
          <div style={{ width: 38, height: 2, backgroundColor: '#cbd5e1', borderRadius: 1 }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingLeft: 16 }}>
          <span style={{ fontSize: 11, lineHeight: 1 }}>✓</span>
          <div style={{ width: 34, height: 2, backgroundColor: '#94a3b8', borderRadius: 1 }} />
        </div>
      </div>
    )
  }
];

export const BulletsDropdown: React.FC<BulletsDropdownProps> = ({
  isOpen,
  onClose,
  anchorRect,
  currentBulletStyle,
  onSelectBullet
}) => {
  if (!isOpen) return null;

  let top = 135;
  let left = 200;
  if (anchorRect) {
    top = anchorRect.bottom + 2;
    left = Math.min(anchorRect.left, window.innerWidth - 300);
    left = Math.max(8, left);
  }

  return (
    <div
      className="office-bullets-popover"
      style={{
        position: 'fixed',
        top,
        left,
        backgroundColor: '#ffffff',
        border: '1px solid #d1d5db',
        borderRadius: 6,
        boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
        width: 280,
        zIndex: 9999,
        padding: '12px 14px',
        fontFamily: 'Segoe UI, Aptos, sans-serif'
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* 1. Bullets Section */}
      <div style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', marginBottom: 10 }}>
        Bullets
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 6,
          marginBottom: 14
        }}
      >
        {BULLET_PRESETS.map((preset) => {
          const isActive = currentBulletStyle === preset.symbol;
          return (
            <button
              key={preset.id}
              onClick={() => {
                onSelectBullet(preset.symbol);
                onClose();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: 38,
                borderRadius: 4,
                border: isActive ? '2px solid #64748b' : '1px solid transparent',
                backgroundColor: isActive ? '#f1f5f9' : 'transparent',
                cursor: 'pointer',
                fontSize: preset.id === 'none' ? 12 : 18,
                fontWeight: preset.id === 'none' ? 500 : 700,
                color: '#1e293b',
                transition: 'all 0.1s ease'
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.backgroundColor = '#f8fafc';
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
              }}
              title={preset.label}
            >
              {preset.id === 'none' ? 'None' : preset.symbol}
            </button>
          );
        })}
      </div>

      <div style={{ height: 1, backgroundColor: '#e2e8f0', margin: '8px 0 12px 0' }} />

      {/* 2. Multi-Level List Section */}
      <div style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', marginBottom: 10 }}>
        Multi-Level List
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {MULTI_LEVEL_PRESETS.map((ml) => (
          <button
            key={ml.id}
            onClick={() => {
              onSelectBullet(ml.symbols[0]);
              onClose();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '6px 4px',
              borderRadius: 4,
              border: '1px solid #e2e8f0',
              backgroundColor: '#f8fafc',
              cursor: 'pointer',
              transition: 'all 0.1s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f1f5f9';
              e.currentTarget.style.borderColor = '#94a3b8';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#f8fafc';
              e.currentTarget.style.borderColor = '#e2e8f0';
            }}
            title={ml.label}
          >
            {ml.render()}
          </button>
        ))}
      </div>
    </div>
  );
};
