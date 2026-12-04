import React, { useState, useEffect } from 'react';
import { Plus, Copy, Trash2, ChevronUp, ChevronDown, PanelLeftClose, Layers } from 'lucide-react';
import { Slide } from '../types/document';
import { ObjectRenderer } from './ObjectRenderer';

interface SlideThumbnailPaneProps {
  slides: Slide[];
  activeSlideIndex: number;
  onSelectSlide: (index: number) => void;
  onAddSlide: () => void;
  onDuplicateSlide: (index: number) => void;
  onDeleteSlide: (index: number) => void;
  onMoveSlide: (index: number, direction: 'up' | 'down') => void;
  onToggleCollapse?: () => void;
}

export const SlideThumbnailPane: React.FC<SlideThumbnailPaneProps> = ({
  slides,
  activeSlideIndex,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlide,
  onToggleCollapse
}) => {
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; slideIndex: number } | null>(null);

  useEffect(() => {
    const handleCloseContext = () => setContextMenu(null);
    window.addEventListener('click', handleCloseContext);
    return () => window.removeEventListener('click', handleCloseContext);
  }, []);

  const handleContextMenu = (e: React.MouseEvent, idx: number) => {
    e.preventDefault();
    onSelectSlide(idx);
    setContextMenu({ x: e.clientX, y: e.clientY, slideIndex: idx });
  };

  return (
    <aside className="ppt-slide-sidebar">
      <div className="ppt-sidebar-header">
        <span style={{ fontWeight: 600 }}>Slides ({slides.length})</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button
            className="tool-btn-small"
            onClick={onAddSlide}
            title="New Slide (Ctrl+M)"
            style={{ width: 22, height: 22, color: 'var(--ppt-brand, #d83b01)' }}
          >
            <Plus size={15} />
          </button>
          {onToggleCollapse && (
            <button
              className="tool-btn-small"
              onClick={onToggleCollapse}
              title="Hide Slide Thumbnails Pane"
              style={{ width: 22, height: 22 }}
            >
              <PanelLeftClose size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="ppt-thumbnails-scroll">
        {slides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`ppt-thumbnail-item ${idx === activeSlideIndex ? 'active' : ''}`}
            onClick={() => onSelectSlide(idx)}
            onContextMenu={(e) => handleContextMenu(e, idx)}
          >
            <span className="thumbnail-number">{idx + 1}</span>

            <div 
              className="thumbnail-preview-card"
              style={{ background: slide.background.value, backgroundImage: slide.background.imageSrc ? `url(${slide.background.imageSrc})` : undefined, backgroundSize: 'cover', backgroundPosition: 'center' }}
            >
              {/* Scaled preview container */}
              <div 
                style={{
                  position: 'relative',
                  width: 960,
                  height: 540,
                  transform: 'scale(0.1875)', // 180 / 960 = 0.1875
                  transformOrigin: 'top left',
                  pointerEvents: 'none'
                }}
              >
                {slide.objects.map((obj) => (
                  <ObjectRenderer
                    key={obj.id}
                    object={obj}
                    isSelected={false}
                    onSelect={() => {}}
                    isPresentationMode={true}
                  />
                ))}
              </div>

              {/* Floating Quick Actions Overlay on Hover/Active */}
              <div className="thumbnail-quick-actions">
                <button
                  className="thumb-act-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveSlide(idx, 'up');
                  }}
                  disabled={idx === 0}
                  title="Move Slide Up"
                >
                  <ChevronUp size={11} />
                </button>
                <button
                  className="thumb-act-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveSlide(idx, 'down');
                  }}
                  disabled={idx === slides.length - 1}
                  title="Move Slide Down"
                >
                  <ChevronDown size={11} />
                </button>
                <button
                  className="thumb-act-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicateSlide(idx);
                  }}
                  title="Duplicate Slide (Ctrl+D)"
                >
                  <Copy size={10} />
                </button>
                <button
                  className="thumb-act-btn delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSlide(idx);
                  }}
                  disabled={slides.length <= 1}
                  title="Delete Slide (Delete)"
                >
                  <Trash2 size={10} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Slide Context Menu */}
      {contextMenu && (
        <div 
          className="ppt-context-menu"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <button 
            className="ppt-context-item"
            onClick={() => {
              onAddSlide();
              setContextMenu(null);
            }}
          >
            <Plus size={13} /> New Slide
          </button>
          <button 
            className="ppt-context-item"
            onClick={() => {
              onDuplicateSlide(contextMenu.slideIndex);
              setContextMenu(null);
            }}
          >
            <Copy size={13} /> Duplicate Slide
          </button>
          <div className="ppt-context-separator" />
          <button 
            className="ppt-context-item"
            onClick={() => {
              onMoveSlide(contextMenu.slideIndex, 'up');
              setContextMenu(null);
            }}
            disabled={contextMenu.slideIndex === 0}
          >
            <ChevronUp size={13} /> Move Up
          </button>
          <button 
            className="ppt-context-item"
            onClick={() => {
              onMoveSlide(contextMenu.slideIndex, 'down');
              setContextMenu(null);
            }}
            disabled={contextMenu.slideIndex === slides.length - 1}
          >
            <ChevronDown size={13} /> Move Down
          </button>
          <div className="ppt-context-separator" />
          <button 
            className="ppt-context-item"
            style={{ color: slides.length <= 1 ? undefined : '#dc2626' }}
            onClick={() => {
              onDeleteSlide(contextMenu.slideIndex);
              setContextMenu(null);
            }}
            disabled={slides.length <= 1}
          >
            <Trash2 size={13} /> Delete Slide
          </button>
        </div>
      )}
    </aside>
  );
};
