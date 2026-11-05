import React, { useRef, useEffect, useState, useCallback } from 'react';
import { InkStroke } from '../types/document';

interface SlideInkingLayerProps {
  width: number;
  height: number;
  strokes: InkStroke[];
  activeTool: 'select' | 'pen' | 'highlighter' | 'eraser';
  penColor: string;
  penWidth: number;
  onStrokesChange: (strokes: InkStroke[]) => void;
}

export const SlideInkingLayer: React.FC<SlideInkingLayerProps> = ({
  width,
  height,
  strokes,
  activeTool,
  penColor,
  penWidth,
  onStrokesChange
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const currentPointsRef = useRef<Array<{ x: number; y: number }>>([]);

  const drawAllStrokes = useCallback((ctx: CanvasRenderingContext2D, strokeList: InkStroke[]) => {
    ctx.clearRect(0, 0, width, height);

    strokeList.forEach(stroke => {
      if (stroke.points.length < 2) return;
      ctx.save();
      ctx.beginPath();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (stroke.isHighlighter) {
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = stroke.width || 16;
        ctx.globalAlpha = 0.45;
        ctx.globalCompositeOperation = 'multiply';
      } else {
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = stroke.width || 2;
        ctx.globalAlpha = 1.0;
        ctx.globalCompositeOperation = 'source-over';
      }

      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length - 1; i++) {
        const xc = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
        const yc = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, xc, yc);
      }
      ctx.lineTo(stroke.points[stroke.points.length - 1].x, stroke.points[stroke.points.length - 1].y);
      ctx.stroke();
      ctx.restore();
    });
  }, [width, height]);

  // Redraw when strokes or dimensions change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawAllStrokes(ctx, strokes);
  }, [strokes, width, height, drawAllStrokes]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeTool === 'select') return;

    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    if (activeTool === 'eraser') {
      const remaining = strokes.filter(stroke => {
        const hit = stroke.points.some(p => Math.hypot(p.x - x, p.y - y) < 18);
        return !hit;
      });
      if (remaining.length !== strokes.length) {
        onStrokesChange(remaining);
      }
      return;
    }

    setIsDrawing(true);
    currentPointsRef.current = [{ x, y }];
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    if (activeTool === 'eraser' && e.buttons === 1) {
      const remaining = strokes.filter(stroke => {
        const hit = stroke.points.some(p => Math.hypot(p.x - x, p.y - y) < 18);
        return !hit;
      });
      if (remaining.length !== strokes.length) {
        onStrokesChange(remaining);
      }
      return;
    }

    if (!isDrawing || activeTool === 'select' || activeTool === 'eraser') return;

    currentPointsRef.current.push({ x, y });

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawAllStrokes(ctx, strokes);

    // Draw active stroke
    const pts = currentPointsRef.current;
    if (pts.length > 1) {
      ctx.save();
      ctx.beginPath();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (activeTool === 'highlighter') {
        ctx.strokeStyle = penColor;
        ctx.lineWidth = Math.max(penWidth, 16);
        ctx.globalAlpha = 0.45;
        ctx.globalCompositeOperation = 'multiply';
      } else {
        ctx.strokeStyle = penColor;
        ctx.lineWidth = penWidth;
        ctx.globalAlpha = 1.0;
        ctx.globalCompositeOperation = 'source-over';
      }

      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const xc = (pts[i].x + pts[i + 1].x) / 2;
        const yc = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      ctx.stroke();
      ctx.restore();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    setIsDrawing(false);

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}

    const pts = currentPointsRef.current;
    if (pts.length >= 2) {
      const newStroke: InkStroke = {
        id: 'stroke_' + Date.now(),
        color: penColor,
        width: activeTool === 'highlighter' ? Math.max(penWidth, 16) : penWidth,
        isHighlighter: activeTool === 'highlighter',
        points: pts
      };
      onStrokesChange([...strokes, newStroke]);
    }
    currentPointsRef.current = [];
  };

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        setIsDrawing(false);
        currentPointsRef.current = [];
      }}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: activeTool === 'select' ? 'none' : 'auto',
        zIndex: 850,
        cursor:
          activeTool === 'pen'
            ? 'crosshair'
            : activeTool === 'highlighter'
            ? 'crosshair'
            : activeTool === 'eraser'
            ? 'cell'
            : 'default'
      }}
    />
  );
};
