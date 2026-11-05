import React, { useState } from 'react';
import { 
  Plus, 
  Trash2, 
  Paintbrush, 
  X,
  Table as TableIcon
} from 'lucide-react';

export interface WordTableToolsProps {
  visible: boolean;
  position: { top: number; left: number };
  targetCell: HTMLTableCellElement | null;
  onModifyTable: () => void;
  onClose: () => void;
}

const CELL_SHADING_COLORS = [
  'transparent',
  '#f1f5f9',
  '#e2e8f0',
  '#eff6ff',
  '#dbeafe',
  '#fef3c7',
  '#fef08a',
  '#dcfce7',
  '#bbf7d0',
  '#fce7f3'
];

export const WordTableTools: React.FC<WordTableToolsProps> = ({
  visible,
  position,
  targetCell,
  onModifyTable,
  onClose
}) => {
  const [showColorPicker, setShowColorPicker] = useState(false);

  if (!visible || !targetCell) return null;

  const currentTr = targetCell.closest('tr');
  const currentTable = targetCell.closest('table');
  if (!currentTr || !currentTable) return null;

  const handleInsertRowAbove = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const colCount = currentTr.children.length;
    const newTr = document.createElement('tr');
    for (let i = 0; i < colCount; i++) {
      const td = document.createElement('td');
      td.style.cssText = 'border: 1px solid #cbd5e1; padding: 8px 12px;';
      td.innerHTML = '<br>';
      newTr.appendChild(td);
    }
    currentTr.parentNode?.insertBefore(newTr, currentTr);
    onModifyTable();
  };

  const handleInsertRowBelow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const colCount = currentTr.children.length;
    const newTr = document.createElement('tr');
    for (let i = 0; i < colCount; i++) {
      const td = document.createElement('td');
      td.style.cssText = 'border: 1px solid #cbd5e1; padding: 8px 12px;';
      td.innerHTML = '<br>';
      newTr.appendChild(td);
    }
    if (currentTr.nextSibling) {
      currentTr.parentNode?.insertBefore(newTr, currentTr.nextSibling);
    } else {
      currentTr.parentNode?.appendChild(newTr);
    }
    onModifyTable();
  };

  const handleInsertColLeft = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const cellIdx = Array.from(currentTr.children).indexOf(targetCell);
    const allRows = currentTable.querySelectorAll('tr');
    allRows.forEach((row) => {
      const isHeader = row.parentElement?.tagName === 'THEAD' || row.querySelector('th');
      const newCell = document.createElement(isHeader ? 'th' : 'td');
      newCell.style.cssText = 'border: 1px solid #cbd5e1; padding: 8px 12px;';
      newCell.innerHTML = isHeader ? 'Header' : '<br>';
      const refChild = row.children[cellIdx];
      if (refChild) {
        row.insertBefore(newCell, refChild);
      } else {
        row.appendChild(newCell);
      }
    });
    onModifyTable();
  };

  const handleInsertColRight = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const cellIdx = Array.from(currentTr.children).indexOf(targetCell);
    const allRows = currentTable.querySelectorAll('tr');
    allRows.forEach((row) => {
      const isHeader = row.parentElement?.tagName === 'THEAD' || row.querySelector('th');
      const newCell = document.createElement(isHeader ? 'th' : 'td');
      newCell.style.cssText = 'border: 1px solid #cbd5e1; padding: 8px 12px;';
      newCell.innerHTML = isHeader ? 'Header' : '<br>';
      const refChild = row.children[cellIdx + 1];
      if (refChild) {
        row.insertBefore(newCell, refChild);
      } else {
        row.appendChild(newCell);
      }
    });
    onModifyTable();
  };

  const handleDeleteRow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const allRows = currentTable.querySelectorAll('tr');
    if (allRows.length <= 1) {
      currentTable.remove();
    } else {
      currentTr.remove();
    }
    onModifyTable();
    onClose();
  };

  const handleDeleteCol = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const cellIdx = Array.from(currentTr.children).indexOf(targetCell);
    const allRows = currentTable.querySelectorAll('tr');
    const firstRowCols = currentTable.querySelector('tr')?.children.length || 0;
    if (firstRowCols <= 1) {
      currentTable.remove();
      onClose();
    } else {
      allRows.forEach((row) => {
        if (row.children[cellIdx]) {
          row.children[cellIdx].remove();
        }
      });
    }
    onModifyTable();
  };

  const handleDeleteTable = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    currentTable.remove();
    onModifyTable();
    onClose();
  };

  const handleSetCellColor = (color: string) => {
    targetCell.style.backgroundColor = color;
    setShowColorPicker(false);
    onModifyTable();
  };

  const btnStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 3,
    padding: '3px 6px',
    border: 'none',
    background: 'transparent',
    borderRadius: 4,
    cursor: 'pointer',
    color: '#334155',
    fontSize: 11,
    fontWeight: 500,
    whiteSpace: 'nowrap'
  };

  const divider: React.CSSProperties = {
    width: 1,
    height: 16,
    backgroundColor: '#cbd5e1',
    margin: '0 2px'
  };

  return (
    <div
      className="word-table-tools"
      onMouseDown={(e) => e.preventDefault()}
      style={{
        position: 'fixed',
        top: Math.max(10, position.top),
        left: Math.max(10, Math.min(window.innerWidth - 450, position.left)),
        zIndex: 1050,
        display: 'flex',
        alignItems: 'center',
        padding: '3px 6px',
        backgroundColor: 'rgba(255, 255, 255, 0.98)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: '1px solid rgba(203, 213, 225, 0.9)',
        borderRadius: 8,
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.06)',
        gap: 2
      }}
    >
      <style>{`
        .word-table-tools button:hover {
          background-color: #f1f5f9 !important;
          color: #0f6cbd !important;
        }
      `}</style>

      <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingRight: 4, borderRight: '1px solid #cbd5e1' }}>
        <TableIcon size={13} color="#0f6cbd" />
        <span style={{ fontSize: 11, fontWeight: 700, color: '#0f6cbd' }}>Table</span>
      </div>

      {/* Row Operations */}
      <button style={btnStyle} title="Insert Row Above" onClick={handleInsertRowAbove}>
        <Plus size={11} color="#16a34a" />
        <span>Row Above</span>
      </button>
      <button style={btnStyle} title="Insert Row Below" onClick={handleInsertRowBelow}>
        <Plus size={11} color="#16a34a" />
        <span>Row Below</span>
      </button>

      <div style={divider} />

      {/* Column Operations */}
      <button style={btnStyle} title="Insert Column Left" onClick={handleInsertColLeft}>
        <Plus size={11} color="#0284c7" />
        <span>Col Left</span>
      </button>
      <button style={btnStyle} title="Insert Column Right" onClick={handleInsertColRight}>
        <Plus size={11} color="#0284c7" />
        <span>Col Right</span>
      </button>

      <div style={divider} />

      {/* Cell Shading Color Picker */}
      <div style={{ position: 'relative' }}>
        <button
          style={btnStyle}
          title="Cell Background Color"
          onClick={() => setShowColorPicker(!showColorPicker)}
        >
          <Paintbrush size={11} color="#ea580c" />
          <span>Shading</span>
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
              zIndex: 1051,
              padding: 6,
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 20px)',
              gap: 4
            }}
          >
            {CELL_SHADING_COLORS.map((col) => (
              <div
                key={col}
                onClick={() => handleSetCellColor(col)}
                title={col === 'transparent' ? 'No fill' : col}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 3,
                  backgroundColor: col === 'transparent' ? '#fff' : col,
                  cursor: 'pointer',
                  border: '1px solid #cbd5e1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 10,
                  color: '#94a3b8'
                }}
              >
                {col === 'transparent' ? '✕' : ''}
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={divider} />

      {/* Delete Row & Column */}
      <button style={btnStyle} title="Delete Row" onClick={handleDeleteRow}>
        <Trash2 size={11} color="#dc2626" />
        <span>Del Row</span>
      </button>
      <button style={btnStyle} title="Delete Column" onClick={handleDeleteCol}>
        <Trash2 size={11} color="#dc2626" />
        <span>Del Col</span>
      </button>
      <button style={btnStyle} title="Delete Entire Table" onClick={handleDeleteTable}>
        <Trash2 size={11} color="#991b1b" />
        <span>Del Table</span>
      </button>

      <div style={divider} />

      {/* Close button */}
      <button
        style={{ ...btnStyle, padding: 3 }}
        title="Close Table Tools"
        onClick={onClose}
      >
        <X size={12} color="#64748b" />
      </button>
    </div>
  );
};
