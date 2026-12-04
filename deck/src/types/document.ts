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
  pageBorder?: 'none' | 'box' | 'shadow';
  pageBorderColor?: string;
  theme?: string;
}

export interface WordHeaderFooter {
  enabled: boolean;
  text?: string;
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
  comments?: Array<{
    id: string;
    author: string;
    text: string;
    createdAt: number;
  }>;
}

export interface WordDocument {
  meta: DocumentMeta;
  content: WordDocumentContent;
}

// --- PowerPoint Presentation Model ---
export type SlideLayoutType = 
  | 'title' 
  | 'title-content' 
  | 'section-header'
  | 'two-content' 
  | 'comparison' 
  | 'title-only'
  | 'blank' 
  | 'content-caption'
  | 'picture-caption'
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
  boxShadow?: string;
  
  // Text specific
  text?: string;
  /** Imported DrawingML runs, retained per paragraph for faithful rendering/export. */
  textRuns?: Array<Array<{ text: string; bold?: boolean; italic?: boolean; color?: string; fontFamily?: string; fontSize?: number; break?: boolean }>>;
  bulletStyle?: string;
  bulletNumbering?: string;
  paragraphBullets?: Array<{ char?: string; numbering?: string; color?: string; fontFamily?: string }>;
  /** Per-paragraph DrawingML alignment and hanging-indent values, in canvas pixels. */
  paragraphStyles?: Array<{ align?: 'left' | 'center' | 'right' | 'justify'; marginLeft?: number; indent?: number }>;
  placeholder?: string;
  suppressPlaceholderPrompt?: boolean;
  fontSize?: number;
  fontFamily?: string;
  fontColor?: string;
  color?: string;
  fontWeight?: string;
  fontStyle?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  // PowerPoint text-body behaviour carried over from the source file.
  // textFitScale: normAutofit fontScale (0.1..1) — PowerPoint draws the saved scale as-is.
  textFitScale?: number;
  // textLineReduction: normAutofit lnSpcReduction (0..0.2) applied to the line pitch.
  textLineReduction?: number;
  // textWrap: false when the source bodyPr says wrap="none" (the text must not wrap).
  textWrap?: boolean;
  // textPadding: CSS padding shorthand derived from the source bodyPr insets.
  textPadding?: string;
  // textLineSpacing: the paragraph's own line pitch in canvas pixels (lnSpc).
  textLineSpacing?: number;
  // textShapeAutoFit: the source shape resizes itself to its text (spAutoFit),
  // so the text must never be clipped by the stored box height.
  textShapeAutoFit?: boolean;
  
  // Shape specific
  shapeType?: ShapeType;
  
  // Image specific
  src?: string;
  crop?: { left: number; top: number; right: number; bottom: number };
  flipH?: boolean;
  flipV?: boolean;
  
  // Icon specific
  iconId?: string;
  iconColor?: string;
  
  // Table specific
  tableData?: string[][]; // 2D array of cell texts
  tableCellStyles?: Array<Array<{ fill?: string; color?: string; bold?: boolean; fontSize?: number; align?: 'left' | 'center' | 'right' | 'justify' }>>;
  tableColumnWidths?: number[];
  tableRowHeights?: number[];
  
  // Animation
  animation?: 'none' | 'fade-in' | 'fly-in' | 'zoom-in' | 'bounce';
}

export interface Slide {
  id: string;
  layout: SlideLayoutType;
  background: {
    type: 'color' | 'gradient';
    value: string;
    imageSrc?: string;
  };
  objects: SlideObject[];
  notes: string;
  transition?: 'none' | 'fade' | 'slide-left' | 'push-up' | 'zoom' | 'flip';
  inkStrokes?: any[];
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
