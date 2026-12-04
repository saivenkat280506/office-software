import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Slide } from '../types/document';
import { ObjectRenderer } from './ObjectRenderer';
import { ChevronLeft, ChevronRight, X, Timer, FileText, Monitor, Pause, Play, RefreshCw, Eye, EyeOff } from 'lucide-react';

interface SlideShowViewProps {
  slides: Slide[];
  initialSlideIndex?: number;
  isOpen: boolean;
  onClose: () => void;
  presenterMode?: boolean;
}

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const SlideShowView: React.FC<SlideShowViewProps> = ({
  slides,
  initialSlideIndex = 0,
  isOpen,
  onClose,
  presenterMode: initialPresenterMode = false
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialSlideIndex);
  const [elapsed, setElapsed] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(true);
  const [showNotes, setShowNotes] = useState(true);
  const [presenterMode, setPresenterMode] = useState(initialPresenterMode);
  const [showThumbnailStrip, setShowThumbnailStrip] = useState(false);
  const [laserPointer, setLaserPointer] = useState<{ x: number; y: number } | null>(null);
  const [showPointer, setShowPointer] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrentIndex(initialSlideIndex);
    setElapsed(0);
    setIsTimerRunning(true);
  }, [initialSlideIndex, isOpen]);

  // Slide timer
  useEffect(() => {
    if (!isOpen) { if (timerRef.current) clearInterval(timerRef.current); return; }
    if (isTimerRunning) {
      timerRef.current = setInterval(() => setElapsed(prev => prev + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isOpen, isTimerRunning]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (
        e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ' ||
        e.key === 'PageDown' || e.key === 'Enter' || e.key === 'n' || e.key === 'N'
      ) {
        e.preventDefault();
        setCurrentIndex((prev) => Math.min(slides.length - 1, prev + 1));
      } else if (
        e.key === 'ArrowLeft' || e.key === 'ArrowUp' ||
        e.key === 'PageUp' || e.key === 'Backspace' || e.key === 'p' || e.key === 'P'
      ) {
        e.preventDefault();
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        setCurrentIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setCurrentIndex(slides.length - 1);
      } else if (e.key === 'w' || e.key === 'W') {
        // White screen
        e.preventDefault();
      } else if (e.key === 'b' || e.key === 'B') {
        // Black screen / presenter view toggle
        e.preventDefault();
        setPresenterMode(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, slides.length, onClose]);

  const goNext = useCallback(() => {
    setCurrentIndex(prev => Math.min(slides.length - 1, prev + 1));
  }, [slides.length]);

  const goPrev = useCallback(() => {
    setCurrentIndex(prev => Math.max(0, prev - 1));
  }, []);

  if (!isOpen || slides.length === 0) return null;

  const currentSlide = slides[currentIndex];
  const nextSlide = slides[currentIndex + 1] || null;

  // Scale for main slide
  const screenW = window.innerWidth;
  const screenH = window.innerHeight;
  const mainSlideW = presenterMode ? Math.floor(screenW * 0.58) : screenW;
  const mainSlideH = presenterMode ? Math.floor(screenH * 0.62) : screenH;
  const scale = Math.min(mainSlideW / 960, mainSlideH / 540) * (presenterMode ? 0.92 : 0.97);
  const thumbScale = 0.18;

  if (!presenterMode) {
    // Classic full-screen mode
    return (
      <div
        className="ppt-slideshow-overlay"
        onClick={goNext}
        onMouseMove={(e) => {
          if (showPointer && stageRef.current) {
            const rect = stageRef.current.getBoundingClientRect();
            setLaserPointer({ x: e.clientX - rect.left, y: e.clientY - rect.top });
          }
        }}
      >
        <div
          ref={stageRef}
          key={currentSlide.id}
          className={`slideshow-stage ${currentSlide.transition && currentSlide.transition !== 'none' ? `slide-transition-${currentSlide.transition}` : ''}`}
          style={{
            background: currentSlide.background.value,
            backgroundImage: currentSlide.background.imageSrc ? `url(${currentSlide.background.imageSrc})` : undefined,
            backgroundSize: currentSlide.background.imageSrc ? 'cover' : undefined,
            backgroundPosition: 'center',
            transform: `scale(${scale})`
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {currentSlide.objects.map((obj) => (
            <ObjectRenderer
              key={obj.id}
              object={obj}
              isSelected={false}
              onSelect={() => {}}
              isPresentationMode={true}
            />
          ))}
          {/* Laser pointer */}
          {showPointer && laserPointer && (
            <div style={{
              position: 'absolute',
              left: laserPointer.x,
              top: laserPointer.y,
              width: 14,
              height: 14,
              borderRadius: '50%',
              background: 'rgba(220, 38, 38, 0.85)',
              boxShadow: '0 0 12px 4px rgba(220, 38, 38, 0.6)',
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
              zIndex: 1000
            }} />
          )}
        </div>

        {/* Classic HUD */}
        <div className="slideshow-hud" onClick={(e) => e.stopPropagation()}>
          <button className="hud-btn" onClick={goPrev} disabled={currentIndex === 0} title="Previous Slide">
            <ChevronLeft size={18} />
          </button>

          <span>Slide {currentIndex + 1} / {slides.length}</span>

          <button className="hud-btn" onClick={goNext} disabled={currentIndex === slides.length - 1} title="Next Slide">
            <ChevronRight size={18} />
          </button>

          <div style={{ width: 1, height: 16, backgroundColor: 'rgba(255,255,255,0.2)' }} />

          <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: 13, opacity: 0.8 }}>
            {formatTime(elapsed)}
          </span>

          <button
            className="hud-btn"
            onClick={() => setShowPointer(p => !p)}
            title="Laser Pointer (L)"
            style={{ color: showPointer ? '#ef4444' : undefined }}
          >
            <Eye size={14} />
          </button>

          <button
            className="hud-btn"
            onClick={() => setPresenterMode(true)}
            title="Presenter View (B)"
          >
            <Monitor size={14} />
          </button>

          <button className="hud-btn" onClick={onClose} title="End Show (Esc)">
            <X size={16} />
          </button>
        </div>

        {/* Progress bar */}
        <div style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          height: 3,
          width: `${((currentIndex + 1) / slides.length) * 100}%`,
          background: 'rgba(99, 179, 237, 0.8)',
          transition: 'width 0.3s ease',
          zIndex: 200
        }} />
      </div>
    );
  }

  // ===== PRESENTER VIEW =====
  const notesBg = '#1a1a2e';
  const notesBorder = '#2d2d4a';
  const notesText = '#e2e8f0';
  const accent = '#4299e1';

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: '#0f0f1a',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 9999,
      fontFamily: 'Segoe UI, system-ui, sans-serif',
      color: notesText,
      userSelect: 'none'
    }}>
      {/* Top bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '8px 16px',
        borderBottom: `1px solid ${notesBorder}`,
        backgroundColor: '#12121f',
        flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: accent }}>Presenter View</span>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>
            Slide {currentIndex + 1} of {slides.length}
          </span>
        </div>

        {/* Timer */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: '#1e1e36',
          padding: '6px 14px',
          borderRadius: 8,
          border: `1px solid ${notesBorder}`
        }}>
          <Timer size={14} color={accent} />
          <span style={{
            fontVariantNumeric: 'tabular-nums',
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: '0.05em',
            color: elapsed > 2400 ? '#f87171' : elapsed > 1800 ? '#fb923c' : notesText
          }}>
            {formatTime(elapsed)}
          </span>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              onClick={() => setIsTimerRunning(p => !p)}
              title={isTimerRunning ? 'Pause Timer' : 'Resume Timer'}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: isTimerRunning ? '#94a3b8' : accent,
                padding: 3,
                borderRadius: 4,
                display: 'flex',
                alignItems: 'center'
              }}
            >
              {isTimerRunning ? <Pause size={13} /> : <Play size={13} />}
            </button>
            <button
              onClick={() => setElapsed(0)}
              title="Reset Timer"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#94a3b8',
                padding: 3,
                borderRadius: 4,
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <RefreshCw size={12} />
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setPresenterMode(false)}
            title="Classic View"
            style={{
              background: 'none',
              border: `1px solid ${notesBorder}`,
              borderRadius: 6,
              cursor: 'pointer',
              color: '#94a3b8',
              padding: '5px 10px',
              fontSize: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 5
            }}
          >
            <Monitor size={13} />
            Classic
          </button>
          <button
            onClick={onClose}
            title="End Show (Esc)"
            style={{
              background: '#dc2626',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              color: '#fff',
              padding: '5px 12px',
              fontSize: 12,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 5
            }}
          >
            <X size={13} />
            End Show
          </button>
        </div>
      </div>

      {/* Main presenter area */}
      <div style={{ flex: 1, display: 'flex', gap: 0, overflow: 'hidden' }}>
        {/* Left: Current slide */}
        <div style={{
          flex: '0 0 58%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
          borderRight: `1px solid ${notesBorder}`
        }}>
          <div style={{ marginBottom: 10, fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Current Slide
          </div>
          <div style={{
            width: 960 * scale,
            height: 540 * scale,
            position: 'relative',
            borderRadius: 6,
            overflow: 'hidden',
            boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
            border: `2px solid ${accent}`,
            background: currentSlide.background.value,
            flexShrink: 0,
            cursor: 'pointer'
          }}
            onClick={goNext}
          >
            <div style={{
              transformOrigin: 'top left',
              transform: `scale(${scale})`,
              width: 960,
              height: 540,
              position: 'absolute',
              top: 0,
              left: 0
            }}>
              {currentSlide.objects.map(obj => (
                <ObjectRenderer
                  key={obj.id}
                  object={obj}
                  isSelected={false}
                  onSelect={() => {}}
                  isPresentationMode={true}
                />
              ))}
            </div>
          </div>

          {/* Slide nav */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16 }}>
            <button
              onClick={goPrev}
              disabled={currentIndex === 0}
              style={{
                background: currentIndex === 0 ? '#1e1e36' : '#2d3748',
                border: `1px solid ${notesBorder}`,
                borderRadius: 6,
                cursor: currentIndex === 0 ? 'not-allowed' : 'pointer',
                color: currentIndex === 0 ? '#4b5563' : notesText,
                padding: '8px 16px',
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 500
              }}
            >
              <ChevronLeft size={15} />
              Previous
            </button>

            {/* Slide counter pills */}
            <div style={{ display: 'flex', gap: 4 }}>
              {slides.map((_, i) => (
                <div
                  key={i}
                  onClick={() => setCurrentIndex(i)}
                  style={{
                    width: i === currentIndex ? 20 : 6,
                    height: 6,
                    borderRadius: 3,
                    background: i === currentIndex ? accent : i < currentIndex ? '#4b5563' : '#2d3748',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                />
              ))}
            </div>

            <button
              onClick={goNext}
              disabled={currentIndex === slides.length - 1}
              style={{
                background: currentIndex === slides.length - 1 ? '#1e1e36' : accent,
                border: 'none',
                borderRadius: 6,
                cursor: currentIndex === slides.length - 1 ? 'not-allowed' : 'pointer',
                color: '#fff',
                padding: '8px 16px',
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 600,
                opacity: currentIndex === slides.length - 1 ? 0.4 : 1
              }}
            >
              Next
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        {/* Right: Next slide + notes */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Next slide preview */}
          <div style={{
            padding: 16,
            borderBottom: `1px solid ${notesBorder}`,
            flexShrink: 0
          }}>
            <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
              Up Next
            </div>
            {nextSlide ? (
              <div
                style={{
                  width: '100%',
                  paddingBottom: '56.25%',
                  position: 'relative',
                  borderRadius: 4,
                  overflow: 'hidden',
                  border: `1px solid ${notesBorder}`,
                  background: nextSlide.background.value,
                  cursor: 'pointer'
                }}
                onClick={goNext}
                title="Click to advance to this slide"
              >
                <div style={{
                  position: 'absolute',
                  inset: 0,
                  transformOrigin: 'top left',
                  transform: `scale(${thumbScale})`,
                  width: 960,
                  height: 540
                }}>
                  {nextSlide.objects.map(obj => (
                    <ObjectRenderer
                      key={obj.id}
                      object={obj}
                      isSelected={false}
                      onSelect={() => {}}
                      isPresentationMode={true}
                    />
                  ))}
                </div>
                <div style={{
                  position: 'absolute',
                  bottom: 4,
                  right: 6,
                  fontSize: 9,
                  color: '#94a3b8',
                  background: 'rgba(0,0,0,0.5)',
                  padding: '1px 5px',
                  borderRadius: 3
                }}>
                  Slide {currentIndex + 2}
                </div>
              </div>
            ) : (
              <div style={{
                width: '100%',
                paddingBottom: '56.25%',
                position: 'relative',
                borderRadius: 4,
                background: '#1e1e36',
                border: `1px solid ${notesBorder}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 12, color: '#4b5563' }}>End of Presentation</span>
                </div>
              </div>
            )}
          </div>

          {/* Speaker notes */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 16 }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 10
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                <FileText size={12} />
                Speaker Notes
              </div>
              <button
                onClick={() => setShowNotes(p => !p)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748b',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 11
                }}
              >
                {showNotes ? <EyeOff size={12} /> : <Eye size={12} />}
                {showNotes ? 'Hide' : 'Show'}
              </button>
            </div>

            {showNotes && (
              <div style={{
                flex: 1,
                overflowY: 'auto',
                backgroundColor: '#1e1e36',
                border: `1px solid ${notesBorder}`,
                borderRadius: 6,
                padding: '12px 14px',
                fontSize: 14,
                lineHeight: 1.65,
                color: currentSlide.notes ? notesText : '#4b5563',
                fontStyle: currentSlide.notes ? 'normal' : 'italic'
              }}>
                {currentSlide.notes || 'No speaker notes for this slide.'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ height: 3, backgroundColor: '#1e1e36', flexShrink: 0 }}>
        <div style={{
          height: '100%',
          width: `${((currentIndex + 1) / slides.length) * 100}%`,
          background: `linear-gradient(90deg, ${accent}, #805ad5)`,
          transition: 'width 0.3s ease'
        }} />
      </div>
    </div>
  );
};
