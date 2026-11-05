import React, { useState, useRef, useEffect } from 'react';
import { HourglassIndentMarker } from './WordIcons';

interface WordRulerProps {
  pageWidth: number; // in pixels (e.g. 816px for Letter, 794px for A4)
  leftMargin: number; // in inches (e.g. 1 inch = 96px)
  rightMargin: number;
  zoom?: number; // zoom percentage (e.g. 100, 120, 150)
  scrollLeft?: number;
  containerRef?: React.RefObject<HTMLDivElement | null>;
  onMarginChange?: (margins: { left?: number; right?: number }) => void;
}

export const WordRuler: React.FC<WordRulerProps> = ({
  pageWidth,
  leftMargin,
  rightMargin,
  zoom = 100,
  scrollLeft = 0,
  containerRef,
  onMarginChange
}) => {
  const scale = zoom / 100;
  const scaledWidth = pageWidth * scale;
  const scaledLeftMarginPx = leftMargin * 96 * scale;
  const scaledRightMarginPx = rightMargin * 96 * scale;
  const printableWidth = Math.max(48, scaledWidth - (scaledLeftMarginPx + scaledRightMarginPx));

  const barRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [trackOffset, setTrackOffset] = useState<number | null>(null);
  const [dragging, setDragging] = useState<'left' | 'right' | null>(null);
  const [dragValue, setDragValue] = useState<number>(0);

  // Synchronize ruler position perfectly with the paper sheet in the canvas
  useEffect(() => {
    const update = () => {
      const bar = barRef.current;
      const scroller = containerRef?.current;
      if (!bar || !scroller) return;
      const sheet = scroller.querySelector('.office-word-page') as HTMLElement | null;
      if (sheet) {
        const sheetRect = sheet.getBoundingClientRect();
        const barRect = bar.getBoundingClientRect();
        setTrackOffset(sheetRect.left - barRect.left);
      }
    };

    update();
    const scroller = containerRef?.current;
    if (!scroller) return;

    scroller.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(scroller);

    return () => {
      scroller.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      ro?.disconnect();
    };
  }, [containerRef, zoom, pageWidth]);

  // Exact 1-inch increments (96px * scale)
  const inchPx = 96 * scale;
  const totalInches = printableWidth / inchPx;
  const wholeInches = Math.floor(totalInches);
  const remainderPx = printableWidth - wholeInches * inchPx;

  const marks = [];
  for (let i = 1; i <= wholeInches; i++) {
    marks.push(
      <div 
        key={`unit-${i}`} 
        className="ruler-segment"
        style={{ width: inchPx, position: 'relative', height: '100%', flexShrink: 0 }}
      >
        <span 
          className="ruler-unit-number" 
          style={{ fontSize: Math.max(8, Math.round(9 * Math.min(1.2, Math.max(0.7, scale)))) }}
        >
          {i}
        </span>
        <div className="ruler-subtick quarter-1" />
        <div className="ruler-subtick half" />
        <div className="ruler-subtick quarter-3" />
      </div>
    );
  }

  // If there is leftover width after the last whole inch (e.g. 0.5" for 6.5" printable width)
  if (remainderPx > 6) {
    marks.push(
      <div 
        key="unit-partial" 
        className="ruler-segment"
        style={{ width: remainderPx, position: 'relative', height: '100%', flexShrink: 0, borderRight: 'none' }}
      >
        {remainderPx >= 0.25 * inchPx && <div className="ruler-subtick quarter-1" style={{ left: 0.25 * inchPx }} />}
        {remainderPx >= 0.50 * inchPx && <div className="ruler-subtick half" style={{ left: 0.50 * inchPx }} />}
        {remainderPx >= 0.75 * inchPx && <div className="ruler-subtick quarter-3" style={{ left: 0.75 * inchPx }} />}
      </div>
    );
  }

  // Handle Dragging Margin & Indent Sliders
  const handleMouseDown = (type: 'left' | 'right', e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(type);
    setDragValue(type === 'left' ? leftMargin : rightMargin);
  };

  useEffect(() => {
    if (!dragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!trackRef.current) return;
      const trackRect = trackRef.current.getBoundingClientRect();

      if (dragging === 'left') {
        const offsetPx = e.clientX - trackRect.left;
        const inInches = Math.max(0.25, Math.min(3.0, offsetPx / (96 * scale)));
        const rounded = Math.round(inInches * 10) / 10;
        setDragValue(rounded);
        onMarginChange?.({ left: rounded });
      } else if (dragging === 'right') {
        const offsetPx = trackRect.right - e.clientX;
        const inInches = Math.max(0.25, Math.min(3.0, offsetPx / (96 * scale)));
        const rounded = Math.round(inInches * 10) / 10;
        setDragValue(rounded);
        onMarginChange?.({ right: rounded });
      }
    };

    const handleMouseUp = () => {
      setDragging(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragging, scale, onMarginChange]);

  return (
    <div 
      ref={barRef}
      className="word-ruler-bar" 
      style={{ overflow: 'hidden', display: 'flex', position: 'relative', height: 24 }}
    >
      {/* Active Drag Tooltip */}
      {dragging && (
        <div style={{
          position: 'absolute',
          top: -24,
          backgroundColor: '#1f2937',
          color: '#ffffff',
          padding: '2px 8px',
          borderRadius: 4,
          fontSize: 11,
          fontWeight: 600,
          zIndex: 1000,
          boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
          pointerEvents: 'none'
        }}>
          {dragging === 'left' ? `Left Margin: ${dragValue.toFixed(2)}″` : `Right Margin: ${dragValue.toFixed(2)}″`}
        </div>
      )}

      {/* Main Horizontal Track: Perfectly aligned with white page sheet */}
      <div
        ref={trackRef}
        className="ruler-track-container"
        style={{
          width: scaledWidth,
          minWidth: scaledWidth,
          position: 'absolute',
          left: trackOffset !== null ? trackOffset : undefined,
          margin: trackOffset === null ? '0 auto' : undefined,
          transition: dragging ? 'none' : 'width 0.15s ease',
          top: 3
        }}
      >
        {/* Left Margin Shading */}
        <div 
          className="ruler-margin-zone left"
          style={{ width: scaledLeftMarginPx, cursor: 'ew-resize' }}
          onMouseDown={(e) => handleMouseDown('left', e)}
          title="Drag to adjust Left Margin"
        />

        {/* Active Typing Scale */}
        <div 
          className="ruler-active-scale"
          style={{
            left: scaledLeftMarginPx,
            width: printableWidth
          }}
        >
          {marks}
        </div>

        {/* Right Margin Shading */}
        <div 
          className="ruler-margin-zone right"
          style={{ width: scaledRightMarginPx, cursor: 'ew-resize' }}
          onMouseDown={(e) => handleMouseDown('right', e)}
          title="Drag to adjust Right Margin"
        />

        {/* Hourglass Indent Slider Marker at left margin */}
        <div 
          className="ruler-hourglass-marker-wrap"
          style={{ 
            left: scaledLeftMarginPx - 6, 
            cursor: 'ew-resize',
            transform: dragging === 'left' ? 'scale(1.2)' : 'none',
            transition: 'transform 0.1s ease'
          }}
          onMouseDown={(e) => handleMouseDown('left', e)}
          title="Slider: Drag to adjust Left Margin & Indents"
        >
          <HourglassIndentMarker />
        </div>

        {/* Right Indent Slider Marker */}
        <div 
          className="ruler-right-marker"
          style={{ 
            left: scaledLeftMarginPx + printableWidth - 5, 
            cursor: 'ew-resize',
            transform: dragging === 'right' ? 'scale(1.2)' : 'none',
            transition: 'transform 0.1s ease'
          }}
          onMouseDown={(e) => handleMouseDown('right', e)}
          title="Slider: Drag to adjust Right Margin"
        >
          <svg width="10" height="12" viewBox="0 0 10 12" fill="none">
            <path d="M5 2L9 8H1L5 2Z" fill={dragging === 'right' ? '#0078d4' : '#F4F4F5'} stroke="#616161" strokeWidth="1" />
          </svg>
        </div>
      </div>
    </div>
  );
};

// Left Vertical Ruler Component
export const WordVerticalRuler: React.FC<{ pageHeight?: number; zoom?: number }> = ({ pageHeight = 1056, zoom = 100 }) => {
  const scale = zoom / 100;
  const scaledHeight = pageHeight * scale;
  const topMargin = 96 * scale;
  const bottomMargin = 96 * scale;
  const printableHeight = Math.max(48, scaledHeight - topMargin - bottomMargin);

  const inchPx = 96 * scale;
  const wholeInches = Math.floor(printableHeight / inchPx);
  const remainderPx = printableHeight - wholeInches * inchPx;

  const marks = [];
  for (let i = 1; i <= wholeInches; i++) {
    marks.push(
      <div 
        key={`v-unit-${i}`} 
        className="vertical-ruler-segment"
        style={{ height: inchPx, position: 'relative', width: '100%' }}
      >
        <span className="vertical-ruler-number">{i}</span>
        <div className="vertical-ruler-tick quarter-1" />
        <div className="vertical-ruler-tick half" />
        <div className="vertical-ruler-tick quarter-3" />
      </div>
    );
  }

  if (remainderPx > 6) {
    marks.push(
      <div 
        key="v-unit-partial" 
        className="vertical-ruler-segment"
        style={{ height: remainderPx, position: 'relative', width: '100%', borderBottom: 'none' }}
      >
        {remainderPx >= 0.25 * inchPx && <div className="vertical-ruler-tick quarter-1" style={{ top: 0.25 * inchPx }} />}
        {remainderPx >= 0.50 * inchPx && <div className="vertical-ruler-tick half" style={{ top: 0.50 * inchPx }} />}
        {remainderPx >= 0.75 * inchPx && <div className="vertical-ruler-tick quarter-3" style={{ top: 0.75 * inchPx }} />}
      </div>
    );
  }

  return (
    <div className="word-vertical-ruler" style={{ height: scaledHeight }}>
      <div className="vertical-ruler-margin top" style={{ height: topMargin }} />
      <div className="vertical-ruler-scale">
        {marks}
      </div>
      <div className="vertical-ruler-margin bottom" style={{ height: bottomMargin }} />
    </div>
  );
};
