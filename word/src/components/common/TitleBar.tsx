import React, { useState } from 'react';
import {
  X,
  Search,
  ChevronDown
} from 'lucide-react';
import { AppMode, SaveStatus } from '../../types/document';
import {
  WordLogoIcon,
  FloppySaveIcon,
  UndoIcon,
  RedoIcon
} from '../WordIcons';

interface TitleBarProps {
  mode: AppMode;
  title: string;
  saveStatus: SaveStatus;
  canUndo?: boolean;
  canRedo?: boolean;
  theme?: 'light' | 'dark';
  onTitleChange: (newTitle: string) => void;
  onSave: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onPrint?: () => void;
  onBackToHome: () => void;
  onToggleTheme?: () => void;
  onExport?: () => void;
  onClose?: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  title,
  saveStatus,
  canUndo = true,
  canRedo = true,
  onTitleChange,
  onSave,
  onUndo,
  onRedo,
  onBackToHome,
  onClose
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [localTitle, setLocalTitle] = useState(title);
  const [autoSave, setAutoSave] = useState(true);

  const handleTitleSubmit = () => {
    setIsEditingTitle(false);
    if (localTitle.trim() && localTitle !== title) onTitleChange(localTitle.trim());
    else setLocalTitle(title);
  };

  const statusLabel = saveStatus === 'saved' ? 'Saved' : saveStatus === 'saving' ? 'Saving…' : 'Unsaved';

  return (
    <header className="office-titlebar">
      <div className="office-titlebar-left">
        <div className="word-app-icon" title="Word" style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={onBackToHome}>
          <WordLogoIcon size={22} />
        </div>

        <div className="autosave-group" title="AutoSave: save changes automatically to this device">
          <span className="autosave-label">AutoSave</span>
          <button
            className={`autosave-toggle ${autoSave ? 'on' : 'off'}`}
            onClick={() => { setAutoSave(!autoSave); if (!autoSave) onSave(); }}
            role="switch"
            aria-checked={autoSave}
          >
            <span className="autosave-text">{autoSave ? 'On' : 'Off'}</span>
            <span className="autosave-knob" />
          </button>
        </div>

        <div className="office-qat">
          <button className="qat-button" onClick={onSave} title="Save (Ctrl+S)"><FloppySaveIcon size={17} /></button>
          <button className="qat-button" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">
            <UndoIcon size={15} />
          </button>
          <button className="qat-button" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Y)">
            <RedoIcon size={15} />
          </button>
        </div>

        <div className="doc-name-group">
          {isEditingTitle ? (
            <input
              type="text"
              className="doc-title-input"
              value={localTitle}
              onChange={(e) => setLocalTitle(e.target.value)}
              onBlur={handleTitleSubmit}
              onKeyDown={(e) => e.key === 'Enter' && handleTitleSubmit()}
              autoFocus
            />
          ) : (
            <span
              className="doc-title-input"
              onClick={() => { setLocalTitle(title); setIsEditingTitle(true); }}
              title="Click to rename"
            >
              {title}
            </span>
          )}
          <span className="doc-saved-text">
            <span className={`status-dot ${saveStatus}`} /> {statusLabel}
          </span>
          <ChevronDown size={11} />
        </div>
      </div>

      {/* Search box */}
      <div className="office-titlebar-center">
        <label className="titlebar-search">
          <Search size={14} />
          <input type="text" placeholder="Search" aria-label="Search" />
        </label>
      </div>

      <div className="office-titlebar-right">
        {((typeof window !== 'undefined' && (window as any).electronAPI) ? !/Mac|iPhone|iPad/i.test(navigator.userAgent || navigator.platform) : true) && (
          <div className="win-controls">
            <button className="win-btn close" title="Close" onClick={() => (onClose ? onClose() : (window as any).electronAPI?.close?.() || onBackToHome())}><X size={12} strokeWidth={1.5} /></button>
          </div>
        )}
      </div>
    </header>
  );
};

/** Row of collaboration buttons (Comments, Editing, Share) removed per user request. */
export const TabRowActions: React.FC<{ mode: AppMode }> = () => null;
