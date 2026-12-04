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
  /** Reports that this object entered or left text-editing mode. */
  onTextEditingChange?: (objectId: string, editing: boolean) => void;
}

/** Prompt texts a template puts into an empty text box. They are not real
 *  content: typing must replace them instead of extending them. */
const PLACEHOLDER_PROMPTS = [
  'Click to add title',
  'Click to add subtitle',
  'Click to add text',
  'Slide Title Here',
  'Subtitle or Presenter Information Here',
  'Double click to edit text'
];

function isPlaceholderPrompt(text: string | undefined, placeholder?: string): boolean {
  const current = (text || '').trim();
  if (!current) return true;
  if (placeholder && current === placeholder.trim()) return true;
  return PLACEHOLDER_PROMPTS.includes(current);
}

function bulletNumber(type: string, index: number): string {
  const n = index + 1;
  if (type.toLowerCase().includes('roman')) {
    let value = n; let out = '';
    for (const [number, numeral] of [[1000,'m'],[900,'cm'],[500,'d'],[400,'cd'],[100,'c'],[90,'xc'],[50,'l'],[40,'xl'],[10,'x'],[9,'ix'],[5,'v'],[4,'iv'],[1,'i']] as Array<[number,string]>) while (value >= number) { out += numeral; value -= number; }
    if (type.includes('Uc')) out = out.toUpperCase();
    return type.toLowerCase().includes('paren') ? `(${out})` : `${out}.`;
  }
  if (type.toLowerCase().includes('alpha')) {
    let value = n; let out = '';
    while (value > 0) { value--; out = String.fromCharCode(97 + value % 26) + out; value = Math.floor(value / 26); }
    if (type.includes('Uc')) out = out.toUpperCase();
    return type.toLowerCase().includes('paren') ? `(${out})` : `${out}.`;
  }
  return type.toLowerCase().includes('paren') ? `${n})` : `${n}.`;
}

export const ObjectRenderer: React.FC<ObjectRendererProps> = ({
  object,
  isSelected,
  onSelect,
  onTextChange,
  isPresentationMode = false,
  onTextEditingChange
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
  // A bare number would be a line-height multiplier, so lengths carry their unit.
  const paragraphLineHeight = typeof object.textLineSpacing === 'number' && object.textLineSpacing > 0
    ? `${object.textLineSpacing}px`
    : undefined;
  let autoNumberIndex = 0;
  const richText = object.textRuns?.length ? object.textRuns.map((paragraph, pIndex) => {
    const bullet = object.paragraphBullets?.[pIndex];
    const hasText = paragraph.some(run => !run.break && run.text.trim());
    const numbering = bullet?.numbering || object.bulletNumbering;
    const marker = hasText ? (bullet?.char || (numbering ? bulletNumber(numbering, autoNumberIndex) : (object.bulletStyle || ''))) : '';
    if (hasText && numbering) autoNumberIndex++;
    const pStyle = object.paragraphStyles?.[pIndex];
    return <div key={pIndex} data-text-paragraph="true" style={{ flexShrink: 0, minHeight: paragraphLineHeight || (object.fontSize || 18) * 1.3, lineHeight: paragraphLineHeight, textAlign: pStyle?.align || undefined, marginLeft: pStyle?.marginLeft, textIndent: pStyle?.indent }}>{marker ? <span data-bullet-marker="true" style={{ color: bullet?.color || undefined, fontFamily: bullet?.fontFamily || undefined }}>{marker} </span> : null}{paragraph.map((run, rIndex) => run.break ? <br key={rIndex} /> : <span key={rIndex} style={{ fontWeight: run.bold ? 700 : undefined, fontStyle: run.italic ? 'italic' : undefined, color: run.color || undefined, fontFamily: run.fontFamily || undefined, fontSize: run.fontSize || undefined }}>{run.text === '__SLIDE_INDEX__' ? String((Number(object.text) || 1)) : run.text}</span>)}</div>;
  }) : text;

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

  // PowerPoint's model: one click selects the object, a second click (or a double click)
  // enters text editing. Text boxes are only editable while editing, so a click on the
  // body of a text box can drag the object instead of dropping a caret into it.
  const [isEditingText, setIsEditingText] = React.useState(false);
  const textboxEditRef = React.useRef<HTMLDivElement | null>(null);
  const lastTextClickRef = React.useRef<{ x: number; y: number } | null>(null);

  // Effective type scale: PowerPoint draws the saved normAutofit fontScale as-is.
  const fitScale = typeof object.textFitScale === 'number' ? object.textFitScale : 1;
  const lineReduction = typeof object.textLineReduction === 'number' ? object.textLineReduction : 0;
  const wrapText = object.textWrap !== false;
  const effectiveFontSize = Math.max(1, (object.fontSize || 18) * fitScale);
  // The source paragraph may carry its own line pitch (lnSpc). PowerPoint stores
  // the shape height for that pitch, so using the generic ratio instead made
  // titles overflow their box and lose their last line.
  const effectiveLineHeight = typeof object.textLineSpacing === 'number' && object.textLineSpacing > 0
    ? `${object.textLineSpacing}px`
    : 1.3 * (1 - lineReduction);
  // `spAutoFit` shapes grow to fit their text: never clip the text away.
  const textOverflow = object.textShapeAutoFit ? 'visible' : 'hidden';

  // A `spAutoFit` shape stores the height its text needed in the author's font.
  // When that font is missing on this machine the text re-wraps into more lines
  // and would collide with the shape below it, so the text is shrunk to the
  // stored box instead of overrunning it.
  const [autoFitScale, setAutoFitScale] = React.useState(1);
  const autoFitRef = React.useRef({ key: '', scale: 1 });
  const renderedFontSize = Math.max(1, effectiveFontSize * autoFitScale);
  const renderedLineHeight = typeof object.textLineSpacing === 'number' && object.textLineSpacing > 0
    ? `${object.textLineSpacing * autoFitScale}px`
    : (1.3 * (1 - lineReduction)) * autoFitScale;

  React.useLayoutEffect(() => {
    const el = textboxRef.current;
    if (!el) return;
    const state = autoFitRef.current;
    const key = `${text}|${effectiveFontSize}|${width}|${wrapText}`;
    if (state.key !== key) {
      state.key = key;
      state.scale = 1;
      if (autoFitScale !== 1) setAutoFitScale(1);
    }
    if (!object.textShapeAutoFit) return;

    const style = window.getComputedStyle(el);
    const padding = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
    const available = el.clientHeight - padding;
    const needed = el.scrollHeight - padding;
    if (!(available > 0) || !(needed > 0) || needed <= available + 1) return;

    // Only ever shrink for the same content, otherwise the text would oscillate
    // between two line counts.
    const next = Math.max(0.5, available / needed);
    if (next < state.scale - 0.01) {
      state.scale = next;
      setAutoFitScale(next);
    }
  }, [text, effectiveFontSize, width, wrapText, object.textShapeAutoFit, autoFitScale]);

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
      if (isEditingText) {
        setIsEditingText(false);
        onTextEditingChange?.(object.id, false);
      }
    }
  }, [isSelected, isEditingShapeText, isEditingText]);

  // Entering text editing: focus the editable node and place the caret where the user
  // clicked, falling back to the end of the text.
  React.useEffect(() => {
    if (!isEditingText || !textboxEditRef.current) return;
    const host = textboxEditRef.current;
    host.focus();
    try {
      const click = lastTextClickRef.current;
      const range = document.createRange();
      // A box that still holds its prompt is not real content yet. Select the
      // whole prompt so the first typed characters replace it, the way
      // PowerPoint replaces a placeholder prompt.
      if (isPlaceholderPrompt(text, object.placeholder)) {
        range.selectNodeContents(host);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
        return;
      }
      if (click) {
        const caret = (document as any).caretRangeFromPoint?.(click.x, click.y);
        if (caret) {
          range.setStart(caret.startContainer, caret.startOffset);
          range.collapse(true);
        }
      }
      if (range.startContainer === host && range.startOffset === 0 && !click) {
        range.selectNodeContents(host);
        range.collapse(false);
      }
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    } catch {
      // Selection is best-effort; the text is still editable.
    }
  }, [isEditingText]);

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
        if (isPresentationMode) return;
        if (type === 'shape' && !iconId) {
          e.stopPropagation();
          setIsEditingShapeText(true);
          return;
        }
        if (type === 'textbox') {
          e.stopPropagation();
          lastTextClickRef.current = { x: e.clientX, y: e.clientY };
          setIsEditingText(true);
          onTextEditingChange?.(object.id, true);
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
          <svg width="100%" height="100%" style={{ overflow: 'visible', display: 'block', transform: `${object.flipH ? 'scaleX(-1)' : ''} ${object.flipV ? 'scaleY(-1)' : ''}`.trim() || undefined, transformOrigin: 'center' }}>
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
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: textAlign || 'center',
                outline: '1.5px dashed rgba(255, 255, 255, 0.85)',
                backgroundColor: 'rgba(0, 0, 0, 0.25)',
                borderRadius: 3,
                color: fontColor || '#ffffff',
                fontSize: renderedFontSize,
                fontFamily: fontFamily || 'Segoe UI, Aptos, sans-serif',
                fontWeight: fontWeight || '600',
                fontStyle: fontStyle || 'normal',
                textDecoration: (object as any).textDecoration || 'none',
                lineHeight: renderedLineHeight,
                whiteSpace: wrapText ? 'pre-wrap' : 'pre',
                wordBreak: wrapText ? 'break-word' : 'normal',
                padding: object.textPadding,
                cursor: 'text',
                zIndex: 10
              }}
            >
              {richText || ''}
            </div>
          ) : (
            text ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: textAlign || 'center',
                  color: fontColor || '#ffffff',
                  fontSize: renderedFontSize,
                  fontFamily: fontFamily || 'Segoe UI, Aptos, sans-serif',
                  fontWeight: fontWeight || '600',
                  fontStyle: fontStyle || 'normal',
                  textDecoration: (object as any).textDecoration || 'none',
                  lineHeight: renderedLineHeight,
                  whiteSpace: wrapText ? 'pre-wrap' : 'pre',
                  wordBreak: wrapText ? 'break-word' : 'normal',
                  overflow: textOverflow,
                  padding: object.textPadding,
                  pointerEvents: 'none',
                  userSelect: 'none',
                  zIndex: 5
                }}
              >
            {richText}
              </div>
            ) : null
          )}
        </div>
      ) : null}

      {type === 'line' && (
        <svg width="100%" height="100%" style={{ overflow: 'visible', display: 'block' }}>
          <line x1={strokeWidth / 2} y1={strokeWidth / 2} x2={width - strokeWidth / 2} y2={height - strokeWidth / 2} stroke={stroke && stroke !== 'transparent' ? stroke : '#000000'} strokeWidth={strokeWidth || 1} />
        </svg>
      )}

      {type === 'textbox' && (
        <div
          ref={(el) => {
            textboxRef.current = el;
            textboxEditRef.current = el;
          }}
          contentEditable={isEditingText && !isPresentationMode}
          suppressContentEditableWarning
          data-placeholder={object.suppressPlaceholderPrompt ? '' : object.placeholder || 'Click to add text'}
          onPaste={(e) => {
            e.preventDefault();
            const raw = e.clipboardData.getData('text/plain') || '';
            const clean = raw.replace(/(?:[a-z0-9_-]+)?\.[a-z0-9_-]+\s*\{[^}]*\}/gi, '').replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').trim();
            document.execCommand('insertText', false, clean);
          }}
          onFocus={(e) => {
            const current = e.currentTarget.innerText.trim();
            if (isPlaceholderPrompt(current, object.placeholder)) {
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
          onBlur={(e) => {
            setIsEditingText(false);
            onTextEditingChange?.(object.id, false);
            onTextChange && onTextChange(e.currentTarget.innerText);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              setIsEditingText(false);
              onTextEditingChange?.(object.id, false);
              onTextChange?.(localTextboxRef.current);
            }
          }}
          style={{
            width: '100%',
            height: '100%',
            outline: 'none',
            fontSize: renderedFontSize,
            fontFamily: fontFamily || 'Segoe UI, Aptos, sans-serif',
            color: fontColor || '#242424',
            fontWeight: fontWeight || 'normal',
            fontStyle: fontStyle || 'normal',
            textDecoration: (object as any).textDecoration || 'none',
            textAlign: textAlign || 'left',
            // Each paragraph is one flex item; its run spans stay inline so
            // rich words wrap together while the body anchor remains effective.
            display: 'flex',
            flexDirection: 'column',
            justifyContent: object.verticalAlign === 'middle' ? 'center' : object.verticalAlign === 'bottom' ? 'flex-end' : 'flex-start',
            lineHeight: renderedLineHeight,
            whiteSpace: wrapText ? 'pre-wrap' : 'pre',
            wordBreak: wrapText ? 'break-word' : 'normal',
            overflow: textOverflow,
            padding: object.textPadding || '4px 6px',
            userSelect: isEditingText ? 'text' : 'none',
            cursor: isPresentationMode ? 'default' : isEditingText ? 'text' : 'default'
          }}
        >
          {richText || text}
        </div>
      )}

      {type === 'image' && src && (
        <img
          src={src}
          alt="Slide Graphic"
          style={{
            width: object.crop ? `${100 / Math.max(0.01, 1 - (object.crop.left + object.crop.right) / 100)}%` : '100%',
            height: object.crop ? `${100 / Math.max(0.01, 1 - (object.crop.top + object.crop.bottom) / 100)}%` : '100%',
            objectFit: object.crop ? 'fill' : 'contain',
            position: object.crop ? 'absolute' : undefined,
            left: object.crop ? `${-object.crop.left / Math.max(0.01, 1 - (object.crop.left + object.crop.right) / 100)}%` : undefined,
            top: object.crop ? `${-object.crop.top / Math.max(0.01, 1 - (object.crop.top + object.crop.bottom) / 100)}%` : undefined,
            transform: `${object.flipH ? 'scaleX(-1)' : ''} ${object.flipV ? 'scaleY(-1)' : ''}`.trim() || undefined,
            pointerEvents: 'none'
          }}
        />
      )}

      {type === 'table' && tableData && (
        <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            {tableData.map((row, rIdx) => (
              <tr key={rIdx} style={object.tableRowHeights?.[rIdx] ? { height: object.tableRowHeights[rIdx] } : undefined}>
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    style={{
                      border: '1px solid #ffffff',
                      padding: 6,
                      width: object.tableColumnWidths?.[cIdx] || undefined,
                      fontSize: object.tableCellStyles?.[rIdx]?.[cIdx]?.fontSize || fontSize || 13,
                      color: object.tableCellStyles?.[rIdx]?.[cIdx]?.color || fontColor || '#1e293b',
                      backgroundColor: object.tableCellStyles?.[rIdx]?.[cIdx]?.fill || (rIdx === 0 ? '#f1f5f9' : '#ffffff'),
                      fontWeight: object.tableCellStyles?.[rIdx]?.[cIdx]?.bold ? 700 : rIdx === 0 ? '600' : 'normal',
                      textAlign: object.tableCellStyles?.[rIdx]?.[cIdx]?.align || 'left',
                      whiteSpace: 'pre-wrap'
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
