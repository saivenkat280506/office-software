import React, { useState } from 'react';
import { DropdownItem, DropdownHeader, DropdownDivider } from './OfficeDropdown';

// --- Bullet Library ---
export interface BulletOption {
  id: string;
  name: string;
  symbol: string;
  cssStyle: string;
}

export const BULLET_OPTIONS: BulletOption[] = [
  { id: 'disc', name: 'Solid Circle', symbol: '●', cssStyle: 'disc' },
  { id: 'circle', name: 'Hollow Circle', symbol: '○', cssStyle: 'circle' },
  { id: 'square', name: 'Solid Square', symbol: '■', cssStyle: 'square' },
  { id: 'arrow', name: 'Arrowhead', symbol: '➢', cssStyle: 'arrow' },
  { id: 'checkmark', name: 'Checkmark', symbol: '✔', cssStyle: 'checkmark' },
  { id: 'diamond', name: 'Diamond', symbol: '◆', cssStyle: 'diamond' }
];

export const BulletMenuContent: React.FC<{
  currentStyle?: string;
  onSelect: (style: string) => void;
}> = ({ currentStyle = 'disc', onSelect }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Bullet Library" />
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 6,
        padding: '6px 4px'
      }}>
        {BULLET_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            onClick={() => onSelect(opt.id)}
            title={opt.name}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: 48,
              border: currentStyle === opt.id ? '2px solid #0f6cbd' : '1px solid var(--border-color, #e5e7eb)',
              backgroundColor: currentStyle === opt.id ? 'var(--bg-accent, #e0ecfd)' : 'transparent',
              borderRadius: 4,
              cursor: 'pointer',
              gap: 4
            }}
          >
            <span style={{ fontSize: 18, color: 'var(--text-primary, #242424)' }}>{opt.symbol}</span>
            <span style={{ fontSize: 9, color: 'var(--text-secondary, #666)' }}>{opt.name.split(' ')[0]}</span>
          </button>
        ))}
      </div>
      <DropdownDivider />
      <DropdownItem
        label="None (Remove Bullets)"
        checked={currentStyle === 'none'}
        onClick={() => onSelect('none')}
      />
    </div>
  );
};

// --- Numbering Library ---
export interface NumberingOption {
  id: string;
  name: string;
  preview: string;
  type: string;
}

export const NUMBERING_OPTIONS: NumberingOption[] = [
  { id: 'decimal', name: '1. 2. 3.', preview: '1. 2. 3.', type: 'decimal' },
  { id: 'decimal-paren', name: '1) 2) 3)', preview: '1) 2) 3)', type: 'decimal-leading-zero' },
  { id: 'upper-roman', name: 'I. II. III.', preview: 'I. II. III.', type: 'upper-roman' },
  { id: 'lower-roman', name: 'i. ii. iii.', preview: 'i. ii. iii.', type: 'lower-roman' },
  { id: 'upper-alpha', name: 'A. B. C.', preview: 'A. B. C.', type: 'upper-alpha' },
  { id: 'lower-alpha', name: 'a. b. c.', preview: 'a. b. c.', type: 'lower-alpha' }
];

export const NumberingMenuContent: React.FC<{
  currentStyle?: string;
  onSelect: (type: string) => void;
}> = ({ currentStyle = 'decimal', onSelect }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Numbering Library" />
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 6,
        padding: '6px 4px'
      }}>
        {NUMBERING_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            onClick={() => onSelect(opt.type)}
            title={opt.name}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: 48,
              border: currentStyle === opt.type ? '2px solid #0f6cbd' : '1px solid var(--border-color, #e5e7eb)',
              backgroundColor: currentStyle === opt.type ? 'var(--bg-accent, #e0ecfd)' : 'transparent',
              borderRadius: 4,
              cursor: 'pointer',
              gap: 4
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary, #242424)' }}>{opt.preview}</span>
          </button>
        ))}
      </div>
      <DropdownDivider />
      <DropdownItem
        label="None (Remove Numbering)"
        checked={currentStyle === 'none'}
        onClick={() => onSelect('none')}
      />
    </div>
  );
};

// --- Underline Styles Gallery ---
export const UNDERLINE_OPTIONS = [
  { id: 'single', name: 'Single Underline', style: 'underline' },
  { id: 'double', name: 'Double Underline', style: 'underline double' },
  { id: 'thick', name: 'Thick Underline', style: 'underline 2px' },
  { id: 'dotted', name: 'Dotted Underline', style: 'underline dotted' },
  { id: 'dashed', name: 'Dashed Underline', style: 'underline dashed' },
  { id: 'wavy', name: 'Wavy Underline', style: 'underline wavy' }
];

export const UnderlineMenuContent: React.FC<{
  currentStyle?: string;
  onSelect: (style: string) => void;
}> = ({ currentStyle = 'single', onSelect }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Underline Styles" />
      {UNDERLINE_OPTIONS.map((opt) => (
        <button
          key={opt.id}
          onClick={() => onSelect(opt.id)}
          style={{
            display: 'flex',
            alignItems: 'center',
            width: '100%',
            padding: '8px 10px',
            border: 'none',
            background: currentStyle === opt.id ? 'var(--bg-accent, #e0ecfd)' : 'transparent',
            borderRadius: 4,
            cursor: 'pointer',
            gap: 12
          }}
        >
          <span style={{
            fontSize: 13,
            textDecoration: opt.style,
            color: 'var(--text-primary, #242424)',
            minWidth: 100,
            textAlign: 'left'
          }}>
            Sample Text
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-secondary, #666)' }}>{opt.name}</span>
        </button>
      ))}
    </div>
  );
};

// --- Microsoft Office Theme Colors & Standard Palette ---
export const THEME_COLOR_FAMILIES = [
  ['#ffffff', '#f2f2f2', '#d9d9d9', '#bfbfbf', '#a6a6a6', '#7f7f7f'], // White/Gray
  ['#000000', '#7f7f7f', '#595959', '#3f3f3f', '#262626', '#0c0c0c'], // Black/Dark
  ['#eeece1', '#ddd9c3', '#c4bd97', '#948a54', '#494429', '#1d1b10'], // Warm Gray
  ['#1f497d', '#c6d9f1', '#8db3e2', '#548dd4', '#17365d', '#0f243e'], // Blue
  ['#4f81bd', '#dbe5f1', '#b8cce4', '#95b3d7', '#376092', '#254061'], // Light Blue
  ['#c0504d', '#f2dcdb', '#e5b9b7', '#d99694', '#953735', '#632523'], // Red
  ['#9bbb59', '#ebf1dd', '#d7e3bc', '#c3d69b', '#77933c', '#4f6228'], // Olive/Green
  ['#8064a2', '#e5e0ec', '#ccc1da', '#b3a2c7', '#604a7b', '#403152'], // Purple
  ['#4bacc6', '#dbeef4', '#b7dde8', '#93cddd', '#31859c', '#215968'], // Aqua
  ['#f79646', '#fdeada', '#fbd5b5', '#fac090', '#e46c0a', '#984807']  // Orange
];

export const STANDARD_COLORS = [
  '#c00000', '#ff0000', '#ffc000', '#ffff00', '#92d050',
  '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0'
];

export const OfficeColorPaletteContent: React.FC<{
  title?: string;
  currentColor?: string;
  onSelectColor: (color: string) => void;
}> = ({ title = 'Theme Colors', currentColor = '', onSelectColor }) => {
  return (
    <div style={{ padding: 6, width: 220 }}>
      <DropdownItem
        label="Automatic"
        checked={!currentColor || currentColor === '#000000' || currentColor === 'inherit'}
        onClick={() => onSelectColor('#000000')}
      />
      <DropdownDivider />

      <DropdownHeader title={title} />
      {/* 10 columns x 6 shades grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(10, 1fr)',
        gap: 3,
        padding: '4px 0 8px 0'
      }}>
        {THEME_COLOR_FAMILIES.map((family, colIdx) => (
          <div key={colIdx} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {family.map((color, rowIdx) => (
              <button
                key={rowIdx}
                onClick={() => onSelectColor(color)}
                style={{
                  width: 17,
                  height: 16,
                  backgroundColor: color,
                  border: currentColor.toLowerCase() === color.toLowerCase() ? '1.5px solid #0f6cbd' : '1px solid rgba(0,0,0,0.15)',
                  borderRadius: 2,
                  cursor: 'pointer',
                  padding: 0
                }}
                title={color}
              />
            ))}
          </div>
        ))}
      </div>

      <DropdownHeader title="Standard Colors" />
      <div style={{
        display: 'flex',
        gap: 3,
        padding: '4px 0 8px 0',
        justifyContent: 'space-between'
      }}>
        {STANDARD_COLORS.map((color) => (
          <button
            key={color}
            onClick={() => onSelectColor(color)}
            style={{
              width: 17,
              height: 16,
              backgroundColor: color,
              border: currentColor.toLowerCase() === color.toLowerCase() ? '1.5px solid #0f6cbd' : '1px solid rgba(0,0,0,0.15)',
              borderRadius: 2,
              cursor: 'pointer',
              padding: 0
            }}
            title={color}
          />
        ))}
      </div>

      <DropdownDivider />
      {/* Custom Color Input */}
      <label style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 8px',
        borderRadius: 4,
        cursor: 'pointer',
        fontSize: 12
      }}>
        <span>More Colors...</span>
        <input
          type="color"
          value={currentColor.startsWith('#') ? currentColor : '#0078d4'}
          onChange={(e) => onSelectColor(e.target.value)}
          style={{ width: 20, height: 20, border: 'none', background: 'transparent', cursor: 'pointer' }}
        />
      </label>
    </div>
  );
};

// --- Highlight Colors Palette ---
export const HIGHLIGHT_COLORS = [
  { name: 'Yellow', color: '#ffff00' },
  { name: 'Bright Green', color: '#00ff00' },
  { name: 'Turquoise', color: '#00ffff' },
  { name: 'Pink', color: '#ff00ff' },
  { name: 'Blue', color: '#0000ff' },
  { name: 'Red', color: '#ff0000' },
  { name: 'Dark Blue', color: '#000080' },
  { name: 'Teal', color: '#008080' },
  { name: 'Green', color: '#008000' },
  { name: 'Violet', color: '#800080' },
  { name: 'Dark Red', color: '#800000' },
  { name: 'Dark Yellow', color: '#808000' },
  { name: 'Gray-50%', color: '#808080' },
  { name: 'Gray-25%', color: '#c0c0c0' },
  { name: 'Black', color: '#000000' }
];

export const HighlightMenuContent: React.FC<{
  currentColor?: string;
  onSelectColor: (color: string) => void;
}> = ({ currentColor = '', onSelectColor }) => {
  return (
    <div style={{ padding: 6, width: 180 }}>
      <DropdownHeader title="Highlight Colors" />
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        gap: 4,
        padding: '6px 2px'
      }}>
        {HIGHLIGHT_COLORS.map((item) => (
          <button
            key={item.color}
            onClick={() => onSelectColor(item.color)}
            title={item.name}
            style={{
              width: 28,
              height: 24,
              backgroundColor: item.color,
              border: currentColor === item.color ? '2px solid #0f6cbd' : '1px solid #ccc',
              borderRadius: 3,
              cursor: 'pointer'
            }}
          />
        ))}
      </div>
      <DropdownDivider />
      <DropdownItem
        label="No Color"
        checked={!currentColor}
        onClick={() => onSelectColor('')}
      />
    </div>
  );
};

// --- Line & Paragraph Spacing Menu ---
export const LineSpacingMenuContent: React.FC<{
  currentSpacing?: string;
  onSelectSpacing: (spacing: string) => void;
  onAddSpaceBefore: () => void;
  onRemoveSpaceAfter: () => void;
}> = ({ currentSpacing = '1.15', onSelectSpacing, onAddSpaceBefore, onRemoveSpaceAfter }) => {
  const spacings = ['1.0', '1.15', '1.5', '2.0', '2.5', '3.0'];
  return (
    <div style={{ padding: 4, minWidth: 200 }}>
      <DropdownHeader title="Line Spacing" />
      {spacings.map((s) => (
        <DropdownItem
          key={s}
          label={s}
          checked={currentSpacing === s}
          onClick={() => onSelectSpacing(s)}
        />
      ))}
      <DropdownDivider />
      <DropdownItem
        label="Add Space Before Paragraph"
        onClick={onAddSpaceBefore}
      />
      <DropdownItem
        label="Remove Space After Paragraph"
        onClick={onRemoveSpaceAfter}
      />
    </div>
  );
};

// --- Table Grid Picker (10x8) ---
export const TableGridPickerContent: React.FC<{
  onSelectGrid: (rows: number, cols: number) => void;
}> = ({ onSelectGrid }) => {
  const [hoverRow, setHoverRow] = useState(1);
  const [hoverCol, setHoverCol] = useState(1);

  const maxRows = 8;
  const maxCols = 10;

  return (
    <div style={{ padding: 8 }}>
      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: 'var(--text-primary)' }}>
        {hoverCol} x {hoverRow} Table
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${maxCols}, 18px)`,
          gap: 3,
          cursor: 'pointer'
        }}
        onMouseLeave={() => { setHoverRow(1); setHoverCol(1); }}
      >
        {Array.from({ length: maxRows }).map((_, r) =>
          Array.from({ length: maxCols }).map((__, c) => {
            const isHighlighted = r < hoverRow && c < hoverCol;
            return (
              <div
                key={`${r}-${c}`}
                onMouseEnter={() => { setHoverRow(r + 1); setHoverCol(c + 1); }}
                onClick={() => onSelectGrid(r + 1, c + 1)}
                style={{
                  width: 18,
                  height: 18,
                  border: '1px solid var(--border-color, #cbd5e1)',
                  backgroundColor: isHighlighted ? '#cfe4fc' : 'var(--bg-card, #ffffff)',
                  borderRadius: 2
                }}
              />
            );
          })
        )}
      </div>
    </div>
  );
};

// --- Symbols Picker ---
export const COMMON_SYMBOLS = [
  '©', '®', '™', '€', '£', '¥', '§', '¶', '•', '—', '–',
  '±', '≠', '≤', '≥', '÷', '×', '∞', '√', 'π', '∑',
  '♫', '★', '♥', '✓', '✕', '▲', '▼', '◄', '►', '♦'
];

export const SymbolsMenuContent: React.FC<{
  onSelectSymbol: (symbol: string) => void;
}> = ({ onSelectSymbol }) => {
  return (
    <div style={{ padding: 6, width: 220 }}>
      <DropdownHeader title="Common Symbols" />
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(6, 1fr)',
        gap: 4,
        padding: '4px 2px'
      }}>
        {COMMON_SYMBOLS.map((sym) => (
          <button
            key={sym}
            onClick={() => onSelectSymbol(sym)}
            style={{
              width: 30,
              height: 30,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 16,
              border: '1px solid var(--border-color, #e5e7eb)',
              backgroundColor: 'transparent',
              borderRadius: 3,
              cursor: 'pointer',
              color: 'var(--text-primary)'
            }}
          >
            {sym}
          </button>
        ))}
      </div>
    </div>
  );
};

// --- Text Box Library ---
export const TextBoxMenuContent: React.FC<{
  onSelect: (html: string) => void;
}> = ({ onSelect }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Built-in Text Boxes" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, padding: '4px 2px' }}>
        <button
          onClick={() => onSelect('<div style="display:inline-block; border:1px solid #71717a; padding:12px 16px; margin:10px 0; min-width:200px; max-width:340px; border-radius:3px; background:#ffffff; box-shadow:0 1px 3px rgba(0,0,0,0.06); font-family:inherit;"><strong>Text Box</strong><p style="margin:4px 0 0 0; font-size:13px; color:#52525b;">Type your content here.</p></div>')}
          style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '6px 8px', border: '1px solid #e2e8f0', borderRadius: 4, background: '#fff', cursor: 'pointer', textAlign: 'left' }}
        >
          <div style={{ width: 34, height: 34, border: '1px solid #71717a', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#71717a' }}>[ A ]</div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#1e293b' }}>Simple Text Box</div>
            <div style={{ fontSize: 10, color: '#64748b' }}>Clean border box for general notes</div>
          </div>
        </button>

        <button
          onClick={() => onSelect('<div style="float:right; width:220px; padding:14px; margin:0 0 14px 16px; background:#f0f9ff; border-left:4px solid #0284c7; border-radius:4px; font-size:12px; line-height:1.5; color:#0369a1;"><strong style="font-size:13px; color:#0c4a6e;">Sidebar Callout</strong><br><span style="color:#334155;">Type key takeaway or secondary reference content here.</span></div>')}
          style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '6px 8px', border: '1px solid #e2e8f0', borderRadius: 4, background: '#fff', cursor: 'pointer', textAlign: 'left' }}
        >
          <div style={{ width: 34, height: 34, borderLeft: '4px solid #0284c7', background: '#f0f9ff', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: '#0284c7' }}>▮</div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#1e293b' }}>Sidebar Callout</div>
            <div style={{ fontSize: 10, color: '#64748b' }}>Right-floated shaded panel for callouts</div>
          </div>
        </button>

        <button
          onClick={() => onSelect('<div style="margin:16px 20px; padding:12px 18px; border-left:4px solid #185abd; background:#f8fafc; font-style:italic; color:#334155; font-size:13.5px; line-height:1.6;"><span style="font-size:22px; line-height:0; vertical-align:-5px; color:#185abd; font-family:Georgia, serif;">“</span>Quote of significance goes here.<span style="font-size:22px; line-height:0; vertical-align:-5px; color:#185abd; font-family:Georgia, serif;">”</span><br><span style="font-size:11px; font-style:normal; font-weight:600; color:#64748b; margin-top:6px; display:inline-block;">— Author / Speaker</span></div>')}
          style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '6px 8px', border: '1px solid #e2e8f0', borderRadius: 4, background: '#fff', cursor: 'pointer', textAlign: 'left' }}
        >
          <div style={{ width: 34, height: 34, borderLeft: '4px solid #185abd', background: '#f8fafc', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#185abd', fontFamily: 'serif' }}>“ ”</div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#1e293b' }}>Quote Callout</div>
            <div style={{ fontSize: 10, color: '#64748b' }}>Accented quotation highlight card</div>
          </div>
        </button>

        <button
          onClick={() => onSelect('<div style="margin:14px 0; padding:12px 16px; background:#fefce8; border:1px solid #fef08a; border-radius:6px; font-size:13px; color:#854d0e; display:flex; gap:10px; align-items:flex-start;"><span style="font-size:16px;">💡</span><div><strong style="color:#713f12;">Important Note</strong><p style="margin:4px 0 0 0; color:#854d0e; font-size:12px;">Add helpful guidance or reference note for your readers.</p></div></div>')}
          style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '6px 8px', border: '1px solid #e2e8f0', borderRadius: 4, background: '#fff', cursor: 'pointer', textAlign: 'left' }}
        >
          <div style={{ width: 34, height: 34, background: '#fefce8', border: '1px solid #fef08a', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>💡</div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#1e293b' }}>Highlight Note</div>
            <div style={{ fontSize: 10, color: '#64748b' }}>Soft warm banner for vital tips</div>
          </div>
        </button>
      </div>
      <DropdownDivider />
      <DropdownItem
        label="Draw Custom Text Box"
        onClick={() => onSelect('<div style="display:inline-block; border:1.5px dashed #0f6cbd; padding:12px 16px; margin:8px 0; min-width:220px; border-radius:4px; background:#fafafa;"><strong>Custom Box</strong><p style="margin:4px 0 0 0; font-size:12px; color:#64748b;">Click and type here.</p></div>')}
      />
    </div>
  );
};

// --- Citation Library ---
export const CitationMenuContent: React.FC<{
  onInsert: (citationHtml: string) => void;
}> = ({ onInsert }) => {
  const [showNewSource, setShowNewSource] = useState(false);
  const [showPlaceholder, setShowPlaceholder] = useState(false);
  const [placeholderTag, setPlaceholderTag] = useState('');
  const [author, setAuthor] = useState('');
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [title, setTitle] = useState('');

  const builtInCitations = [
    { label: 'Smith, J. (2026)', desc: 'Desktop Office Suites & Cloud Productivity', tag: 'Smith, 2026' },
    { label: 'Doe, A. (2025)', desc: 'Web-native Document Systems', tag: 'Doe, 2025' },
    { label: 'Johnson & Lee (2024)', desc: 'Principles of Modern Typography', tag: 'Johnson & Lee, 2024' },
    { label: 'Miller, E. (2023)', desc: 'Enterprise Collaborative Authoring', tag: 'Miller, 2023' }
  ];

  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Insert Citation" />
      {builtInCitations.map((c, i) => (
        <DropdownItem
          key={i}
          label={`(${c.tag})`}
          shortcut={c.desc.slice(0, 22) + '...'}
          onClick={() => onInsert(`<span style="color:#0f6cbd; font-weight:500;" title="${c.desc}">(${c.tag})</span>`)}
        />
      ))}
      <DropdownDivider />
      {!showNewSource && !showPlaceholder ? (
        <>
          <DropdownItem
            label="Add New Source..."
            onClick={() => setShowNewSource(true)}
          />
          <DropdownItem
            label="Add New Placeholder..."
            onClick={() => setShowPlaceholder(true)}
          />
        </>
      ) : showPlaceholder ? (
        <div style={{ padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#1e293b' }}>Citation Placeholder</div>
          <input
            type="text"
            placeholder="Placeholder tag (e.g. Placeholder1)"
            value={placeholderTag}
            onChange={(e) => setPlaceholderTag(e.target.value)}
            style={{ height: 24, fontSize: 11, padding: '2px 6px', border: '1px solid #cbd5e1', borderRadius: 3 }}
            autoFocus
          />
          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            <button
              onClick={() => {
                const tag = placeholderTag.trim() || 'Placeholder1';
                onInsert(`<span style="color:#0f6cbd; font-weight:500;">(${tag})</span>`);
                setShowPlaceholder(false);
              }}
              style={{ flex: 1, height: 24, background: '#d83b01', color: '#fff', border: 'none', borderRadius: 3, fontSize: 11, cursor: 'pointer', fontWeight: 500 }}
            >
              Insert
            </button>
            <button
              onClick={() => setShowPlaceholder(false)}
              style={{ height: 24, background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: 3, fontSize: 11, cursor: 'pointer', padding: '0 8px' }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div style={{ padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#1e293b' }}>New Citation Source</div>
          <input
            type="text"
            placeholder="Author (e.g. Brown, M.)"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            style={{ height: 24, fontSize: 11, padding: '2px 6px', border: '1px solid #cbd5e1', borderRadius: 3 }}
          />
          <input
            type="text"
            placeholder="Year (e.g. 2026)"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            style={{ height: 24, fontSize: 11, padding: '2px 6px', border: '1px solid #cbd5e1', borderRadius: 3 }}
          />
          <input
            type="text"
            placeholder="Title of Work"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ height: 24, fontSize: 11, padding: '2px 6px', border: '1px solid #cbd5e1', borderRadius: 3 }}
          />
          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            <button
              onClick={() => {
                const aut = author.trim() || 'Author';
                const yr = year.trim() || '2026';
                onInsert(`<span style="color:#0f6cbd; font-weight:500;" title="${title || aut}">(${aut}, ${yr})</span>`);
              }}
              style={{ flex: 1, height: 24, background: '#0f6cbd', color: '#fff', border: 'none', borderRadius: 3, fontSize: 11, cursor: 'pointer', fontWeight: 500 }}
            >
              Insert
            </button>
            <button
              onClick={() => setShowNewSource(false)}
              style={{ height: 24, background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: 3, fontSize: 11, cursor: 'pointer', padding: '0 8px' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// --- Bibliography Formats ---
export const BibliographyMenuContent: React.FC<{
  onSelect: (bibHtml: string) => void;
}> = ({ onSelect }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Bibliography Formats" />
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '4px 2px' }}>
        <button
          onClick={() => onSelect(`
            <div style="margin-top:28px; padding-top:14px; border-top:1px solid #cbd5e1;">
              <h2 style="font-size:16px; font-weight:bold; color:#185abd; margin-bottom:12px;">Bibliography</h2>
              <p style="margin-left:24px; text-indent:-24px; font-size:12px; line-height:1.6; margin-bottom:6px;">Doe, A. (2025). Web-native Document Systems. <em>Office Informatics</em>, 4(2), 45–60.</p>
              <p style="margin-left:24px; text-indent:-24px; font-size:12px; line-height:1.6; margin-bottom:6px;">Johnson, K. (2024). <em>Principles of Typography in Digital Media</em>. Cambridge Academic Press.</p>
              <p style="margin-left:24px; text-indent:-24px; font-size:12px; line-height:1.6; margin-bottom:6px;">Smith, J. (2026). <em>Desktop Office Suites and Cloud Productivity</em>. Redmond Press.</p>
            </div><p><br></p>
          `)}
          style={{ padding: '8px 10px', border: '1px solid #e2e8f0', borderRadius: 4, background: '#fff', cursor: 'pointer', textAlign: 'left' }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: '#185abd' }}>Bibliography</div>
          <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>Alphabetical source listing with Bibliography header</div>
        </button>

        <button
          onClick={() => onSelect(`
            <div style="margin-top:28px; padding-top:14px; border-top:1px solid #cbd5e1;">
              <h2 style="font-size:16px; font-weight:bold; color:#185abd; margin-bottom:12px; text-align:center;">References</h2>
              <p style="margin-left:24px; text-indent:-24px; font-size:12px; line-height:1.6; margin-bottom:6px;">Doe, A. (2025). Web-native Document Systems. <em>Office Informatics</em>, 4(2), 45–60. https://doi.org/10.1016/j.oi.2025.01</p>
              <p style="margin-left:24px; text-indent:-24px; font-size:12px; line-height:1.6; margin-bottom:6px;">Johnson, K. (2024). <em>Principles of Typography</em>. Cambridge Academic Press.</p>
              <p style="margin-left:24px; text-indent:-24px; font-size:12px; line-height:1.6; margin-bottom:6px;">Smith, J. (2026). <em>Desktop Office Suites</em>. Redmond Press.</p>
            </div><p><br></p>
          `)}
          style={{ padding: '8px 10px', border: '1px solid #e2e8f0', borderRadius: 4, background: '#fff', cursor: 'pointer', textAlign: 'left' }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: '#185abd' }}>References (APA Style)</div>
          <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>Standard APA academic references format with centered header</div>
        </button>

        <button
          onClick={() => onSelect(`
            <div style="margin-top:28px; padding-top:14px; border-top:1px solid #cbd5e1;">
              <h2 style="font-size:16px; font-weight:bold; color:#185abd; margin-bottom:12px; text-align:center;">Works Cited</h2>
              <p style="margin-left:24px; text-indent:-24px; font-size:12px; line-height:1.6; margin-bottom:6px;">Doe, Alex. "Web-native Document Systems." <em>Office Informatics</em>, vol. 4, no. 2, 2025, pp. 45–60.</p>
              <p style="margin-left:24px; text-indent:-24px; font-size:12px; line-height:1.6; margin-bottom:6px;">Smith, John. <em>Desktop Office Suites and Cloud Productivity</em>. Redmond Press, 2026.</p>
            </div><p><br></p>
          `)}
          style={{ padding: '8px 10px', border: '1px solid #e2e8f0', borderRadius: 4, background: '#fff', cursor: 'pointer', textAlign: 'left' }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: '#185abd' }}>Works Cited (MLA Style)</div>
          <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>Standard MLA works cited format</div>
        </button>
      </div>
      <DropdownDivider />
      <DropdownItem
        label="Insert Selected Sources Only..."
        onClick={() => onSelect('<p style="font-size:11px; color:#64748b; font-style:italic;">[Selected reference sources inserted here]</p>')}
      />
    </div>
  );
};

// --- Pictures Menu ---
export const PicturesMenuContent: React.FC<{
  onSelectDevice: () => void;
  onSelectStock: () => void;
  onSelectUrl: (url: string) => void;
  onOpenUrlModal?: () => void;
}> = ({ onSelectDevice, onSelectStock, onSelectUrl, onOpenUrlModal }) => {
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [imageUrl, setImageUrl] = useState('');

  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Insert Picture From" />
      <DropdownItem
        label="This Device..."
        shortcut="Browse"
        onClick={onSelectDevice}
      />
      <DropdownItem
        label="Stock Images & Icons..."
        shortcut="Library"
        onClick={onSelectStock}
      />
      {!showUrlInput ? (
        <DropdownItem
          label="Online Pictures (URL)..."
          shortcut="Web"
          onClick={() => {
            if (onOpenUrlModal) {
              onOpenUrlModal();
            } else {
              setShowUrlInput(true);
            }
          }}
        />
      ) : (
        <div style={{ padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#1e293b' }}>Online Image URL</div>
          <input
            type="url"
            placeholder="https://images.unsplash.com/..."
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            style={{ height: 24, fontSize: 11, padding: '2px 6px', border: '1px solid #cbd5e1', borderRadius: 3 }}
            autoFocus
          />
          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            <button
              onClick={() => {
                if (imageUrl.trim()) {
                  onSelectUrl(imageUrl.trim());
                  setShowUrlInput(false);
                }
              }}
              style={{ flex: 1, height: 24, background: '#d83b01', color: '#fff', border: 'none', borderRadius: 3, fontSize: 11, cursor: 'pointer', fontWeight: 500 }}
            >
              Insert
            </button>
            <button
              onClick={() => setShowUrlInput(false)}
              style={{ height: 24, background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: 3, fontSize: 11, cursor: 'pointer', padding: '0 8px' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// --- Table of Contents Menu ---
export const TableOfContentsMenuContent: React.FC<{
  onAuto1: () => void;
  onAuto2: () => void;
  onManual: () => void;
  onRemove: () => void;
}> = ({ onAuto1, onAuto2, onManual, onRemove }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Table of Contents" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '4px 2px' }}>
        <button
          onClick={onAuto1}
          style={{ padding: '8px 10px', border: '1px solid #e2e8f0', borderRadius: 4, background: '#fff', cursor: 'pointer', textAlign: 'left' }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: '#185abd' }}>Automatic Table 1</div>
          <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>"Contents" header, builds from Heading 1, 2, and 3</div>
        </button>

        <button
          onClick={onAuto2}
          style={{ padding: '8px 10px', border: '1px solid #e2e8f0', borderRadius: 4, background: '#fff', cursor: 'pointer', textAlign: 'left' }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: '#185abd' }}>Automatic Table 2</div>
          <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>"Table of Contents" header, modern styled layout</div>
        </button>

        <button
          onClick={onManual}
          style={{ padding: '8px 10px', border: '1px solid #e2e8f0', borderRadius: 4, background: '#fff', cursor: 'pointer', textAlign: 'left' }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: '#185abd' }}>Manual Table</div>
          <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>Template with editable chapter titles and page numbers</div>
        </button>
      </div>
      <DropdownDivider />
      <DropdownItem
        label="Remove Table of Contents"
        onClick={onRemove}
      />
    </div>
  );
};

// --- Select Menu ---
export const SelectMenuContent: React.FC<{
  onSelectAll: () => void;
  onSelectParagraph: () => void;
  onSelectObjects: () => void;
  onOpenSelectionPane: () => void;
}> = ({ onSelectAll, onSelectParagraph, onSelectObjects, onOpenSelectionPane }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Select" />
      <DropdownItem
        label="Select All"
        shortcut="Ctrl+A"
        onClick={onSelectAll}
      />
      <DropdownItem
        label="Select Paragraph"
        onClick={onSelectParagraph}
      />
      <DropdownItem
        label="Select Objects"
        onClick={onSelectObjects}
      />
      <DropdownItem
        label="Selection Pane..."
        onClick={onOpenSelectionPane}
      />
    </div>
  );
};

// --- Find Menu ---
export const FindMenuContent: React.FC<{
  onFind: () => void;
  onAdvancedFind: () => void;
  onGoTo: () => void;
}> = ({ onFind, onAdvancedFind, onGoTo }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Find & Navigation" />
      <DropdownItem
        label="Find..."
        shortcut="Ctrl+F"
        onClick={onFind}
      />
      <DropdownItem
        label="Advanced Find & Replace..."
        shortcut="Ctrl+H"
        onClick={onAdvancedFind}
      />
      <DropdownItem
        label="Go To..."
        shortcut="Ctrl+G"
        onClick={onGoTo}
      />
    </div>
  );
};

// --- Paste Menu ---
export const PasteMenuContent: React.FC<{
  onPasteKeepSource: () => void;
  onPasteMerge: () => void;
  onPasteTextOnly: () => void;
}> = ({ onPasteKeepSource, onPasteMerge, onPasteTextOnly }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Paste Options" />
      <DropdownItem
        label="Keep Source Formatting"
        shortcut="Ctrl+V"
        onClick={onPasteKeepSource}
      />
      <DropdownItem
        label="Merge Formatting"
        onClick={onPasteMerge}
      />
      <DropdownItem
        label="Keep Text Only"
        shortcut="Plain text"
        onClick={onPasteTextOnly}
      />
    </div>
  );
};

// --- Position & Wrap Text Menus ---
export const PositionMenuContent: React.FC<{
  onSelectPosition: (pos: string) => void;
}> = ({ onSelectPosition }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Position in Page" />
      <DropdownItem label="In Line with Text" onClick={() => onSelectPosition('inline')} />
      <DropdownDivider />
      <div style={{ fontSize: 10, fontWeight: 600, color: '#64748b', padding: '4px 8px' }}>With Text Wrapping</div>
      <DropdownItem label="Top Left" onClick={() => onSelectPosition('top-left')} />
      <DropdownItem label="Top Center" onClick={() => onSelectPosition('top-center')} />
      <DropdownItem label="Top Right" onClick={() => onSelectPosition('top-right')} />
      <DropdownItem label="Middle Center" onClick={() => onSelectPosition('middle-center')} />
      <DropdownItem label="Bottom Center" onClick={() => onSelectPosition('bottom-center')} />
    </div>
  );
};

export const WrapTextMenuContent: React.FC<{
  onSelectWrap: (wrap: string) => void;
}> = ({ onSelectWrap }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Wrap Text" />
      <DropdownItem label="In Line with Text" onClick={() => onSelectWrap('inline')} />
      <DropdownItem label="Square" onClick={() => onSelectWrap('square')} />
      <DropdownItem label="Tight" onClick={() => onSelectWrap('tight')} />
      <DropdownItem label="Top and Bottom" onClick={() => onSelectWrap('top-bottom')} />
      <DropdownItem label="Behind Text" onClick={() => onSelectWrap('behind')} />
      <DropdownItem label="In Front of Text" onClick={() => onSelectWrap('front')} />
    </div>
  );
};

// --- Finish & Merge, Track Changes, Macros Menus ---
export const FinishMergeMenuContent: React.FC<{
  onEditIndividual: () => void;
  onPrint: () => void;
  onSendEmail: () => void;
  onExportPdf: () => void;
}> = ({ onEditIndividual, onPrint, onSendEmail, onExportPdf }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Finish & Merge" />
      <DropdownItem label="Edit Individual Documents..." onClick={onEditIndividual} />
      <DropdownItem label="Print Documents..." shortcut="Ctrl+P" onClick={onPrint} />
      <DropdownItem label="Send Email Messages..." onClick={onSendEmail} />
      <DropdownDivider />
      <DropdownItem label="Export as Merged PDF..." onClick={onExportPdf} />
    </div>
  );
};

export const TrackChangesMenuContent: React.FC<{
  onSelect: (mode: string) => void;
}> = ({ onSelect }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Tracking Options" />
      <DropdownItem label="Track Changes for Everyone" onClick={() => onSelect('all')} />
      <DropdownItem label="Just Mine" onClick={() => onSelect('mine')} />
      <DropdownDivider />
      <DropdownItem label="Lock Tracking..." onClick={() => onSelect('lock')} />
    </div>
  );
};

export const MacrosMenuContent: React.FC<{
  onViewMacros: () => void;
  onRecordMacro: () => void;
  onSecurity: () => void;
}> = ({ onViewMacros, onRecordMacro, onSecurity }) => {
  return (
    <div style={{ padding: 4 }}>
      <DropdownHeader title="Macros" />
      <DropdownItem label="View Macros..." shortcut="Alt+F8" onClick={onViewMacros} />
      <DropdownItem label="Record Macro..." onClick={onRecordMacro} />
      <DropdownDivider />
      <DropdownItem label="Macro Security Settings..." onClick={onSecurity} />
    </div>
  );
};

