import React from 'react';
import { Minus, Plus, MessageSquare, Play, PanelLeft, PanelRight } from 'lucide-react';

interface PptStatusBarProps {
  currentSlide: number;
  totalSlides: number;
  wordCount?: number;
  onOpenStats?: () => void;
  onOpenGoTo?: () => void;
  zoom: number;
  onZoomChange: (newZoom: number) => void;
  isNotesOpen: boolean;
  onToggleNotes: () => void;
  onStartSlideShow: () => void;
  showThumbnails?: boolean;
  onToggleThumbnails?: () => void;
  showInspector?: boolean;
  onToggleInspector?: () => void;
}

export const PptStatusBar: React.FC<PptStatusBarProps> = ({
  currentSlide,
  totalSlides,
  wordCount = 0,
  onOpenStats,
  onOpenGoTo,
  zoom,
  onZoomChange,
  isNotesOpen,
  onToggleNotes,
  onStartSlideShow,
  showThumbnails = true,
  onToggleThumbnails,
  showInspector = true,
  onToggleInspector
}) => {
  return (
    <footer className="office-statusbar">
      <div className="statusbar-left">
        {onOpenGoTo ? (
          <button
            className="statusbar-item clickable"
            onClick={onOpenGoTo}
            title="Go to Slide (Click to jump to slide)"
            style={{ display: 'inline-flex', alignItems: 'center', background: 'none', border: 'none', cursor: 'pointer', font: 'inherit', color: 'inherit' }}
          >
            Slide {currentSlide} of {totalSlides}
          </button>
        ) : (
          <span className="statusbar-item">
            Slide {currentSlide} of {totalSlides}
          </span>
        )}
        {onOpenStats && (
          <button
            className="statusbar-item clickable"
            onClick={onOpenStats}
            title="Click to view presentation statistics (slides, words, characters, elements)"
            style={{ display: 'inline-flex', alignItems: 'center', background: 'none', border: 'none', cursor: 'pointer', font: 'inherit', color: 'inherit' }}
          >
            {wordCount} words
          </button>
        )}
        {onToggleThumbnails && (
          <button
            className="statusbar-item clickable"
            onClick={onToggleThumbnails}
            title={showThumbnails ? 'Hide Slides Pane' : 'Show Slides Pane'}
            style={{ display: 'flex', alignItems: 'center', gap: 4, color: showThumbnails ? 'var(--ppt-brand, #d83b01)' : 'inherit' }}
          >
            <PanelLeft size={12} />
            <span>Slides</span>
          </button>
        )}
        <button
          className="statusbar-item clickable"
          onClick={onToggleNotes}
          title={isNotesOpen ? 'Hide Notes' : 'Show Notes'}
          style={{ display: 'flex', alignItems: 'center', gap: 4, color: isNotesOpen ? 'var(--ppt-brand, #d83b01)' : 'inherit' }}
        >
          <MessageSquare size={12} />
          <span>Notes</span>
        </button>
      </div>

      <div className="statusbar-right">
        {onToggleInspector && (
          <button
            className="statusbar-item clickable"
            onClick={onToggleInspector}
            title={showInspector ? 'Hide Format Pane' : 'Show Format Pane'}
            style={{ display: 'flex', alignItems: 'center', gap: 4, color: showInspector ? 'var(--ppt-brand, #d83b01)' : 'inherit' }}
          >
            <PanelRight size={12} />
            <span>Format Pane</span>
          </button>
        )}
        {/* Slide Show Button */}
        <button
          className="statusbar-show-btn"
          onClick={onStartSlideShow}
          title="Start Slide Show (F5)"
        >
          <Play size={11} fill="currentColor" />
          <span>Slide Show</span>
        </button>

        {/* Zoom Controls */}
        <div className="zoom-control">
          <button 
            className="tool-btn-small" 
            style={{ width: 20, height: 20 }}
            onClick={() => onZoomChange(Math.max(40, zoom - 10))}
            title="Zoom Out"
          >
            <Minus size={12} />
          </button>

          <input
            type="range"
            min={40}
            max={150}
            step={5}
            value={zoom}
            onChange={(e) => onZoomChange(Number(e.target.value))}
            className="zoom-slider"
            style={{ accentColor: 'var(--ppt-brand)' }}
          />

          <button 
            className="tool-btn-small" 
            style={{ width: 20, height: 20 }}
            onClick={() => onZoomChange(Math.min(150, zoom + 10))}
            title="Zoom In"
          >
            <Plus size={12} />
          </button>

          <span 
            className="statusbar-pill" 
            onClick={() => onZoomChange(100)}
            title="Reset Zoom to 100%"
            style={{ minWidth: 38, textAlign: 'right' }}
          >
            {zoom}%
          </span>
        </div>
      </div>
    </footer>
  );
};
