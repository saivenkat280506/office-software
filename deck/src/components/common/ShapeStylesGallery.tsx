import React from 'react';

export interface ShapeStyleDefinition {
  id: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  fontColor: string;
  boxShadow?: string;
}

export interface ShapeStylesGalleryProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRect?: DOMRect | null;
  onSelectStyle: (style: ShapeStyleDefinition) => void;
}

const THEME_COLUMNS = [
  { name: 'Dark', main: '#1e293b', light: '#f1f5f9', dark: '#0f172a', grad: 'linear-gradient(to bottom, #334155, #0f172a)' },
  { name: 'Blue', main: '#0f6cbd', light: '#e0f2fe', dark: '#0369a1', grad: 'linear-gradient(to bottom, #0284c7, #075985)' },
  { name: 'Orange', main: '#d83b01', light: '#ffedd5', dark: '#c2410c', grad: 'linear-gradient(to bottom, #ea580c, #9a3412)' },
  { name: 'Green', main: '#166534', light: '#dcfce7', dark: '#14532d', grad: 'linear-gradient(to bottom, #15803d, #14532d)' },
  { name: 'Cyan', main: '#0284c7', light: '#e0f2fe', dark: '#0369a1', grad: 'linear-gradient(to bottom, #0ea5e9, #0369a1)' },
  { name: 'Purple', main: '#7e22ce', light: '#f3e8ff', dark: '#581c87', grad: 'linear-gradient(to bottom, #9333ea, #581c87)' },
  { name: 'Lime', main: '#4d7c0f', light: '#ecfccb', dark: '#365314', grad: 'linear-gradient(to bottom, #65a30d, #365314)' }
];

export const ShapeStylesGallery: React.FC<ShapeStylesGalleryProps> = ({
  isOpen,
  onClose,
  anchorRect,
  onSelectStyle
}) => {
  if (!isOpen) return null;

  let top = 135;
  let left = 450;
  if (anchorRect) {
    top = anchorRect.bottom + 2;
    left = Math.min(anchorRect.left, window.innerWidth - 380);
    left = Math.max(8, left);
  }

  // Generate 6 rows x 7 cols
  const rows = [
    // Row 1: Subtle Outlines
    THEME_COLUMNS.map((col, idx) => ({
      id: `outline_${idx}`,
      fill: '#ffffff',
      stroke: col.main,
      strokeWidth: 1.5,
      fontColor: col.main,
      boxShadow: 'none'
    })),
    // Row 2: Dark Solid Fills
    THEME_COLUMNS.map((col, idx) => ({
      id: `dark_solid_${idx}`,
      fill: col.dark,
      stroke: 'transparent',
      strokeWidth: 0,
      fontColor: '#ffffff',
      boxShadow: 'none'
    })),
    // Row 3: Medium Solid Fills
    THEME_COLUMNS.map((col, idx) => ({
      id: `med_solid_${idx}`,
      fill: col.main,
      stroke: 'transparent',
      strokeWidth: 0,
      fontColor: '#ffffff',
      boxShadow: 'none'
    })),
    // Row 4: Subtle / Pastel Fills
    THEME_COLUMNS.map((col, idx) => ({
      id: `pastel_${idx}`,
      fill: col.light,
      stroke: col.main,
      strokeWidth: 1,
      fontColor: col.dark,
      boxShadow: 'none'
    })),
    // Row 5: Gradient Fills
    THEME_COLUMNS.map((col, idx) => ({
      id: `grad_${idx}`,
      fill: col.grad,
      stroke: 'transparent',
      strokeWidth: 0,
      fontColor: '#ffffff',
      boxShadow: 'none'
    })),
    // Row 6: Intense / 3D Soft Shadow Fills
    THEME_COLUMNS.map((col, idx) => ({
      id: `shadow_${idx}`,
      fill: col.main,
      stroke: 'transparent',
      strokeWidth: 0,
      fontColor: '#ffffff',
      boxShadow: `0 4px 10px ${col.main}80`
    }))
  ];

  return (
    <div
      className="office-shape-styles-popover"
      style={{
        position: 'fixed',
        top,
        left,
        backgroundColor: '#ffffff',
        border: '1px solid #d1d5db',
        borderRadius: 6,
        boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
        width: 360,
        zIndex: 9999,
        padding: '12px 14px',
        fontFamily: 'Segoe UI, Aptos, sans-serif'
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>Shape Styles</span>
        <button
          onClick={onClose}
          style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 14, color: '#605e5c' }}
        >
          ✕
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {rows.map((row, rowIdx) => (
          <div key={rowIdx} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
            {row.map((style) => (
              <button
                key={style.id}
                onClick={() => {
                  onSelectStyle(style);
                  onClose();
                }}
                style={{
                  height: 36,
                  borderRadius: 4,
                  border: style.strokeWidth > 0 ? `${style.strokeWidth}px solid ${style.stroke}` : '1px solid rgba(0,0,0,0.06)',
                  background: style.fill,
                  boxShadow: style.boxShadow || 'none',
                  color: style.fontColor,
                  fontSize: 10.5,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'transform 0.1s ease, filter 0.1s ease',
                  outline: 'none'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.08)';
                  e.currentTarget.style.filter = 'brightness(1.05)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.filter = 'none';
                }}
                title="Apply Shape Style"
              >
                Abc
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
