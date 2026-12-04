export type AppMode = 'launcher' | 'word' | 'powerpoint';

export type OfficeTheme = 'light' | 'dark' | 'system';

export type SaveStatus = 'saved' | 'saving' | 'unsaved';

export interface ActiveFormatting {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  underlineStyle?: string;
  strikeThrough: boolean;
  subscript: boolean;
  superscript: boolean;
  align: 'left' | 'center' | 'right' | 'justify';
  bullet: boolean;
  bulletStyle?: string;
  numbering: boolean;
  numberingStyle?: string;
  fontName: string;
  fontSize: string;
  fontColor: string;
  highlightColor: string;
  styleId: string;
  lineSpacing: string;
}

// --- Shared Document Metadata ---
export interface DocumentMeta {
  id: string;
  title: string;
  type: 'word' | 'powerpoint';
  createdAt: number;
  updatedAt: number;
  thumbnail?: string;
  previewText?: string;
  wordCount?: number;
  slideCount?: number;
  pageSize?: 'Letter' | 'A4' | 'Legal';
  isDraft?: boolean;
  draftStatus?: 'draft' | 'exported';
  lastAutosavedAt?: number;
  exportedAt?: number;
}

export interface DraftRevision {
  id: string;
  docId: string;
  title: string;
  type: 'word' | 'powerpoint';
  timestamp: number;
  slideCount?: number;
  wordCount?: number;
  summary: string;
  docSnapshot: AnyOfficeDoc;
  isAutosave: boolean;
  exported?: boolean;
}

// --- Word Document Model ---
export interface WordPageSettings {
  size: 'Letter' | 'A4' | 'Legal';
  orientation: 'portrait' | 'landscape';
  margins: {
    top: number; // in inches
    bottom: number;
    left: number;
    right: number;
  };
  columns?: 1 | 2 | 3;
  columnGap?: number;
  columnRule?: boolean;
  lineNumbers?: boolean;
}

export interface WordShape {
  id: string;
  shapeId: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  rotation?: number;
  text?: string;
  textColor?: string;
  fontSize?: number;
}

export interface WordIconItemDoc {
  id: string;
  iconId: string;
  name: string;
  x: number;
  y: number;
  size: number;
  color: string;
}

export interface InkStroke {
  id: string;
  color: string;
  width: number;
  isHighlighter?: boolean;
  points: Array<{ x: number; y: number }>;
}

export interface WordPageDecoration {
  watermark?: string;
  pageColor?: string;
  pageBorder?: 'none' | 'box' | 'double' | 'shadow';
  pageBorderColor?: string;
  theme?: string;
}

export interface WordCommentReply {
  id: string;
  author: string;
  authorInitials: string;
  text: string;
  createdAt: number;
}

export interface WordComment {
  id: string;
  author: string;
  authorInitials: string;
  authorColor: string; // hex color for avatar
  text: string;
  anchorText?: string; // the text being commented on
  anchorId?: string;   // data-comment-id in the editor DOM
  createdAt: number;
  updatedAt?: number;
  resolved: boolean;
  replies: WordCommentReply[];
}


export interface WordHeaderFooter {
  enabled: boolean;
  text?: string;
  html?: string;
  firstPageHtml?: string;
  evenPageHtml?: string;
  showPageNumber?: boolean;
  align?: 'left' | 'center' | 'right' | 'split';
}


export interface WordDocumentContent {
  html: string; // rich document content with structured markup
  rawText?: string;
  settings: WordPageSettings;
  header?: WordHeaderFooter;
  footer?: WordHeaderFooter;
  shapes?: WordShape[];
  icons?: WordIconItemDoc[];
  inkStrokes?: InkStroke[];
  decoration?: WordPageDecoration;
  comments?: WordComment[];
}

export interface WordDocument {
  meta: DocumentMeta;
  content: WordDocumentContent;
}

// --- PowerPoint Presentation Model ---
export type SlideLayoutType = 
  | 'title' 
  | 'title-content' 
  | 'two-content' 
  | 'comparison' 
  | 'blank' 
  | 'quote';

export type ShapeType = 
  | 'rectangle' 
  | 'rounded-rectangle' 
  | 'circle' 
  | 'triangle' 
  | 'star' 
  | 'right-arrow' 
  | 'speech-bubble'
  | 'diamond';

export type ObjectType = 'textbox' | 'shape' | 'image' | 'table' | 'line';

export interface SlideObject {
  id: string;
  type: ObjectType;
  x: number; // canvas logical pixels (standard 960x540 base)
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees 0-360
  zIndex: number;
  
  // Style properties
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  
  // Text specific
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  fontColor?: string;
  fontWeight?: string;
  fontStyle?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  
  // Shape specific
  shapeType?: ShapeType;
  
  // Image specific
  src?: string;
  
  // Icon specific
  iconId?: string;
  iconColor?: string;
  
  // Table specific
  tableData?: string[][]; // 2D array of cell texts
  
  // Animation
  animation?: 'none' | 'fade-in' | 'fly-in' | 'zoom-in' | 'bounce';
}

export interface Slide {
  id: string;
  layout: SlideLayoutType;
  background: {
    type: 'color' | 'gradient';
    value: string;
  };
  objects: SlideObject[];
  notes: string;
  transition?: 'none' | 'fade' | 'slide-left' | 'push-up' | 'zoom' | 'flip';
}

export interface PresentationTheme {
  id: string;
  name: string;
  fontHeading: string;
  fontBody: string;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
  colorBackground: string;
  colorSurface: string;
  colorText: string;
}

export interface PresentationContent {
  aspectRatio: '16:9' | '4:3';
  theme: PresentationTheme;
  slides: Slide[];
}

export interface PresentationDocument {
  meta: DocumentMeta;
  content: PresentationContent;
}

// Union Document
export type AnyOfficeDoc = WordDocument | PresentationDocument;
