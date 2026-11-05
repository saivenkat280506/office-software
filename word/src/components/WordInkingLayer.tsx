import React, { useRef, useEffect, useState, useCallback } from 'react';
import { InkStroke } from '../types/document';

interface WordInkingLayerProps {
  width: number;
  height: number;
  strokes: InkStroke[];
  activeTool: 'select' | 'pen' | 'highlighter' | 'eraser';
  penColor: string;
  penWidth: number;
  onStrokesChange: (strokes: InkStroke[]) => void;
}

export const WordInkingLayer: React.FC<WordInkingLayerProps> = ({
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
        // Simulates real highlighter blending over text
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
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (activeTool === 'eraser') {
      // Stroke eraser: find stroke near point and delete it
      const remaining = strokes.filter(stroke => {
        const hit = stroke.points.some(p => Math.hypot(p.x - x, p.y - y) < 14);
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
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (activeTool === 'eraser' && e.buttons === 1) {
      const remaining = strokes.filter(stroke => {
        const hit = stroke.points.some(p => Math.hypot(p.x - x, p.y - y) < 14);
        return !hit;
      });
      if (remaining.length !== strokes.length) {
        onStrokesChange(remaining);
      }
      return;
    }

    if (!isDrawing || activeTool === 'select' || activeTool === 'eraser') return;

    currentPointsRef.current.push({ x, y });

    // Live draw on top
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
        ctx.lineWidth = Math.max(penWidth, 14);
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
    } catch {
      // Ignored if not captured
    }

    if (currentPointsRef.current.length > 1) {
      const newStroke: InkStroke = {
        id: `stroke_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        color: penColor,
        width: activeTool === 'highlighter' ? Math.max(penWidth, 14) : penWidth,
        isHighlighter: activeTool === 'highlighter',
        points: [...currentPointsRef.current]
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
      onPointerCancel={handlePointerUp}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: `${width}px`,
        height: `${height}px`,
        pointerEvents: activeTool === 'select' ? 'none' : 'auto',
        cursor: activeTool === 'pen' ? 'crosshair'
          : activeTool === 'highlighter' ? 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'20\' height=\'20\' viewBox=\'0 0 20 20\'%3E%3Crect x=\'2\' y=\'2\' width=\'16\' height=\'16\' fill=\'%23fde047\' fill-opacity=\'0.7\' stroke=\'%23ca8a04\' stroke-width=\'1.5\'/%3E%3C/svg%3E") 2 2, crosshair'
          : activeTool === 'eraser' ? 'cell' : 'default',
        zIndex: 20
      }}
    />
  );
};
