import React, { useState } from 'react';
import { Search, X, Replace } from 'lucide-react';

interface FindReplaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFind: (query: string) => void;
  onReplace: (query: string, replacement: string, all: boolean) => void;
}

export const FindReplaceModal: React.FC<FindReplaceModalProps> = ({
  isOpen,
  onClose,
  onFind,
  onReplace
}) => {
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 140,
      right: 32,
      width: 340,
      backgroundColor: 'var(--bg-surface)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 'var(--radius-md)',
      boxShadow: 'var(--shadow-lg)',
      zIndex: 500,
      padding: 16
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13 }}>
          <Search size={15} color="var(--shell-brand)" />
          <span>Find and Replace</span>
        </div>
        <button onClick={onClose} style={{ color: 'var(--text-tertiary)', padding: 2 }}>
          <X size={16} />
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div>
          <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Find what:</label>
          <input
            type="text"
            value={findText}
            onChange={(e) => {
              setFindText(e.target.value);
              onFind(e.target.value);
            }}
            placeholder="Type text to find..."
            style={{
              width: '100%',
              padding: '6px 10px',
              fontSize: 12,
              borderRadius: 4,
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-surface-alt)'
            }}
            autoFocus
          />
        </div>

        <div>
          <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Replace with:</label>
          <input
            type="text"
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            placeholder="Replacement text..."
            style={{
              width: '100%',
              padding: '6px 10px',
              fontSize: 12,
              borderRadius: 4,
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-surface-alt)'
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <button
            onClick={() => onFind(findText)}
            style={{
              flex: 1,
              padding: '6px 12px',
              backgroundColor: 'var(--bg-surface-alt)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 4,
              fontSize: 11,
              fontWeight: 500
            }}
          >
            Find Next
          </button>
          <button
            onClick={() => onReplace(findText, replaceText, false)}
            style={{
              flex: 1,
              padding: '6px 12px',
              backgroundColor: 'var(--bg-surface-alt)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 4,
              fontSize: 11,
              fontWeight: 500
            }}
          >
            Replace
          </button>
          <button
            onClick={() => onReplace(findText, replaceText, true)}
            style={{
              flex: 1,
              padding: '6px 12px',
              backgroundColor: 'var(--shell-brand)',
              color: '#ffffff',
              borderRadius: 4,
              fontSize: 11,
              fontWeight: 600
            }}
          >
            Replace All
          </button>
        </div>
      </div>
    </div>
  );
};
