import React from 'react';
import { Bookmark, X } from 'lucide-react';

interface HeadingItem {
  id: string;
  text: string;
  level: number;
}

interface WordNavigationPaneProps {
  headings: HeadingItem[];
  onSelectHeading: (id: string) => void;
  onClose: () => void;
}

export const WordNavigationPane: React.FC<WordNavigationPaneProps> = ({
  headings,
  onSelectHeading,
  onClose
}) => {
  return (
    <aside className="word-nav-pane">
      <div className="word-nav-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Bookmark size={15} color="var(--word-brand)" />
          <span>Headings Outline</span>
        </div>
        <button onClick={onClose} style={{ color: 'var(--text-tertiary)', padding: 2 }}>
          <X size={15} />
        </button>
      </div>

      <div style={{ padding: '8px 0', overflowY: 'auto' }}>
        {headings.length === 0 ? (
          <div style={{ padding: '16px 14px', fontSize: 12, color: 'var(--text-tertiary)' }}>
            No headings found in document. Apply Heading 1 or Heading 2 from the Home tab.
          </div>
        ) : (
          headings.map((h) => (
            <div
              key={h.id}
              className="word-nav-item"
              style={{
                paddingLeft: 14 + (h.level - 1) * 16,
                fontWeight: h.level === 1 ? 600 : 400
              }}
              onClick={() => onSelectHeading(h.id)}
            >
              {h.text}
            </div>
          ))
        )}
      </div>
    </aside>
  );
};
