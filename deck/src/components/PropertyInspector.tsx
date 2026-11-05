import React from 'react';
import { 
  Slide, 
  SlideObject, 
  SlideLayoutType, 
  ShapeType 
} from '../types/document';
import { 
  BringToFront, 
  SendToBack, 
  Trash2, 
  Palette, 
  Maximize, 
  RotateCw,
  AlignLeft,
  AlignCenter,
  AlignRight,
  PanelRightClose
} from 'lucide-react';

interface PropertyInspectorProps {
  slide: Slide;
  selectedObject: SlideObject | null;
  onUpdateSlide: (updated: Partial<Slide>) => void;
  onUpdateObject: (updated: SlideObject) => void;
  onDeleteObject: (id: string) => void;
  onBringForward: (id: string) => void;
  onSendBackward: (id: string) => void;
  onToggleCollapse?: () => void;
}

export const PropertyInspector: React.FC<PropertyInspectorProps> = ({
  slide,
  selectedObject,
  onUpdateSlide,
  onUpdateObject,
  onDeleteObject,
  onBringForward,
  onSendBackward,
  onToggleCollapse
}) => {
  return (
    <aside className="ppt-property-panel">
      {/* Pane Header */}
      <div className="ppt-sidebar-header">
        <span style={{ fontWeight: 600 }}>
          {selectedObject ? `${selectedObject.type} Format` : 'Format Slide'}
        </span>
        {onToggleCollapse && (
          <button
            className="tool-btn-small"
            onClick={onToggleCollapse}
            title="Hide Format Pane"
            style={{ width: 22, height: 22 }}
          >
            <PanelRightClose size={14} />
          </button>
        )}
      </div>

      {selectedObject ? (
        // Object Selected Properties
        <div>
          <div className="panel-section">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <div className="panel-title" style={{ margin: 0, textTransform: 'capitalize' }}>
                {selectedObject.type} Properties
              </div>
              <button
                className="tool-btn-small"
                onClick={() => onDeleteObject(selectedObject.id)}
                title="Delete Object"
                style={{ color: '#dc2626' }}
              >
                <Trash2 size={14} />
              </button>
            </div>

            {/* Position & Dimensions */}
            <div className="panel-row">
              <span>Position (X, Y)</span>
              <div style={{ display: 'flex', gap: 4 }}>
                <input
                  type="number"
                  className="panel-input"
                  style={{ width: 54 }}
                  value={selectedObject.x}
                  onChange={(e) => onUpdateObject({ ...selectedObject, x: Number(e.target.value) })}
                />
                <input
                  type="number"
                  className="panel-input"
                  style={{ width: 54 }}
                  value={selectedObject.y}
                  onChange={(e) => onUpdateObject({ ...selectedObject, y: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="panel-row">
              <span>Dimensions (W, H)</span>
              <div style={{ display: 'flex', gap: 4 }}>
                <input
                  type="number"
                  className="panel-input"
                  style={{ width: 54 }}
                  value={selectedObject.width}
                  onChange={(e) => onUpdateObject({ ...selectedObject, width: Math.max(20, Number(e.target.value)) })}
                />
                <input
                  type="number"
                  className="panel-input"
                  style={{ width: 54 }}
                  value={selectedObject.height}
                  onChange={(e) => onUpdateObject({ ...selectedObject, height: Math.max(20, Number(e.target.value)) })}
                />
              </div>
            </div>

            <div className="panel-row">
              <span>Rotation</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="number"
                  className="panel-input"
                  style={{ width: 60 }}
                  value={selectedObject.rotation || 0}
                  onChange={(e) => onUpdateObject({ ...selectedObject, rotation: Number(e.target.value) % 360 })}
                />
                <span>°</span>
              </div>
            </div>
          </div>

          {/* Styling / Appearance */}
          <div className="panel-section">
            <div className="panel-title">Appearance</div>

            {selectedObject.type !== 'image' && (
              <div className="panel-row">
                <span>Fill Color</span>
                <input
                  type="color"
                  value={selectedObject.fill === 'transparent' ? '#ffffff' : selectedObject.fill}
                  onChange={(e) => onUpdateObject({ ...selectedObject, fill: e.target.value })}
                  style={{ width: 28, height: 24, cursor: 'pointer', border: 'none', background: 'none' }}
                />
              </div>
            )}

            <div className="panel-row">
              <span>Border Color</span>
              <input
                type="color"
                value={selectedObject.stroke === 'transparent' ? '#000000' : selectedObject.stroke}
                onChange={(e) => onUpdateObject({ ...selectedObject, stroke: e.target.value })}
                style={{ width: 28, height: 24, cursor: 'pointer', border: 'none', background: 'none' }}
              />
            </div>

            <div className="panel-row">
              <span>Border Width</span>
              <input
                type="number"
                min={0}
                max={20}
                className="panel-input"
                style={{ width: 60 }}
                value={selectedObject.strokeWidth}
                onChange={(e) => onUpdateObject({ ...selectedObject, strokeWidth: Number(e.target.value) })}
              />
            </div>

            <div className="panel-row">
              <span>Opacity</span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={selectedObject.opacity}
                onChange={(e) => onUpdateObject({ ...selectedObject, opacity: Number(e.target.value) })}
                style={{ width: 90 }}
              />
            </div>
          </div>

          {/* Text Properties */}
          {(selectedObject.type === 'textbox' || selectedObject.type === 'shape' || selectedObject.text) && (
            <div className="panel-section">
              <div className="panel-title">Typography & Text</div>

              <div className="panel-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                <span>Text Content</span>
                <textarea
                  className="panel-input"
                  rows={2}
                  style={{ width: '100%', height: 48, resize: 'vertical', fontFamily: 'inherit', padding: '4px 6px' }}
                  placeholder={selectedObject.type === 'shape' ? 'Add label to shape...' : 'Text content...'}
                  value={selectedObject.text || ''}
                  onChange={(e) => onUpdateObject({ ...selectedObject, text: e.target.value })}
                />
              </div>

              <div className="panel-row">
                <span>Font Size</span>
                <input
                  type="number"
                  min={8}
                  max={120}
                  className="panel-input"
                  style={{ width: 60 }}
                  value={selectedObject.fontSize || (selectedObject.type === 'shape' ? 16 : 18)}
                  onChange={(e) => onUpdateObject({ ...selectedObject, fontSize: Number(e.target.value) })}
                />
              </div>

              <div className="panel-row">
                <span>Text Color</span>
                <input
                  type="color"
                  value={selectedObject.fontColor || (selectedObject.type === 'shape' ? '#ffffff' : '#242424')}
                  onChange={(e) => onUpdateObject({ ...selectedObject, fontColor: e.target.value })}
                  style={{ width: 28, height: 24, cursor: 'pointer', border: 'none', background: 'none' }}
                />
              </div>

              <div className="panel-row">
                <span>Text Alignment</span>
                <div style={{ display: 'flex', gap: 2 }}>
                  <button
                    className={`tool-btn-small ${selectedObject.textAlign === 'left' ? 'active' : ''}`}
                    onClick={() => onUpdateObject({ ...selectedObject, textAlign: 'left' })}
                    title="Align Left"
                  >
                    <AlignLeft size={13} />
                  </button>
                  <button
                    className={`tool-btn-small ${(!selectedObject.textAlign || selectedObject.textAlign === 'center') ? 'active' : ''}`}
                    onClick={() => onUpdateObject({ ...selectedObject, textAlign: 'center' })}
                    title="Align Center"
                  >
                    <AlignCenter size={13} />
                  </button>
                  <button
                    className={`tool-btn-small ${selectedObject.textAlign === 'right' ? 'active' : ''}`}
                    onClick={() => onUpdateObject({ ...selectedObject, textAlign: 'right' })}
                    title="Align Right"
                  >
                    <AlignRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Layer Ordering */}
          <div className="panel-section">
            <div className="panel-title">Layer Order</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="titlebar-action-btn"
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => onBringForward(selectedObject.id)}
              >
                <BringToFront size={14} /> Bring Forward
              </button>
              <button
                className="titlebar-action-btn"
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => onSendBackward(selectedObject.id)}
              >
                <SendToBack size={14} /> Send Backward
              </button>
            </div>
          </div>
        </div>
      ) : (
        // Slide Settings (when no object selected)
        <div>
          <div className="panel-section">
            <div className="panel-title">Slide Background</div>
            <div className="panel-row">
              <span>Background Color</span>
              <input
                type="color"
                value={slide.background.value}
                onChange={(e) => onUpdateSlide({ background: { type: 'color', value: e.target.value } })}
                style={{ width: 32, height: 26, cursor: 'pointer', border: 'none', background: 'none' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginTop: 10 }}>
              {['#ffffff', '#f8fafc', '#0f172a', '#1e293b', '#eff6ff', '#f0fdf4', '#fef2f2', '#faf5ff'].map((c) => (
                <div
                  key={c}
                  onClick={() => onUpdateSlide({ background: { type: 'color', value: c } })}
                  style={{
                    height: 24,
                    backgroundColor: c,
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 3,
                    cursor: 'pointer'
                  }}
                  title={c}
                />
              ))}
            </div>
          </div>

          <div className="panel-section">
            <div className="panel-title">Slide Transition</div>
            <div className="panel-row">
              <span>Effect</span>
              <select
                className="tool-select"
                value={slide.transition || 'none'}
                onChange={(e) => onUpdateSlide({ transition: e.target.value as any })}
              >
                <option value="none">None</option>
                <option value="fade">Fade</option>
                <option value="slide-left">Slide Left</option>
                <option value="push-up">Push Up</option>
                <option value="zoom">Zoom</option>
                <option value="flip">Flip</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
