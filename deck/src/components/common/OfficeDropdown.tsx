import React, { useEffect, useRef } from 'react';

export interface OfficeDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRect?: DOMRect | null;
  children: React.ReactNode;
  width?: number | string;
  maxHeight?: number | string;
  className?: string;
  style?: React.CSSProperties;
}

export const OfficeDropdown: React.FC<OfficeDropdownProps> = ({
  isOpen,
  onClose,
  anchorRect,
  children,
  width = 220,
  maxHeight = 360,
  className = '',
  style = {}
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleClickOutside, true);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  let top = 135;
  let left = 200;

  if (anchorRect) {
    top = anchorRect.bottom + 2;
    left = Math.min(anchorRect.left, window.innerWidth - (typeof width === 'number' ? width : 240) - 16);
    left = Math.max(8, left);
  }

  return (
    <div
      ref={menuRef}
      className={`office-dropdown-portal ${className}`}
      style={{
        position: 'fixed',
        top,
        left,
        width,
        maxHeight,
        overflowY: 'auto',
        backgroundColor: 'var(--bg-card, #ffffff)',
        color: 'var(--text-primary, #242424)',
        border: '1px solid var(--border-color, #d1d5db)',
        borderRadius: 6,
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.16), 0 2px 6px rgba(0, 0, 0, 0.08)',
        padding: 4,
        zIndex: 9999,
        fontSize: 12,
        animation: 'officeFadeIn 0.12s ease-out',
        ...style
      }}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => {
        if (!(e.target as HTMLElement).closest('input, textarea')) {
          e.preventDefault();
        }
      }}
    >
      {children}
    </div>
  );
};

// Standard Item row
export const DropdownItem: React.FC<{
  icon?: React.ReactNode;
  label: string;
  shortcut?: string;
  checked?: boolean;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
  disabled?: boolean;
}> = ({ icon, label, shortcut, checked, active, danger, onClick, disabled }) => {
  return (
    <button
      className={`office-dropdown-item ${active ? 'active' : ''} ${danger ? 'danger' : ''}`}
      onClick={onClick}
      onMouseDown={(e) => e.preventDefault()}
      disabled={disabled}
      style={{
        display: 'flex',
        alignItems: 'center',
        width: '100%',
        padding: '6px 8px',
        borderRadius: 4,
        border: 'none',
        background: active ? 'var(--bg-accent, #e0ecfd)' : 'transparent',
        color: danger ? '#dc2626' : (active ? 'var(--word-brand, #0f6cbd)' : 'inherit'),
        cursor: disabled ? 'default' : 'pointer',
        fontSize: 12,
        gap: 8,
        textAlign: 'left',
        fontWeight: active ? 600 : 400
      }}
    >
      <span style={{ width: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {checked ? '✓' : icon || null}
      </span>
      <span style={{ flex: 1 }}>{label}</span>
      {shortcut && <span style={{ fontSize: 11, color: 'var(--text-tertiary, #888)' }}>{shortcut}</span>}
    </button>
  );
};

// Section Header
export const DropdownHeader: React.FC<{ title: string }> = ({ title }) => (
  <div style={{
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-secondary, #616161)',
    padding: '6px 8px 3px 8px',
    textTransform: 'uppercase',
    letterSpacing: 0.5
  }}>
    {title}
  </div>
);

// Separator
export const DropdownDivider: React.FC = () => (
  <div style={{
    height: 1,
    backgroundColor: 'var(--border-color, #e5e7eb)',
    margin: '4px 0'
  }} />
);
