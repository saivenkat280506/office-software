import React, { useState, useRef, useEffect, useMemo } from 'react';
import { OFFICE_FONTS, OfficeFontOption } from './FontCatalog';

export interface VisualFontPickerProps {
  currentFontValue: string;
  onSelectFont: (fontValue: string, fontName: string) => void;
  brandColor?: string; // e.g. '#0f6cbd' for Word, '#c43e1c' for Deck
  width?: number;
}

export const VisualFontPicker: React.FC<VisualFontPickerProps> = ({
  currentFontValue,
  onSelectFont,
  brandColor = '#0f6cbd',
  width = 118
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'office' | 'sans' | 'serif' | 'handwriting' | 'display' | 'mono'>('all');
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Normalize current font to find match
  const selectedFont = useMemo(() => {
    if (!currentFontValue) return OFFICE_FONTS[0];
    const cleanCurrent = currentFontValue.toLowerCase().replace(/['"]/g, '');
    const found = OFFICE_FONTS.find(f => {
      const cleanVal = f.value.toLowerCase().replace(/['"]/g, '');
      const cleanName = f.name.toLowerCase().replace(/['"]/g, '');
      return cleanCurrent.includes(cleanName) || cleanVal.includes(cleanCurrent) || cleanCurrent.includes(cleanVal.split(',')[0]);
    });
    return found || { name: currentFontValue.split(',')[0].replace(/['"]/g, ''), value: currentFontValue, category: 'sans' as const };
  }, [currentFontValue]);

  // Filtered fonts
  const filteredFonts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return OFFICE_FONTS.filter(f => {
      const matchesCategory = activeCategory === 'all' || f.category === activeCategory;
      const matchesSearch = !q || f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [search, activeCategory]);

  const popularFonts = useMemo(() => {
    if (search.trim() || activeCategory !== 'all') return [];
    return OFFICE_FONTS.filter(f => f.popular);
  }, [search, activeCategory]);

  // Click outside to close
  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick, true);
    document.addEventListener('keydown', handleKeyDown, true);
    
    // Focus search input when opened
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen]);

  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const handleToggle = () => {
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - 350));
      setDropdownPosition({
        top: rect.bottom + 2,
        left
      });
      setSearch('');
      setActiveCategory('all');
    }
    setIsOpen(!isOpen);
  };

  const categories = [
    { id: 'all', label: `All (${OFFICE_FONTS.length})` },
    { id: 'office', label: 'Office' },
    { id: 'sans', label: 'Sans' },
    { id: 'serif', label: 'Serif' },
    { id: 'handwriting', label: 'Script' },
    { id: 'display', label: 'Display' },
    { id: 'mono', label: 'Mono' }
  ] as const;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="word-combobox visual-font-btn"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width,
          height: 24,
          padding: '0 6px',
          backgroundColor: isOpen ? 'var(--bg-accent, #eef6ff)' : 'var(--bg-surface, #ffffff)',
          border: `1px solid ${isOpen ? brandColor : 'var(--border-color, #d1d5db)'}`,
          borderRadius: 3,
          cursor: 'pointer',
          outline: 'none',
          boxSizing: 'border-box',
          gap: 4
        }}
        onClick={handleToggle}
        title={`Font: ${selectedFont.name}`}
      >
        <span
          style={{
            fontFamily: selectedFont.value,
            fontSize: 12,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            flex: 1,
            textAlign: 'left',
            color: 'var(--text-primary, #242424)'
          }}
        >
          {selectedFont.name}
        </span>
        <svg width="8" height="5" viewBox="0 0 8 5" fill="none" style={{ flexShrink: 0, opacity: 0.7 }}>
          <path d="M1 1L4 4L7 1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {isOpen && (
        <div
          ref={dropdownRef}
          className="visual-font-dropdown"
          style={{
            position: 'fixed',
            top: dropdownPosition.top,
            left: dropdownPosition.left,
            width: 340,
            maxHeight: 420,
            backgroundColor: 'var(--bg-surface, #ffffff)',
            color: 'var(--text-primary, #242424)',
            border: '1px solid var(--border-color, #d1d5db)',
            borderRadius: 6,
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.18), 0 2px 6px rgba(0, 0, 0, 0.08)',
            zIndex: 99999,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            fontSize: 12,
            animation: 'officeFadeIn 0.12s ease-out'
          }}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => {
            if (!(e.target as HTMLElement).closest('input')) {
              e.preventDefault();
            }
          }}
        >
          {/* Search Header */}
          <div style={{ padding: '8px 10px 6px', borderBottom: '1px solid var(--border-color, #e5e7eb)', backgroundColor: 'var(--bg-surface-alt, #f9fafb)' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" style={{ position: 'absolute', left: 8, color: '#6b7280' }}>
                <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M11 11L14.5 14.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search 55+ fonts..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  width: '100%',
                  height: 28,
                  padding: '0 24px 0 28px',
                  border: '1px solid var(--border-color, #d1d5db)',
                  borderRadius: 4,
                  fontSize: 12,
                  outline: 'none',
                  backgroundColor: 'var(--bg-surface, #ffffff)',
                  color: 'var(--text-primary, #242424)'
                }}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  style={{
                    position: 'absolute',
                    right: 6,
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#9ca3af',
                    padding: 2,
                    fontSize: 12,
                    lineHeight: 1
                  }}
                >
                  ✕
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div style={{ display: 'flex', gap: 4, marginTop: 6, overflowX: 'auto', paddingBottom: 2, scrollbarWidth: 'none' }}>
              {categories.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    style={{
                      border: 'none',
                      borderRadius: 12,
                      padding: '2px 8px',
                      fontSize: 10.5,
                      fontWeight: isActive ? 600 : 400,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      backgroundColor: isActive ? brandColor : 'rgba(0, 0, 0, 0.05)',
                      color: isActive ? '#ffffff' : 'var(--text-secondary, #4b5563)',
                      transition: 'all 0.1s ease'
                    }}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Font List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0', maxHeight: 320 }}>
            {/* Popular Section */}
            {popularFonts.length > 0 && (
              <>
                <div style={{ padding: '4px 10px', fontSize: 10.5, fontWeight: 700, color: 'var(--text-tertiary, #6b7280)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Popular & Recommended
                </div>
                {popularFonts.map((font) => (
                  <FontItemRow
                    key={`popular-${font.name}`}
                    font={font}
                    isSelected={selectedFont.name === font.name}
                    brandColor={brandColor}
                    onSelect={() => {
                      onSelectFont(font.value, font.name);
                      setIsOpen(false);
                    }}
                  />
                ))}
                <div style={{ height: 1, backgroundColor: 'var(--border-color, #e5e7eb)', margin: '4px 8px' }} />
                <div style={{ padding: '4px 10px', fontSize: 10.5, fontWeight: 700, color: 'var(--text-tertiary, #6b7280)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  All Fonts
                </div>
              </>
            )}

            {filteredFonts.length === 0 ? (
              <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-tertiary, #9ca3af)', fontSize: 12 }}>
                No fonts match "{search}"
              </div>
            ) : (
              filteredFonts.map((font) => (
                <FontItemRow
                  key={font.name}
                  font={font}
                  isSelected={selectedFont.name === font.name}
                  brandColor={brandColor}
                  onSelect={() => {
                    onSelectFont(font.value, font.name);
                    setIsOpen(false);
                  }}
                />
              ))
            )}
          </div>
        </div>
      )}
    </>
  );
};

interface FontItemRowProps {
  font: OfficeFontOption;
  isSelected: boolean;
  brandColor: string;
  onSelect: () => void;
}

const FontItemRow: React.FC<FontItemRowProps> = ({ font, isSelected, brandColor, onSelect }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      onClick={onSelect}
      onMouseDown={(e) => e.preventDefault()}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '6px 10px',
        cursor: 'pointer',
        gap: 8,
        backgroundColor: isSelected
          ? 'var(--bg-accent, #eff6ff)'
          : isHovered
          ? 'var(--bg-hover, #f3f4f6)'
          : 'transparent',
        transition: 'background-color 0.08s ease'
      }}
    >
      {/* Checkmark or empty space */}
      <div style={{ width: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        {isSelected ? (
          <span style={{ color: brandColor, fontWeight: 700, fontSize: 12 }}>✓</span>
        ) : null}
      </div>

      {/* Font Name in its EXACT font look */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <span
          style={{
            fontFamily: font.value,
            fontSize: 15,
            color: isSelected ? brandColor : 'var(--text-primary, #1f2937)',
            fontWeight: font.category === 'display' ? 600 : 400,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            lineHeight: 1.25
          }}
        >
          {font.name}
        </span>
      </div>

      {/* Font Live Sample Preview in its EXACT font look */}
      <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
        <span
          style={{
            fontFamily: font.value,
            fontSize: 13,
            color: 'var(--text-secondary, #6b7280)',
            opacity: 0.85,
            whiteSpace: 'nowrap'
          }}
        >
          Aa Bb Gg 123
        </span>

        {/* Category Badge */}
        <span
          style={{
            fontSize: 9,
            padding: '1px 5px',
            borderRadius: 3,
            backgroundColor: 'rgba(0, 0, 0, 0.06)',
            color: 'var(--text-tertiary, #6b7280)',
            textTransform: 'capitalize',
            letterSpacing: 0.3
          }}
        >
          {font.category}
        </span>
      </div>
    </div>
  );
};
