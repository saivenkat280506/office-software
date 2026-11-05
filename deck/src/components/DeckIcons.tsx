import React from 'react';

// PowerPoint / Deck Brand Tile Logo (Crisp Vector SVG)
export const PptAppTileIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, borderRadius: 4 }}>
    <rect width="24" height="24" rx="4.5" fill="#C43E1C" />
    <rect x="1.5" y="1.5" width="21" height="21" rx="3.5" fill="url(#pptTileGrad)" />
    {/* Clean PowerPoint 'P' letter */}
    <path 
      d="M7 6H13C15.2 6 16.8 7.6 16.8 9.7C16.8 11.8 15.2 13.4 13 13.4H10V18H7V6ZM10 8.5V11H12.9C13.7 11 14.3 10.4 14.3 9.7C14.3 9 13.7 8.5 12.9 8.5H10Z" 
      fill="#FFFFFF" 
    />
    <defs>
      <linearGradient id="pptTileGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
        <stop stopColor="#E04E26" />
        <stop offset="1" stopColor="#B33517" />
      </linearGradient>
    </defs>
  </svg>
);

export const DeckLogoIcon = PptAppTileIcon;

// Sleek Microsoft Save Disk with Circular Sync Badge
export const SaveWithSyncIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" style={{ flexShrink: 0 }}>
    <path
      d="M3.5 3.5C3.5 2.67 4.17 2 5 2H12.5L16.5 6V15C16.5 15.83 15.83 16.5 15 16.5H5C4.17 16.5 3.5 15.83 3.5 15V3.5Z"
      stroke="#424242"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <rect x="6.5" y="2" width="6" height="4.5" rx="0.5" stroke="#424242" strokeWidth="1.1" />
    <circle cx="14" cy="14" r="5" fill="#FFFFFF" stroke="#107C41" strokeWidth="1.1" />
    <path
      d="M12.4 13.4C12.6 12.5 13.4 11.9 14.3 12.1C15 12.3 15.5 12.9 15.6 13.7M15.6 14.6C15.4 15.5 14.6 16.1 13.7 15.9C13 15.7 12.5 15.1 12.4 14.3"
      stroke="#107C41"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    <polyline points="15.6,12.2 15.6,13.7 14.1,13.7" stroke="#107C41" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <polyline points="12.4,15.8 12.4,14.3 13.9,14.3" stroke="#107C41" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
);

export const FloppySaveIcon = SaveWithSyncIcon;

// SlideShow from Beginning QAT Icon (Projector screen with play arrow)
export const SlideShowQatIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" style={{ flexShrink: 0 }}>
    <rect x="2.5" y="3.5" width="15" height="9.5" rx="1" stroke="#424242" strokeWidth="1.3" />
    <line x1="10" y1="13" x2="10" y2="16.5" stroke="#424242" strokeWidth="1.3" />
    <line x1="7" y1="16.5" x2="13" y2="16.5" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    <polygon points="8.5,6 12.5,8.25 8.5,10.5" fill="#107C41" />
  </svg>
);

// Curved Undo with Chevron
export const UndoIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" style={{ flexShrink: 0 }}>
    <path 
      d="M4.5 7.5H11.5C14.26 7.5 16.5 9.74 16.5 12.5C16.5 15.26 14.26 17.5 11.5 17.5H7.5" 
      stroke="#424242" 
      strokeWidth="1.6" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <path 
      d="M7.5 4.5L4.5 7.5L7.5 10.5" 
      stroke="#424242" 
      strokeWidth="1.6" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </svg>
);

// Curved Redo
export const RedoIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" style={{ flexShrink: 0 }}>
    <path 
      d="M15.5 7.5H8.5C5.74 7.5 3.5 9.74 3.5 12.5C3.5 15.26 5.74 17.5 8.5 17.5H12.5" 
      stroke="#424242" 
      strokeWidth="1.6" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <path 
      d="M12.5 4.5L15.5 7.5L12.5 10.5" 
      stroke="#424242" 
      strokeWidth="1.6" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </svg>
);

// Small down chevron
export const DownChevron: React.FC<{ size?: number; color?: string }> = ({ size = 8, color = '#616161' }) => (
  <svg width={size} height={size} viewBox="0 0 10 6" fill="none" style={{ marginLeft: 2, flexShrink: 0 }}>
    <path d="M1 1L5 5L9 1" stroke={color} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Big Paste Icon (Golden clipboard with paper sheet)
export const PasteIcon: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" style={{ flexShrink: 0 }}>
    <rect x="7" y="5" width="18" height="23" rx="2" fill="#E89635" />
    <rect x="8" y="6" width="16" height="21" rx="1.5" fill="#F6B868" />
    <rect x="12" y="3" width="8" height="4" rx="1" fill="#71717A" />
    <circle cx="16" cy="4.5" r="1" fill="#FFFFFF" />
    <rect x="10" y="9" width="14" height="18" rx="1" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="0.8" />
    <line x1="12" y1="13" x2="21" y2="13" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="12" y1="16" x2="19" y2="16" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="12" y1="19" x2="20" y2="19" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// Cut (Scissors)
export const CutIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <circle cx="4" cy="4.5" r="2" stroke="#0078D4" strokeWidth="1.2" />
    <circle cx="4" cy="11.5" r="2" stroke="#0078D4" strokeWidth="1.2" />
    <path d="M5.5 5.5L13.5 12M5.5 10.5L13.5 4" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// Copy (Two overlapping sheets)
export const CopyIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <rect x="2" y="4" width="8" height="10" rx="1" fill="#FFFFFF" stroke="#616161" strokeWidth="1.1" />
    <path d="M6 3.5V2C6 1.45 6.45 1 7 1H12.5L14 2.5V10C14 10.55 13.55 11 13 11H11" stroke="#616161" strokeWidth="1.1" />
  </svg>
);

// Format Painter (Orange paintbrush)
export const FormatPainterIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <rect x="2.5" y="2" width="7" height="4" rx="1" fill="#F59E0B" />
    <path d="M4 6V8C4 8.5 4.5 9 5 9H7C7.5 9 8 8.5 8 8V6" fill="#D97706" />
    <rect x="5.2" y="9" width="1.6" height="5.5" rx="0.8" fill="#B45309" />
  </svg>
);

// Dialog Box Launcher (Small diagonal arrow in square corner)
export const DialogLauncherIcon: React.FC<{ size?: number }> = ({ size = 10 }) => (
  <svg width={size} height={size} viewBox="0 0 10 10" fill="none" style={{ flexShrink: 0 }}>
    <rect x="1" y="1" width="8" height="8" rx="1" stroke="#8A8886" strokeWidth="1" />
    <path d="M4 6L7 3M7 3H5M7 3V5" stroke="#8A8886" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// New Slide Icon (Slide with green +)
export const NewSlideIcon: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 26" fill="none" style={{ flexShrink: 0 }}>
    <rect x="5" y="4" width="18" height="15" rx="1.5" stroke="#424242" strokeWidth="1.3" fill="#FFFFFF" />
    <rect x="6.5" y="5.5" width="15" height="4" fill="#F0F0F0" />
    {/* Bright green plus badge top left */}
    <circle cx="5" cy="4" r="4.5" fill="#FFFFFF" />
    <path d="M5 1.5V6.5M2.5 4H7.5" stroke="#107C41" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

// Reuse Slides Icon (Slide with magnifying glass)
export const ReuseSlidesIcon: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 26" fill="none" style={{ flexShrink: 0 }}>
    <rect x="3" y="3" width="15" height="13" rx="1.5" stroke="#616161" strokeWidth="1.1" fill="#FFFFFF" />
    <rect x="7" y="6" width="15" height="13" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#FFFFFF" />
    {/* Blue magnifying glass over right side */}
    <circle cx="17" cy="13" r="4" stroke="#0078D4" strokeWidth="1.4" fill="#FFFFFF" />
    <path d="M20 16L23 19" stroke="#0078D4" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

// Layout Slides Icon (Slide split into title & 2 contents)
export const LayoutSlidesIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <rect x="1.5" y="2" width="13" height="12" rx="1.2" stroke="#424242" strokeWidth="1.2" fill="#FFFFFF" />
    <rect x="3.5" y="3.5" width="9" height="2.5" fill="#CBD5E1" rx="0.5" />
    <rect x="3.5" y="7.5" width="4" height="4.5" fill="#E2E8F0" rx="0.5" />
    <rect x="8.5" y="7.5" width="4" height="4.5" fill="#E2E8F0" rx="0.5" />
  </svg>
);

// Reset Slide Icon (Slide with circular undo arrow)
export const ResetSlideIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <rect x="1.5" y="2" width="13" height="12" rx="1.2" stroke="#424242" strokeWidth="1.2" fill="#FFFFFF" />
    <path d="M5.5 8A2.5 2.5 0 1 1 8 10.5M5.5 6V8H7.5" stroke="#0078D4" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Section Slide Icon (Slide with green section line)
export const SectionSlideIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <rect x="1.5" y="4" width="13" height="10" rx="1.2" stroke="#424242" strokeWidth="1.2" fill="#FFFFFF" />
    <line x1="1" y1="2" x2="15" y2="2" stroke="#107C41" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

// Font Grow: A^
export const FontGrowIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M2.5 13.5L6.5 3H8.5L12.5 13.5H10.7L9.8 11H5.2L4.3 13.5H2.5ZM5.9 9.3H9.1L7.5 5.2L5.9 9.3Z" fill="#323130" />
    <path d="M12.5 6L14 3.5L15.5 6H12.5Z" fill="#0078D4" />
  </svg>
);

// Font Shrink: Av
export const FontShrinkIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M3.5 13.5L6.8 4.5H8.2L11.5 13.5H10L9.2 11.2H5.8L5 13.5H3.5ZM6.4 9.8H8.6L7.5 6.5L6.4 9.8Z" fill="#323130" />
    <path d="M12.5 8.5L14 11L15.5 8.5H12.5Z" fill="#0078D4" />
  </svg>
);

// Clear Formatting: A with pink/purple eraser
export const ClearFormattingIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 18 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M3 13.5L6.5 4H8.5L12 13.5H10.2L9.4 11H5.6L4.8 13.5H3ZM6.2 9.4H8.8L7.5 5.8L6.2 9.4Z" fill="#323130" />
    <rect x="10.5" y="7" width="6" height="4.5" rx="1" transform="rotate(-30 10.5 7)" fill="#EC4899" stroke="#DB2777" strokeWidth="0.8" />
  </svg>
);

// Text Shadow Icon (S with subtle shadow behind)
export const TextShadowIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <text x="5.5" y="13.5" fontFamily="sans-serif" fontSize="13" fontWeight="800" fill="#CBD5E1">S</text>
    <text x="3.5" y="12" fontFamily="sans-serif" fontSize="13" fontWeight="800" fill="#323130">S</text>
  </svg>
);

// Strikethrough abc
export const StrikethroughIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 18 16" fill="none" style={{ flexShrink: 0 }}>
    <text x="1" y="11.5" fontFamily="sans-serif" fontSize="9" fontWeight="700" fill="#323130">abc</text>
    <line x1="0.5" y1="7.5" x2="17.5" y2="7.5" stroke="#323130" strokeWidth="1.3" />
  </svg>
);

// Character Spacing: AV with blue horizontal double-headed arrow
export const CharSpacingIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <svg width={size} height="15" viewBox="0 0 18 15" fill="none" style={{ flexShrink: 0 }}>
      <text x="0" y="8.5" fontFamily="sans-serif" fontSize="7.5" fontWeight="700" fill="#323130">AV</text>
      <path d="M1 12H12M1 12L3.5 10M1 12L3.5 14M12 12L9.5 10M12 12L9.5 14" stroke="#0078D4" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    <DownChevron size={7} />
  </div>
);

// Change Case: Aa⌄
export const ChangeCaseIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <svg width={size} height="15" viewBox="0 0 18 16" fill="none" style={{ flexShrink: 0 }}>
      <path d="M1 12.5L3.8 4H5.2L8 12.5H6.7L6 10.3H3L2.3 12.5H1ZM3.4 8.9H5.6L4.5 5.8L3.4 8.9Z" fill="#323130" />
      <path d="M10.8 10.8C10.8 9.8 11.4 9.2 12.5 9.2C13.2 9.2 13.7 9.5 14 10V7.2H15.2V12.5H14V11.8C13.6 12.3 13 12.6 12.3 12.6C11.4 12.6 10.8 11.9 10.8 10.8ZM14 10.6C14 10 13.5 9.7 12.9 9.7C12.3 9.7 11.9 10.1 11.9 10.7C11.9 11.3 12.3 11.7 12.9 11.7C13.5 11.7 14 11.3 14 10.6Z" fill="#323130" />
    </svg>
    <DownChevron size={7} />
  </div>
);

// Highlight Color: Pen with yellow bar beneath + chevron
export const HighlightColorIcon: React.FC<{ color?: string }> = ({ color = '#FFFF00' }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
    <div style={{ display: 'flex', alignItems: 'center' }}>
      <svg width="15" height="12" viewBox="0 0 16 14" fill="none">
        <path d="M4 2L9 2L12 7L7 11L2 6L4 2Z" fill="#FBBF24" stroke="#424242" strokeWidth="1" />
        <path d="M12 7L13.5 9.5L11 11.5L9.5 9L12 7Z" fill="#323130" />
      </svg>
      <DownChevron size={7} />
    </div>
    <div style={{ width: 14, height: 3.5, backgroundColor: color, marginTop: 1, borderRadius: 0.5 }} />
  </div>
);

// Font Color: A with red bar beneath + chevron
export const FontColorIcon: React.FC<{ color?: string }> = ({ color = '#FF0000' }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
    <div style={{ display: 'flex', alignItems: 'center' }}>
      <span style={{ fontSize: 13, fontWeight: 700, fontFamily: 'sans-serif', color: '#242424', lineHeight: 1 }}>A</span>
      <DownChevron size={7} />
    </div>
    <div style={{ width: 14, height: 3.5, backgroundColor: color, marginTop: 1, borderRadius: 0.5 }} />
  </div>
);

// Bullets: Blue dots with lines
export const BulletsIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height="14" viewBox="0 0 16 14" fill="none" style={{ flexShrink: 0, display: 'block' }}>
    <circle cx="3" cy="3" r="1.5" fill="#0078D4" />
    <line x1="7" y1="3" x2="16" y2="3" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="3" cy="7" r="1.5" fill="#0078D4" />
    <line x1="7" y1="7" x2="16" y2="7" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="3" cy="11" r="1.5" fill="#0078D4" />
    <line x1="7" y1="11" x2="16" y2="11" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// Numbering: 1 2 3 with lines
export const NumberingIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height="14" viewBox="0 0 16 14" fill="none" style={{ flexShrink: 0, display: 'block' }}>
    <text x="1" y="4" fontSize="4.5" fontWeight="700" fill="#0078D4" fontFamily="sans-serif">1.</text>
    <line x1="7" y1="3" x2="16" y2="3" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <text x="1" y="8" fontSize="4.5" fontWeight="700" fill="#0078D4" fontFamily="sans-serif">2.</text>
    <line x1="7" y1="7" x2="16" y2="7" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <text x="1" y="12" fontSize="4.5" fontWeight="700" fill="#0078D4" fontFamily="sans-serif">3.</text>
    <line x1="7" y1="11" x2="16" y2="11" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// Decrease Indent
export const DecreaseIndentIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <line x1="2" y1="3" x2="2" y2="13" stroke="#0078D4" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M7 5L4 8L7 11" stroke="#0078D4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="9" y1="4" x2="15" y2="4" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="9" y1="8" x2="15" y2="8" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="9" y1="12" x2="15" y2="12" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// Increase Indent
export const IncreaseIndentIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <line x1="14" y1="3" x2="14" y2="13" stroke="#0078D4" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M9 5L12 8L9 11" stroke="#0078D4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="1" y1="4" x2="7" y2="4" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="1" y1="8" x2="7" y2="8" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="1" y1="12" x2="7" y2="12" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// Line and Paragraph Spacing ↕≡ ⌄
export const LineSpacingIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <svg width={size} height="15" viewBox="0 0 16 15" fill="none" style={{ flexShrink: 0 }}>
      <path d="M3 5.5L4.5 3L6 5.5M4.5 3.5V11.5M3 9.5L4.5 12L6 9.5" stroke="#0078D4" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="8" y1="4" x2="15" y2="4" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="8" y1="8" x2="15" y2="8" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="8" y1="12" x2="15" y2="12" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
    <DownChevron size={7} />
  </div>
);

// Alignments
export const AlignLeftIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <line x1="2" y1="3.5" x2="14" y2="3.5" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="2" y1="7" x2="9" y2="7" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="2" y1="10.5" x2="14" y2="10.5" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="2" y1="14" x2="11" y2="14" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const AlignCenterIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <line x1="2" y1="3.5" x2="14" y2="3.5" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="4.5" y1="7" x2="11.5" y2="7" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="2" y1="10.5" x2="14" y2="10.5" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="3.5" y1="14" x2="12.5" y2="14" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const AlignRightIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <line x1="2" y1="3.5" x2="14" y2="3.5" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="7" y1="7" x2="14" y2="7" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="2" y1="10.5" x2="14" y2="10.5" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="5" y1="14" x2="14" y2="14" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const AlignJustifyIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
      <line x1="2" y1="3.5" x2="14" y2="3.5" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="2" y1="7" x2="14" y2="7" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="2" y1="10.5" x2="14" y2="10.5" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="2" y1="14" x2="14" y2="14" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
    <DownChevron size={6} />
  </div>
);

// Columns Icon ||| ⌄
export const ColumnsIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <svg width={size} height="15" viewBox="0 0 16 15" fill="none" style={{ flexShrink: 0 }}>
      <rect x="1.5" y="2.5" width="5.5" height="10" stroke="#0078D4" strokeWidth="1.2" strokeDasharray="2 1.5" />
      <rect x="9" y="2.5" width="5.5" height="10" stroke="#0078D4" strokeWidth="1.2" strokeDasharray="2 1.5" />
    </svg>
    <DownChevron size={7} />
  </div>
);

// Text Direction Icon: Vertical arrows beside A + chevron
export const TextDirectionIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <svg width={size} height="15" viewBox="0 0 16 15" fill="none" style={{ flexShrink: 0 }}>
      <path d="M2.5 12V3M2.5 3L1 4.5M2.5 3L4 4.5" stroke="#424242" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 3V12M6 12L4.5 10.5M6 12L7.5 10.5" stroke="#424242" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
      <text x="9" y="9.5" fontFamily="sans-serif" fontSize="8" fontWeight="700" fill="#0078D4">A</text>
    </svg>
    <DownChevron size={7} />
  </div>
);

// Align Text Vertical Icon: [↕] with brackets + chevron
export const AlignTextVerticalIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <svg width={size} height="15" viewBox="0 0 16 15" fill="none" style={{ flexShrink: 0 }}>
      <path d="M2 3.5H4M2 11.5H4M14 3.5H12M14 11.5H12" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M8 3.5V11.5M8 3.5L6 5.5M8 3.5L10 5.5M8 11.5L6 9.5M8 11.5L10 9.5" stroke="#0078D4" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    <DownChevron size={7} />
  </div>
);

// Convert to SmartArt Graphic Icon: Green curved arrow into shape list
export const SmartArtConvertIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <svg width={size} height="15" viewBox="0 0 16 15" fill="none" style={{ flexShrink: 0 }}>
      <path d="M2 11C2 7 5 4 8 4L11 4" stroke="#107C41" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M9 2L12 4L9 6" fill="#107C41" />
      <rect x="9.5" y="7.5" width="5.5" height="5.5" rx="1" stroke="#616161" strokeWidth="1.1" />
      <line x1="11" y1="9.5" x2="13.5" y2="9.5" stroke="#616161" strokeWidth="1" />
      <line x1="11" y1="11.5" x2="13.5" y2="11.5" stroke="#616161" strokeWidth="1" />
    </svg>
    <DownChevron size={7} />
  </div>
);

// Shapes Gallery Button Icon: Blue square overlapping white circle
export const ShapesGalleryIcon: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 26" fill="none" style={{ flexShrink: 0 }}>
    <rect x="3" y="4" width="13" height="13" rx="1" fill="#0078D4" />
    <circle cx="17" cy="15" r="7" fill="#FFFFFF" stroke="#616161" strokeWidth="1.2" />
  </svg>
);

// Arrange Layers Button Icon: White, yellow, white overlapping boxes
export const ArrangeLayersIcon: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 26" fill="none" style={{ flexShrink: 0 }}>
    <rect x="4" y="3" width="10" height="9" rx="1" fill="#FFFFFF" stroke="#424242" strokeWidth="1.1" />
    <rect x="7" y="8" width="12" height="11" rx="1" fill="#FBBF24" stroke="#D97706" strokeWidth="1.1" />
    <rect x="15" y="14" width="9" height="8" rx="1" fill="#FFFFFF" stroke="#424242" strokeWidth="1.1" />
  </svg>
);

// Quick Styles Button Icon: Square outline with blue paintbrush
export const QuickStylesIcon: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 26" fill="none" style={{ flexShrink: 0 }}>
    <rect x="3" y="3" width="19" height="19" rx="2" fill="#FFFFFF" stroke="#616161" strokeWidth="1.2" />
    <path d="M12 16L18 8L20 9L15 17L12 16Z" fill="#0078D4" />
    <path d="M10 17C10 18 11.5 19 13 18C12 17.5 11 16.5 10 17Z" fill="#0284C7" />
  </svg>
);

// Shape Fill: Tilted paint bucket with orange line beneath + chevron
export const ShapeFillIcon: React.FC<{ color?: string }> = ({ color = '#D83B01' }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
    <div style={{ display: 'flex', alignItems: 'center' }}>
      <svg width="15" height="12" viewBox="0 0 16 13" fill="none">
        <path d="M3 6L7 2L12 7L8 11L3 6Z" fill="#FFFFFF" stroke="#424242" strokeWidth="1.1" />
        <path d="M11 6L13.5 8L12.5 10" stroke="#0078D4" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="13.5" cy="11.5" r="1.2" fill="#0078D4" />
      </svg>
      <DownChevron size={7} />
    </div>
    <div style={{ width: 14, height: 3, backgroundColor: color, marginTop: 1, borderRadius: 0.5 }} />
  </div>
);

// Shape Outline: Pencil with dark blue line beneath + chevron
export const ShapeOutlineIcon: React.FC<{ color?: string }> = ({ color = '#104A7B' }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
    <div style={{ display: 'flex', alignItems: 'center' }}>
      <svg width="15" height="12" viewBox="0 0 16 13" fill="none">
        <path d="M13 2.5L11.5 1L4 8.5L3 11L5.5 10L13 2.5Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="1" />
        <path d="M3 11L4.5 10.5L3.5 9.5L3 11Z" fill="#323130" />
      </svg>
      <DownChevron size={7} />
    </div>
    <div style={{ width: 14, height: 3, backgroundColor: color, marginTop: 1, borderRadius: 0.5 }} />
  </div>
);

// Shape Effects: 3D Isometric Prism / Cube + chevron
export const ShapeEffectsIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <svg width={size} height="13" viewBox="0 0 16 14" fill="none" style={{ flexShrink: 0 }}>
      <polygon points="8,1 15,4.5 8,8 1,4.5" fill="#CBD5E1" stroke="#616161" strokeWidth="1" />
      <polygon points="1,4.5 8,8 8,13 1,9.5" fill="#94A3B8" stroke="#616161" strokeWidth="1" />
      <polygon points="8,8 15,4.5 15,9.5 8,13" fill="#64748B" stroke="#616161" strokeWidth="1" />
    </svg>
    <DownChevron size={7} />
  </div>
);

// Find Search Icon
export const FindSearchIcon: React.FC<{ size?: number }> = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <circle cx="6.5" cy="6.5" r="4.5" stroke="#424242" strokeWidth="1.3" />
    <path d="M10 10L14 14" stroke="#424242" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

// Replace Doc Icon (b -> c replacement)
export const ReplaceDocIcon: React.FC<{ size?: number }> = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <text x="1" y="6" fontFamily="sans-serif" fontSize="6.5" fontWeight="700" fill="#9333EA">b</text>
    <path d="M1 11H8M8 11L6 9.5M8 11L6 12.5" stroke="#0078D4" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
    <text x="9" y="14" fontFamily="sans-serif" fontSize="6.5" fontWeight="700" fill="#0078D4">c</text>
  </svg>
);

// Select Pointer Icon
export const SelectPointerIcon: React.FC<{ size?: number }> = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M2.5 2.5L7 13.5L9.5 8.5L14 7L2.5 2.5Z" fill="#424242" stroke="#424242" strokeWidth="0.8" strokeLinejoin="round" />
  </svg>
);

// Fluent Dictate Microphone Icon
export const FluentDictateIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <rect x="8" y="2.5" width="8" height="12" rx="4" fill="#0F6CBD" />
    <path d="M4.5 9.5C4.5 13.6 7.9 17 12 17C16.1 17 19.5 13.6 19.5 9.5" stroke="#0F6CBD" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="12" y1="17" x2="12" y2="21.5" stroke="#0F6CBD" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

// Fluent Add-ins 4-Tile Icon
export const FluentAddInsIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 22 22" fill="none" style={{ flexShrink: 0 }}>
    <rect x="2" y="2" width="7.5" height="7.5" rx="1.8" fill="#D24726" />
    <rect x="12.5" y="2" width="7.5" height="7.5" rx="1.8" fill="#D24726" />
    <rect x="2" y="12.5" width="7.5" height="7.5" rx="1.8" fill="#D24726" />
    <rect x="12.5" y="12.5" width="7.5" height="7.5" rx="1.8" fill="#D24726" />
  </svg>
);

// Fluent Designer Icon (Slide with lightning bolt)
export const FluentDesignerIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <rect x="4" y="5" width="16" height="14" rx="1.5" stroke="#616161" strokeWidth="1.4" fill="#FFFFFF" />
    <line x1="13" y1="5" x2="13" y2="19" stroke="#616161" strokeWidth="1.2" />
    <polygon points="10,2 5,11 9,11 7,17 13,8 9.5,8" fill="#F59E0B" stroke="#D97706" strokeWidth="0.8" />
  </svg>
);

// Draw Tab Icons
export const DrawWithTouchIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <path d="M12 2C8.5 2 6 4.5 6 8V12L4 14V17H20V14L18 12V8C18 4.5 15.5 2 12 2Z" stroke="#424242" strokeWidth="1.5" />
    <circle cx="12" cy="7" r="2" fill="#D83B01" />
  </svg>
);

export const PenToolIcon: React.FC<{ size?: number; color?: string }> = ({ size = 20, color = '#1E1E1E' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <path d="M18 2L22 6L8 20L3 21L4 16L18 2Z" fill="#FFFFFF" stroke="#424242" strokeWidth="1.5" strokeLinejoin="round" />
    <polygon points="3,21 4,16 8,20" fill={color} />
    <line x1="15" y1="5" x2="19" y2="9" stroke="#424242" strokeWidth="1.2" />
  </svg>
);

export const HighlighterToolIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <rect x="7" y="3" width="10" height="12" rx="1.5" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.2" />
    <polygon points="9,15 15,15 14,20 10,20" fill="#EAB308" stroke="#CA8A04" strokeWidth="1.2" />
  </svg>
);

export const EraserToolIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <path d="M17 3L21 7L9 19L5 19L3 17L15 5L17 3Z" fill="#F1F5F9" stroke="#424242" strokeWidth="1.5" strokeLinejoin="round" />
    <polygon points="5,19 9,19 12,16 8,16" fill="#FB7185" />
  </svg>
);

export const RulerToolIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <rect x="3" y="8" width="18" height="8" rx="1" fill="#FFFFFF" stroke="#424242" strokeWidth="1.5" />
    <line x1="6" y1="8" x2="6" y2="12" stroke="#424242" strokeWidth="1.2" />
    <line x1="9" y1="8" x2="9" y2="14" stroke="#424242" strokeWidth="1.2" />
    <line x1="12" y1="8" x2="12" y2="12" stroke="#424242" strokeWidth="1.2" />
    <line x1="15" y1="8" x2="15" y2="14" stroke="#424242" strokeWidth="1.2" />
    <line x1="18" y1="8" x2="18" y2="12" stroke="#424242" strokeWidth="1.2" />
  </svg>
);

export const InkToShapeIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <circle cx="12" cy="12" r="8" stroke="#D83B01" strokeWidth="1.5" strokeDasharray="3 3" />
    <rect x="7" y="7" width="10" height="10" rx="1" stroke="#0284C7" strokeWidth="1.5" fill="none" />
  </svg>
);
