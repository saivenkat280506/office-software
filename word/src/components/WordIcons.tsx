import React from 'react';

// 1. Windows 11 Word App Tile Logo
export const WordLogoIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <rect width="24" height="24" rx="4.5" fill="#185ABD" />
    <path 
      d="M5.5 7.2H7.2L9.6 15.5L11.5 8.5H12.6L14.5 15.5L16.9 7.2H18.5L15.3 17.5H13.8L12.1 11.2L10.3 17.5H8.8L5.5 7.2Z" 
      fill="#FFFFFF" 
    />
  </svg>
);

// 2. Purple Floppy Disk Save Icon
export const FloppySaveIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <rect x="3" y="3" width="18" height="18" rx="2.5" fill="#7B2CBF" />
    {/* Metal slider */}
    <rect x="6.5" y="3" width="11" height="7.5" rx="1" fill="#FFFFFF" />
    <rect x="13" y="4.5" width="2.5" height="4.5" rx="0.5" fill="#7B2CBF" />
    {/* Paper label */}
    <rect x="5.5" y="13" width="13" height="7" rx="1" fill="#FFFFFF" />
    <line x1="7.5" y1="15.5" x2="16.5" y2="15.5" stroke="#D1D5DB" strokeWidth="1" />
    <line x1="7.5" y1="17.5" x2="14" y2="17.5" stroke="#D1D5DB" strokeWidth="1" />
  </svg>
);

// 3. Curved Undo with Chevron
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

// 4. Curved Redo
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

// 5. Big Paste Icon
export const PasteIcon: React.FC<{ size?: number }> = ({ size = 30 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" style={{ flexShrink: 0 }}>
    {/* Clipboard backboard */}
    <rect x="7" y="5" width="18" height="23" rx="2" fill="#C58535" />
    <rect x="8" y="6" width="16" height="21" rx="1.5" fill="#E4A054" />
    <rect x="12" y="3" width="8" height="4" rx="1" fill="#71717A" />
    <circle cx="16" cy="4.5" r="1" fill="#FFFFFF" />
    {/* White sheet on top */}
    <rect x="10" y="9" width="14" height="18" rx="1" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="0.8" />
    {/* Text lines on sheet */}
    <line x1="12" y1="13" x2="21" y2="13" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="12" y1="16" x2="19" y2="16" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="12" y1="19" x2="20" y2="19" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// 6. Cut (Scissors)
export const CutIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <circle cx="4" cy="4.5" r="2" stroke="#616161" strokeWidth="1.2" />
    <circle cx="4" cy="11.5" r="2" stroke="#616161" strokeWidth="1.2" />
    <path d="M5.5 5.5L13.5 12M5.5 10.5L13.5 4" stroke="#616161" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// 7. Copy (Two Sheets)
export const CopyIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <rect x="2" y="4" width="8" height="10" rx="1" fill="#FFFFFF" stroke="#616161" strokeWidth="1.1" />
    <path d="M6 3.5V2C6 1.45 6.45 1 7 1H12.5L14 2.5V10C14 10.55 13.55 11 13 11H11" stroke="#616161" strokeWidth="1.1" />
  </svg>
);

// 8. Format Painter (Orange paintbrush)
export const FormatPainterIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <rect x="2.5" y="2" width="7" height="4" rx="1" fill="#F59E0B" />
    <path d="M4 6V8C4 8.5 4.5 9 5 9H7C7.5 9 8 8.5 8 8V6" fill="#D97706" />
    <rect x="5.2" y="9" width="1.6" height="5.5" rx="0.8" fill="#B45309" />
  </svg>
);

// 9. Dialog Box Launcher (Small diagonal arrow in square corner)
export const DialogLauncherIcon: React.FC<{ size?: number }> = ({ size = 10 }) => (
  <svg width={size} height={size} viewBox="0 0 10 10" fill="none" style={{ flexShrink: 0 }}>
    <rect x="1" y="1" width="8" height="8" rx="1" stroke="#8A8886" strokeWidth="1" />
    <path d="M4 6L7 3M7 3H5M7 3V5" stroke="#8A8886" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// 10. Font Grow: A^
export const FontGrowIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M2.5 13.5L6.5 3H8.5L12.5 13.5H10.7L9.8 11H5.2L4.3 13.5H2.5ZM5.9 9.3H9.1L7.5 5.2L5.9 9.3Z" fill="#323130" />
    <path d="M12.5 6L14 3.5L15.5 6H12.5Z" fill="#185ABD" />
  </svg>
);

// 11. Font Shrink: Av
export const FontShrinkIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M3.5 13.5L6.8 4.5H8.2L11.5 13.5H10L9.2 11.2H5.8L5 13.5H3.5ZM6.4 9.8H8.6L7.5 6.5L6.4 9.8Z" fill="#323130" />
    <path d="M12.5 8.5L14 11L15.5 8.5H12.5Z" fill="#185ABD" />
  </svg>
);

// 12. Change Case: Aa⌄
export const ChangeCaseIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 18 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M1 12.5L3.8 4H5.2L8 12.5H6.7L6 10.3H3L2.3 12.5H1ZM3.4 8.9H5.6L4.5 5.8L3.4 8.9Z" fill="#323130" />
    <path d="M10.8 10.8C10.8 9.8 11.4 9.2 12.5 9.2C13.2 9.2 13.7 9.5 14 10V7.2H15.2V12.5H14V11.8C13.6 12.3 13 12.6 12.3 12.6C11.4 12.6 10.8 11.9 10.8 10.8ZM14 10.6C14 10 13.5 9.7 12.9 9.7C12.3 9.7 11.9 10.1 11.9 10.7C11.9 11.3 12.3 11.7 12.9 11.7C13.5 11.7 14 11.3 14 10.6Z" fill="#323130" />
    <path d="M15.5 11L16.7 12.2L17.9 11" stroke="#616161" strokeWidth="1" strokeLinecap="round" />
  </svg>
);

// 13. Clear Formatting: A with pink/purple eraser
export const ClearFormattingIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 18 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M3 13.5L6.5 4H8.5L12 13.5H10.2L9.4 11H5.6L4.8 13.5H3ZM6.2 9.4H8.8L7.5 5.8L6.2 9.4Z" fill="#323130" />
    {/* Eraser */}
    <rect x="10.5" y="7" width="6" height="4.5" rx="1" transform="rotate(-30 10.5 7)" fill="#EC4899" stroke="#DB2777" strokeWidth="0.8" />
  </svg>
);

// 14. Underline with Chevron
export const UnderlineChevronIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M4 3V7.5C4 9.4 5.6 11 7.5 11C9.4 11 11 9.4 11 7.5V3" stroke="#323130" strokeWidth="1.4" strokeLinecap="round" />
    <line x1="3" y1="13.5" x2="12" y2="13.5" stroke="#323130" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M12.5 11L14 12.5L15.5 11" stroke="#616161" strokeWidth="1" strokeLinecap="round" />
  </svg>
);

// 15. Strikethrough ab
export const StrikethroughIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <text x="1" y="11" fontFamily="sans-serif" fontSize="10" fontWeight="600" fill="#323130">ab</text>
    <line x1="1" y1="7.5" x2="15" y2="7.5" stroke="#323130" strokeWidth="1.3" />
  </svg>
);

// 16. Subscript x₂
export const SubscriptIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M3 4L8 12M8 4L3 12" stroke="#323130" strokeWidth="1.3" strokeLinecap="round" />
    <text x="9" y="14" fontFamily="sans-serif" fontSize="7.5" fontWeight="700" fill="#185ABD">2</text>
  </svg>
);

// 17. Superscript x²
export const SuperscriptIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M3 5L8 13M8 5L3 13" stroke="#323130" strokeWidth="1.3" strokeLinecap="round" />
    <text x="9" y="7.5" fontFamily="sans-serif" fontSize="7.5" fontWeight="700" fill="#185ABD">2</text>
  </svg>
);

// 18. Text Effects & Typography: blue outlined A⌄
export const TextEffectsIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 18 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M2.5 13.5L6.5 3H8.5L12.5 13.5H10.7L9.8 11H5.2L4.3 13.5H2.5ZM5.9 9.3H9.1L7.5 5.2L5.9 9.3Z" stroke="#0078D4" strokeWidth="1.1" fill="none" />
    <path d="M14 10.5L15.5 12L17 10.5" stroke="#616161" strokeWidth="1" strokeLinecap="round" />
  </svg>
);

// 19. Text Highlight Color: pen with yellow bar beneath + chevron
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

// 20. Font Color: A with red bar beneath + chevron
export const FontColorIcon: React.FC<{ color?: string }> = ({ color = '#FF0000' }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
    <div style={{ display: 'flex', alignItems: 'center' }}>
      <span style={{ fontSize: 13, fontWeight: 700, fontFamily: 'sans-serif', color: '#242424', lineHeight: 1 }}>A</span>
      <DownChevron size={7} />
    </div>
    <div style={{ width: 14, height: 3.5, backgroundColor: color, marginTop: 1, borderRadius: 0.5 }} />
  </div>
);

// 21. Bullets: blue dots with lines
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

// 22. Numbering: 1 2 3 with lines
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

// 23. Multilevel List: 1 a i hierarchy
export const MultilevelListIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height="14" viewBox="0 0 16 14" fill="none" style={{ flexShrink: 0, display: 'block' }}>
    <text x="1" y="4" fontSize="4.5" fontWeight="700" fill="#0078D4" fontFamily="sans-serif">1.</text>
    <line x1="6" y1="3" x2="16" y2="3" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <text x="3" y="8" fontSize="4.5" fontWeight="700" fill="#0078D4" fontFamily="sans-serif">a</text>
    <line x1="7" y1="7" x2="16" y2="7" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <text x="4" y="12" fontSize="4" fontWeight="700" fill="#0078D4" fontFamily="sans-serif">i</text>
    <line x1="7" y1="11" x2="16" y2="11" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// 24. Decrease Indent >|
export const DecreaseIndentIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <line x1="2" y1="3" x2="2" y2="13" stroke="#0078D4" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M7 5L4 8L7 11" stroke="#0078D4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="9" y1="4" x2="15" y2="4" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="9" y1="8" x2="15" y2="8" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="9" y1="12" x2="15" y2="12" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// 25. Increase Indent |<
export const IncreaseIndentIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <line x1="14" y1="3" x2="14" y2="13" stroke="#0078D4" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M9 5L12 8L9 11" stroke="#0078D4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="1" y1="4" x2="7" y2="4" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="1" y1="8" x2="7" y2="8" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="1" y1="12" x2="7" y2="12" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// 26. Alignments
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
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <line x1="2" y1="3.5" x2="14" y2="3.5" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="2" y1="7" x2="14" y2="7" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="2" y1="10.5" x2="14" y2="10.5" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="2" y1="14" x2="14" y2="14" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

// 27. Line and Paragraph Spacing ↕⌄
export const LineSpacingIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <svg width={size} height="15" viewBox="0 0 16 15" fill="none" style={{ flexShrink: 0 }}>
      {/* Up-down double arrow */}
      <path d="M3 5.5L4.5 3L6 5.5M4.5 3.5V11.5M3 9.5L4.5 12L6 9.5" stroke="#0078D4" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Horizontal text lines */}
      <line x1="8" y1="4" x2="15" y2="4" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="8" y1="8" x2="15" y2="8" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="8" y1="12" x2="15" y2="12" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
    <DownChevron size={7} />
  </div>
);

// 28. Shading (Paint bucket spilling blue paint)
export const ShadingBucketIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <svg width={size} height="15" viewBox="0 0 16 15" fill="none" style={{ flexShrink: 0 }}>
      <path d="M2.5 7L7.5 2L12.5 7L7.5 12L2.5 7Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.1" />
      <path d="M12.5 7L14.5 8.5C14.8 8.8 14.8 9.3 14.5 9.6L13.5 10.5" stroke="#0284C7" strokeWidth="1" />
      <circle cx="14" cy="12.5" r="1.5" fill="#0284C7" />
    </svg>
    <DownChevron size={7} />
  </div>
);

// 29. Borders (Square grid border box)
export const BordersGridIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <svg width={size} height="15" viewBox="0 0 16 15" fill="none" style={{ flexShrink: 0 }}>
      <rect x="2" y="1.5" width="12" height="12" stroke="#424242" strokeWidth="1.2" strokeDasharray="2 1.5" />
      <line x1="8" y1="1.5" x2="8" y2="13.5" stroke="#424242" strokeWidth="1" strokeDasharray="2 1.5" />
      <line x1="2" y1="7.5" x2="14" y2="7.5" stroke="#424242" strokeWidth="1" strokeDasharray="2 1.5" />
      <rect x="2" y="1.5" width="12" height="12" stroke="#424242" strokeWidth="1.2" fill="none" />
    </svg>
    <DownChevron size={7} />
  </div>
);

// 30. Sort A↓Z
export const SortAZIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <text x="1" y="6.5" fontSize="6.5" fontWeight="700" fill="#323130" fontFamily="sans-serif">A</text>
    <text x="1" y="14" fontSize="6.5" fontWeight="700" fill="#323130" fontFamily="sans-serif">Z</text>
    <path d="M11 3V13M11 13L8.5 10.5M11 13L13.5 10.5" stroke="#0078D4" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// 31. Pilcrow ¶
export const PilcrowIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M9.5 2H5C3.34 2 2 3.34 2 5C2 6.66 3.34 8 5 8H9.5M9.5 2V14M9.5 2H12M12 2V14" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

// 32. Hourglass Margin Marker (for ruler)
export const HourglassIndentMarker: React.FC<{ onFirstLineDrag?: any; onLeftDrag?: any }> = () => (
  <svg width="12" height="20" viewBox="0 0 12 20" fill="none" style={{ display: 'block', cursor: 'ew-resize' }}>
    {/* Inverted triangle (First Line Indent) */}
    <path d="M1 1H11L6 7L1 1Z" fill="#F4F4F5" stroke="#616161" strokeWidth="1" />
    {/* Upright triangle (Hanging Indent) */}
    <path d="M6 9L11 15H1L6 9Z" fill="#F4F4F5" stroke="#616161" strokeWidth="1" />
    {/* Base rectangle (Left Indent) */}
    <rect x="1" y="15" width="10" height="4" fill="#F4F4F5" stroke="#616161" strokeWidth="1" />
  </svg>
);

// 33. Status Bar View Icons
export const FocusModeIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M2 5V2H5M11 2H14V5M14 11V14H11M5 14H2V11" stroke="#424242" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="5.5" y="5.5" width="5" height="5" rx="0.5" stroke="#424242" strokeWidth="1.1" />
  </svg>
);

export const ReadModeIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M2 3.5C4 3 6.5 3.5 8 5C9.5 3.5 12 3 14 3.5V13C12 12.5 9.5 13 8 14.5C6.5 13 4 12.5 2 13V3.5Z" stroke="#616161" strokeWidth="1.2" strokeLinejoin="round" />
    <line x1="8" y1="5" x2="8" y2="14.5" stroke="#616161" strokeWidth="1.2" />
  </svg>
);

export const PrintLayoutIcon: React.FC<{ size?: number; active?: boolean }> = ({ size = 15, active = true }) => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 22,
    height: 22,
    backgroundColor: active ? 'rgba(0, 0, 0, 0.08)' : 'transparent',
    border: active ? '1px solid #C4C4C4' : '1px solid transparent',
    borderRadius: 2
  }}>
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <rect x="3" y="1.5" width="10" height="13" rx="1" fill="#FFFFFF" stroke="#424242" strokeWidth="1.2" />
      <line x1="5.5" y1="4.5" x2="10.5" y2="4.5" stroke="#616161" strokeWidth="1" strokeLinecap="round" />
      <line x1="5.5" y1="7" x2="10.5" y2="7" stroke="#616161" strokeWidth="1" strokeLinecap="round" />
      <line x1="5.5" y1="9.5" x2="9" y2="9.5" stroke="#616161" strokeWidth="1" strokeLinecap="round" />
    </svg>
  </div>
);

export const WebLayoutIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <rect x="2" y="2" width="12" height="12" rx="1.5" stroke="#616161" strokeWidth="1.2" />
    <circle cx="8" cy="8" r="4" stroke="#616161" strokeWidth="1" />
    <path d="M4.5 8H11.5M8 4.2C9 5.5 9 10.5 8 11.8M8 4.2C7 5.5 7 10.5 8 11.8" stroke="#616161" strokeWidth="0.9" />
  </svg>
);

// 34. Dedicated Editing Tools
export const FindSearchIcon: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <circle cx="6.5" cy="6.5" r="4.5" stroke="#424242" strokeWidth="1.3" />
    <path d="M10 10L14 14" stroke="#424242" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const ReplaceDocIcon: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M2.5 4.5H10C11.4 4.5 12.5 5.6 12.5 7C12.5 8.4 11.4 9.5 10 9.5H5.5" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M4.5 2.5L2.5 4.5L4.5 6.5" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M13.5 11.5H6C4.6 11.5 3.5 10.4 3.5 9" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M11.5 9.5L13.5 11.5L11.5 13.5" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SelectPointerIcon: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
    <path d="M2.5 2.5L7 13.5L9.5 8.5L14 7L2.5 2.5Z" fill="#424242" stroke="#424242" strokeWidth="0.8" strokeLinejoin="round" />
  </svg>
);

// 35. Fluent Dictate Microphone Icon
export const FluentDictateIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <rect x="8" y="2.5" width="8" height="12" rx="4" fill="#0F6CBD" />
    <path d="M4.5 9.5C4.5 13.6 7.9 17 12 17C16.1 17 19.5 13.6 19.5 9.5" stroke="#0F6CBD" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="12" y1="17" x2="12" y2="21.5" stroke="#0F6CBD" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

// 36. Fluent Add-ins 4-Tile Icon
export const FluentAddInsIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 22 22" fill="none" style={{ flexShrink: 0 }}>
    <rect x="2" y="2" width="7.5" height="7.5" rx="1.8" fill="#0078D4" />
    <rect x="12.5" y="2" width="7.5" height="7.5" rx="1.8" fill="#107C41" />
    <rect x="2" y="12.5" width="7.5" height="7.5" rx="1.8" fill="#D24726" />
    <rect x="12.5" y="12.5" width="7.5" height="7.5" rx="1.8" fill="#F59E0B" />
  </svg>
);

// 37. Fluent Editor Icon (Pen + underline swish)
export const FluentEditorIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <path
      d="M16.5 3.5L19.5 6.5L8.5 17.5H5.5V14.5L16.5 3.5Z"
      stroke="#185ABD"
      strokeWidth="1.8"
      strokeLinejoin="round"
      fill="#EBF3FC"
    />
    <path d="M14.5 5.5L17.5 8.5" stroke="#185ABD" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M4 20.5C8 20.5 15 20.5 20 20.5" stroke="#185ABD" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

// 38. Styles Gallery Scroll Controls
export const StylesGalleryControls: React.FC<{
  onScrollUp?: () => void;
  onScrollDown?: () => void;
  onMore?: () => void;
}> = ({ onScrollUp, onScrollDown, onMore }) => (
  <div style={{ display: 'flex', flexDirection: 'column', height: 46, width: 16, marginLeft: 2, flexShrink: 0 }}>
    <button
      onClick={onScrollUp}
      title="Scroll styles up"
      style={{
        flex: 1,
        border: '1px solid #E1DFDD',
        borderBottom: 'none',
        borderRadius: '2px 2px 0 0',
        background: '#FFFFFF',
        cursor: 'pointer',
        padding: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <svg width="6" height="4" viewBox="0 0 6 4" fill="#616161">
        <path d="M3 0L6 4H0L3 0Z" />
      </svg>
    </button>
    <button
      onClick={onScrollDown}
      title="Scroll styles down"
      style={{
        flex: 1,
        border: '1px solid #E1DFDD',
        borderRadius: 0,
        background: '#FFFFFF',
        cursor: 'pointer',
        padding: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <svg width="6" height="4" viewBox="0 0 6 4" fill="#616161">
        <path d="M3 4L0 0H6L3 4Z" />
      </svg>
    </button>
    <button
      onClick={onMore}
      title="More styles"
      style={{
        flex: 1,
        border: '1px solid #E1DFDD',
        borderTop: 'none',
        borderRadius: '0 0 2px 2px',
        background: '#FFFFFF',
        cursor: 'pointer',
        padding: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <svg width="6" height="5" viewBox="0 0 6 5" fill="#616161">
        <rect width="6" height="1" />
        <path d="M3 5L0 2H6L3 5Z" />
      </svg>
    </button>
  </div>
);

