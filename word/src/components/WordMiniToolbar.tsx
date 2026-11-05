import React, { useState } from 'react';
import { 
  Bold, 
  Italic, 
  Underline, 
  Strikethrough, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  List, 
  ListOrdered, 
  Highlighter, 
  MessageSquare, 
  Copy, 
  Check,
  ChevronDown
} from 'lucide-react';

export interface WordMiniToolbarProps {
  visible: boolean;
  position: { top: number; left: number };
  onFormat: (command: string, value?: any) => void;
  onAddComment?: () => void;
  onClose?: () => void;
}

const TEXT_COLORS = [
  { label: 'Automatic / Black', color: '#1e293b' },
  { label: 'Office Blue', color: '#0f6cbd' },
  { label: 'Crimson Red', color: '#dc2626' },
  { label: 'Forest Green', color: '#16a34a' },
  { label: 'Royal Purple', color: '#7c3aed' },
  { label: 'Amber Orange', color: '#ea580c' },
  { label: 'Dark Slate', color: '#475569' }
];

const HIGHLIGHT_COLORS = [
  { label: 'No Color', color: 'transparent' },
  { label: 'Yellow', color: '#fef08a' },
  { label: 'Bright Green', color: '#bbf7d0' },
  { label: 'Turquoise', color: '#a5f3fc' },
  { label: 'Soft Pink', color: '#fbcfe8' },
  { label: 'Warm Orange', color: '#fed7aa' }
];

export const WordMiniToolbar: React.FC<WordMiniToolbarProps> = ({
  visible,
  position,
  onFormat,
  onAddComment
}) => {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);
  const [showFontSizeMenu, setShowFontSizeMenu] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!visible) return null;

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const sel = window.getSelection()?.toString();
    if (sel) {
      navigator.clipboard.writeText(sel);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  };

  const btnStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 26,
    height: 26,
    border: 'none',
    background: 'transparent',
    borderRadius: 4,
    cursor: 'pointer',
    color: '#334155',
    transition: 'background 0.15s, color 0.15s'
  };

  const dividerStyle: React.CSSProperties = {
    width: 1,
    height: 18,
    backgroundColor: '#e2e8f0',
    margin: '0 3px'
  };

  return (
    <div
      className="word-mini-toolbar"
      onMouseDown={(e) => {
        // Prevent selection loss when clicking toolbar
        e.preventDefault();
      }}
      style={{
        position: 'fixed',
        top: Math.max(10, position.top),
        left: Math.max(10, Math.min(window.innerWidth - 360, position.left)),
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        padding: '3px 6px',
        backgroundColor: 'rgba(255, 255, 255, 0.98)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: '1px solid rgba(203, 213, 225, 0.8)',
        borderRadius: 8,
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.06)',
        animation: 'wordMiniToolbarFadeIn 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
        gap: 1
      }}
    >
      <style>{`
        @keyframes wordMiniToolbarFadeIn {
          from { opacity: 0; transform: translateY(6px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .word-mini-toolbar button:hover {
          background-color: #f1f5f9 !important;
          color: #0f6cbd !important;
        }
      `}</style>

      {/* Font Size Dropdown */}
      <div style={{ position: 'relative' }}>
        <button
          style={{
            ...btnStyle,
            width: 'auto',
            padding: '0 6px',
            fontSize: 11,
            fontWeight: 600,
            gap: 2
          }}
          title="Font Size"
          onClick={() => {
            setShowFontSizeMenu(!showFontSizeMenu);
            setShowColorPicker(false);
            setShowHighlightPicker(false);
          }}
        >
          <span>Size</span>
          <ChevronDown size={11} />
        </button>
        {showFontSizeMenu && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              marginTop: 4,
              backgroundColor: '#fff',
              border: '1px solid #cbd5e1',
              borderRadius: 6,
              boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
              zIndex: 1001,
              padding: 4,
              display: 'flex',
              flexDirection: 'column',
              minWidth: 60
            }}
          >
            {[10, 11, 12, 14, 16, 18, 24, 32].map((sz) => (
              <button
                key={sz}
                onClick={() => {
                  onFormat('fontSize', sz.toString());
                  setShowFontSizeMenu(false);
                }}
                style={{
                  padding: '4px 8px',
                  border: 'none',
                  background: 'none',
                  textAlign: 'left',
                  fontSize: 11,
                  cursor: 'pointer',
                  borderRadius: 4
                }}
              >
                {sz} pt
              </button>
            ))}
          </div>
        )}
      </div>

      <div style={dividerStyle} />

      {/* Basic Formatting: Bold, Italic, Underline, Strikethrough */}
      <button
        style={btnStyle}
        title="Bold (Ctrl+B)"
        onClick={() => onFormat('bold')}
      >
        <Bold size={13} strokeWidth={2.4} />
      </button>
      <button
        style={btnStyle}
        title="Italic (Ctrl+I)"
        onClick={() => onFormat('italic')}
      >
        <Italic size={13} strokeWidth={2.2} />
      </button>
      <button
        style={btnStyle}
        title="Underline (Ctrl+U)"
        onClick={() => onFormat('underline')}
      >
        <Underline size={13} strokeWidth={2.2} />
      </button>
      <button
        style={btnStyle}
        title="Strikethrough"
        onClick={() => onFormat('strikeThrough')}
      >
        <Strikethrough size={13} strokeWidth={2.2} />
      </button>

      <div style={dividerStyle} />

      {/* Text Color Picker */}
      <div style={{ position: 'relative' }}>
        <button
          style={{ ...btnStyle, flexDirection: 'column', gap: 1 }}
          title="Font Color"
          onClick={() => {
            setShowColorPicker(!showColorPicker);
            setShowHighlightPicker(false);
            setShowFontSizeMenu(false);
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, lineHeight: 1 }}>A</span>
          <div style={{ width: 13, height: 2.5, backgroundColor: '#dc2626', borderRadius: 1 }} />
        </button>
        {showColorPicker && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              marginTop: 4,
              backgroundColor: '#fff',
              border: '1px solid #cbd5e1',
              borderRadius: 6,
              boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
              zIndex: 1001,
              padding: 6,
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 20px)',
              gap: 4
            }}
          >
            {TEXT_COLORS.map((c) => (
              <div
                key={c.color}
                title={c.label}
                onClick={() => {
                  onFormat('foreColor', c.color);
                  setShowColorPicker(false);
                }}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 3,
                  backgroundColor: c.color,
                  cursor: 'pointer',
                  border: '1px solid #cbd5e1'
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Highlighter Picker */}
      <div style={{ position: 'relative' }}>
        <button
          style={btnStyle}
          title="Text Highlight Color"
          onClick={() => {
            setShowHighlightPicker(!showHighlightPicker);
            setShowColorPicker(false);
            setShowFontSizeMenu(false);
          }}
        >
          <Highlighter size={13} color="#ca8a04" />
        </button>
        {showHighlightPicker && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              marginTop: 4,
              backgroundColor: '#fff',
              border: '1px solid #cbd5e1',
              borderRadius: 6,
              boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
              zIndex: 1001,
              padding: 6,
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 22px)',
              gap: 4
            }}
          >
            {HIGHLIGHT_COLORS.map((h) => (
              <div
                key={h.color}
                title={h.label}
                onClick={() => {
                  onFormat('hiliteColor', h.color);
                  setShowHighlightPicker(false);
                }}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 3,
                  backgroundColor: h.color === 'transparent' ? '#fff' : h.color,
                  cursor: 'pointer',
                  border: '1px solid #cbd5e1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 10,
                  color: '#94a3b8'
                }}
              >
                {h.color === 'transparent' ? '✕' : ''}
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={dividerStyle} />

      {/* Paragraph Alignment */}
      <button
        style={btnStyle}
        title="Align Left (Ctrl+L)"
        onClick={() => onFormat('justifyLeft')}
      >
        <AlignLeft size={13} />
      </button>
      <button
        style={btnStyle}
        title="Align Center (Ctrl+E)"
        onClick={() => onFormat('justifyCenter')}
      >
        <AlignCenter size={13} />
      </button>
      <button
        style={btnStyle}
        title="Align Right (Ctrl+R)"
        onClick={() => onFormat('justifyRight')}
      >
        <AlignRight size={13} />
      </button>

      <div style={dividerStyle} />

      {/* Lists */}
      <button
        style={btnStyle}
        title="Bulleted List"
        onClick={() => onFormat('insertUnorderedList')}
      >
        <List size={13} />
      </button>
      <button
        style={btnStyle}
        title="Numbered List"
        onClick={() => onFormat('insertOrderedList')}
      >
        <ListOrdered size={13} />
      </button>

      <div style={dividerStyle} />

      {/* Add Comment on Selection */}
      {onAddComment && (
        <button
          style={btnStyle}
          title="New Comment on Selection"
          onClick={() => {
            onAddComment();
          }}
        >
          <MessageSquare size={13} color="#f59e0b" />
        </button>
      )}

      {/* Quick Copy */}
      <button
        style={btnStyle}
        title={copied ? 'Copied to clipboard!' : 'Copy Selection'}
        onClick={handleCopy}
      >
        {copied ? <Check size={13} color="#16a34a" /> : <Copy size={13} />}
      </button>
    </div>
  );
};
