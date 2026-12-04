import React, { useRef, useState, useEffect } from 'react';
import { Slide, SlideObject, InkStroke } from '../types/document';
import { ObjectRenderer } from './ObjectRenderer';
import { SlideInkingLayer } from './SlideInkingLayer';

interface SlideCanvasProps {
  slide: Slide;
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  onUpdateObject: (updated: SlideObject, saveHistory?: boolean) => void;
  aspectRatio: '16:9' | '4:3';
  zoom: number;
  slideRef?: React.RefObject<HTMLDivElement | null>;
  showGridlines?: boolean;
  showGuides?: boolean;
  activeDrawTool?: 'select' | 'pen' | 'highlighter' | 'eraser';
  penColor?: string;
  penWidth?: number;
  onStrokesChange?: (strokes: InkStroke[]) => void;
}

export const SlideCanvas: React.FC<SlideCanvasProps> = ({
  slide,
  selectedObjectId,
  onSelectObject,
  onUpdateObject,
  aspectRatio,
  zoom,
  slideRef,
  showGridlines = false,
  showGuides = false,
  activeDrawTool = 'select',
  penColor = '#1e1e1e',
  penWidth = 2,
  onStrokesChange
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const selectedObject = slide.objects.find((o) => o.id === selectedObjectId) || null;

  // Interaction State for Drag / Resize / Rotate
  const [isInteracting, setIsInteracting] = useState<'move' | 'resize' | 'rotate' | null>(null);
  const [activeHandle, setActiveHandle] = useState<string | null>(null);
  const [startPos, setStartPos] = useState<{ x: number; y: number; initialObj: SlideObject }>({
    x: 0,
    y: 0,
    initialObj: null as any
  });

  // Track latest modified object to commit to history only on mouseup
  const latestObjRef = useRef<SlideObject | null>(null);
  const hasMovedRef = useRef<boolean>(false);

  // After a drag the browser fires a `click` on the nearest common ancestor of the
  // press and the release. The object has moved away from under the cursor, so that
  // click lands on the slide canvas and would deselect the object the user just
  // moved. PowerPoint keeps the object selected, so the deselect is suppressed.
  const suppressCanvasDeselectRef = useRef<boolean>(false);

  // Smart-guide lines shown while an object snaps to slide/object edges or centers
  const [snapLines, setSnapLines] = useState<{ x: number | null; y: number | null }>({ x: null, y: null });

  // Base canvas dimensions: 960x540 for 16:9, or 960x720 for 4:3
  const canvasWidth = 960;
  const canvasHeight = aspectRatio === '4:3' ? 720 : 540;

  // Start Move from object body or border
  const handleStartMove = (e: React.MouseEvent, obj: SlideObject, forceMove: boolean = false) => {
    e.stopPropagation();

    // Check if the click target is an editable text element or inside one
    const target = e.target as HTMLElement;
    const isTextEditable = !!(target && (
      target.isContentEditable || 
      target.getAttribute('contenteditable') === 'true' || 
      target.closest('[contenteditable="true"]')
    ));

    // When clicking inside editable text (and not forcing move via border outline),
    // select the object and let the native browser text selection/caret placement work!
    if (isTextEditable && !forceMove) {
      onSelectObject(obj.id);
      return;
    }

    onSelectObject(obj.id);
    setIsInteracting('move');
    hasMovedRef.current = false;
    latestObjRef.current = { ...obj };
    setStartPos({
      x: e.clientX,
      y: e.clientY,
      initialObj: { ...obj }
    });
  };

  // Start Resize
  const handleStartResize = (e: React.MouseEvent, handle: string) => {
    e.stopPropagation();
    if (!selectedObject) return;
    setIsInteracting('resize');
    setActiveHandle(handle);
    hasMovedRef.current = false;
    latestObjRef.current = { ...selectedObject };
    setStartPos({
      x: e.clientX,
      y: e.clientY,
      initialObj: { ...selectedObject }
    });
  };

  // Start Rotate
  const handleStartRotate = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedObject) return;
    setIsInteracting('rotate');
    hasMovedRef.current = false;
    latestObjRef.current = { ...selectedObject };
    setStartPos({
      x: e.clientX,
      y: e.clientY,
      initialObj: { ...selectedObject }
    });
  };

  // Mouse Move handling during interaction
  useEffect(() => {
    if (!isInteracting || !selectedObject) return;

    const scaleFactor = zoom / 100;

    const handleMouseMove = (e: MouseEvent) => {
      const dx = (e.clientX - startPos.x) / scaleFactor;
      const dy = (e.clientY - startPos.y) / scaleFactor;
      const initial = startPos.initialObj;

      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        hasMovedRef.current = true;
      }

      if (isInteracting === 'move') {
        let newX = Math.round(initial.x + dx);
        let newY = Math.round(initial.y + dy);

        // Snap edges/centers to slide bounds and other objects (hold Alt to disable)
        let guideX: number | null = null;
        let guideY: number | null = null;
        if (!e.altKey) {
          const THRESH = 6;
          const others = slide.objects.filter((o) => o.id !== initial.id);
          const xTargets = [0, canvasWidth / 2, canvasWidth, ...others.flatMap((o) => [o.x, o.x + o.width / 2, o.x + o.width])];
          const yTargets = [0, canvasHeight / 2, canvasHeight, ...others.flatMap((o) => [o.y, o.y + o.height / 2, o.y + o.height])];
          const snapAxis = (pos: number, size: number, targets: number[]) => {
            let best: { offset: number; line: number } | null = null;
            for (const edge of [0, size / 2, size]) {
              for (const t of targets) {
                const diff = t - (pos + edge);
                if (Math.abs(diff) <= THRESH && (!best || Math.abs(diff) < Math.abs(best.offset))) {
                  best = { offset: diff, line: t };
                }
              }
            }
            return best;
          };
          const sx = snapAxis(newX, initial.width, xTargets);
          const sy = snapAxis(newY, initial.height, yTargets);
          if (sx) { newX = Math.round(newX + sx.offset); guideX = sx.line; }
          if (sy) { newY = Math.round(newY + sy.offset); guideY = sy.line; }
        }
        setSnapLines({ x: guideX, y: guideY });

        const updated = { ...initial, x: newX, y: newY };
        latestObjRef.current = updated;
        // Continuous live preview on canvas without polluting history
        onUpdateObject(updated, false);
      } else if (isInteracting === 'resize' && activeHandle) {
        let newX = initial.x;
        let newY = initial.y;
        let newW = initial.width;
        let newH = initial.height;

        if (activeHandle.includes('e')) newW = Math.max(30, initial.width + dx);
        if (activeHandle.includes('s')) newH = Math.max(20, initial.height + dy);
        if (activeHandle.includes('w')) {
          const clampedDx = Math.min(dx, initial.width - 30);
          newX = initial.x + clampedDx;
          newW = initial.width - clampedDx;
        }
        if (activeHandle.includes('n')) {
          const clampedDy = Math.min(dy, initial.height - 20);
          newY = initial.y + clampedDy;
          newH = initial.height - clampedDy;
        }

        // Shift + corner handle keeps the original aspect ratio
        if (e.shiftKey && activeHandle.length === 2 && initial.height > 0) {
          const ratio = initial.width / initial.height;
          newH = newW / ratio;
          if (activeHandle.includes('n')) newY = initial.y + initial.height - newH;
        }

        const updated = {
          ...initial,
          x: Math.round(newX),
          y: Math.round(newY),
          width: Math.round(newW),
          height: Math.round(newH)
        };
        latestObjRef.current = updated;
        onUpdateObject(updated, false);
      } else if (isInteracting === 'rotate') {
        const centerX = initial.x + initial.width / 2;
        const centerY = initial.y + initial.height / 2;
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
          const objScreenX = rect.left + centerX * scaleFactor;
          const objScreenY = rect.top + centerY * scaleFactor;
          const angleRad = Math.atan2(e.clientY - objScreenY, e.clientX - objScreenX);
          let degrees = Math.round((angleRad * 180) / Math.PI) + 90;
          if (degrees < 0) degrees += 360;
          // Shift snaps rotation to 15° steps
          if (e.shiftKey) degrees = (Math.round(degrees / 15) * 15) % 360;
          const updated = { ...initial, rotation: degrees };
          latestObjRef.current = updated;
          onUpdateObject(updated, false);
        }
      }
    };

    const handleMouseUp = () => {
      // If object actually changed, commit single final snapshot to history
      if (hasMovedRef.current && latestObjRef.current) {
        onUpdateObject(latestObjRef.current, true);
        suppressCanvasDeselectRef.current = true;
        // Safety net: if no click follows (e.g. the pointer left the window) the
        // suppression must not leak into the next click.
        window.setTimeout(() => { suppressCanvasDeselectRef.current = false; }, 0);
      }
      setIsInteracting(null);
      setActiveHandle(null);
      setSnapLines({ x: null, y: null });
      latestObjRef.current = null;
      hasMovedRef.current = false;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isInteracting, startPos, activeHandle, zoom, selectedObject]);

  return (
    <div 
      className="ppt-canvas-container"
      onClick={(e) => {
        if (suppressCanvasDeselectRef.current) {
          suppressCanvasDeselectRef.current = false;
          return;
        }
        const target = e.target as HTMLElement;
        if (target.classList.contains('ppt-canvas-container') || target.classList.contains('ppt-slide-canvas') || target === containerRef.current) {
          onSelectObject(null);
        }
      }}
    >
      <div
        ref={slideRef}
        className="ppt-slide-canvas"
        style={{
          width: canvasWidth,
          height: canvasHeight,
          background: slide.background.value,
          backgroundImage: slide.background.imageSrc ? `url(${slide.background.imageSrc})` : undefined,
          backgroundSize: slide.background.imageSrc ? 'cover' : undefined,
          backgroundPosition: 'center',
          transform: `scale(${zoom / 100})`,
          transformOrigin: 'center center',
          transition: isInteracting ? 'none' : 'transform 0.15s ease'
        }}
      >
        <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
          {slide.objects.map((obj) => (
            <div
              key={obj.id}
              onMouseDown={(e) => handleStartMove(e, obj)}
              style={{ display: 'contents' }}
            >
              <ObjectRenderer
                object={obj}
                isSelected={obj.id === selectedObjectId}
                onSelect={() => onSelectObject(obj.id)}
                onTextChange={(newText) => onUpdateObject({ ...obj, text: newText, ...(newText !== obj.text ? { textRuns: undefined } : {}) })}
              />
            </div>
          ))}

          {/* Real Vector Inking Layer */}
          <SlideInkingLayer
            width={canvasWidth}
            height={canvasHeight}
            strokes={slide.inkStrokes || []}
            activeTool={activeDrawTool}
            penColor={penColor}
            penWidth={penWidth}
            onStrokesChange={onStrokesChange || (() => {})}
          />

          {/* Live smart guides while snapping */}
          {snapLines.x !== null && (
            <div style={{ position: 'absolute', left: snapLines.x, top: 0, bottom: 0, width: 0, borderLeft: '1px solid #f0369a', pointerEvents: 'none', zIndex: 902 }} />
          )}
          {snapLines.y !== null && (
            <div style={{ position: 'absolute', top: snapLines.y, left: 0, right: 0, height: 0, borderTop: '1px solid #f0369a', pointerEvents: 'none', zIndex: 902 }} />
          )}

          {/* Alignment Gridlines Overlay */}
          {showGridlines && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                backgroundImage: 'radial-gradient(circle, #94a3b8 1px, transparent 1px)',
                backgroundSize: '24px 24px',
                opacity: 0.45,
                zIndex: 900
              }}
            />
          )}

          {/* Center Alignment Guides */}
          {showGuides && (
            <>
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: 0,
                  right: 0,
                  height: 1,
                  borderTop: '1px dashed #d83b01',
                  pointerEvents: 'none',
                  opacity: 0.6,
                  zIndex: 901
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 0,
                  bottom: 0,
                  width: 1,
                  borderLeft: '1px dashed #d83b01',
                  pointerEvents: 'none',
                  opacity: 0.6,
                  zIndex: 901
                }}
              />
            </>
          )}

          {/* Interactive Bounding Box and Resize Handles for Selected Object */}
          {selectedObject && (
            <div
              style={{
                position: 'absolute',
                left: selectedObject.x,
                top: selectedObject.y,
                width: selectedObject.width,
                height: selectedObject.height,
                transform: `rotate(${selectedObject.rotation || 0}deg)`,
                pointerEvents: 'none',
                zIndex: 999
              }}
            >
              {/* Draggable border edges to move the object without interfering with text selection */}
              <div 
                className="obj-border-drag top" 
                style={{ position: 'absolute', top: -4, left: 0, width: '100%', height: 8, cursor: 'move', pointerEvents: 'auto' }}
                onMouseDown={(e) => handleStartMove(e, selectedObject, true)}
                onClick={(e) => e.stopPropagation()}
                title="Drag border to move"
              />
              <div 
                className="obj-border-drag bottom" 
                style={{ position: 'absolute', bottom: -4, left: 0, width: '100%', height: 8, cursor: 'move', pointerEvents: 'auto' }}
                onMouseDown={(e) => handleStartMove(e, selectedObject, true)}
                onClick={(e) => e.stopPropagation()}
                title="Drag border to move"
              />
              <div 
                className="obj-border-drag left" 
                style={{ position: 'absolute', top: 0, left: -4, width: 8, height: '100%', cursor: 'move', pointerEvents: 'auto' }}
                onMouseDown={(e) => handleStartMove(e, selectedObject, true)}
                onClick={(e) => e.stopPropagation()}
                title="Drag border to move"
              />
              <div 
                className="obj-border-drag right" 
                style={{ position: 'absolute', top: 0, right: -4, width: 8, height: '100%', cursor: 'move', pointerEvents: 'auto' }}
                onMouseDown={(e) => handleStartMove(e, selectedObject, true)}
                onClick={(e) => e.stopPropagation()}
                title="Drag border to move"
              />

              {/* Rotation Handle */}
              <div
                className="obj-rotation-handle"
                style={{ pointerEvents: 'auto' }}
                onMouseDown={handleStartRotate}
                title="Drag to rotate object"
              />
              <div className="obj-rotation-line" />

              {/* 8 Corner and Edge Handles */}
              {(['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const).map((handle) => (
                <div
                  key={handle}
                  className={`obj-handle ${handle}`}
                  style={{ pointerEvents: 'auto' }}
                  onMouseDown={(e) => handleStartResize(e, handle)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
