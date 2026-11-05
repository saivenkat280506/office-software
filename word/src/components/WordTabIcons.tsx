import React from 'react';

// Common down chevron
export const DownChevron: React.FC<{ size?: number; color?: string }> = ({ size = 7, color = '#616161' }) => (
  <svg width={size} height={size} viewBox="0 0 10 6" fill="none" style={{ marginLeft: 2, flexShrink: 0 }}>
    <path d="M1 1L5 5L9 1" stroke={color} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ==================== INSERT TAB ICONS ==================== */
export const CoverPageIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <rect x="4" y="3" width="12" height="6" fill="#185ABD" />
    <line x1="5" y1="12" x2="15" y2="12" stroke="#616161" strokeWidth="1" />
    <line x1="5" y1="14.5" x2="12" y2="14.5" stroke="#616161" strokeWidth="1" />
  </svg>
);

export const BlankPageIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="4" y="2" width="12" height="16" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
  </svg>
);

export const PageBreakIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M4 2H16V7H4V2Z" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <line x1="2" y1="10" x2="18" y2="10" stroke="#0F6CBD" strokeWidth="1.5" strokeDasharray="2 2" />
    <path d="M4 13H16V18H4V13Z" stroke="#424242" strokeWidth="1.2" fill="#fff" />
  </svg>
);

export const TableInsertIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2.5" y="3" width="15" height="14" rx="1" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <line x1="2.5" y1="7.5" x2="17.5" y2="7.5" stroke="#424242" strokeWidth="1.2" />
    <line x1="2.5" y1="12" x2="17.5" y2="12" stroke="#424242" strokeWidth="1" />
    <line x1="7.5" y1="3" x2="7.5" y2="17" stroke="#424242" strokeWidth="1" />
    <line x1="12.5" y1="3" x2="12.5" y2="17" stroke="#424242" strokeWidth="1" />
  </svg>
);

export const PicturesIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2.5" y="3" width="15" height="14" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <circle cx="6.5" cy="7" r="1.8" fill="#F59E0B" />
    <path d="M3 15L7.5 9.5L12 14.5L14 12L17 15H3Z" fill="#107C41" stroke="#107C41" strokeWidth="0.8" />
  </svg>
);

export const ShapesIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2.5" y="7" width="9" height="9" rx="1" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.1" />
    <circle cx="13" cy="7" r="4.5" fill="#F87171" stroke="#DC2626" strokeWidth="1.1" />
  </svg>
);

export const IconsSymbolIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="7" stroke="#0F6CBD" strokeWidth="1.3" />
    <path d="M10 6V14M6 10H14" stroke="#0F6CBD" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const ChartIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="10" width="3" height="7" rx="0.5" fill="#0078D4" />
    <rect x="8.5" y="5" width="3" height="12" rx="0.5" fill="#107C41" />
    <rect x="14" y="8" width="3" height="9" rx="0.5" fill="#D24726" />
    <line x1="2" y1="17.5" x2="18" y2="17.5" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

export const HeaderFooterIcon: React.FC<{ size?: number; type?: 'header' | 'footer' }> = ({ size = 20, type = 'header' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1" stroke="#424242" strokeWidth="1" fill="#fff" />
    {type === 'header' ? (
      <>
        <rect x="4.5" y="3.5" width="11" height="3" fill="#BFDBFE" stroke="#3B82F6" strokeWidth="0.8" />
        <line x1="5" y1="10" x2="15" y2="10" stroke="#CBD5E1" strokeWidth="0.8" />
        <line x1="5" y1="12" x2="13" y2="12" stroke="#CBD5E1" strokeWidth="0.8" />
      </>
    ) : (
      <>
        <line x1="5" y1="8" x2="15" y2="8" stroke="#CBD5E1" strokeWidth="0.8" />
        <line x1="5" y1="10" x2="13" y2="10" stroke="#CBD5E1" strokeWidth="0.8" />
        <rect x="4.5" y="13.5" width="11" height="3" fill="#BFDBFE" stroke="#3B82F6" strokeWidth="0.8" />
      </>
    )}
  </svg>
);

export const PageNumberIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1" stroke="#424242" strokeWidth="1" fill="#fff" />
    <circle cx="10" cy="14" r="2.5" fill="#185ABD" />
    <text x="10" y="15.8" textAnchor="middle" fill="#fff" fontSize="5" fontWeight="bold">#</text>
  </svg>
);

export const TextBoxIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2.5" y="3" width="15" height="14" rx="1.5" stroke="#0078D4" strokeWidth="1.3" strokeDasharray="2 1.5" fill="#EFF6FF" />
    <text x="10" y="12.5" textAnchor="middle" fill="#0078D4" fontSize="9" fontWeight="bold" fontFamily="sans-serif">A</text>
  </svg>
);

export const EquationIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <text x="10" y="14" textAnchor="middle" fill="#185ABD" fontSize="13" fontWeight="bold" fontFamily="serif">π</text>
  </svg>
);

export const SymbolIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <text x="10" y="14" textAnchor="middle" fill="#D24726" fontSize="13" fontWeight="bold" fontFamily="serif">Ω</text>
  </svg>
);

/* ==================== DRAW TAB ICONS ==================== */
export const PenIcon: React.FC<{ color?: string; size?: number }> = ({ color = '#000000', size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M14 2L18 6L7 17H3V13L14 2Z" fill={color} />
    <path d="M3 17L6 14L4 12L3 17Z" fill="#71717A" />
    <circle cx="16" cy="4" r="1" fill="#fff" />
  </svg>
);

export const HighlighterPenIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M13 2L18 7L9 16L4 11L13 2Z" fill="#FDE047" stroke="#CA8A04" strokeWidth="1" />
    <path d="M2 18L5 13L3 15L2 18Z" fill="#CA8A04" />
  </svg>
);

export const EraserToolIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M7 3L17 13L13 17L3 7L7 3Z" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <path d="M3 7L8 2L13 7L8 12L3 7Z" fill="#F472B6" />
    <line x1="2" y1="17.5" x2="18" y2="17.5" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

/* ==================== DESIGN TAB ICONS ==================== */
export const ThemesPaletteIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="7.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <circle cx="7" cy="8" r="1.5" fill="#EF4444" />
    <circle cx="11" cy="6.5" r="1.5" fill="#3B82F6" />
    <circle cx="13.5" cy="10" r="1.5" fill="#10B981" />
    <circle cx="9" cy="13" r="1.5" fill="#F59E0B" />
  </svg>
);

export const WatermarkIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <text x="10" y="12" textAnchor="middle" fill="#CBD5E1" fontSize="6" fontWeight="bold" transform="rotate(-30 10 12)">DRAFT</text>
  </svg>
);

export const PageColorIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#FEF3C7" />
    <path d="M12 9L15 6L17 8L14 11" stroke="#D97706" strokeWidth="1.2" />
    <circle cx="7" cy="14" r="1.5" fill="#D97706" />
  </svg>
);

export const PageBordersIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1.5" stroke="#0078D4" strokeWidth="1.5" strokeDasharray="2 1.5" fill="#fff" />
    <line x1="5" y1="6" x2="15" y2="6" stroke="#94A3B8" strokeWidth="1" />
    <line x1="5" y1="9" x2="15" y2="9" stroke="#94A3B8" strokeWidth="1" />
    <line x1="5" y1="12" x2="12" y2="12" stroke="#94A3B8" strokeWidth="1" />
  </svg>
);

/* ==================== LAYOUT TAB ICONS ==================== */
export const MarginsIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2.5" y="2.5" width="15" height="15" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <rect x="5.5" y="5.5" width="9" height="9" stroke="#0078D4" strokeWidth="1.2" strokeDasharray="1.5 1.5" />
  </svg>
);

export const OrientationIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="4" width="8" height="12" rx="1" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <rect x="9" y="8" width="8" height="6" rx="1" stroke="#0078D4" strokeWidth="1.2" fill="#fff" />
  </svg>
);

export const PaperSizeIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="10" height="16" rx="1" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <rect x="7" y="5" width="10" height="13" rx="1" stroke="#107C41" strokeWidth="1" strokeDasharray="2 1" fill="none" />
  </svg>
);

export const ColumnsIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="3" width="6" height="14" rx="1" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1" />
    <rect x="11" y="3" width="6" height="14" rx="1" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1" />
  </svg>
);

export const BreaksIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="6" rx="0.5" stroke="#424242" strokeWidth="1" fill="#fff" />
    <line x1="2" y1="10" x2="18" y2="10" stroke="#DC2626" strokeWidth="1.3" strokeDasharray="2 1.5" />
    <rect x="3" y="12" width="14" height="6" rx="0.5" stroke="#424242" strokeWidth="1" fill="#fff" />
  </svg>
);

/* ==================== REFERENCES TAB ICONS ==================== */
export const TocIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2.5" y="2.5" width="15" height="15" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <line x1="5" y1="6" x2="10" y2="6" stroke="#185ABD" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="12" y1="6" x2="15" y2="6" stroke="#94A3B8" strokeWidth="1" strokeDasharray="1 1" />
    <line x1="5" y1="10" x2="11" y2="10" stroke="#185ABD" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="13" y1="10" x2="15" y2="10" stroke="#94A3B8" strokeWidth="1" strokeDasharray="1 1" />
    <line x1="5" y1="14" x2="9" y2="14" stroke="#185ABD" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="11" y1="14" x2="15" y2="14" stroke="#94A3B8" strokeWidth="1" strokeDasharray="1 1" />
  </svg>
);

export const FootnoteIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1.5" stroke="#424242" strokeWidth="1" fill="#fff" />
    <text x="6" y="8" fill="#185ABD" fontSize="7" fontWeight="bold">AB</text>
    <text x="13" y="7" fill="#DC2626" fontSize="5" fontWeight="bold">1</text>
    <line x1="5" y1="14" x2="15" y2="14" stroke="#CBD5E1" strokeWidth="0.8" />
    <text x="5.5" y="16.5" fill="#DC2626" fontSize="4.5" fontWeight="bold">1</text>
    <line x1="8" y1="16" x2="14" y2="16" stroke="#94A3B8" strokeWidth="0.8" />
  </svg>
);

/* ==================== REVIEW TAB ICONS ==================== */
export const SpellingGrammarIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <text x="5" y="11" fill="#242424" fontSize="10" fontWeight="bold" fontFamily="sans-serif">abc</text>
    <path d="M4 14C6 16 8 13 10 15C12 17 14 14 16 16" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M12 4L14.5 6.5L18 3" stroke="#107C41" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ThesaurusIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M3 4C4.5 3.5 7 4 8.5 5.5C10 4 12.5 3.5 14 4V15C12.5 14.5 10 15 8.5 16.5C7 15 4.5 14.5 3 15V4Z" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <path d="M8.5 5.5V16.5" stroke="#424242" strokeWidth="1.2" />
    <circle cx="14" cy="14" r="3.5" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="0.8" />
    <line x1="16.5" y1="16.5" x2="18.5" y2="18.5" stroke="#1D4ED8" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

export const WordCountIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2.5" y="3" width="15" height="14" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <line x1="5" y1="7" x2="15" y2="7" stroke="#424242" strokeWidth="1.2" />
    <text x="5" y="13.5" fill="#0078D4" fontSize="6" fontWeight="bold">123</text>
  </svg>
);

export const ReadAloudIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M3 8V12H6L10 16V4L6 8H3Z" fill="#0078D4" stroke="#0078D4" strokeWidth="1" strokeLinejoin="round" />
    <path d="M13 7C14 8 14 12 13 13" stroke="#0078D4" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M15.5 5C17.5 7 17.5 13 15.5 15" stroke="#0078D4" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const TrackChangesIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1.5" stroke="#424242" strokeWidth="1" fill="#fff" />
    <line x1="5" y1="6" x2="11" y2="6" stroke="#DC2626" strokeWidth="1.2" />
    <line x1="5" y1="9" x2="15" y2="9" stroke="#107C41" strokeWidth="1.2" />
    <circle cx="14" cy="14" r="3.5" fill="#EF4444" />
    <path d="M12.5 14L13.5 15L15.5 13" stroke="#fff" strokeWidth="0.8" />
  </svg>
);

/* ==================== VIEW TAB ICONS ==================== */
export const FocusModeIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M3 7V3H7M13 3H17V7M17 13V17H13M7 17H3V13" stroke="#424242" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="7" y="7" width="6" height="6" rx="1" fill="#0078D4" />
  </svg>
);

export const ImmersiveReaderIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M3 4C4.5 3.5 7 4 8.5 5.5C10 4 12.5 3.5 14 4V15C12.5 14.5 10 15 8.5 16.5C7 15 4.5 14.5 3 15V4Z" stroke="#0F6CBD" strokeWidth="1.3" fill="#EBF3FC" />
    <path d="M8.5 5.5V16.5" stroke="#0F6CBD" strokeWidth="1.3" />
    <line x1="5" y1="8" x2="7.5" y2="8" stroke="#0F6CBD" strokeWidth="1" />
    <line x1="10" y1="8" x2="12.5" y2="8" stroke="#0F6CBD" strokeWidth="1" />
  </svg>
);

export const ZoomIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <circle cx="9" cy="9" r="6" stroke="#424242" strokeWidth="1.4" />
    <line x1="13.5" y1="13.5" x2="18" y2="18" stroke="#424242" strokeWidth="1.5" strokeLinecap="round" />
    <text x="9" y="11" textAnchor="middle" fill="#0F6CBD" fontSize="6" fontWeight="bold">100</text>
  </svg>
);

export const OnePageIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="5.5" y="2.5" width="9" height="15" rx="1" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <line x1="7" y1="6" x2="13" y2="6" stroke="#94A3B8" strokeWidth="1" />
    <line x1="7" y1="9" x2="13" y2="9" stroke="#94A3B8" strokeWidth="1" />
  </svg>
);

export const PageWidthIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="4" width="14" height="12" rx="1" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <path d="M1 10L3 8V12L1 10ZM19 10L17 8V12L19 10Z" fill="#0078D4" />
  </svg>
);

/* ==================== HELP TAB ICONS ==================== */
export const HelpIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="7.5" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="1.2" />
    <text x="10" y="14" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold" fontFamily="sans-serif">?</text>
  </svg>
);

export const FeedbackSmileIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="7.5" stroke="#F59E0B" strokeWidth="1.3" fill="#FEF3C7" />
    <circle cx="7.5" cy="8.5" r="1" fill="#B45309" />
    <circle cx="12.5" cy="8.5" r="1" fill="#B45309" />
    <path d="M6.5 12C7.5 14 12.5 14 13.5 12" stroke="#B45309" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const SmartArtIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2" y="3" width="7" height="6" rx="1" fill="#38BDF8" stroke="#0284C7" strokeWidth="1" />
    <rect x="11" y="3" width="7" height="6" rx="1" fill="#34D399" stroke="#059669" strokeWidth="1" />
    <rect x="6.5" y="12" width="7" height="6" rx="1" fill="#F472B6" stroke="#DB2777" strokeWidth="1" />
    <path d="M5.5 9V10.5H10V12M14.5 9V10.5H10" stroke="#64748B" strokeWidth="1" />
  </svg>
);

export const Models3DIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M10 2L17 6V14L10 18L3 14V6L10 2Z" stroke="#0F6CBD" strokeWidth="1.2" fill="#EBF3FC" />
    <path d="M10 2V10L17 6M10 10L3 6M10 10V18" stroke="#0F6CBD" strokeWidth="1.2" />
  </svg>
);

export const WordArtIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <text x="10" y="16" textAnchor="middle" fill="#0284C7" stroke="#0369A1" strokeWidth="0.6" fontSize="16" fontWeight="900" fontStyle="italic" fontFamily="sans-serif">A</text>
  </svg>
);

export const LinkInsertIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M9 13C7.5 13 6 11.5 6 10C6 8.5 7.5 7 9 7H11M11 7C12.5 7 14 8.5 14 10C14 11.5 12.5 13 11 13H9" stroke="#0078D4" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="7.5" y1="10" x2="12.5" y2="10" stroke="#0078D4" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const DrawWithTouchIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M10 3V10M8 8V11M12 7V11" stroke="#0F6CBD" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M8 11V15C8 16.5 9.5 17.5 11 17.5C12.5 17.5 14 16.5 14 14V9.5" stroke="#0F6CBD" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="10" cy="3" r="1.5" fill="#38BDF8" />
  </svg>
);

export const InkToShapeIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <circle cx="8" cy="8" r="4.5" stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="1.5 1.5" />
    <rect x="9" y="9" width="8" height="8" rx="1" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.2" />
  </svg>
);

export const InkToMathIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <text x="6" y="14" fill="#0F6CBD" fontSize="12" fontWeight="bold">∑</text>
    <path d="M12 8L15 11L18 8" stroke="#107C41" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const DrawingCanvasIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="3" width="14" height="11" rx="1" fill="#fff" stroke="#424242" strokeWidth="1.2" />
    <line x1="5" y1="14" x2="3" y2="18" stroke="#616161" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="15" y1="14" x2="17" y2="18" stroke="#616161" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="10" y1="14" x2="10" y2="18" stroke="#616161" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

export const ThemeColorsIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="3" width="6" height="6" fill="#3B82F6" rx="1" />
    <rect x="11" y="3" width="6" height="6" fill="#10B981" rx="1" />
    <rect x="3" y="11" width="6" height="6" fill="#F59E0B" rx="1" />
    <rect x="11" y="11" width="6" height="6" fill="#EF4444" rx="1" />
  </svg>
);

export const ThemeFontsIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <text x="6" y="15" fill="#1E293B" fontSize="14" fontWeight="bold" fontFamily="sans-serif">A</text>
    <text x="14" y="15" fill="#475569" fontSize="10" fontFamily="serif">a</text>
  </svg>
);

export const ParagraphSpacingPresetIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <line x1="3" y1="4" x2="17" y2="4" stroke="#424242" strokeWidth="1.3" />
    <line x1="3" y1="10" x2="17" y2="10" stroke="#424242" strokeWidth="1.3" />
    <line x1="3" y1="16" x2="17" y2="16" stroke="#424242" strokeWidth="1.3" />
    <path d="M15 6V8M15 6L14 7M15 6L16 7M15 8L14 7M15 8L16 7" stroke="#0078D4" strokeWidth="1" />
  </svg>
);

export const LineNumbersIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <text x="4" y="7" fill="#0078D4" fontSize="5" fontWeight="bold">1</text>
    <text x="4" y="12" fill="#0078D4" fontSize="5" fontWeight="bold">2</text>
    <text x="4" y="17" fill="#0078D4" fontSize="5" fontWeight="bold">3</text>
    <line x1="8" y1="5.5" x2="17" y2="5.5" stroke="#424242" strokeWidth="1.1" />
    <line x1="8" y1="10.5" x2="17" y2="10.5" stroke="#424242" strokeWidth="1.1" />
    <line x1="8" y1="15.5" x2="17" y2="15.5" stroke="#424242" strokeWidth="1.1" />
  </svg>
);

export const HyphenationIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <text x="4" y="13" fill="#242424" fontSize="8" fontWeight="bold">abc</text>
    <line x1="14" y1="11" x2="17" y2="11" stroke="#DC2626" strokeWidth="1.8" />
  </svg>
);

export const PositionIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <rect x="5" y="4" width="5" height="5" fill="#0078D4" rx="0.5" />
    <line x1="12" y1="5" x2="15" y2="5" stroke="#94A3B8" strokeWidth="0.8" />
    <line x1="12" y1="7" x2="15" y2="7" stroke="#94A3B8" strokeWidth="0.8" />
    <line x1="5" y1="11" x2="15" y2="11" stroke="#94A3B8" strokeWidth="0.8" />
    <line x1="5" y1="13" x2="15" y2="13" stroke="#94A3B8" strokeWidth="0.8" />
  </svg>
);

export const WrapTextIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <line x1="3" y1="4" x2="17" y2="4" stroke="#424242" strokeWidth="1" />
    <line x1="3" y1="7" x2="7" y2="7" stroke="#424242" strokeWidth="1" />
    <line x1="13" y1="7" x2="17" y2="7" stroke="#424242" strokeWidth="1" />
    <rect x="8" y="6" width="4" height="8" fill="#185ABD" rx="0.5" />
    <line x1="3" y1="10" x2="7" y2="10" stroke="#424242" strokeWidth="1" />
    <line x1="13" y1="10" x2="17" y2="10" stroke="#424242" strokeWidth="1" />
    <line x1="3" y1="13" x2="7" y2="13" stroke="#424242" strokeWidth="1" />
    <line x1="13" y1="13" x2="17" y2="13" stroke="#424242" strokeWidth="1" />
    <line x1="3" y1="16" x2="17" y2="16" stroke="#424242" strokeWidth="1" />
  </svg>
);

export const BringForwardIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="7" y="3" width="9" height="9" rx="1" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
    <rect x="4" y="8" width="9" height="9" rx="1" fill="#38BDF8" stroke="#0284C7" strokeWidth="1" />
  </svg>
);

export const SendBackwardIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="4" y="8" width="9" height="9" rx="1" fill="#38BDF8" stroke="#0284C7" strokeWidth="1" />
    <rect x="7" y="3" width="9" height="9" rx="1" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
  </svg>
);

export const SelectionPaneIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="3" width="14" height="14" rx="1" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <circle cx="7" cy="7" r="1.5" fill="#0078D4" />
    <line x1="10.5" y1="7" x2="14" y2="7" stroke="#424242" strokeWidth="1" />
    <circle cx="7" cy="13" r="1.5" fill="#0078D4" />
    <line x1="10.5" y1="13" x2="14" y2="13" stroke="#424242" strokeWidth="1" />
  </svg>
);

export const AddTextTocIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <line x1="5" y1="6" x2="12" y2="6" stroke="#424242" strokeWidth="1.2" />
    <circle cx="14" cy="13" r="3.5" fill="#107C41" />
    <path d="M14 11V15M12 13H16" stroke="#fff" strokeWidth="1.2" />
  </svg>
);

export const UpdateTableIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="3" width="14" height="14" rx="1" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <path d="M14 7A4.5 4.5 0 1 0 14 13" stroke="#0078D4" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M14 5V7.5H11.5" stroke="#0078D4" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const EndnoteIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <text x="6" y="8" fill="#185ABD" fontSize="7" fontWeight="bold">AB</text>
    <text x="13" y="7" fill="#0078D4" fontSize="5" fontWeight="bold">i</text>
    <line x1="5" y1="14" x2="15" y2="14" stroke="#CBD5E1" strokeWidth="0.8" />
    <text x="5.5" y="16.5" fill="#0078D4" fontSize="4.5" fontWeight="bold">i</text>
    <line x1="8" y1="16" x2="14" y2="16" stroke="#94A3B8" strokeWidth="0.8" />
  </svg>
);

export const InsertCitationIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <text x="10" y="12" textAnchor="middle" fill="#0078D4" fontSize="12" fontWeight="bold" fontFamily="serif">“ ”</text>
  </svg>
);

export const ManageSourcesIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M3 4C4.5 3.5 7 4 8.5 5.5C10 4 12.5 3.5 14 4V15C12.5 14.5 10 15 8.5 16.5C7 15 4.5 14.5 3 15V4Z" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <circle cx="15" cy="14" r="3" fill="#64748B" />
  </svg>
);

export const BibliographyIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="4" width="3" height="12" fill="#0078D4" rx="0.5" />
    <rect x="7" y="2" width="3" height="14" fill="#107C41" rx="0.5" />
    <rect x="11" y="5" width="3" height="11" fill="#D24726" rx="0.5" />
    <line x1="2" y1="17" x2="18" y2="17" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

export const InsertCaptionIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="3" width="14" height="9" rx="1" fill="#E2E8F0" stroke="#424242" strokeWidth="1" />
    <text x="10" y="16" textAnchor="middle" fill="#0F6CBD" fontSize="4.5" fontWeight="bold">Figure 1</text>
  </svg>
);

/* ==================== MAILINGS TAB ICONS ==================== */
export const EnvelopesIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2.5" y="4" width="15" height="12" rx="1" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <path d="M3 4.5L10 10.5L17 4.5" stroke="#0078D4" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

export const LabelsIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="3" width="6.5" height="6" rx="0.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1" />
    <rect x="10.5" y="3" width="6.5" height="6" rx="0.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1" />
    <rect x="3" y="11" width="6.5" height="6" rx="0.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1" />
    <rect x="10.5" y="11" width="6.5" height="6" rx="0.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1" />
  </svg>
);

export const StartMailMergeIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="6" y="2" width="11" height="13" rx="1" stroke="#94A3B8" strokeWidth="1" fill="#fff" />
    <rect x="3" y="5" width="11" height="13" rx="1" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <path d="M7 11L10 14L13 11" stroke="#0078D4" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SelectRecipientsIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <circle cx="7" cy="7" r="3" stroke="#0078D4" strokeWidth="1.2" fill="#E0F2FE" />
    <path d="M3 15C3 12.8 4.8 11 7 11C9.2 11 11 12.8 11 15" stroke="#0078D4" strokeWidth="1.2" />
    <circle cx="13.5" cy="8" r="2.2" stroke="#64748B" strokeWidth="1" fill="#F1F5F9" />
    <path d="M11 15C11 13.5 12.2 12.5 13.5 12.5C14.8 12.5 16 13.5 16 15" stroke="#64748B" strokeWidth="1" />
  </svg>
);

export const HighlightMergeFieldsIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="5" width="14" height="10" rx="1" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
    <text x="10" y="12" textAnchor="middle" fill="#854D0E" fontSize="6" fontWeight="bold">« »</text>
  </svg>
);

export const AddressBlockIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2.5" y="4" width="15" height="12" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <circle cx="6" cy="8" r="1.5" fill="#0078D4" />
    <line x1="9" y1="8" x2="15" y2="8" stroke="#424242" strokeWidth="1" />
    <line x1="5" y1="12" x2="15" y2="12" stroke="#94A3B8" strokeWidth="0.8" />
  </svg>
);

export const GreetingLineIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <text x="4" y="9" fill="#0F6CBD" fontSize="6" fontWeight="bold">Dear...</text>
    <line x1="4" y1="13" x2="16" y2="13" stroke="#94A3B8" strokeWidth="1" />
  </svg>
);

export const InsertMergeFieldIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="4" width="14" height="12" rx="1" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <text x="10" y="12.5" textAnchor="middle" fill="#0F6CBD" fontSize="7" fontWeight="bold">« F »</text>
  </svg>
);

export const PreviewResultsIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="3" width="14" height="14" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <circle cx="9" cy="9" r="3.5" stroke="#0078D4" strokeWidth="1.2" />
    <line x1="12" y1="12" x2="15" y2="15" stroke="#0078D4" strokeWidth="1.3" strokeLinecap="round" />
    <text x="9" y="10.5" textAnchor="middle" fill="#0078D4" fontSize="4.5" fontWeight="bold">« »</text>
  </svg>
);

export const FinishMergeIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <circle cx="14" cy="14" r="3.5" fill="#107C41" />
    <path d="M12.5 14L13.5 15L15.5 13" stroke="#fff" strokeWidth="0.8" />
  </svg>
);

/* ==================== REVIEW TAB ICONS ==================== */
export const CheckAccessibilityIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="7.5" stroke="#0F6CBD" strokeWidth="1.2" />
    <circle cx="10" cy="6" r="1.2" fill="#0F6CBD" />
    <path d="M6.5 9H13.5M10 9V14M8.5 14L10 12L11.5 14" stroke="#0F6CBD" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const TranslateIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2.5" y="3.5" width="8" height="8" rx="1" fill="#3B82F6" />
    <text x="6.5" y="9.5" textAnchor="middle" fill="#fff" fontSize="6" fontWeight="bold">A</text>
    <rect x="9.5" y="8.5" width="8" height="8" rx="1" fill="#10B981" />
    <text x="13.5" y="14.5" textAnchor="middle" fill="#fff" fontSize="5" fontWeight="bold">文</text>
  </svg>
);

export const LanguageIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="7.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <ellipse cx="10" cy="10" rx="3.5" ry="7.5" stroke="#424242" strokeWidth="1" />
    <line x1="2.5" y1="10" x2="17.5" y2="10" stroke="#424242" strokeWidth="1" />
  </svg>
);

export const NewCommentIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M3 4C3 3 4 2 5 2H15C16 2 17 3 17 4V12C17 13 16 14 15 14H7L3 17V4Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.1" />
    <path d="M10 5V11M7 8H13" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const DeleteCommentIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M3 4C3 3 4 2 5 2H15C16 2 17 3 17 4V12C17 13 16 14 15 14H7L3 17V4Z" fill="#FCA5A5" stroke="#DC2626" strokeWidth="1.1" />
    <path d="M8 6L12 10M12 6L8 10" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const AcceptChangesIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="7.5" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.2" />
    <path d="M6.5 10L9 12.5L13.5 7.5" stroke="#16A34A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const RejectChangesIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="7.5" fill="#FEE2E2" stroke="#DC2626" strokeWidth="1.2" />
    <path d="M7 7L13 13M13 7L7 13" stroke="#DC2626" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const RestrictEditingIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <rect x="7" y="9" width="6" height="5" rx="1" fill="#F59E0B" />
    <path d="M8 9V7C8 5.9 8.9 5 10 5C11.1 5 12 5.9 12 7V9" stroke="#F59E0B" strokeWidth="1.2" />
  </svg>
);

/* ==================== VIEW TAB ICONS ==================== */
export const ReadModeIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M3 4C4.5 3.5 7 4 8.5 5.5C10 4 12.5 3.5 14 4V15C12.5 14.5 10 15 8.5 16.5C7 15 4.5 14.5 3 15V4Z" stroke="#0F6CBD" strokeWidth="1.2" fill="#EBF3FC" />
    <path d="M8.5 5.5V16.5" stroke="#0F6CBD" strokeWidth="1.2" />
  </svg>
);

export const PrintLayoutIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="4" y="2.5" width="12" height="15" rx="1" fill="#fff" stroke="#0078D4" strokeWidth="1.3" />
    <line x1="6" y1="5.5" x2="14" y2="5.5" stroke="#94A3B8" strokeWidth="0.8" />
    <line x1="6" y1="8" x2="14" y2="8" stroke="#94A3B8" strokeWidth="0.8" />
    <line x1="6" y1="10.5" x2="11" y2="10.5" stroke="#94A3B8" strokeWidth="0.8" />
  </svg>
);

export const WebLayoutIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2" y="3" width="16" height="12" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <line x1="2" y1="6" x2="18" y2="6" stroke="#424242" strokeWidth="1" />
    <line x1="6" y1="15" x2="14" y2="15" stroke="#424242" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="10" y1="15" x2="10" y2="17" stroke="#424242" strokeWidth="1.2" />
  </svg>
);

export const MultiplePagesIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2.5" y="3" width="6.5" height="14" rx="0.8" stroke="#424242" strokeWidth="1.1" fill="#fff" />
    <rect x="11" y="3" width="6.5" height="14" rx="0.8" stroke="#424242" strokeWidth="1.1" fill="#fff" />
  </svg>
);

export const NewWindowIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="6" y="2" width="11" height="10" rx="1" stroke="#94A3B8" strokeWidth="1" fill="#fff" />
    <rect x="3" y="6" width="11" height="10" rx="1" stroke="#0F6CBD" strokeWidth="1.2" fill="#fff" />
  </svg>
);

export const SplitWindowIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="3" width="14" height="14" rx="1" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <line x1="2" y1="10" x2="18" y2="10" stroke="#0078D4" strokeWidth="1.5" />
  </svg>
);

export const MacrosIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="3" y="2" width="14" height="16" rx="1.5" stroke="#424242" strokeWidth="1.2" fill="#fff" />
    <path d="M8 7L13 10L8 13V7Z" fill="#F59E0B" />
  </svg>
);

/* ==================== HELP TAB ICONS ==================== */
export const ContactSupportIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M4 10C4 6.7 6.7 4 10 4C13.3 4 16 6.7 16 10V14C16 15.1 15.1 16 14 16H13V11H15V10C15 7.2 12.8 5 10 5C7.2 5 5 7.2 5 10V11H7V16H6C4.9 16 4 15.1 4 14V10Z" fill="#0F6CBD" />
  </svg>
);

export const TrainingIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M10 3L2 7L10 11L18 7L10 3Z" fill="#0078D4" />
    <path d="M5 8.5V13.5C5 15.5 10 17 10 17C10 17 15 15.5 15 13.5V8.5" stroke="#0078D4" strokeWidth="1.2" />
    <line x1="18" y1="7" x2="18" y2="14" stroke="#D97706" strokeWidth="1.2" />
  </svg>
);

export const WhatsNewIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M4 8H7L12 4V16L7 12H4C3.5 12 3 11.5 3 11V9C3 8.5 3.5 8 4 8Z" fill="#F59E0B" stroke="#D97706" strokeWidth="1" />
    <path d="M14 7C15.5 8 15.5 12 14 13" stroke="#D97706" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

/* ==================== DEVELOPER TAB ICONS ==================== */
export const VisualBasicIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <rect x="2" y="3" width="16" height="14" rx="2" fill="#5B21B6" />
    <text x="6" y="13" fill="#ffffff" fontSize="8" fontWeight="bold" fontFamily="sans-serif">V</text>
    <text x="11.5" y="13" fill="#ffffff" fontSize="8" fontWeight="bold" fontFamily="sans-serif">B</text>
  </svg>
);

export const RecordMacroIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="7" stroke="#DC2626" strokeWidth="1.5" fill="#fff" />
    <circle cx="10" cy="10" r="4" fill="#DC2626" />
  </svg>
);

export const MacroSecurityIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M10 2L3 5V10C3 14.5 6 17.5 10 18.5C14 17.5 17 14.5 17 10V5L10 2Z" fill="#FBBF24" stroke="#D97706" strokeWidth="1.2" />
    <rect x="8" y="9" width="4" height="4" rx="1" fill="#fff" />
    <path d="M8.5 9V7.5C8.5 6.7 9.2 6 10 6C10.8 6 11.5 6.7 11.5 7.5V9" stroke="#fff" strokeWidth="1.1" />
  </svg>
);

export const RichTextControlIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
    <rect x="1.5" y="1.5" width="15" height="15" rx="2" stroke="#2563EB" strokeWidth="1" strokeDasharray="2 2" fill="rgba(37,99,235,0.06)" />
    <text x="5" y="12" fill="#2563EB" fontSize="10" fontWeight="bold" fontFamily="serif">A</text>
    <text x="11" y="13" fill="#2563EB" fontSize="7" fontWeight="bold" fontFamily="sans-serif">a</text>
  </svg>
);

export const PlainTextControlIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
    <rect x="1.5" y="1.5" width="15" height="15" rx="2" stroke="#64748B" strokeWidth="1" strokeDasharray="2 2" fill="rgba(100,116,139,0.06)" />
    <text x="5" y="12" fill="#334155" fontSize="10" fontWeight="bold" fontFamily="sans-serif">A</text>
    <text x="11" y="13" fill="#64748B" fontSize="7" fontFamily="sans-serif">b</text>
  </svg>
);

export const PictureControlIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
    <rect x="1.5" y="1.5" width="15" height="15" rx="2" stroke="#0F6CBD" strokeWidth="1" strokeDasharray="2 2" fill="#F8FAFC" />
    <circle cx="6" cy="6" r="1.5" fill="#F59E0B" />
    <path d="M3 14L7 9L11 13L13 11L15 14H3Z" fill="#10B981" />
  </svg>
);

export const CheckBoxControlIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
    <rect x="2.5" y="2.5" width="13" height="13" rx="2.5" stroke="#0F6CBD" strokeWidth="1.4" fill="#EFF6FF" />
    <path d="M5.5 9L7.8 11.5L12.5 6.5" stroke="#0F6CBD" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ComboBoxControlIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
    <rect x="2" y="4" width="14" height="10" rx="1.5" stroke="#475569" strokeWidth="1.2" fill="#fff" />
    <line x1="12" y1="4" x2="12" y2="14" stroke="#CBD5E1" strokeWidth="1" />
    <path d="M13.5 8L14.5 10L15.5 8" stroke="#475569" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="4" y1="9" x2="9" y2="9" stroke="#64748B" strokeWidth="1.2" />
  </svg>
);

export const DatePickerControlIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
    <rect x="2" y="3.5" width="14" height="12" rx="1.5" stroke="#334155" strokeWidth="1.2" fill="#fff" />
    <rect x="2" y="3.5" width="14" height="4" fill="#0F6CBD" />
    <line x1="5.5" y1="2" x2="5.5" y2="4.5" stroke="#0F6CBD" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="12.5" y1="2" x2="12.5" y2="4.5" stroke="#0F6CBD" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="9" cy="11.5" r="1.5" fill="#EF4444" />
  </svg>
);

export const DesignModeIcon: React.FC<{ size?: number; active?: boolean }> = ({ size = 20, active = false }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <path d="M3 17L17 3" stroke={active ? "#0F6CBD" : "#475569"} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M3 17H12L17 12V3" fill={active ? "rgba(15,108,189,0.18)" : "none"} stroke={active ? "#0F6CBD" : "#64748B"} strokeWidth="1.2" />
    <line x1="7" y1="17" x2="7" y2="14" stroke="#94A3B8" strokeWidth="1" />
    <line x1="11" y1="17" x2="11" y2="12" stroke="#94A3B8" strokeWidth="1" />
  </svg>
);

export const PropertiesIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="7.5" stroke="#0F6CBD" strokeWidth="1.4" fill="#fff" />
    <circle cx="10" cy="6.5" r="1.2" fill="#0F6CBD" />
    <line x1="10" y1="9.5" x2="10" y2="14" stroke="#0F6CBD" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);


