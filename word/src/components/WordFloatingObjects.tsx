import React, { useState, useRef } from 'react';
import { WordShape, WordIconItemDoc } from '../types/document';
import { OFFICE_SHAPES } from './common/OfficeShapesGallery';
import { OFFICE_STOCK_ICONS } from './common/OfficeIconsDialog';

interface WordFloatingObjectsProps {
  shapes: WordShape[];
  icons: WordIconItemDoc[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onUpdateShape: (shape: WordShape) => void;
  onDeleteShape: (id: string) => void;
  onUpdateIcon: (icon: WordIconItemDoc) => void;
  onDeleteIcon: (id: string) => void;
}

export const WordFloatingObjects: React.FC<WordFloatingObjectsProps> = ({
  shapes,
  icons,
  selectedId,
  onSelect,
  onUpdateShape,
  onDeleteShape,
  onUpdateIcon,
  onDeleteIcon
}) => {
  const [dragState, setDragState] = useState<{
    type: 'move' | 'resize';
    handle?: string;
    id: string;
    startX: number;
    startY: number;
    initX: number;
    initY: number;
    initW: number;
    initH: number;
  } | null>(null);

  const [editingTextId, setEditingTextId] = useState<string | null>(null);

  const startDrag = (
    e: React.PointerEvent,
    id: string,
    type: 'move' | 'resize',
    handle?: string,
    initX = 0,
    initY = 0,
    initW = 0,
    initH = 0
  ) => {
    e.stopPropagation();
    onSelect(id);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);

    setDragState({
      type,
      handle,
      id,
      startX: e.clientX,
      startY: e.clientY,
      initX,
      initY,
      initW,
      initH
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragState) return;

    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;

    // Check if it's a shape
    const shape = shapes.find(s => s.id === dragState.id);
    if (shape) {
      if (dragState.type === 'move') {
        onUpdateShape({
          ...shape,
          x: Math.max(0, dragState.initX + dx),
          y: Math.max(0, dragState.initY + dy)
        });
      } else if (dragState.type === 'resize' && dragState.handle) {
        let newX = dragState.initX;
        let newY = dragState.initY;
        let newW = dragState.initW;
        let newH = dragState.initH;

        if (dragState.handle.includes('e')) newW = Math.max(30, dragState.initW + dx);
        if (dragState.handle.includes('s')) newH = Math.max(30, dragState.initH + dy);
        if (dragState.handle.includes('w')) {
          const w = Math.max(30, dragState.initW - dx);
          newX = dragState.initX + (dragState.initW - w);
          newW = w;
        }
        if (dragState.handle.includes('n')) {
          const h = Math.max(30, dragState.initH - dy);
          newY = dragState.initY + (dragState.initH - h);
          newH = h;
        }

        onUpdateShape({
          ...shape,
          x: newX,
          y: newY,
          width: newW,
          height: newH
        });
      }
      return;
    }

    // Check if it's an icon
    const icon = icons.find(i => i.id === dragState.id);
    if (icon) {
      if (dragState.type === 'move') {
        onUpdateIcon({
          ...icon,
          x: Math.max(0, dragState.initX + dx),
          y: Math.max(0, dragState.initY + dy)
        });
      } else if (dragState.type === 'resize') {
        const newSize = Math.max(24, Math.min(240, dragState.initW + dx));
        onUpdateIcon({
          ...icon,
          size: newSize
        });
      }
    }
  };

  const handlePointerUp = () => {
    setDragState(null);
  };

  const colorOptions = [
    '#0078d4', '#106ebe', '#107c41', '#d13438', '#ca5010', '#881798', '#201f1e', '#ffffff', 'transparent'
  ];

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 15
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* SHAPES */}
      {shapes.map(shape => {
        const isSelected = selectedId === shape.id;
        const shapeDef = OFFICE_SHAPES.find(s => s.id === shape.shapeId) || OFFICE_SHAPES[3]; // default rect

        return (
          <div
            key={shape.id}
            style={{
              position: 'absolute',
              left: shape.x,
              top: shape.y,
              width: shape.width,
              height: shape.height,
              pointerEvents: 'auto',
              cursor: isSelected ? 'move' : 'pointer',
              userSelect: 'none'
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(shape.id);
            }}
            onPointerDown={(e) => {
              if (editingTextId === shape.id) return;
              startDrag(e, shape.id, 'move', undefined, shape.x, shape.y, shape.width, shape.height);
            }}
          >
            {/* SVG Shape Graphic */}
            <svg
              width={shape.width}
              height={shape.height}
              viewBox={`0 0 ${shape.width} ${shape.height}`}
              style={{ display: 'block', overflow: 'visible' }}
            >
              {shapeDef.renderSvg(
                shape.width,
                shape.height,
                shape.fill,
                shape.stroke,
                shape.strokeWidth
              )}
            </svg>

            {/* In-Shape Text Editing */}
            <div
              style={{
                position: 'absolute',
                inset: '10%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                fontSize: shape.fontSize || 13,
                fontWeight: 600,
                color: shape.textColor || '#ffffff',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                wordBreak: 'break-word',
                cursor: 'text'
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                setEditingTextId(shape.id);
              }}
            >
              {editingTextId === shape.id ? (
                <textarea
                  autoFocus
                  value={shape.text || ''}
                  onChange={(e) => onUpdateShape({ ...shape, text: e.target.value })}
                  onBlur={() => setEditingTextId(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setEditingTextId(null);
                    }
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      setEditingTextId(null);
                    }
                  }}
                  style={{
                    width: '90%',
                    maxHeight: '90%',
                    background: 'rgba(255,255,255,0.92)',
                    color: '#201f1e',
                    border: '1px solid #0078d4',
                    borderRadius: 3,
                    fontSize: 12,
                    textAlign: 'center',
                    padding: '2px 4px',
                    outline: 'none',
                    resize: 'none',
                    fontFamily: 'inherit'
                  }}
                />
              ) : (
                <span style={{ whiteSpace: 'pre-wrap' }}>{shape.text || (isSelected ? 'Double-click to type' : '')}</span>
              )}
            </div>

            {/* Selection Bounding Box & Handles */}
            {isSelected && (
              <>
                <div
                  style={{
                    position: 'absolute',
                    inset: -2,
                    border: '1.5px dashed #0078d4',
                    borderRadius: 2,
                    pointerEvents: 'none'
                  }}
                />

                {/* 8 Resize Handles */}
                {['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map(handle => {
                  let top = '50%';
                  let left = '50%';
                  let cursor = 'nwse-resize';

                  if (handle.includes('n')) top = '-4px';
                  if (handle.includes('s')) top = 'calc(100% - 4px)';
                  if (handle.includes('w')) left = '-4px';
                  if (handle.includes('e')) left = 'calc(100% - 4px)';

                  if (handle === 'n' || handle === 's') cursor = 'ns-resize';
                  if (handle === 'e' || handle === 'w') cursor = 'ew-resize';
                  if (handle === 'ne' || handle === 'sw') cursor = 'nesw-resize';

                  return (
                    <div
                      key={handle}
                      style={{
                        position: 'absolute',
                        top,
                        left,
                        width: 8,
                        height: 8,
                        backgroundColor: '#ffffff',
                        border: '1.5px solid #0078d4',
                        borderRadius: 1,
                        cursor,
                        pointerEvents: 'auto',
                        zIndex: 10
                      }}
                      onPointerDown={(e) =>
                        startDrag(e, shape.id, 'resize', handle, shape.x, shape.y, shape.width, shape.height)
                      }
                    />
                  );
                })}

                {/* Floating Format Toolbar for Shape */}
                <div
                  style={{
                    position: 'absolute',
                    top: -42,
                    left: 0,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: '#ffffff',
                    padding: '3px 6px',
                    borderRadius: 4,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
                    border: '1px solid #d1d5db',
                    zIndex: 40,
                    pointerEvents: 'auto',
                    whiteSpace: 'nowrap'
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <span style={{ fontSize: 10, color: '#605e5c', fontWeight: 600 }}>Fill:</span>
                  <div style={{ display: 'flex', gap: 2 }}>
                    {colorOptions.slice(0, 5).map(c => (
                      <button
                        key={c}
                        onClick={() => onUpdateShape({ ...shape, fill: c })}
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: 2,
                          backgroundColor: c,
                          border: shape.fill === c ? '1.5px solid #000' : '1px solid #cbd5e1',
                          cursor: 'pointer',
                          padding: 0
                        }}
                      />
                    ))}
                  </div>

                  <span style={{ fontSize: 10, color: '#605e5c', fontWeight: 600, marginLeft: 4 }}>Outline:</span>
                  <div style={{ display: 'flex', gap: 2 }}>
                    {['#004e8c', '#0c5c30', '#a4262c', '#000000'].map(c => (
                      <button
                        key={c}
                        onClick={() => onUpdateShape({ ...shape, stroke: c })}
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: 2,
                          backgroundColor: c,
                          border: shape.stroke === c ? '1.5px solid #000' : '1px solid #cbd5e1',
                          cursor: 'pointer',
                          padding: 0
                        }}
                      />
                    ))}
                  </div>

                  <button
                    onClick={() => onDeleteShape(shape.id)}
                    title="Delete Shape"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#d13438',
                      cursor: 'pointer',
                      fontSize: 12,
                      padding: '0 4px',
                      marginLeft: 4,
                      fontWeight: 'bold'
                    }}
                  >
                    🗑
                  </button>
                </div>
              </>
            )}
          </div>
        );
      })}

      {/* ICONS */}
      {icons.map(icon => {
        const isSelected = selectedId === icon.id;
        const iconDef = OFFICE_STOCK_ICONS.find(i => i.id === icon.iconId) || OFFICE_STOCK_ICONS[0];

        return (
          <div
            key={icon.id}
            style={{
              position: 'absolute',
              left: icon.x,
              top: icon.y,
              width: icon.size,
              height: icon.size,
              pointerEvents: 'auto',
              cursor: isSelected ? 'move' : 'pointer',
              userSelect: 'none'
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(icon.id);
            }}
            onPointerDown={(e) => {
              startDrag(e, icon.id, 'move', undefined, icon.x, icon.y, icon.size, icon.size);
            }}
          >
            {/* SVG Icon */}
            {iconDef.renderSvg(icon.color || '#0078d4', icon.size)}

            {isSelected && (
              <>
                <div
                  style={{
                    position: 'absolute',
                    inset: -3,
                    border: '1.5px dashed #0078d4',
                    borderRadius: 3,
                    pointerEvents: 'none'
                  }}
                />

                {/* Resize Handle */}
                <div
                  style={{
                    position: 'absolute',
                    right: -4,
                    bottom: -4,
                    width: 8,
                    height: 8,
                    backgroundColor: '#ffffff',
                    border: '1.5px solid #0078d4',
                    borderRadius: 1,
                    cursor: 'nwse-resize',
                    pointerEvents: 'auto'
                  }}
                  onPointerDown={(e) =>
                    startDrag(e, icon.id, 'resize', 'se', icon.x, icon.y, icon.size, icon.size)
                  }
                />

                {/* Floating Format Toolbar for Icon */}
                <div
                  style={{
                    position: 'absolute',
                    top: -36,
                    left: 0,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: '#ffffff',
                    padding: '3px 6px',
                    borderRadius: 4,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
                    border: '1px solid #d1d5db',
                    zIndex: 40,
                    pointerEvents: 'auto',
                    whiteSpace: 'nowrap'
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <span style={{ fontSize: 10, color: '#605e5c', fontWeight: 600 }}>Color:</span>
                  <div style={{ display: 'flex', gap: 2 }}>
                    {colorOptions.slice(0, 6).map(c => (
                      <button
                        key={c}
                        onClick={() => onUpdateIcon({ ...icon, color: c })}
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          backgroundColor: c,
                          border: icon.color === c ? '1.5px solid #000' : '1px solid #cbd5e1',
                          cursor: 'pointer',
                          padding: 0
                        }}
                      />
                    ))}
                  </div>

                  <button
                    onClick={() => onDeleteIcon(icon.id)}
                    title="Delete Icon"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#d13438',
                      cursor: 'pointer',
                      fontSize: 12,
                      padding: '0 4px',
                      marginLeft: 4,
                      fontWeight: 'bold'
                    }}
                  >
                    🗑
                  </button>
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
