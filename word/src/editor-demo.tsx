import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import WordEditor, { type WordEditorHandle } from './components/WordEditor';

const INITIAL = `<h1>Word Studio: New Editor</h1>
<p>Select this text with the mouse, then use the toolbar. This is the <strong>TipTap / ProseMirror</strong> engine.</p>
<p>Second paragraph: drag across paragraphs to test selection.</p>
<ul><li>Bullets work</li><li>So do <em>italics</em> and <u>underline</u></li></ul>`;

const BUTTONS: [string, string, string?][] = [
  ['B', 'bold'], ['I', 'italic'], ['U', 'underline'], ['S', 'strikeThrough'],
  ['• List', 'insertUnorderedList'], ['1. List', 'insertOrderedList'],
  ['Left', 'justifyLeft'], ['Center', 'justifyCenter'], ['Right', 'justifyRight'],
  ['Red', 'foreColor', '#d13438'], ['Highlight', 'hiliteColor', '#fff2a8'],
  ['Undo', 'undo'], ['Redo', 'redo'],
];

function Demo() {
  const ref = useRef<WordEditorHandle>(null);
  const [words, setWords] = useState(0);
  return (
    <div style={{ fontFamily: 'Inter, system-ui, sans-serif', background: '#f3f3f3', minHeight: '100vh' }}>
      <div style={{ position: 'sticky', top: 0, display: 'flex', gap: 6, padding: 10, background: '#fff', borderBottom: '1px solid #e1dfdd', flexWrap: 'wrap' }}>
        {BUTTONS.map(([label, cmd, val]) => (
          <button
            key={label}
            id={`btn-${cmd}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => ref.current?.format(cmd, val)}
            style={{ padding: '6px 10px', border: '1px solid #c8c6c4', borderRadius: 4, background: '#fafafa', cursor: 'pointer' }}
          >
            {label}
          </button>
        ))}
        <button
          id="btn-table"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => ref.current?.editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
          style={{ padding: '6px 10px', border: '1px solid #c8c6c4', borderRadius: 4, background: '#fafafa', cursor: 'pointer' }}
        >
          Table
        </button>
        <span style={{ marginLeft: 'auto', color: '#605e5c', alignSelf: 'center' }}>{words} words</span>
      </div>
      <div style={{ width: 816, minHeight: 1056, margin: '24px auto', padding: '96px', background: '#fff', boxShadow: '0 4px 14px rgba(0,0,0,.12)', boxSizing: 'border-box' }}>
        <WordEditor ref={ref} html={INITIAL} onChange={(_h, t) => setWords(t.trim() ? t.trim().split(/\s+/).length : 0)} />
      </div>
      <style>{`.word-editor-body{outline:none;min-height:700px;font-size:12pt;line-height:1.5}
        .word-editor-body table{border-collapse:collapse;width:100%}
        .word-editor-body td,.word-editor-body th{border:1px solid #cbd5e1;padding:6px 10px}`}</style>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Demo />);
