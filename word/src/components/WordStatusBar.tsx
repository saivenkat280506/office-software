import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { 
  FocusModeIcon, 
  ReadModeIcon, 
  PrintLayoutIcon, 
  WebLayoutIcon 
} from './WordIcons';

interface WordStatusBarProps {
  section?: number;
  currentPage: number;
  totalPages: number;
  wordCount: number;
  charCount?: number;
  zoom: number;
  onZoomChange: (newZoom: number) => void;
  viewMode: 'print' | 'web' | 'read';
  onViewModeChange: (mode: 'print' | 'web' | 'read') => void;
  onOpenWordCountModal: () => void;
  language?: string;
  onOpenLanguageModal?: () => void;
  onGoToPage?: (pageIndex: number) => void;
}

export const WordStatusBar: React.FC<WordStatusBarProps> = ({
  section = 1,
  currentPage,
  totalPages,
  wordCount,
  zoom,
  onZoomChange,
  viewMode,
  onViewModeChange,
  onOpenWordCountModal,
  language = 'English (United States)',
  onOpenLanguageModal,
  onGoToPage
}) => {
  const [isJumping, setIsJumping] = React.useState(false);
  const [jumpValue, setJumpValue] = React.useState('');

  const commitJump = () => {
    const n = parseInt(jumpValue, 10);
    if (!isNaN(n) && onGoToPage) {
      onGoToPage(Math.min(Math.max(1, n), Math.max(1, totalPages)) - 1);
    }
    setIsJumping(false);
    setJumpValue('');
  };

  const [isFocusMode, setIsFocusMode] = React.useState(false);

  const toggleFocusMode = () => {
    setIsFocusMode(!isFocusMode);
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <footer className="office-statusbar">
      {/* Left items: Section: 1, Page 1 of 1, 0 words, Language */}
      <div className="statusbar-left">
        <span className="statusbar-item" title="Section Number">
          Section: {section}
        </span>
        {isJumping ? (
          <span className="statusbar-item" title="Go to page">
            Page{' '}
            <input
              id="statusbar-page-jump"
              type="number"
              min={1}
              max={Math.max(1, totalPages)}
              autoFocus
              value={jumpValue}
              placeholder={String(currentPage)}
              onChange={(e) => setJumpValue(e.target.value)}
              onBlur={commitJump}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitJump();
                if (e.key === 'Escape') { setJumpValue(''); setIsJumping(false); }
              }}
              style={{ width: 44, fontSize: 12, padding: '0 2px' }}
            />{' '}
            of {Math.max(1, totalPages)}
          </span>
        ) : (
          <button
            id="statusbar-page-indicator"
            className="statusbar-item clickable"
            title="Click to jump to a page"
            onClick={() => onGoToPage && setIsJumping(true)}
          >
            Page {currentPage} of {Math.max(1, totalPages)}
          </button>
        )}
        <button 
          className="statusbar-item clickable" 
          onClick={onOpenWordCountModal}
          title="Click to view detailed word and character counts"
        >
          {wordCount} words
        </button>
        <button
          className="statusbar-item clickable"
          onClick={onOpenLanguageModal}
          title="Proofing Language: Click to configure proofing and spelling dictionary"
        >
          {language}
        </button>
      </div>

      {/* Right items: Focus, View Modes, Zoom Slider */}
      <div className="statusbar-right">
        {/* Focus Mode Button */}
        <button 
          className={`statusbar-focus-btn ${isFocusMode ? 'active' : ''}`}
          onClick={toggleFocusMode}
          title="Focus Mode: Hide chrome for distraction-free writing"
        >
          <FocusModeIcon size={14} />
          <span>Focus</span>
        </button>

        {/* View Mode Selectors */}
        <div className="statusbar-view-modes">
          <button 
            className={`view-mode-btn ${viewMode === 'read' ? 'active' : ''}`}
            onClick={() => onViewModeChange('read')}
            title="Read Mode"
          >
            <ReadModeIcon size={14} />
          </button>

          <button 
            className={`view-mode-btn ${viewMode === 'print' ? 'active' : ''}`}
            onClick={() => onViewModeChange('print')}
            title="Print Layout (Default)"
          >
            <PrintLayoutIcon size={14} active={viewMode === 'print'} />
          </button>

          <button 
            className={`view-mode-btn ${viewMode === 'web' ? 'active' : ''}`}
            onClick={() => onViewModeChange('web')}
            title="Web Layout"
          >
            <WebLayoutIcon size={14} />
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="zoom-slider-container">
          <button 
            className="zoom-btn"
            onClick={() => onZoomChange(Math.max(50, zoom - 10))}
            title="Zoom Out"
          >
            <Minus size={11} strokeWidth={2} />
          </button>

          <input
            type="range"
            min={50}
            max={200}
            step={5}
            value={zoom}
            onChange={(e) => onZoomChange(Number(e.target.value))}
            className="zoom-range-input"
            title={`Zoom: ${zoom}%`}
          />

          <button 
            className="zoom-btn"
            onClick={() => onZoomChange(Math.min(200, zoom + 10))}
            title="Zoom In"
          >
            <Plus size={11} strokeWidth={2} />
          </button>

          <span 
            className="zoom-percentage-text"
            onClick={() => onZoomChange(100)}
            title="Click to reset zoom to 100%"
          >
            {zoom}%
          </span>
        </div>
      </div>
    </footer>
  );
};
