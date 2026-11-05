import React from 'react';
import { SlideObject } from '../types/document';
import { OFFICE_STOCK_ICONS } from './common/OfficeIconsDialog';
import { OFFICE_SHAPES } from './common/OfficeShapesGallery';

interface ObjectRendererProps {
  object: SlideObject;
  isSelected: boolean;
  onSelect: (e: React.MouseEvent) => void;
  onTextChange?: (newText: string) => void;
  isPresentationMode?: boolean;
}

export const ObjectRenderer: React.FC<ObjectRendererProps> = ({
  object,
  isSelected,
  onSelect,
  onTextChange,
  isPresentationMode = false
}) => {
  const {
    type,
    x,
    y,
    width,
    height,
    rotation,
    zIndex,
    fill,
    stroke,
    strokeWidth,
    opacity,
    text,
    fontSize,
    fontFamily,
    fontColor,
    fontWeight,
    fontStyle,
    textAlign,
    shapeType,
    src,
    iconId,
    iconColor,
    tableData
  } = object;

  const style: React.CSSProperties = {
    position: 'absolute',
    left: x,
    top: y,
    width,
    height,
    transform: `rotate(${rotation || 0}deg)`,
    zIndex,
    boxShadow: object.boxShadow || 'none',
    backgroundColor: type === 'textbox' ? (fill && fill !== 'transparent' ? fill : undefined) : undefined,
    border: type === 'textbox' && stroke && strokeWidth ? `${strokeWidth}px solid ${stroke}` : undefined,
    borderRadius: type === 'textbox' ? 4 : undefined,
    boxSizing: 'border-box'
  };

  const renderShapePath = () => {
    // Check if shape matches office shape gallery
    const customShape = OFFICE_SHAPES.find(s => s.id === (shapeType as string));
    if (customShape) {
      return customShape.renderSvg(width, height, fill, stroke, strokeWidth);
    }

    switch (shapeType) {
      case 'circle':
        return <ellipse cx={width / 2} cy={height / 2} rx={width / 2 - strokeWidth} ry={height / 2 - strokeWidth} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
      case 'rounded-rectangle':
        return <rect x={strokeWidth / 2} y={strokeWidth / 2} width={width - strokeWidth} height={height - strokeWidth} rx={12} ry={12} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
      case 'triangle':
        return <polygon points={`${width / 2},${strokeWidth} ${width - strokeWidth},${height - strokeWidth} ${strokeWidth},${height - strokeWidth}`} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
      case 'star': {
        const cx = width / 2;
        const cy = height / 2;
        const spikes = 5;
        const outerRadius = Math.min(width, height) / 2 - strokeWidth;
        const innerRadius = outerRadius / 2.2;
        let points = '';
        for (let i = 0; i < spikes * 2; i++) {
          const r = i % 2 === 0 ? outerRadius : innerRadius;
          const angle = (i * Math.PI) / spikes - Math.PI / 2;
          const px = cx + Math.cos(angle) * r;
          const py = cy + Math.sin(angle) * r;
          points += `${px},${py} `;
        }
        return <polygon points={points.trim()} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
      }
      case 'right-arrow': {
        const headW = width * 0.35;
        const stemH = height * 0.4;
        const stemY = (height - stemH) / 2;
        const points = `
          0,${stemY} 
          ${width - headW},${stemY} 
          ${width - headW},0 
          ${width},${height / 2} 
          ${width - headW},${height} 
          ${width - headW},${stemY + stemH} 
          0,${stemY + stemH}
        `;
        return <polygon points={points.trim()} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
      }
      case 'diamond': {
        const points = `${width / 2},0 ${width},${height / 2} ${width / 2},${height} 0,${height / 2}`;
        return <polygon points={points} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
      }
      case 'rectangle':
      default:
        return <rect x={strokeWidth / 2} y={strokeWidth / 2} width={width - strokeWidth} height={height - strokeWidth} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
    }
  };

  const [isEditingShapeText, setIsEditingShapeText] = React.useState(false);
  const textEditRef = React.useRef<HTMLDivElement | null>(null);
  const localShapeTextRef = React.useRef(text || '');
  const textboxRef = React.useRef<HTMLDivElement | null>(null);
  const localTextboxRef = React.useRef(text || '');

  React.useEffect(() => {
    localShapeTextRef.current = text || '';
    localTextboxRef.current = text || '';
  }, [text]);

  React.useEffect(() => {
    if (!isSelected) {
      if (isEditingShapeText) {
        setIsEditingShapeText(false);
        onTextChange?.(localShapeTextRef.current);
      } else if (localTextboxRef.current !== text) {
        onTextChange?.(localTextboxRef.current);
      }
    }
  }, [isSelected, isEditingShapeText]);

  React.useEffect(() => {
    if (isEditingShapeText && textEditRef.current) {
      textEditRef.current.focus();
      try {
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(textEditRef.current);
        range.collapse(false);
        sel?.removeAllRanges();
        sel?.addRange(range);
      } catch (e) {
        // ignore
      }
    }
  }, [isEditingShapeText]);

  return (
    <div
      style={style}
      className={`slide-obj ${isSelected && !isPresentationMode ? 'selected' : ''} ${object.animation && object.animation !== 'none' ? `anim-${object.animation}` : ''}`}
      onClick={(e) => {
        if (!isPresentationMode) {
          e.stopPropagation();
          onSelect(e);
        }
      }}
      onDoubleClick={(e) => {
        if (!isPresentationMode && type === 'shape' && !iconId) {
          e.stopPropagation();
          setIsEditingShapeText(true);
        }
      }}
    >
      {/* Stock Icon Object */}
      {iconId ? (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {OFFICE_STOCK_ICONS.find(i => i.id === iconId)?.renderSvg(iconColor || fill || '#0078d4', Math.min(width, height))}
        </div>
      ) : type === 'shape' ? (
        <div style={{ width: '100%', height: '100%', position: 'relative' }}>
          <svg width="100%" height="100%" style={{ overflow: 'visible', display: 'block' }}>
            {renderShapePath()}
          </svg>

          {isEditingShapeText ? (
            <div
              ref={textEditRef}
              contentEditable
              suppressContentEditableWarning
              onInput={(e) => {
                localShapeTextRef.current = e.currentTarget.innerText;
              }}
              onBlur={(e) => {
                setIsEditingShapeText(false);
                onTextChange?.(e.currentTarget.innerText);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsEditingShapeText(false);
                  onTextChange?.(localShapeTextRef.current);
                  e.stopPropagation();
                }
              }}
              style={{
                position: 'absolute',
                inset: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: textAlign || 'center',
                outline: '1.5px dashed rgba(255, 255, 255, 0.85)',
                backgroundColor: 'rgba(0, 0, 0, 0.25)',
                borderRadius: 3,
                color: fontColor || '#ffffff',
                fontSize: fontSize || 16,
                fontFamily: fontFamily || 'Segoe UI, Aptos, sans-serif',
                fontWeight: fontWeight || '600',
                fontStyle: fontStyle || 'normal',
                textDecoration: (object as any).textDecoration || 'none',
                lineHeight: 1.25,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                cursor: 'text',
                zIndex: 10
              }}
            >
              {text || ''}
            </div>
          ) : (
            text ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: textAlign || 'center',
                  color: fontColor || '#ffffff',
                  fontSize: fontSize || 16,
                  fontFamily: fontFamily || 'Segoe UI, Aptos, sans-serif',
                  fontWeight: fontWeight || '600',
                  fontStyle: fontStyle || 'normal',
                  textDecoration: (object as any).textDecoration || 'none',
                  lineHeight: 1.25,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  pointerEvents: 'none',
                  userSelect: 'none',
                  zIndex: 5
                }}
              >
                {text}
              </div>
            ) : null
          )}
        </div>
      ) : null}

      {type === 'textbox' && (
        <div
          ref={textboxRef}
          contentEditable={!isPresentationMode}
          suppressContentEditableWarning
          data-placeholder={object.placeholder || 'Click to add text'}
          onPaste={(e) => {
            e.preventDefault();
            const raw = e.clipboardData.getData('text/plain') || '';
            const clean = raw.replace(/(?:[a-z0-9_-]+)?\.[a-z0-9_-]+\s*\{[^}]*\}/gi, '').replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').trim();
            document.execCommand('insertText', false, clean);
          }}
          onFocus={(e) => {
            const current = e.currentTarget.innerText.trim();
            const isPlaceholder = !current || current === object.placeholder || [
              'Click to add title',
              'Click to add subtitle',
              'Click to add text',
              'Slide Title Here',
              'Subtitle or Presenter Information Here',
              'Double click to edit text'
            ].includes(current);
            if (isPlaceholder) {
              try {
                const sel = window.getSelection();
                const range = document.createRange();
                range.selectNodeContents(e.currentTarget);
                sel?.removeAllRanges();
                sel?.addRange(range);
              } catch {
                // Ignore selection error in headless
              }
            }
          }}
          onInput={(e) => {
            localTextboxRef.current = e.currentTarget.innerText;
          }}
          onBlur={(e) => onTextChange && onTextChange(e.currentTarget.innerText)}
          style={{
            width: '100%',
            height: '100%',
            outline: 'none',
            fontSize: fontSize || 18,
            fontFamily: fontFamily || 'Segoe UI, Aptos, sans-serif',
            color: fontColor || '#242424',
            fontWeight: fontWeight || 'normal',
            fontStyle: fontStyle || 'normal',
            textDecoration: (object as any).textDecoration || 'none',
            textAlign: textAlign || 'left',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: object.verticalAlign === 'middle' ? 'center' : object.verticalAlign === 'bottom' ? 'flex-end' : 'flex-start',
            lineHeight: 1.3,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            overflow: 'hidden',
            padding: '4px 6px',
            cursor: isPresentationMode ? 'default' : 'text'
          }}
        >
          {text}
        </div>
      )}

      {type === 'image' && src && (
        <img
          src={src}
          alt="Slide Graphic"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            pointerEvents: 'none'
          }}
        />
      )}

      {type === 'table' && tableData && (
        <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            {tableData.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    style={{
                      border: '1px solid #cbd5e1',
                      padding: 6,
                      fontSize: fontSize || 13,
                      color: fontColor || '#1e293b',
                      backgroundColor: rIdx === 0 ? '#f1f5f9' : '#ffffff',
                      fontWeight: rIdx === 0 ? '600' : 'normal'
                    }}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};
