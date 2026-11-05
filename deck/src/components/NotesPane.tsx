import React, { useState } from 'react';
import { ChevronUp, ChevronDown, MessageSquare } from 'lucide-react';

interface NotesPaneProps {
  notes: string;
  isOpen: boolean;
  onToggle: () => void;
  onChange: (newNotes: string) => void;
}

export const NotesPane: React.FC<NotesPaneProps> = ({
  notes,
  isOpen,
  onToggle,
  onChange
}) => {
  if (!isOpen) return null;

  return (
    <div className="ppt-notes-drawer" style={{ height: 110 }}>
      <div className="notes-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <MessageSquare size={13} color="var(--ppt-brand)" />
          <span>Speaker Notes</span>
        </div>
        <button className="tool-btn-small" style={{ width: 20, height: 20 }} onClick={onToggle}>
          <ChevronDown size={14} />
        </button>
      </div>
      <textarea
        className="notes-textarea"
        value={notes}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Click to add speaker notes for this slide..."
      />
    </div>
  );
};
