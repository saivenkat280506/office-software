import React from 'react';

// PowerPoint App Logo (Orange P)
export const PptLogoIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <rect width="24" height="24" rx="4" fill="#D24726" />
    <path
      d="M7 6H13.2C15.8 6 17.5 7.4 17.5 9.8C17.5 12.2 15.8 13.6 13.2 13.6H9.4V18H7V6ZM9.4 11.6H13C14.4 11.6 15.2 10.9 15.2 9.8C15.2 8.7 14.4 8 13 8H9.4V11.6Z"
      fill="#FFFFFF"
    />
  </svg>
);

// Excel App Logo (Green X)
export const ExcelLogoIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <rect width="24" height="24" rx="4" fill="#107C41" />
    <path
      d="M7.2 6.5H9.6L12 11.2L14.4 6.5H16.8L13.3 12L17 17.5H14.5L12 12.8L9.5 17.5H7L10.7 12L7.2 6.5Z"
      fill="#FFFFFF"
    />
  </svg>
);

// Word App Logo (Blue W)
export const WordLogoIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <rect width="24" height="24" rx="4" fill="#185ABD" />
    <path
      d="M5.5 7H7.2L9.6 15.5L11.5 8.5H12.6L14.5 15.5L16.9 7H18.5L15.3 17.5H13.8L12.1 11.2L10.3 17.5H8.8L5.5 7Z"
      fill="#FFFFFF"
    />
  </svg>
);

// AutoSave Switch Component
export const AutoSaveSwitch: React.FC<{
  isOn?: boolean;
  color?: string;
  onToggle?: () => void;
}> = ({ isOn = true, color = '#185ABD', onToggle }) => (
  <div
    onClick={onToggle}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 5,
      cursor: 'pointer',
      userSelect: 'none',
      fontSize: 11,
      fontFamily: 'Segoe UI, Aptos, sans-serif',
      color: '#323130'
    }}
  >
    <span>AutoSave</span>
    <div
      style={{
        width: 32,
        height: 15,
        borderRadius: 8,
        backgroundColor: isOn ? color : '#8A8886',
        display: 'flex',
        alignItems: 'center',
        padding: '0 2px',
        position: 'relative',
        transition: 'background-color 0.15s ease'
      }}
    >
      <span
        style={{
          fontSize: 8.5,
          fontWeight: 700,
          color: '#FFFFFF',
          marginLeft: isOn ? 4 : 'auto',
          marginRight: isOn ? 'auto' : 4,
          lineHeight: 1
        }}
      >
        {isOn ? 'On' : 'Off'}
      </span>
      <div
        style={{
          width: 11,
          height: 11,
          borderRadius: '50%',
          backgroundColor: '#FFFFFF',
          boxShadow: '0 1px 2px rgba(0,0,0,0.25)',
          position: 'absolute',
          right: isOn ? 2 : undefined,
          left: isOn ? undefined : 2,
          transition: 'all 0.15s ease'
        }}
      />
    </div>
  </div>
);

// Floppy Save QAT icon
export const FloppySaveIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <rect x="2" y="2" width="12" height="12" rx="1.5" fill="#7B2CBF" />
    <rect x="4.5" y="2" width="7" height="4.5" rx="0.5" fill="#FFFFFF" />
    <rect x="9" y="3" width="1.5" height="2.5" fill="#7B2CBF" />
    <rect x="3.5" y="8.5" width="9" height="4.5" rx="0.5" fill="#FFFFFF" />
    <line x1="5" y1="10" x2="11" y2="10" stroke="#CBD5E1" strokeWidth="0.8" />
    <line x1="5" y1="11.5" x2="9.5" y2="11.5" stroke="#CBD5E1" strokeWidth="0.8" />
  </svg>
);

// Curved Undo icon
export const UndoIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path
      d="M3.5 6H9C11.2 6 13 7.8 13 10C13 12.2 11.2 14 9 14H6"
      stroke="#424242"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6 3.5L3.5 6L6 8.5"
      stroke="#424242"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// Curved Redo icon
export const RedoIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path
      d="M12.5 6H7C4.8 6 3 7.8 3 10C3 12.2 4.8 14 7 14H10"
      stroke="#424242"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M10 3.5L12.5 6L10 8.5"
      stroke="#424242"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// Slide Show projector QAT icon
export const SlideShowQatIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <rect x="2" y="2" width="12" height="9" rx="1" stroke="#424242" strokeWidth="1.2" />
    <path d="M7 5L10 6.5L7 8V5Z" fill="#D24726" />
    <path d="M8 11V14M5 14H11" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// Down chevron
export const ChevronDownIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 8,
  color = '#616161'
}) => (
  <svg width={size} height={size} viewBox="0 0 10 6" fill="none" style={{ flexShrink: 0 }}>
    <path d="M1 1L5 5L9 1" stroke={color} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Search Glass Icon
export const SearchGlassIcon: React.FC<{ size?: number }> = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <circle cx="6.5" cy="6.5" r="4.5" stroke="#616161" strokeWidth="1.3" />
    <path d="M10 10L14 14" stroke="#616161" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

// Microphone icon (for Word search bar)
export const MicIcon: React.FC<{ size?: number; color?: string }> = ({ size = 13, color = '#616161' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <rect x="6" y="2" width="4" height="7" rx="2" stroke={color} strokeWidth="1.2" />
    <path d="M3.5 7C3.5 9.5 5.5 11.5 8 11.5C10.5 11.5 12.5 9.5 12.5 7" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
    <line x1="8" y1="11.5" x2="8" y2="14" stroke={color} strokeWidth="1.2" />
  </svg>
);

// Copilot / Diamond Icon
export const CopilotDiamondIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" style={{ flexShrink: 0 }}>
    <path
      d="M10 2L17 7.5L10 18L3 7.5L10 2Z"
      stroke="#616161"
      strokeWidth="1.2"
      fill="none"
    />
    <path
      d="M3 7.5H17M7.5 7.5L10 18L12.5 7.5M7 2L10 7.5L13 2"
      stroke="#616161"
      strokeWidth="1"
    />
  </svg>
);

// User Profile Avatar
export const UserProfileAvatar: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: '50%',
      overflow: 'hidden',
      border: '1.5px solid #0078D4',
      flexShrink: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#E0E7FF'
    }}
  >
    <img
      src="/avatar.png"
      alt="User Profile"
      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      onError={(e) => {
        // Fallback SVG avatar if image fails
        e.currentTarget.style.display = 'none';
      }}
    />
  </div>
);

// Window Buttons: Minimize, Maximize, Close
export const WindowControls: React.FC<{
  onMinimize?: () => void;
  onMaximize?: () => void;
  onClose?: () => void;
  isMaximized?: boolean;
}> = ({ onMinimize, onMaximize, onClose, isMaximized = false }) => (
  <div style={{ display: 'flex', alignItems: 'center', height: '100%', marginLeft: 6 }}>
    {/* Minimize */}
    <button
      onClick={onMinimize}
      title="Minimize"
      style={{
        width: 38,
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'transparent',
        border: 'none',
        cursor: 'pointer',
        padding: 0
      }}
      className="win-btn win-btn-minimize"
    >
      <svg width="10" height="1" viewBox="0 0 10 1" fill="#424242">
        <rect width="10" height="1" />
      </svg>
    </button>

    {/* Maximize / Restore */}
    <button
      onClick={onMaximize}
      title={isMaximized ? 'Restore' : 'Maximize'}
      style={{
        width: 38,
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'transparent',
        border: 'none',
        cursor: 'pointer',
        padding: 0
      }}
      className="win-btn win-btn-maximize"
    >
      {isMaximized ? (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <rect x="2.5" y="0.5" width="7" height="7" stroke="#424242" strokeWidth="1" />
          <path d="M0.5 2.5V9.5H7.5V7.5" stroke="#424242" strokeWidth="1" />
        </svg>
      ) : (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <rect x="0.5" y="0.5" width="9" height="9" stroke="#424242" strokeWidth="1" />
        </svg>
      )}
    </button>

    {/* Close */}
    <button
      onClick={onClose}
      title="Close"
      style={{
        width: 42,
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'transparent',
        border: 'none',
        cursor: 'pointer',
        padding: 0,
        borderRadius: '0 8px 0 0'
      }}
      className="win-btn win-btn-close"
    >
      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
        <path d="M1 1L9 9M9 1L1 9" stroke="#424242" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    </button>
  </div>
);

// Share Pill Button
export const ShareButton: React.FC<{
  color?: string;
  onClick?: () => void;
}> = ({ color = '#185ABD', onClick }) => (
  <button
    onClick={onClick}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 5,
      height: 22,
      padding: '0 8px',
      borderRadius: 11,
      backgroundColor: color,
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: 500,
      fontFamily: 'Segoe UI, Aptos, sans-serif',
      border: 'none',
      cursor: 'pointer',
      boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
    }}
  >
    <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
      <path
        d="M12 5C13.1 5 14 4.1 14 3C14 1.9 13.1 1 12 1C10.9 1 10 1.9 10 3C10 3.2 10 3.4 10.1 3.6L5.7 6.1C5.3 5.7 4.7 5.5 4 5.5C2.6 5.5 1.5 6.6 1.5 8C1.5 9.4 2.6 10.5 4 10.5C4.7 10.5 5.3 10.3 5.7 9.9L10.1 12.4C10 12.6 10 12.8 10 13C10 14.1 10.9 15 12 15C13.1 15 14 14.1 14 13C14 11.9 13.1 11 12 11C11.3 11 10.7 11.3 10.3 11.7L5.9 9.2C6 9 6 8.8 6 8.6C6 8.4 6 8.2 5.9 8L10.3 5.5C10.7 5.9 11.3 6.2 12 6.2"
        fill="#FFFFFF"
      />
    </svg>
    <span>Share</span>
    <ChevronDownIcon size={6} color="#FFFFFF" />
  </button>
);

// Comments Icon Button
export const CommentsButton: React.FC<{ label?: boolean; onClick?: () => void }> = ({
  label = false,
  onClick
}) => (
  <button
    onClick={onClick}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      height: 22,
      padding: '0 5px',
      backgroundColor: 'transparent',
      border: '1px solid transparent',
      borderRadius: 3,
      cursor: 'pointer',
      color: '#424242',
      fontSize: 11,
      fontFamily: 'Segoe UI, Aptos, sans-serif'
    }}
    className="toolbar-btn"
  >
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
      <path
        d="M2 3.5C2 2.67 2.67 2 3.5 2H12.5C13.33 2 14 2.67 14 3.5V10.5C14 11.33 13.33 12 12.5 12H5.5L2 14.5V3.5Z"
        stroke="#424242"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <line x1="4.5" y1="5.5" x2="11.5" y2="5.5" stroke="#616161" strokeWidth="1" strokeLinecap="round" />
      <line x1="4.5" y1="8" x2="9.5" y2="8" stroke="#616161" strokeWidth="1" strokeLinecap="round" />
    </svg>
    {label && <span>Comments</span>}
  </button>
);

// Catch Up Button
export const CatchUpButton: React.FC<{ onClick?: () => void }> = ({ onClick }) => (
  <button
    onClick={onClick}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      height: 22,
      padding: '0 5px',
      backgroundColor: 'transparent',
      border: '1px solid transparent',
      borderRadius: 3,
      cursor: 'pointer',
      color: '#424242',
      fontSize: 11,
      fontFamily: 'Segoe UI, Aptos, sans-serif'
    }}
    className="toolbar-btn"
  >
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
      <path
        d="M2.5 8C2.5 4.96 4.96 2.5 8 2.5C11.04 2.5 13.5 4.96 13.5 8C13.5 11.04 11.04 13.5 8 13.5"
        stroke="#424242"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path d="M5.5 2.5L2.5 5.5L2.5 2.5" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 5V8.5L10.5 10" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
    <span>Catch up</span>
  </button>
);

// Editing Dropdown Button (Word)
export const EditingDropdownButton: React.FC<{ onClick?: () => void }> = ({ onClick }) => (
  <button
    onClick={onClick}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      height: 22,
      padding: '0 5px',
      backgroundColor: 'transparent',
      border: '1px solid transparent',
      borderRadius: 3,
      cursor: 'pointer',
      color: '#424242',
      fontSize: 11,
      fontFamily: 'Segoe UI, Aptos, sans-serif'
    }}
    className="toolbar-btn"
  >
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
      <path d="M11.5 2.5L13.5 4.5L5 13H3V11L11.5 2.5Z" stroke="#424242" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
    <span>Editing</span>
    <ChevronDownIcon size={6} />
  </button>
);

// Record Button (PowerPoint)
export const RecordButton: React.FC<{ onClick?: () => void }> = ({ onClick }) => (
  <button
    onClick={onClick}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      height: 22,
      padding: '0 6px',
      backgroundColor: 'transparent',
      border: '1px solid transparent',
      borderRadius: 3,
      cursor: 'pointer',
      color: '#424242',
      fontSize: 11,
      fontFamily: 'Segoe UI, Aptos, sans-serif'
    }}
    className="toolbar-btn"
  >
    <div
      style={{
        width: 8,
        height: 8,
        borderRadius: '50%',
        backgroundColor: '#D24726',
        boxShadow: '0 0 2px rgba(210, 71, 38, 0.6)'
      }}
    />
    <span>Record</span>
  </button>
);

// Add-ins 4-color square icon
export const AddInsIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" style={{ flexShrink: 0 }}>
    <rect x="2.5" y="2.5" width="6.5" height="6.5" rx="1.5" stroke="#0078D4" strokeWidth="1.3" />
    <rect x="11" y="2.5" width="6.5" height="6.5" rx="1.5" stroke="#107C41" strokeWidth="1.3" />
    <rect x="2.5" y="11" width="6.5" height="6.5" rx="1.5" stroke="#D24726" strokeWidth="1.3" />
    <rect x="11" y="11" width="6.5" height="6.5" rx="1.5" stroke="#F59E0B" strokeWidth="1.3" />
  </svg>
);
