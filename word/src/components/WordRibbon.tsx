import React, { useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { WordPageSettings, ActiveFormatting, WordHeaderFooter } from '../types/document';
import { OfficeDropdown, DropdownItem, DropdownHeader, DropdownDivider } from './common/OfficeDropdown';
import { VisualFontPicker } from './common/VisualFontPicker';
import { FONT_SIZES_CATALOG } from './common/FontCatalog';
import { OfficeToastContainer, ToastMessage } from './common/OfficeToast';
import { ThesaurusModal, AccessibilityModal, TranslateModal, WhatsNewModal, InsertHyperlinkModal, InsertImageUrlModal, GoToModal, WritingInsightsModal, AutoCorrectModal } from './common/OfficeReviewModals';
import { WordReadAloudBar } from './WordReadAloudBar';
import {
  BulletMenuContent,
  NumberingMenuContent,
  UnderlineMenuContent,
  OfficeColorPaletteContent,
  HighlightMenuContent,
  LineSpacingMenuContent,
  TableGridPickerContent,
  SymbolsMenuContent,
  TextBoxMenuContent,
  CitationMenuContent,
  BibliographyMenuContent,
  PicturesMenuContent,
  TableOfContentsMenuContent,
  SelectMenuContent,
  FindMenuContent,
  PasteMenuContent,
  PositionMenuContent,
  WrapTextMenuContent,
  FinishMergeMenuContent,
  TrackChangesMenuContent,
  MacrosMenuContent
} from './common/OfficeMenuPalettes';
import {
  UndoIcon,
  RedoIcon,
  PasteIcon,
  CutIcon,
  CopyIcon,
  FormatPainterIcon,
  DialogLauncherIcon,
  FontGrowIcon,
  FontShrinkIcon,
  ChangeCaseIcon,
  ClearFormattingIcon,
  UnderlineChevronIcon,
  StrikethroughIcon,
  SubscriptIcon,
  SuperscriptIcon,
  TextEffectsIcon,
  HighlightColorIcon,
  FontColorIcon,
  BulletsIcon,
  NumberingIcon,
  MultilevelListIcon,
  DecreaseIndentIcon,
  IncreaseIndentIcon,
  AlignLeftIcon,
  AlignCenterIcon,
  AlignRightIcon,
  AlignJustifyIcon,
  LineSpacingIcon,
  ShadingBucketIcon,
  BordersGridIcon,
  SortAZIcon,
  PilcrowIcon,
  DownChevron,
  FindSearchIcon,
  ReplaceDocIcon,
  SelectPointerIcon,
  FluentDictateIcon,
  FluentAddInsIcon,
  FluentEditorIcon,
  StylesGalleryControls
} from './WordIcons';

import {
  CoverPageIcon,
  BlankPageIcon,
  PageBreakIcon,
  TableInsertIcon,
  PicturesIcon,
  ShapesIcon,
  IconsSymbolIcon,
  ChartIcon,
  SmartArtIcon,
  Models3DIcon,
  HeaderFooterIcon,
  PageNumberIcon,
  TextBoxIcon,
  WordArtIcon,
  EquationIcon,
  SymbolIcon,
  LinkInsertIcon,
  PenIcon,
  HighlighterPenIcon,
  EraserToolIcon,
  DrawWithTouchIcon,
  InkToShapeIcon,
  InkToMathIcon,
  DrawingCanvasIcon,
  ThemesPaletteIcon,
  ThemeColorsIcon,
  ThemeFontsIcon,
  ParagraphSpacingPresetIcon,
  WatermarkIcon,
  PageColorIcon,
  PageBordersIcon,
  MarginsIcon,
  OrientationIcon,
  PaperSizeIcon,
  ColumnsIcon,
  BreaksIcon,
  LineNumbersIcon,
  HyphenationIcon,
  PositionIcon,
  WrapTextIcon,
  BringForwardIcon,
  SendBackwardIcon,
  SelectionPaneIcon,
  TocIcon,
  AddTextTocIcon,
  UpdateTableIcon,
  FootnoteIcon,
  EndnoteIcon,
  InsertCitationIcon,
  ManageSourcesIcon,
  BibliographyIcon,
  InsertCaptionIcon,
  EnvelopesIcon,
  LabelsIcon,
  StartMailMergeIcon,
  SelectRecipientsIcon,
  HighlightMergeFieldsIcon,
  AddressBlockIcon,
  GreetingLineIcon,
  InsertMergeFieldIcon,
  PreviewResultsIcon,
  FinishMergeIcon,
  SpellingGrammarIcon,
  ThesaurusIcon,
  WordCountIcon,
  ReadAloudIcon,
  TrackChangesIcon,
  CheckAccessibilityIcon,
  TranslateIcon,
  LanguageIcon,
  NewCommentIcon,
  DeleteCommentIcon,
  AcceptChangesIcon,
  RejectChangesIcon,
  RestrictEditingIcon,
  ReadModeIcon,
  PrintLayoutIcon,
  WebLayoutIcon,
  FocusModeIcon,
  ImmersiveReaderIcon,
  ZoomIcon,
  OnePageIcon,
  MultiplePagesIcon,
  PageWidthIcon,
  NewWindowIcon,
  SplitWindowIcon,
  MacrosIcon,
  HelpIcon,
  FeedbackSmileIcon,
  ContactSupportIcon,
  TrainingIcon,
  WhatsNewIcon,
  VisualBasicIcon,
  RecordMacroIcon,
  MacroSecurityIcon,
  RichTextControlIcon,
  PlainTextControlIcon,
  PictureControlIcon,
  CheckBoxControlIcon,
  ComboBoxControlIcon,
  DatePickerControlIcon,
  DesignModeIcon,
  PropertiesIcon
} from './WordTabIcons';

import { OfficeShapesGallery, ShapeDefinition } from './common/OfficeShapesGallery';

export type WordRibbonTab = 'home' | 'insert' | 'draw' | 'design' | 'layout' | 'references' | 'mailings' | 'review' | 'view' | 'developer' | 'help';

interface WordRibbonProps {
  onOpenFileMenu: () => void;
  pageSettings: WordPageSettings;
  onUpdateSettings: (settings: Partial<WordPageSettings>) => void;
  onFormat: (command: string, value?: string) => void;
  onInsertTable: (rows: number, cols: number) => void;
  onInsertImage: () => void;
  onInsertLink: () => void;
  onInsertPageBreak: () => void;
  onInsertHorizontalRule: () => void;
  onOpenFindReplace: () => void;
  showRuler: boolean;
  onToggleRuler: () => void;
  showNavPane: boolean;
  onToggleNavPane: () => void;
  onGenerateTableOfContents: () => void;
  // Real Objects & Inking & Design props
  onAddShape?: (shapeDef: ShapeDefinition) => void;
  onOpenIconsDialog?: () => void;
  activeDrawTool?: 'select' | 'pen' | 'highlighter' | 'eraser';
  penColor?: string;
  penWidth?: number;
  onSelectDrawTool?: (tool: 'select' | 'pen' | 'highlighter' | 'eraser', color?: string, width?: number) => void;
  onClearInking?: () => void;
  onApplyTheme?: (themeId: string) => void;
  onSetWatermark?: (text: string | undefined) => void;
  onSetPageColor?: (color: string) => void;
  onSetPageBorder?: (border: 'none' | 'box' | 'shadow', color?: string) => void;
  activeFormatting?: ActiveFormatting;
  zoom?: number;
  onZoomChange?: (zoom: number) => void;
  header?: WordHeaderFooter;
  footer?: WordHeaderFooter;
  onUpdateHeader?: (header: WordHeaderFooter) => void;
  onUpdateFooter?: (footer: WordHeaderFooter) => void;
  onInsertBlankPage?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  viewMode?: 'print' | 'web' | 'read';
  onViewModeChange?: (viewMode: 'print' | 'web' | 'read') => void;
  onPaste?: (mode?: 'source' | 'merge' | 'text') => void;
  onToggleComments?: () => void;
  showComments?: boolean;
  onAddComment?: (text: string, anchorText?: string, anchorId?: string) => void;
}

export const WordRibbon: React.FC<WordRibbonProps> = ({
  onOpenFileMenu,
  pageSettings,
  onUpdateSettings,
  onFormat,
  onPaste,
  onInsertTable,
  onInsertImage,
  onInsertLink,
  onInsertBlankPage,
  onInsertPageBreak,
  onInsertHorizontalRule,
  onOpenFindReplace,
  showRuler,
  onToggleRuler,
  showNavPane,
  onToggleNavPane,
  onGenerateTableOfContents,
  onAddShape,
  onOpenIconsDialog,
  activeDrawTool = 'select',
  penColor = '#1e1e1e',
  penWidth = 2,
  onSelectDrawTool,
  onClearInking,
  onApplyTheme,
  onSetWatermark,
  onSetPageColor,
  onSetPageBorder,
  activeFormatting,
  zoom = 100,
  onZoomChange,
  header,
  footer,
  onUpdateHeader,
  onUpdateFooter,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  viewMode = 'print',
  onViewModeChange,
  onToggleComments,
  showComments = false,
  onAddComment
}) => {
  const [activeTab, setActiveTab] = useState<WordRibbonTab>('home');
  const [showTablePicker, setShowTablePicker] = useState(false);
  const [tableGridHover, setTableGridHover] = useState({ r: 0, c: 0 });
  const [selectedFont, setSelectedFont] = useState('Aptos (Body)');
  const [selectedSize, setSelectedSize] = useState('12');
  const [highlightColor, setHighlightColor] = useState('#ffff00');
  const [fontColor, setFontColor] = useState('#ff0000');
  const [isRibbonCollapsed, setIsRibbonCollapsed] = useState(false);

  // Advanced tab states
  const [activePen, setActivePen] = useState<'select' | 'black' | 'red' | 'blue' | 'green' | 'highlighter' | 'eraser'>('select');
  const [activeTheme, setActiveTheme] = useState('office');
  const [showWordCountModal, setShowWordCountModal] = useState(false);
  const [wordCountStats, setWordCountStats] = useState({ words: 0, charsNoSpaces: 0, charsWithSpaces: 0, paras: 0 });
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showAddInsModal, setShowAddInsModal] = useState(false);
  const [mailingsPreviewActive, setMailingsPreviewActive] = useState(false);
  const [mailingsRecord, setMailingsRecord] = useState(1);
  const [showGridlines, setShowGridlines] = useState(false);

  // Fluent Toasts & Review Modals
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const addToast = (title: string, message?: string, type: 'info' | 'success' | 'warning' | 'office' = 'office') => {
    setToasts(prev => [...prev.slice(-4), { id: 'toast_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4), title, message, type }]);
  };
  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const [showThesaurusModal, setShowThesaurusModal] = useState(false);
  const [showAccessibilityModal, setShowAccessibilityModal] = useState(false);
  const [showTranslateModal, setShowTranslateModal] = useState(false);
  const [showWhatsNewModal, setShowWhatsNewModal] = useState(false);
  const [showHyperlinkModal, setShowHyperlinkModal] = useState(false);
  const [showImageUrlModal, setShowImageUrlModal] = useState(false);
  const [showGoToModal, setShowGoToModal] = useState(false);
  const [showWritingInsightsModal, setShowWritingInsightsModal] = useState(false);
  const [showAutoCorrectModal, setShowAutoCorrectModal] = useState(false);
  const [showReadAloudBar, setShowReadAloudBar] = useState(false);
  const [readAloudText, setReadAloudText] = useState('');
  const [isRestricted, setIsRestricted] = useState(false);
  const [isDesignMode, setIsDesignMode] = useState(false);
  const [showVbaModal, setShowVbaModal] = useState(false);
  const [showControlPropertiesModal, setShowControlPropertiesModal] = useState(false);


  const fontFamilies = [
    { label: 'Aptos (Body)', value: 'Aptos, Calibri, -apple-system, sans-serif' },
    { label: 'Calibri', value: 'Calibri, sans-serif' },
    { label: 'Arial', value: 'Arial, sans-serif' },
    { label: 'Times New Roman', value: 'Times New Roman, serif' },
    { label: 'Segoe UI', value: 'Segoe UI, sans-serif' },
    { label: 'Georgia', value: 'Georgia, serif' },
    { label: 'Consolas', value: 'Consolas, monospace' }
  ];

  const fontSizes = ['8', '9', '10', '11', '12', '14', '16', '18', '20', '24', '28', '36', '48', '72'];

  const handleFontChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedFont(e.target.options[e.target.selectedIndex].text);
    onFormat('fontName', e.target.value);
  };

  const handleSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const size = e.target.value;
    setSelectedSize(size);
    onFormat('fontSizePt', size);
  };

  const handleFontGrow = () => {
    const current = parseInt(selectedSize, 10) || 12;
    const next = fontSizes.find(s => parseInt(s, 10) > current) || '72';
    setSelectedSize(next);
    onFormat('fontSizePt', next);
  };

  const handleFontShrink = () => {
    const current = parseInt(selectedSize, 10) || 12;
    const prev = [...fontSizes].reverse().find(s => parseInt(s, 10) < current) || '8';
    setSelectedSize(prev);
    onFormat('fontSizePt', prev);
  };

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);

  const toggleDropdown = (menuKey: string, e: React.MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    if (openMenu === menuKey) {
      setOpenMenu(null);
      setAnchorRect(null);
    } else {
      setOpenMenu(menuKey);
      setAnchorRect(e.currentTarget.getBoundingClientRect());
    }
  };

  const keepSelection = (e: React.MouseEvent) => {
    if (!(e.target as HTMLElement).closest('select,input,label')) e.preventDefault();
  };

  const handleHighlightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setHighlightColor(e.target.value);
    onFormat('hiliteColor', e.target.value);
  };

  const handleFontColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFontColor(e.target.value);
    onFormat('foreColor', e.target.value);
  };

  const handleOpenWordCount = () => {
    const bodies = Array.from(document.querySelectorAll('.word-editor-body'));
    const text = bodies.map(b => b.textContent || '').join(' ');
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const charsWithSpaces = text.length;
    const paras = document.querySelectorAll('.word-editor-body p, .word-editor-body h1, .word-editor-body h2, .word-editor-body li').length || 1;
    setWordCountStats({ words, charsNoSpaces, charsWithSpaces, paras });
    setShowWordCountModal(true);
  };

  const handleReadAloud = () => {
    if (showReadAloudBar) {
      setShowReadAloudBar(false);
      return;
    }
    const selection = window.getSelection()?.toString();
    const bodies = Array.from(document.querySelectorAll('.word-editor-body'));
    const fullText = bodies.map(b => b.textContent || '').join(' ');
    const text = selection && selection.trim().length > 0 ? selection : fullText;
    if (!text.trim()) {
      addToast('Read Aloud', 'No document text found to read.', 'office');
      return;
    }
    setReadAloudText(text);
    setShowReadAloudBar(true);
  };

  const handleInsertShape = (type: string) => {
    let html = '';
    if (type === 'rect') {
      html = '<div style="display:inline-block; width:130px; height:70px; background:#e0f2fe; border:2px solid #0284c7; border-radius:4px; margin:8px 0; text-align:center; line-height:66px; color:#0369a1; font-weight:600;">Rectangle</div>&nbsp;';
    } else if (type === 'rounded') {
      html = '<div style="display:inline-block; width:130px; height:70px; background:#eff6ff; border:2px solid #3b82f6; border-radius:12px; margin:8px 0; text-align:center; line-height:66px; color:#1d4ed8; font-weight:600;">Rounded</div>&nbsp;';
    } else if (type === 'circle') {
      html = '<div style="display:inline-block; width:80px; height:80px; background:#fef3c7; border:2px solid #d97706; border-radius:50%; margin:8px 0; text-align:center; line-height:76px; color:#b45309; font-weight:600;">Oval</div>&nbsp;';
    } else if (type === 'star') {
      html = '<div style="display:inline-block; padding:8px 14px; background:#fef08a; border:2px solid #ca8a04; border-radius:6px; margin:8px 0; color:#854d0e; font-weight:bold;">★ Star Shape</div>&nbsp;';
    } else if (type === 'callout') {
      html = '<div style="display:inline-block; max-width:280px; padding:10px 14px; background:#f0fdf4; border:1px solid #86efac; border-left:4px solid #16a34a; border-radius:4px; margin:8px 0; color:#14532d; font-size:12px;"><strong>Note:</strong> Callout description note here.</div>&nbsp;';
    } else if (type === 'arrow') {
      html = '<div style="display:inline-block; padding:6px 14px; background:#0284c7; color:#fff; border-radius:3px; margin:8px 0; font-weight:bold;">Next ➔</div>&nbsp;';
    }
    if (html) onFormat('insertHTML', html);
    setOpenMenu(null);
  };

  const handleInsertChart = (chartType: string) => {
    let chartSvg = '';
    if (chartType === 'Pie Chart') {
      chartSvg = `
        <div style="margin:16px 0; padding:16px; border:1px solid #d1d5db; border-radius:6px; background:#ffffff; max-width:440px; box-shadow:0 2px 8px rgba(0,0,0,0.06); font-family:Segoe UI, sans-serif;">
          <div style="font-weight:600; font-size:13px; color:#201f1e; margin-bottom:8px;">Market Share Breakdown (Pie Chart)</div>
          <div style="display:flex; align-items:center; gap:20px;">
            <svg width="140" height="140" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15.915" fill="none" stroke="#0078d4" stroke-width="6" stroke-dasharray="45 55" stroke-dashoffset="25" />
              <circle cx="18" cy="18" r="15.915" fill="none" stroke="#107c41" stroke-width="6" stroke-dasharray="30 70" stroke-dashoffset="80" />
              <circle cx="18" cy="18" r="15.915" fill="none" stroke="#ca5010" stroke-width="6" stroke-dasharray="25 75" stroke-dashoffset="50" />
            </svg>
            <div style="font-size:11px; display:flex; flex-direction:column; gap:6px;">
              <div style="display:flex; align-items:center; gap:6px;"><span style="width:10px; height:10px; background:#0078d4; border-radius:2px; display:inline-block;"></span> North America (45%)</div>
              <div style="display:flex; align-items:center; gap:6px;"><span style="width:10px; height:10px; background:#107c41; border-radius:2px; display:inline-block;"></span> Europe EMEA (30%)</div>
              <div style="display:flex; align-items:center; gap:6px;"><span style="width:10px; height:10px; background:#ca5010; border-radius:2px; display:inline-block;"></span> Asia Pacific (25%)</div>
            </div>
          </div>
        </div><p><br></p>
      `;
    } else if (chartType === 'Line Chart') {
      chartSvg = `
        <div style="margin:16px 0; padding:16px; border:1px solid #d1d5db; border-radius:6px; background:#ffffff; max-width:440px; box-shadow:0 2px 8px rgba(0,0,0,0.06); font-family:Segoe UI, sans-serif;">
          <div style="font-weight:600; font-size:13px; color:#201f1e; margin-bottom:8px;">Monthly Traffic & Growth (Line Chart)</div>
          <svg width="380" height="130" viewBox="0 0 380 130">
            <line x1="40" y1="20" x2="360" y2="20" stroke="#f1f5f9" stroke-width="1" />
            <line x1="40" y1="55" x2="360" y2="55" stroke="#f1f5f9" stroke-width="1" />
            <line x1="40" y1="90" x2="360" y2="90" stroke="#f1f5f9" stroke-width="1" />
            <polyline points="50,90 120,60 190,75 260,35 330,20" fill="none" stroke="#0078d4" stroke-width="3" stroke-linecap="round" />
            <circle cx="50" cy="90" r="4" fill="#0078d4" /><circle cx="120" cy="60" r="4" fill="#0078d4" />
            <circle cx="190" cy="75" r="4" fill="#0078d4" /><circle cx="260" cy="35" r="4" fill="#0078d4" /><circle cx="330" cy="20" r="4" fill="#0078d4" />
            <text x="50" y="115" font-size="10" fill="#64748b" text-anchor="middle">Jan</text>
            <text x="120" y="115" font-size="10" fill="#64748b" text-anchor="middle">Feb</text>
            <text x="190" y="115" font-size="10" fill="#64748b" text-anchor="middle">Mar</text>
            <text x="260" y="115" font-size="10" fill="#64748b" text-anchor="middle">Apr</text>
            <text x="330" y="115" font-size="10" fill="#64748b" text-anchor="middle">May</text>
          </svg>
        </div><p><br></p>
      `;
    } else {
      chartSvg = `
        <div style="margin:16px 0; padding:16px; border:1px solid #d1d5db; border-radius:6px; background:#ffffff; max-width:440px; box-shadow:0 2px 8px rgba(0,0,0,0.06); font-family:Segoe UI, sans-serif;">
          <div style="font-weight:600; font-size:13px; color:#201f1e; margin-bottom:8px;">Quarterly Revenue vs Target (${chartType})</div>
          <svg width="380" height="130" viewBox="0 0 380 130">
            <line x1="30" y1="100" x2="360" y2="100" stroke="#cbd5e1" stroke-width="1.5" />
            <rect x="50" y="40" width="22" height="60" fill="#0078d4" rx="2" />
            <rect x="74" y="30" width="22" height="70" fill="#107c41" rx="2" />
            <text x="73" y="115" font-size="10" fill="#64748b" text-anchor="middle">Q1</text>
            <rect x="130" y="35" width="22" height="65" fill="#0078d4" rx="2" />
            <rect x="154" y="20" width="22" height="80" fill="#107c41" rx="2" />
            <text x="153" y="115" font-size="10" fill="#64748b" text-anchor="middle">Q2</text>
            <rect x="210" y="45" width="22" height="55" fill="#0078d4" rx="2" />
            <rect x="234" y="25" width="22" height="75" fill="#107c41" rx="2" />
            <text x="233" y="115" font-size="10" fill="#64748b" text-anchor="middle">Q3</text>
            <rect x="290" y="20" width="22" height="80" fill="#0078d4" rx="2" />
            <rect x="314" y="10" width="22" height="90" fill="#107c41" rx="2" />
            <text x="313" y="115" font-size="10" fill="#64748b" text-anchor="middle">Q4</text>
          </svg>
          <div style="display:flex; justify-content:center; gap:16px; font-size:11px; margin-top:6px;">
            <span style="display:flex; align-items:center; gap:4px;"><span style="width:10px; height:10px; background:#0078d4; border-radius:2px; display:inline-block;"></span> Revenue</span>
            <span style="display:flex; align-items:center; gap:4px;"><span style="width:10px; height:10px; background:#107c41; border-radius:2px; display:inline-block;"></span> Target</span>
          </div>
        </div><p><br></p>
      `;
    }
    onFormat('insertHTML', chartSvg);
    setOpenMenu(null);
  };

  const handleInsertSmartArt = () => {
    const smartArtHtml = `
      <div style="display:flex; align-items:center; gap:6px; margin:14px 0; max-width:460px;">
        <div style="flex:1; padding:10px; background:#e0f2fe; border:1px solid #0284c7; border-radius:4px; text-align:center;">
          <div style="font-weight:700; color:#0369a1; font-size:11px;">PHASE 1</div>
          <div style="font-size:10px; color:#0c4a6e;">Planning</div>
        </div>
        <div style="color:#0284c7; font-size:16px; font-weight:bold;">➔</div>
        <div style="flex:1; padding:10px; background:#dcfce7; border:1px solid #16a34a; border-radius:4px; text-align:center;">
          <div style="font-weight:700; color:#15803d; font-size:11px;">PHASE 2</div>
          <div style="font-size:10px; color:#14532d;">Execution</div>
        </div>
        <div style="color:#16a34a; font-size:16px; font-weight:bold;">➔</div>
        <div style="flex:1; padding:10px; background:#fef3c7; border:1px solid #d97706; border-radius:4px; text-align:center;">
          <div style="font-weight:700; color:#b45309; font-size:11px;">PHASE 3</div>
          <div style="font-size:10px; color:#78350f;">Review</div>
        </div>
      </div><p><br></p>
    `;
    onFormat('insertHTML', smartArtHtml);
    setOpenMenu(null);
  };

  const handleInsertFootnote = () => {
    const noteNum = (document.querySelectorAll('.word-footnote-ref').length + 1);
    onFormat('insertHTML', `<sup class="word-footnote-ref" style="color:#0078d4; font-weight:bold; cursor:pointer;" title="Footnote ${noteNum}">[${noteNum}]</sup>`);
    const sel = window.getSelection();
    const activeEditor = (sel?.anchorNode as HTMLElement)?.closest?.('.word-editor-body') || document.querySelector('.word-editor-body');
    if (activeEditor) {
      let fnSection = activeEditor.querySelector('.word-footnotes-section');
      if (!fnSection) {
        fnSection = document.createElement('div');
        fnSection.className = 'word-footnotes-section';
        (fnSection as HTMLElement).style.cssText = 'margin-top:36px; padding-top:10px; border-top:1px solid #cbd5e1; font-size:11px; color:#616161;';
        activeEditor.appendChild(fnSection);
      }
      const noteP = document.createElement('p');
      noteP.innerHTML = `<sup style="color:#0078d4; font-weight:bold;">[${noteNum}]</sup> Footnote reference text...`;
      fnSection.appendChild(noteP);
    }
  };

  const handleSetWatermark = (text: string) => {
    onSetWatermark?.(text || undefined);
    setOpenMenu(null);
  };

  const handleSetPageColor = (color: string) => {
    onSetPageColor?.(color);
    setOpenMenu(null);
  };

  const handleSetPageBorder = (borderStyle: string) => {
    onSetPageBorder?.(borderStyle as any);
    setOpenMenu(null);
  };

  const handleSelectTheme = (themeId: string) => {
    setActiveTheme(themeId);
    onApplyTheme?.(themeId);
    setOpenMenu(null);
  };

  const handleToggleMailingsPreview = () => {
    const newActive = !mailingsPreviewActive;
    setMailingsPreviewActive(newActive);
    const editors = document.querySelectorAll('.word-editor-body');
    editors.forEach(editor => {
      if (newActive) {
        editor.innerHTML = editor.innerHTML
          .replace(/«First_Name»/g, 'Sai')
          .replace(/«Last_Name»/g, 'Venkat')
          .replace(/«Company»/g, 'Office Corp')
          .replace(/«Address»/g, '100 Enterprise Way, Suite 400')
          .replace(/«Email»/g, 'sai@officecorp.com')
          .replace(/«City»/g, 'San Francisco')
          .replace(/«Phone»/g, '+1 (555) 019-2834');
      } else {
        editor.innerHTML = editor.innerHTML
          .replace(/Sai/g, '«First_Name»')
          .replace(/Venkat/g, '«Last_Name»')
          .replace(/Office Corp/g, '«Company»')
          .replace(/100 Enterprise Way, Suite 400/g, '«Address»')
          .replace(/sai@officecorp\.com/g, '«Email»')
          .replace(/San Francisco/g, '«City»')
          .replace(/\+1 \(555\) 019-2834/g, '«Phone»');
      }
    });
    addToast('Mail Merge Preview', newActive ? 'Sample recipient data populated across document.' : 'Reverted to merge field tags.', 'office');
  };

  const handleInsertDrawingCanvas = () => {
    const canvasHtml = `
      <div style="margin:12px 0; padding:8px; border:1px dashed #0078d4; border-radius:6px; background:#fafafa; display:inline-block;">
        <div style="font-size:11px; color:#605e5c; margin-bottom:4px; font-weight:600;">Drawing Canvas:</div>
        <canvas width="440" height="150" style="border:1px solid #d1d5db; background:#ffffff; border-radius:3px; cursor:crosshair;"></canvas>
      </div><p><br></p>
    `;
    onFormat('insertHTML', canvasHtml);
    setTimeout(() => {
      const canvases = document.querySelectorAll('.word-editor-body canvas');
      const latest = canvases[canvases.length - 1] as HTMLCanvasElement;
      if (latest && !(latest as any)._initDraw) {
        (latest as any)._initDraw = true;
        const ctx = latest.getContext('2d');
        if (ctx) {
          let drawing = false;
          latest.onmousedown = (e) => {
            drawing = true;
            const rect = latest.getBoundingClientRect();
            ctx.beginPath();
            ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
            ctx.strokeStyle = activePen === 'red' ? '#d32f2f' : activePen === 'blue' ? '#0f6cbd' : activePen === 'green' ? '#107c41' : activePen === 'highlighter' ? '#fde047' : '#1e1e1e';
            ctx.lineWidth = activePen === 'highlighter' ? 12 : 2;
            ctx.lineCap = 'round';
          };
          latest.onmousemove = (e) => {
            if (!drawing) return;
            const rect = latest.getBoundingClientRect();
            ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
            ctx.stroke();
          };
          window.addEventListener('mouseup', () => { drawing = false; });
        }
      }
    }, 100);
  };

  return (
    <div className="office-ribbon-wrapper">
      {/* 1. Ribbon Tabs Row matching screenshot */}
      <nav className="ribbon-tabs-row" aria-label="Ribbon Tabs">
        <button 
          className="ribbon-tab-btn" 
          onClick={onOpenFileMenu}
          title="File Menu"
          style={{ fontWeight: 500 }}
        >
          File
        </button>

        <button 
          className={`ribbon-tab-btn ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => setActiveTab('home')}
        >
          Home
        </button>

        <button 
          className={`ribbon-tab-btn ${activeTab === 'insert' ? 'active' : ''}`}
          onClick={() => setActiveTab('insert')}
        >
          Insert
        </button>

        <button 
          className={`ribbon-tab-btn ${activeTab === 'draw' ? 'active' : ''}`}
          onClick={() => setActiveTab('draw')}
        >
          Draw
        </button>

        <button 
          className={`ribbon-tab-btn ${activeTab === 'design' ? 'active' : ''}`}
          onClick={() => setActiveTab('design')}
        >
          Design
        </button>

        <button 
          className={`ribbon-tab-btn ${activeTab === 'layout' ? 'active' : ''}`}
          onClick={() => setActiveTab('layout')}
        >
          Layout
        </button>

        <button 
          className={`ribbon-tab-btn ${activeTab === 'references' ? 'active' : ''}`}
          onClick={() => setActiveTab('references')}
        >
          References
        </button>

        <button 
          className={`ribbon-tab-btn ${activeTab === 'mailings' ? 'active' : ''}`}
          onClick={() => setActiveTab('mailings')}
        >
          Mailings
        </button>

        <button 
          className={`ribbon-tab-btn ${activeTab === 'review' ? 'active' : ''}`}
          onClick={() => setActiveTab('review')}
        >
          Review
        </button>

        <button 
          className={`ribbon-tab-btn ${activeTab === 'view' ? 'active' : ''}`}
          onClick={() => setActiveTab('view')}
        >
          View
        </button>

        <button 
          className={`ribbon-tab-btn ${activeTab === 'developer' ? 'active' : ''}`}
          onClick={() => setActiveTab('developer')}
        >
          Developer
        </button>

        <button 
          className={`ribbon-tab-btn ${activeTab === 'help' ? 'active' : ''}`}
          onClick={() => setActiveTab('help')}
        >
          Help
        </button>
      </nav>

      {/* 2. Floating Rounded Ribbon Card (Matches user screenshot) */}
      {!isRibbonCollapsed && (
        <div className="office-ribbon-floating-card" onMouseDown={keepSelection}>
          {/* ===================== HOME TAB ===================== */}
          {activeTab === 'home' && (
            <>
              {/* Group 1: Clipboard */}
              <div className="ribbon-group" style={{ minWidth: 92 }}>
                <div className="ribbon-group-tools" style={{ gap: 6 }}>
                  {/* Big Paste Split Button */}
                  <div className="word-paste-btn" title="Paste (Ctrl+V)" style={{ padding: 0, overflow: 'hidden' }}>
                    <button 
                      onClick={() => {
                        if (onPaste) {
                          onPaste('merge');
                        } else {
                          navigator.clipboard.readText().then(text => {
                            if (text) onFormat('insertText', text);
                          }).catch(() => {
                            document.execCommand('paste');
                          });
                        }
                      }}
                      title="Paste (Ctrl+V)"
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', paddingTop: 4 }}
                    >
                      <PasteIcon size={26} />
                    </button>
                    <button
                      onClick={(e) => toggleDropdown('paste', e)}
                      title="Paste Options"
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, width: '100%', padding: '2px 0 4px 0', fontSize: 11, fontWeight: 500 }}
                    >
                      <span>Paste</span>
                      <DownChevron size={7} />
                    </button>
                  </div>

                  {/* Cut, Copy, Format Painter Stack */}
                  <div className="ribbon-group-column" style={{ gap: 2 }}>
                    <button 
                      className="word-tool-btn" 
                      onClick={() => onFormat('cut')}
                      title="Cut (Ctrl+X)"
                      style={{ width: 26, height: 20 }}
                    >
                      <CutIcon size={14} />
                    </button>
                    <button 
                      className="word-tool-btn" 
                      onClick={() => onFormat('copy')}
                      title="Copy (Ctrl+C)"
                      style={{ width: 26, height: 20 }}
                    >
                      <CopyIcon size={14} />
                    </button>
                    <button 
                      className="word-tool-btn" 
                      onClick={() => onFormat('formatPainter')}
                      title="Format Painter"
                      style={{ width: 26, height: 20 }}
                    >
                      <FormatPainterIcon size={14} />
                    </button>
                  </div>
                </div>

                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Clipboard</span>
                  <button className="dialog-launcher-btn" title="Clipboard Options" onClick={(e) => toggleDropdown('paste', e)}>
                    <DialogLauncherIcon size={10} />
                  </button>
                </div>
              </div>

              {/* Group 2: Font */}
              <div className="ribbon-group font-group">
                <div className="ribbon-group-tools">
                  <div className="ribbon-group-column" style={{ gap: 2 }}>
                    {/* Top Row: Font Family, Size, Grow, Shrink, Case, Clear */}
                    <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
                      <VisualFontPicker
                        currentFontValue={activeFormatting?.fontName || selectedFont}
                        brandColor="#0f6cbd"
                        width={124}
                        onSelectFont={(val, name) => {
                          setSelectedFont(name);
                          onFormat('fontName', val);
                        }}
                      />

                      <select 
                        className="word-combobox" 
                        style={{ width: 44, height: 24, fontSize: 12, padding: '0 4px', borderRadius: 3, border: '1px solid var(--border-color, #d1d5db)', cursor: 'pointer' }}
                        onChange={handleSizeChange}
                        value={selectedSize}
                        title="Font Size"
                      >
                        {FONT_SIZES_CATALOG.map(s => (
                          <option key={s} value={String(s)}>{s}</option>
                        ))}
                      </select>

                      <button 
                        className="word-tool-btn" 
                        onClick={handleFontGrow}
                        title="Increase Font Size (Ctrl+Shift+>)"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <FontGrowIcon size={14} />
                      </button>

                      <button 
                        className="word-tool-btn" 
                        onClick={handleFontShrink}
                        title="Decrease Font Size (Ctrl+Shift+<)"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <FontShrinkIcon size={14} />
                      </button>

                      <button 
                        className="word-tool-btn" 
                        onClick={(e) => toggleDropdown('case', e)}
                        title="Change Case"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <ChangeCaseIcon size={14} />
                      </button>

                      <button 
                        className="word-tool-btn" 
                        onClick={() => onFormat('removeFormat')}
                        title="Clear All Formatting"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <ClearFormattingIcon size={14} />
                      </button>
                    </div>

                    {/* Bottom Row: B, I, U, ab, x2, x^2, A Effects, Highlight, Font Color */}
                    <div style={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      <button 
                        className={`word-tool-btn ${activeFormatting?.bold ? 'active' : ''}`} 
                        onClick={() => onFormat('bold')} 
                        title="Bold (Ctrl+B)"
                        style={{ fontWeight: 800, width: 22, height: 24, fontSize: 12 }}
                      >
                        B
                      </button>

                      <button 
                        className={`word-tool-btn ${activeFormatting?.italic ? 'active' : ''}`} 
                        onClick={() => onFormat('italic')} 
                        title="Italic (Ctrl+I)"
                        style={{ fontStyle: 'italic', fontFamily: 'serif', width: 22, height: 24, fontSize: 13 }}
                      >
                        I
                      </button>

                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <button 
                          className={`word-tool-btn ${activeFormatting?.underline ? 'active' : ''}`} 
                          onClick={() => onFormat('underline')} 
                          title="Underline (Ctrl+U)"
                          style={{ width: 18, height: 24, padding: 0, textDecoration: 'underline', fontWeight: 600 }}
                        >
                          U
                        </button>
                        <button 
                          className="word-tool-btn" 
                          onClick={(e) => toggleDropdown('underline', e)} 
                          title="Underline Styles"
                          style={{ width: 12, height: 24, padding: 0 }}
                        >
                          <ChevronDown size={10} />
                        </button>
                      </div>

                      <button 
                        className={`word-tool-btn ${activeFormatting?.strikeThrough ? 'active' : ''}`} 
                        onClick={() => onFormat('strikeThrough')} 
                        title="Strikethrough"
                        style={{ width: 20, height: 24, padding: 0 }}
                      >
                        <StrikethroughIcon size={13} />
                      </button>

                      <button 
                        className={`word-tool-btn ${activeFormatting?.subscript ? 'active' : ''}`} 
                        onClick={() => onFormat('subscript')} 
                        title="Subscript (Ctrl+=)"
                        style={{ width: 20, height: 24, padding: 0 }}
                      >
                        <SubscriptIcon size={13} />
                      </button>

                      <button 
                        className={`word-tool-btn ${activeFormatting?.superscript ? 'active' : ''}`} 
                        onClick={() => onFormat('superscript')} 
                        title="Superscript (Ctrl+Shift++)"
                        style={{ width: 20, height: 24, padding: 0 }}
                      >
                        <SuperscriptIcon size={13} />
                      </button>

                      <button 
                        className="word-tool-btn" 
                        onClick={() => onFormat('formatBlock', 'h2')} 
                        title="Text Effects and Typography"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <TextEffectsIcon size={14} />
                      </button>

                      {/* Text Highlight Color */}
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <button 
                          className="word-tool-btn" 
                          title="Text Highlight Color"
                          onClick={() => onFormat('hiliteColor', highlightColor || '#ffff00')}
                          style={{ width: 20, height: 24, padding: 0 }}
                        >
                          <HighlightColorIcon color={highlightColor || '#ffff00'} />
                        </button>
                        <button 
                          className="word-tool-btn" 
                          onClick={(e) => toggleDropdown('highlight', e)} 
                          title="Highlight Color Palette"
                          style={{ width: 12, height: 24, padding: 0 }}
                        >
                          <ChevronDown size={10} />
                        </button>
                      </div>

                      {/* Font Color */}
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <button 
                          className="word-tool-btn" 
                          title="Font Color"
                          onClick={() => onFormat('foreColor', fontColor || '#242424')}
                          style={{ width: 20, height: 24, padding: 0 }}
                        >
                          <FontColorIcon color={fontColor || '#242424'} />
                        </button>
                        <button 
                          className="word-tool-btn" 
                          onClick={(e) => toggleDropdown('fontColor', e)} 
                          title="Theme & Standard Colors"
                          style={{ width: 12, height: 24, padding: 0 }}
                        >
                          <ChevronDown size={10} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Font</span>
                  <button className="dialog-launcher-btn" title="Font Options" onClick={(e) => toggleDropdown('fontColor', e)}>
                    <DialogLauncherIcon size={10} />
                  </button>
                </div>
              </div>

              {/* Group 3: Paragraph */}
              <div className="ribbon-group paragraph-group">
                <div className="ribbon-group-tools">
                  <div className="ribbon-group-column" style={{ gap: 2 }}>
                    {/* Top Row: Bullets, Numbering, Multilevel, Decrease Indent, Increase Indent, Sort, Pilcrow */}
                    <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <button 
                          className={`word-tool-btn ${activeFormatting?.bullet ? 'active' : ''}`} 
                          onClick={() => onFormat('insertUnorderedList')} 
                          title="Bullets"
                          style={{ width: 22, height: 24, padding: 0 }}
                        >
                          <BulletsIcon size={16} />
                        </button>
                        <button 
                          className="word-tool-btn" 
                          onClick={(e) => toggleDropdown('bullets', e)} 
                          title="Bullet Library"
                          style={{ width: 14, height: 24, padding: 0 }}
                        >
                          <ChevronDown size={10} />
                        </button>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <button 
                          className={`word-tool-btn ${activeFormatting?.numbering ? 'active' : ''}`} 
                          onClick={() => onFormat('insertOrderedList')} 
                          title="Numbering"
                          style={{ width: 22, height: 24, padding: 0 }}
                        >
                          <NumberingIcon size={16} />
                        </button>
                        <button 
                          className="word-tool-btn" 
                          onClick={(e) => toggleDropdown('numbering', e)} 
                          title="Numbering Library"
                          style={{ width: 14, height: 24, padding: 0 }}
                        >
                          <ChevronDown size={10} />
                        </button>
                      </div>

                      <button 
                        className="word-tool-btn" 
                        onClick={() => onFormat('insertOrderedList')} 
                        title="Multilevel List"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <MultilevelListIcon size={16} />
                      </button>

                      <button 
                        className="word-tool-btn" 
                        onClick={() => onFormat('outdent')} 
                        title="Decrease Indent"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <DecreaseIndentIcon size={14} />
                      </button>

                      <button 
                        className="word-tool-btn" 
                        onClick={() => onFormat('indent')} 
                        title="Increase Indent"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <IncreaseIndentIcon size={14} />
                      </button>

                      <button 
                        className="word-tool-btn" 
                        onClick={(e) => toggleDropdown('sort', e)} 
                        title="Sort"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <SortAZIcon size={13} />
                      </button>

                      <button 
                        className="word-tool-btn" 
                        onClick={() => onFormat('toggleMarks')} 
                        title="Show/Hide ¶ (Paragraph Marks)"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <PilcrowIcon size={13} />
                      </button>
                    </div>

                    {/* Bottom Row: Align Left, Center, Align Right, Justify, Line Spacing, Shading, Borders */}
                    <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                      <button 
                        className={`word-tool-btn ${activeFormatting?.align === 'left' ? 'active' : ''}`} 
                        onClick={() => onFormat('justifyLeft')} 
                        title="Align Left (Ctrl+L)"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <AlignLeftIcon size={13} />
                      </button>

                      <button 
                        className={`word-tool-btn ${activeFormatting?.align === 'center' ? 'active' : ''}`} 
                        onClick={() => onFormat('justifyCenter')} 
                        title="Center (Ctrl+E)"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <AlignCenterIcon size={13} />
                      </button>

                      <button 
                        className={`word-tool-btn ${activeFormatting?.align === 'right' ? 'active' : ''}`} 
                        onClick={() => onFormat('justifyRight')} 
                        title="Align Right (Ctrl+R)"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <AlignRightIcon size={13} />
                      </button>

                      <button 
                        className={`word-tool-btn ${activeFormatting?.align === 'justify' ? 'active' : ''}`} 
                        onClick={() => onFormat('justifyFull')} 
                        title="Justify (Ctrl+J)"
                        style={{ width: 22, height: 24, padding: 0 }}
                      >
                        <AlignJustifyIcon size={13} />
                      </button>

                      <button 
                        className="word-tool-btn" 
                        onClick={(e) => toggleDropdown('spacing', e)} 
                        title="Line and Paragraph Spacing"
                        style={{ width: 24, height: 24, padding: 0 }}
                      >
                        <LineSpacingIcon size={14} />
                        <ChevronDown size={8} style={{ marginLeft: 1 }} />
                      </button>

                      <button 
                        className="word-tool-btn" 
                        onClick={(e) => toggleDropdown('shading', e)} 
                        title="Shading"
                        style={{ width: 24, height: 24, padding: 0 }}
                      >
                        <ShadingBucketIcon size={14} />
                        <ChevronDown size={8} style={{ marginLeft: 1 }} />
                      </button>

                      <button 
                        className="word-tool-btn" 
                        onClick={(e) => toggleDropdown('border', e)} 
                        title="Borders"
                        style={{ width: 24, height: 24, padding: 0 }}
                      >
                        <BordersGridIcon size={14} />
                        <ChevronDown size={8} style={{ marginLeft: 1 }} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Paragraph</span>
                  <button className="dialog-launcher-btn" title="Paragraph Options" onClick={(e) => toggleDropdown('spacing', e)}>
                    <DialogLauncherIcon size={10} />
                  </button>
                </div>
              </div>

              {/* Group 4: Styles gallery */}
              <div className="ribbon-group styles-group">
                <div className="ribbon-group-tools">
                  <div className="styles-gallery">
                    <button
                      className={`style-card normal ${(!activeFormatting?.styleId || activeFormatting.styleId === 'normal') ? 'active' : ''}`}
                      onClick={() => onFormat('applyStyle', 'normal')}
                      title="Normal Style"
                    >
                      <span className="style-card-text normal-text">Normal</span>
                    </button>
                    <button
                      className={`style-card no-spacing ${activeFormatting?.styleId === 'no-spacing' ? 'active' : ''}`}
                      onClick={() => onFormat('applyStyle', 'no-spacing')}
                      title="No Spacing Style"
                    >
                      <span className="style-card-text no-spacing-text">No Spacing</span>
                    </button>
                    <button
                      className={`style-card heading ${activeFormatting?.styleId === 'h1' ? 'active' : ''}`}
                      onClick={() => onFormat('applyStyle', 'h1')}
                      title="Heading 1 Style"
                    >
                      <span className="style-card-text heading-text">Heading 1</span>
                    </button>
                    <button
                      className={`style-card heading ${activeFormatting?.styleId === 'h2' ? 'active' : ''}`}
                      onClick={() => onFormat('applyStyle', 'h2')}
                      title="Heading 2 Style"
                    >
                      <span className="style-card-text heading-text" style={{ fontSize: 13 }}>Heading 2</span>
                    </button>
                    <button
                      className={`style-card heading ${activeFormatting?.styleId === 'quote' ? 'active' : ''}`}
                      onClick={() => onFormat('applyStyle', 'quote')}
                      title="Quote Style"
                    >
                      <span className="style-card-text" style={{ fontStyle: 'italic', fontSize: 12 }}>Quote</span>
                    </button>
                    <StylesGalleryControls />
                  </div>
                </div>
                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Styles</span>
                  <button className="dialog-launcher-btn" title="Styles Pane" onClick={onToggleNavPane}>
                    <DialogLauncherIcon size={10} />
                  </button>
                </div>
              </div>

              {/* Group 5: Editing */}
              <div className="ribbon-group editing-group">
                <div className="ribbon-group-tools">
                  <div className="editing-column">
                    <button className="editing-row-btn" onClick={(e) => toggleDropdown('find', e)} title="Find (Ctrl+F)">
                      <FindSearchIcon size={12} />
                      <span>Find</span>
                      <DownChevron size={6} />
                    </button>
                    <button className="editing-row-btn" onClick={onOpenFindReplace} title="Replace (Ctrl+H)">
                      <ReplaceDocIcon size={12} />
                      <span>Replace</span>
                    </button>
                    <button className="editing-row-btn" onClick={(e) => toggleDropdown('select', e)} title="Select">
                      <SelectPointerIcon size={12} />
                      <span>Select</span>
                      <DownChevron size={6} />
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Editing</span>
                </div>
              </div>

              {/* Group 6: Voice */}
              <div className="ribbon-group voice-group">
                <div className="ribbon-group-tools">
                  <button
                    className="ribbon-tool-large"
                    title="Dictate"
                    onClick={() => {
                      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
                      if (!SR) return;
                      const rec = new SR();
                      rec.onresult = (ev: any) => onFormat('insertText', ev.results[0][0].transcript);
                      rec.start();
                    }}
                  >
                    <FluentDictateIcon size={22} />
                    <div className="ribbon-tool-large-label">
                      <span>Dictate</span>
                    </div>
                  </button>
                </div>
                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Voice</span>
                </div>
              </div>

              {/* Group 7: Add-ins */}
              <div className="ribbon-group addins-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    title="Office Add-ins"
                    onClick={() => setShowAddInsModal(true)}
                  >
                    <FluentAddInsIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Add-ins</span>
                    </div>
                  </button>
                </div>
                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Add-ins</span>
                </div>
              </div>

              {/* Group 8: Editor */}
              <div className="ribbon-group editor-group" style={{ borderRight: 'none' }}>
                <div className="ribbon-group-tools">
                  <button className="ribbon-tool-large" title="Editor" onClick={onOpenFindReplace}>
                    <FluentEditorIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Editor</span>
                    </div>
                  </button>
                </div>
                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Editor</span>
                </div>
              </div>
            </>
          )}

          {/* ===================== INSERT TAB ===================== */}
          {activeTab === 'insert' && (
            <>
              {/* Group 1: Pages */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('cover', e)}
                    title="Cover Page"
                  >
                    <CoverPageIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Cover</span>
                      <DownChevron size={6} />
                    </div>
                  </button>
                  <button 
                    className="ribbon-tool-large" 
                    onClick={onInsertBlankPage || onInsertPageBreak}
                    title="Insert Blank Page"
                  >
                    <BlankPageIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Blank</span></div>
                  </button>
                  <button 
                    className="ribbon-tool-large" 
                    onClick={onInsertPageBreak}
                    title="Page Break"
                  >
                    <PageBreakIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Break</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Pages</span></div>
              </div>

              {/* Group 2: Tables */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('table', e)}
                    title="Insert Table"
                  >
                    <TableInsertIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Table</span>
                      <DownChevron size={6} />
                    </div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Tables</span></div>
              </div>

              {/* Group 3: Illustrations */}
              <div className="ribbon-group" style={{ position: 'relative' }}>
                <div className="ribbon-group-tools">
                  <button className="ribbon-tool-large" onClick={(e) => toggleDropdown('pictures', e)} title="Insert Picture from device or library">
                    <PicturesIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Pictures</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  <div style={{ position: 'relative' }}>
                    <button 
                      className="ribbon-tool-large" 
                      onClick={() => setOpenMenu(openMenu === 'shapes' ? null : 'shapes')}
                      title="Insert Shapes"
                    >
                      <ShapesIcon size={20} />
                      <div className="ribbon-tool-large-label">
                        <span>Shapes</span>
                        <DownChevron size={6} />
                      </div>
                    </button>
                    {openMenu === 'shapes' && (
                      <OfficeShapesGallery
                        onSelectShape={(shape) => {
                          onAddShape?.(shape);
                          setOpenMenu(null);
                        }}
                        onClose={() => setOpenMenu(null)}
                      />
                    )}
                  </div>

                  <button className="ribbon-tool-large" onClick={() => onOpenIconsDialog?.()} title="Insert Stock Icons">
                    <IconsSymbolIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Icons</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => onFormat('insertHTML', '<div style="display:inline-block; padding:12px 18px; background:#f0f9ff; border:1px solid #7dd3fc; border-radius:6px; margin:12px 0; box-shadow:0 2px 8px rgba(0,0,0,0.06);"><div style="font-size:12px; font-weight:700; color:#0369a1; margin-bottom:6px;">🧊 3D Earth Anatomy Model</div><svg width="220" height="90" viewBox="0 0 220 90"><ellipse cx="110" cy="45" rx="70" ry="36" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/><ellipse cx="110" cy="45" rx="40" ry="20" fill="#bae6fd" stroke="#0369a1" stroke-width="1.5"/><circle cx="110" cy="45" r="10" fill="#0284c7"/></svg><div style="font-size:10px; color:#64748b; text-align:center;">Interactive 360° Rotatable Layer</div></div>&nbsp;')}
                    title="Insert 3D Models"
                  >
                    <Models3DIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>3D</span></div>
                  </button>

                  <div style={{ position: 'relative' }}>
                    <button 
                      className="ribbon-tool-large" 
                      onClick={() => setOpenMenu(openMenu === 'chart' ? null : 'chart')}
                      title="Insert Chart"
                    >
                      <ChartIcon size={20} />
                      <div className="ribbon-tool-large-label">
                        <span>Chart</span>
                        <DownChevron size={6} />
                      </div>
                    </button>
                    {openMenu === 'chart' && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          backgroundColor: '#ffffff',
                          border: '1px solid #d1d5db',
                          borderRadius: 6,
                          boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                          width: 210,
                          zIndex: 500,
                          padding: 8,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4
                        }}
                      >
                        <div style={{ fontSize: 11, fontWeight: 600, color: '#605e5c', marginBottom: 4 }}>Select Chart Type</div>
                        {[
                          { id: 'Clustered Column', label: '📊 Clustered Column' },
                          { id: 'Horizontal Bar', label: '📊 Horizontal Bar' },
                          { id: 'Line Chart', label: '📈 Line Chart' },
                          { id: 'Pie Chart', label: '🥧 2D Pie Chart' }
                        ].map(c => (
                          <button
                            key={c.id}
                            onClick={() => {
                              handleInsertChart(c.id);
                              setOpenMenu(null);
                            }}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              padding: '6px 10px',
                              borderRadius: 4,
                              border: 'none',
                              backgroundColor: 'transparent',
                              cursor: 'pointer',
                              fontSize: 12,
                              textAlign: 'left',
                              color: '#201f1e'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f2f1'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <button className="ribbon-tool-large" onClick={handleInsertSmartArt} title="Insert SmartArt Process Diagram">
                    <SmartArtIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>SmartArt</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Illustrations</span></div>
              </div>

              {/* Group 4: Header & Footer */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className={`ribbon-tool-large ${header?.enabled ? 'active' : ''}`} 
                    onClick={(e) => toggleDropdown('header', e)}
                    title="Header Options"
                  >
                    <HeaderFooterIcon size={20} type="header" />
                    <div className="ribbon-tool-large-label">
                      <span>Header</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${footer?.enabled ? 'active' : ''}`} 
                    onClick={(e) => toggleDropdown('footer', e)}
                    title="Footer Options"
                  >
                    <HeaderFooterIcon size={20} type="footer" />
                    <div className="ribbon-tool-large-label">
                      <span>Footer</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${(header?.showPageNumber || footer?.showPageNumber) ? 'active' : ''}`} 
                    onClick={(e) => toggleDropdown('pageNumber', e)}
                    title="Page Number Options"
                  >
                    <PageNumberIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Number</span>
                      <DownChevron size={6} />
                    </div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Header & Footer</span></div>
              </div>

              {/* Group 5: Text */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('textBox', e)}
                    title="Insert Text Box"
                  >
                    <TextBoxIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Text Box</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => onFormat('insertHTML', '<h1 style="font-size:26px; font-weight:900; background:linear-gradient(45deg,#0078d4,#00bcf2); -webkit-background-clip:text; -webkit-text-fill-color:transparent; margin:16px 0;">WordArt Title</h1>')}
                    title="WordArt"
                  >
                    <WordArtIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>WordArt</span></div>
                  </button>

                  <button className="ribbon-tool-large" onClick={onInsertHorizontalRule} title="Horizontal Divider Line">
                    <span style={{ fontSize: 18, fontWeight: 'bold', color: '#605e5c', lineHeight: 1 }}>—</span>
                    <div className="ribbon-tool-large-label"><span>Line</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Text</span></div>
              </div>

              {/* Group 6: Links & Symbols */}
              <div className="ribbon-group" style={{ borderRight: 'none' }}>
                <div className="ribbon-group-tools">
                  <button className="ribbon-tool-large" onClick={() => setShowHyperlinkModal(true)} title="Web Hyperlink (Ctrl+K)">
                    <LinkInsertIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Link</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => onFormat('insertHTML', '<div style="margin:12px 0; padding:8px 12px; background:#f8fafc; border-left:3px solid #0078d4; font-family:serif; font-size:15px; font-style:italic;">f(x) = a·x² + b·x + c</div>')}
                    title="Equation"
                  >
                    <EquationIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Equation</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('symbol', e)}
                    title="Insert Symbol"
                  >
                    <SymbolIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Symbol</span>
                      <DownChevron size={6} />
                    </div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Symbols</span></div>
              </div>
            </>
          )}

          {/* ===================== DRAW TAB ===================== */}
          {activeTab === 'draw' && (
            <>
              {/* Group 1: Tools */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className={`ribbon-tool-large ${activeDrawTool === 'select' ? 'active' : ''}`}
                    onClick={() => onSelectDrawTool?.('select')}
                    title="Select"
                  >
                    <SelectPointerIcon size={18} />
                    <div className="ribbon-tool-large-label"><span>Select</span></div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${activeDrawTool === 'pen' ? 'active' : ''}`}
                    onClick={() => onSelectDrawTool?.('pen', penColor || '#1e1e1e', penWidth || 2)}
                    title="Draw with Pen"
                  >
                    <DrawWithTouchIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Touch</span></div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${activeDrawTool === 'eraser' ? 'active' : ''}`}
                    onClick={() => onSelectDrawTool?.('eraser')}
                    title="Eraser"
                  >
                    <EraserToolIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Eraser</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Tools</span></div>
              </div>

              {/* Group 2: Pens Palette */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools" style={{ gap: 6 }}>
                  <button 
                    className={`ribbon-tool-large ${activeDrawTool === 'pen' && penColor === '#1e1e1e' ? 'active' : ''}`}
                    onClick={() => onSelectDrawTool?.('pen', '#1e1e1e', 2)}
                    title="Black Pen (0.5 mm)"
                  >
                    <PenIcon size={22} color="#1e1e1e" />
                    <div className="ribbon-tool-large-label"><span>Black</span></div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${activeDrawTool === 'pen' && penColor === '#d32f2f' ? 'active' : ''}`}
                    onClick={() => onSelectDrawTool?.('pen', '#d32f2f', 2)}
                    title="Red Pen (0.5 mm)"
                  >
                    <PenIcon size={22} color="#d32f2f" />
                    <div className="ribbon-tool-large-label"><span>Red</span></div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${activeDrawTool === 'pen' && penColor === '#0f6cbd' ? 'active' : ''}`}
                    onClick={() => onSelectDrawTool?.('pen', '#0f6cbd', 2)}
                    title="Blue Pen (0.5 mm)"
                  >
                    <PenIcon size={22} color="#0f6cbd" />
                    <div className="ribbon-tool-large-label"><span>Blue</span></div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${activeDrawTool === 'pen' && penColor === '#107c41' ? 'active' : ''}`}
                    onClick={() => onSelectDrawTool?.('pen', '#107c41', 2)}
                    title="Green Pen (0.5 mm)"
                  >
                    <PenIcon size={22} color="#107c41" />
                    <div className="ribbon-tool-large-label"><span>Green</span></div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${activeDrawTool === 'highlighter' ? 'active' : ''}`}
                    onClick={() => onSelectDrawTool?.('highlighter', '#fde047', 16)}
                    title="Yellow Highlighter"
                  >
                    <HighlighterPenIcon size={22} />
                    <div className="ribbon-tool-large-label"><span>Highlighter</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={onClearInking}
                    title="Clear All Inking from Document"
                  >
                    <span style={{ fontSize: 16 }}>🧹</span>
                    <div className="ribbon-tool-large-label"><span>Clear Ink</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Pens</span></div>
              </div>

              {/* Group 3: Convert */}
              <div className="ribbon-group" style={{ borderRight: 'none' }}>
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => handleInsertShape('circle')}
                    title="Ink to Shape"
                  >
                    <InkToShapeIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Ink to Shape</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => onFormat('insertHTML', '<span style="font-family:serif; font-size:16px; font-weight:bold; color:#0f6cbd;">∑ (x² + y) = r²</span>')}
                    title="Ink to Math"
                  >
                    <InkToMathIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Ink to Math</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={handleInsertDrawingCanvas}
                    title="Insert Drawing Canvas"
                  >
                    <DrawingCanvasIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Canvas</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Convert</span></div>
              </div>
            </>
          )}

          {/* ===================== DESIGN TAB ===================== */}
          {activeTab === 'design' && (
            <>
              {/* Group 1: Document Formatting Themes */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('themes', e)}
                    title="Document Themes"
                  >
                    <ThemesPaletteIcon size={22} />
                    <div className="ribbon-tool-large-label">
                      <span>Themes</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  {/* Style Presets Strip */}
                  <div style={{ display: 'flex', gap: 4, alignItems: 'center', marginLeft: 4 }}>
                    <div 
                      className={`theme-preset-card ${activeTheme === 'office' ? 'active' : ''}`}
                      onClick={() => handleSelectTheme('office')}
                      title="Default Modern Style (Aptos)"
                    >
                      <span style={{ fontSize: 10, fontWeight: 700, color: '#185abd' }}>Title</span>
                      <span style={{ fontSize: 9, color: '#64748b' }}>Aptos</span>
                    </div>

                    <div 
                      className={`theme-preset-card ${activeTheme === 'facet' ? 'active' : ''}`}
                      onClick={() => handleSelectTheme('facet')}
                      title="Serif Editorial Style (Georgia)"
                    >
                      <span style={{ fontSize: 10, fontWeight: 700, color: '#7c2d12', fontFamily: 'serif' }}>Header</span>
                      <span style={{ fontSize: 9, color: '#64748b' }}>Georgia</span>
                    </div>

                    <div 
                      className={`theme-preset-card ${activeTheme === 'integral' ? 'active' : ''}`}
                      onClick={() => handleSelectTheme('integral')}
                      title="Corporate Clean Style (Garamond)"
                    >
                      <span style={{ fontSize: 10, fontWeight: 700, color: '#047857' }}>HEADING</span>
                      <span style={{ fontSize: 9, color: '#64748b' }}>Garamond</span>
                    </div>

                    <div 
                      className={`theme-preset-card ${activeTheme === 'organic' ? 'active' : ''}`}
                      onClick={() => handleSelectTheme('organic')}
                      title="Minimalist Style (Arial)"
                    >
                      <span style={{ fontSize: 10, fontWeight: 700, color: '#4338ca' }}>Section</span>
                      <span style={{ fontSize: 9, color: '#64748b' }}>Arial</span>
                    </div>
                  </div>

                  {/* Stacked Colors, Fonts, Spacing */}
                  <div className="ribbon-group-column" style={{ marginLeft: 6 }}>
                    <button 
                      className="editing-row-btn" 
                      onClick={(e) => toggleDropdown('themeColors', e)}
                      title="Theme Colors"
                    >
                      <ThemeColorsIcon size={12} />
                      <span>Colors</span>
                      <DownChevron size={6} />
                    </button>
                    <button 
                      className="editing-row-btn" 
                      onClick={(e) => toggleDropdown('themeFonts', e)}
                      title="Theme Fonts"
                    >
                      <ThemeFontsIcon size={12} />
                      <span>Fonts</span>
                      <DownChevron size={6} />
                    </button>
                    <button 
                      className="editing-row-btn" 
                      onClick={(e) => toggleDropdown('themeSpacing', e)}
                      title="Paragraph Spacing"
                    >
                      <ParagraphSpacingPresetIcon size={12} />
                      <span>Spacing</span>
                      <DownChevron size={6} />
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Document Formatting</span></div>
              </div>

              {/* Group 2: Page Background */}
              <div className="ribbon-group" style={{ borderRight: 'none' }}>
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('watermark', e)}
                    title="Watermark"
                  >
                    <WatermarkIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Watermark</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('pageColor', e)}
                    title="Page Color"
                  >
                    <PageColorIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Page Color</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('pageBorder', e)}
                    title="Page Borders"
                  >
                    <PageBordersIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Borders</span>
                      <DownChevron size={6} />
                    </div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Page Background</span></div>
              </div>
            </>
          )}

          {/* ===================== LAYOUT TAB ===================== */}
          {activeTab === 'layout' && (
            <>
              {/* Group 1: Page Setup */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <div className="ribbon-group-column" style={{ gap: 2 }}>
                    <button 
                      className="editing-row-btn" 
                      onClick={(e) => toggleDropdown('margins', e)}
                      title="Margins"
                    >
                      <MarginsIcon size={14} />
                      <span>Margins: {pageSettings.margins.top === 1 ? 'Normal' : pageSettings.margins.top === 0.5 ? 'Narrow' : 'Custom'}</span>
                      <DownChevron size={6} />
                    </button>

                    <button 
                      className="editing-row-btn" 
                      onClick={(e) => toggleDropdown('orientation', e)}
                      title="Orientation"
                    >
                      <OrientationIcon size={14} />
                      <span style={{ textTransform: 'capitalize' }}>{pageSettings.orientation}</span>
                      <DownChevron size={6} />
                    </button>
                  </div>

                  <div className="ribbon-group-column" style={{ gap: 2 }}>
                    <button 
                      className="editing-row-btn" 
                      onClick={(e) => toggleDropdown('size', e)}
                      title="Paper Size"
                    >
                      <PaperSizeIcon size={14} />
                      <span>Size: {pageSettings.size}</span>
                      <DownChevron size={6} />
                    </button>

                    <button 
                      className="editing-row-btn" 
                      onClick={(e) => toggleDropdown('columns', e)}
                      title="Columns"
                    >
                      <ColumnsIcon size={14} />
                      <span>Columns</span>
                      <DownChevron size={6} />
                    </button>
                  </div>

                  <div className="ribbon-group-column">
                    <button className="editing-row-btn" onClick={onInsertPageBreak} title="Breaks">
                      <BreaksIcon size={12} />
                      <span>Breaks</span>
                    </button>
                    <button 
                      className={`editing-row-btn ${pageSettings.lineNumbers ? 'active' : ''}`} 
                      onClick={() => {
                        const next = !pageSettings.lineNumbers;
                        onUpdateSettings({ ...pageSettings, lineNumbers: next });
                        addToast('Line Numbering', next ? 'Line numbering enabled in page gutter.' : 'Line numbering disabled.', 'office');
                      }} 
                      title="Line Numbers in Margin Gutter"
                    >
                      <LineNumbersIcon size={12} />
                      <span>Line No.{pageSettings.lineNumbers ? ' ✓' : ''}</span>
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Page Setup</span></div>
              </div>

              {/* Group 2: Paragraph Indent & Spacing */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <div className="ribbon-group-column" style={{ gap: 2, marginRight: 6 }}>
                    <span style={{ fontSize: 10, fontWeight: 600, color: '#605e5c' }}>Indent</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
                      <span style={{ width: 30, color: '#616161' }}>Left:</span>
                      <input 
                        type="text" 
                        defaultValue="0 cm" 
                        className="ribbon-num-input" 
                        title="Left Indent"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') onFormat('indentLeft', (e.target as HTMLInputElement).value);
                        }}
                        onBlur={(e) => onFormat('indentLeft', e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
                      <span style={{ width: 30, color: '#616161' }}>Right:</span>
                      <input 
                        type="text" 
                        defaultValue="0 cm" 
                        className="ribbon-num-input" 
                        title="Right Indent"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') onFormat('indentRight', (e.target as HTMLInputElement).value);
                        }}
                        onBlur={(e) => onFormat('indentRight', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="ribbon-group-column" style={{ gap: 2 }}>
                    <span style={{ fontSize: 10, fontWeight: 600, color: '#605e5c' }}>Spacing</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
                      <span style={{ width: 40, color: '#616161' }}>Before:</span>
                      <input 
                        type="text" 
                        defaultValue="0 pt" 
                        className="ribbon-num-input" 
                        title="Before Spacing"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') onFormat('spacingBefore', (e.target as HTMLInputElement).value);
                        }}
                        onBlur={(e) => onFormat('spacingBefore', e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
                      <span style={{ width: 40, color: '#616161' }}>After:</span>
                      <input 
                        type="text" 
                        defaultValue="8 pt" 
                        className="ribbon-num-input" 
                        title="After Spacing"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') onFormat('paragraphSpacing', (e.target as HTMLInputElement).value.replace(/\D/g, ''));
                        }}
                        onBlur={(e) => onFormat('paragraphSpacing', e.target.value.replace(/\D/g, ''))}
                      />
                    </div>
                  </div>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Paragraph</span></div>
              </div>

              {/* Group 3: Arrange */}
              <div className="ribbon-group" style={{ borderRight: 'none' }}>
                <div className="ribbon-group-tools">
                  <button className="ribbon-tool-large" onClick={(e) => toggleDropdown('position', e)} title="Position In Page">
                    <PositionIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Position</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  <button className="ribbon-tool-large" onClick={(e) => toggleDropdown('wrapText', e)} title="Wrap Text Around Images">
                    <WrapTextIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Wrap Text</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  <div className="ribbon-group-column">
                    <button 
                      className="editing-row-btn" 
                      title="Bring Forward"
                      onClick={() => {
                        const sel = window.getSelection();
                        const el = sel?.anchorNode?.parentElement?.closest('img, table, div.word-shape-container') as HTMLElement;
                        if (el) {
                          const cur = parseInt(el.style.zIndex || '1', 10);
                          el.style.zIndex = String(cur + 1);
                          addToast('Bring Forward', 'Object raised in layer hierarchy.', 'office');
                        } else {
                          addToast('Bring Forward', 'Select an image, table, or shape first.', 'info');
                        }
                      }}
                    >
                      <BringForwardIcon size={12} />
                      <span>Forward</span>
                    </button>
                    <button 
                      className="editing-row-btn" 
                      title="Send Backward"
                      onClick={() => {
                        const sel = window.getSelection();
                        const el = sel?.anchorNode?.parentElement?.closest('img, table, div.word-shape-container') as HTMLElement;
                        if (el) {
                          const cur = parseInt(el.style.zIndex || '1', 10);
                          el.style.zIndex = String(Math.max(0, cur - 1));
                          addToast('Send Backward', 'Object lowered in layer hierarchy.', 'office');
                        } else {
                          addToast('Send Backward', 'Select an image, table, or shape first.', 'info');
                        }
                      }}
                    >
                      <SendBackwardIcon size={12} />
                      <span>Backward</span>
                    </button>
                  </div>

                  <button className="ribbon-tool-large" title="Selection Pane" onClick={onToggleNavPane}>
                    <SelectionPaneIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Selection</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Arrange</span></div>
              </div>
            </>
          )}

          {/* ===================== REFERENCES TAB ===================== */}
          {activeTab === 'references' && (
            <>
              {/* Group 1: Table of Contents */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('toc', e)}
                    title="Insert Automatic Table of Contents"
                  >
                    <TocIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Table of Contents</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  <div className="ribbon-group-column">
                    <button 
                      className="editing-row-btn" 
                      onClick={() => onFormat('formatBlock', 'h2')}
                      title="Add Selected Text to Table of Contents"
                    >
                      <AddTextTocIcon size={12} />
                      <span>Add Text</span>
                    </button>
                    <button 
                      className="editing-row-btn" 
                      onClick={onGenerateTableOfContents}
                      title="Update Table of Contents"
                    >
                      <UpdateTableIcon size={12} />
                      <span>Update Table</span>
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Table of Contents</span></div>
              </div>

              {/* Group 2: Footnotes */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={handleInsertFootnote}
                    title="Insert Footnote (Alt+Ctrl+F)"
                  >
                    <FootnoteIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Insert Footnote</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => onFormat('insertHTML', '<sup style="color:#0078d4; font-weight:bold;">[i]</sup>')}
                    title="Insert Endnote (Alt+Ctrl+D)"
                  >
                    <EndnoteIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Insert Endnote</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Footnotes</span></div>
              </div>

              {/* Group 3: Citations & Bibliography */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('citation', e)}
                    title="Insert Citation"
                  >
                    <InsertCitationIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Insert Citation</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  <div className="ribbon-group-column">
                    <button className="editing-row-btn" title="Manage Sources" onClick={(e) => toggleDropdown('bibliography', e)}>
                      <ManageSourcesIcon size={12} />
                      <span>Sources</span>
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <span style={{ fontSize: 10, color: '#605e5c' }}>Style:</span>
                      <select className="word-combobox" style={{ height: 18, fontSize: 10, width: 62 }}>
                        <option>APA 7th</option>
                        <option>MLA 8th</option>
                        <option>Chicago</option>
                        <option>IEEE</option>
                      </select>
                    </div>
                  </div>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('bibliography', e)}
                    title="Bibliography"
                  >
                    <BibliographyIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Bibliography</span>
                      <DownChevron size={6} />
                    </div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Citations & Bibliography</span></div>
              </div>

              {/* Group 4: Captions */}
              <div className="ribbon-group" style={{ borderRight: 'none' }}>
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => onFormat('insertHTML', '<p style="text-align:center; font-size:11px; color:#475569; font-style:italic; margin-top:4px;">Figure 1: Illustration Diagram</p>')}
                    title="Insert Caption"
                  >
                    <InsertCaptionIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Insert Caption</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Captions</span></div>
              </div>
            </>
          )}

          {/* ===================== MAILINGS TAB ===================== */}
          {activeTab === 'mailings' && (
            <>
              {/* Group 1: Create */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => onFormat('insertHTML', '<div style="margin:20px 0; padding:28px 36px; border:2px dashed #94a3b8; border-radius:6px; background:#fcfcfc; font-family:sans-serif; max-width:620px;"><div style="font-size:11px; color:#475569; margin-bottom:36px; font-weight:600;">RETURN ADDRESS<br>Office Studio Corporation<br>100 Executive Way, Suite 400<br>San Francisco, CA 94105</div><div style="font-size:14px; line-height:1.6; margin-left:120px; font-weight:600; color:#1e293b;">RECIPIENT NAME<br>Company Organization<br>123 Enterprise Blvd<br>New York, NY 10001</div></div><p><br></p>')}
                    title="Envelopes"
                  >
                    <EnvelopesIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Envelopes</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => onFormat('insertHTML', '<table style="width:100%; border-collapse:collapse; margin:16px 0;"><tbody><tr><td style="border:1px dashed #cbd5e1; padding:12px; width:33%; font-size:11px;"><strong>Avery 5160 Label 1</strong><br>Recipient Name<br>123 Main Street</td><td style="border:1px dashed #cbd5e1; padding:12px; width:33%; font-size:11px;"><strong>Avery 5160 Label 2</strong><br>Recipient Name<br>456 Oak Avenue</td><td style="border:1px dashed #cbd5e1; padding:12px; width:33%; font-size:11px;"><strong>Avery 5160 Label 3</strong><br>Recipient Name<br>789 Elm Road</td></tr><tr><td style="border:1px dashed #cbd5e1; padding:12px; font-size:11px;"><strong>Avery 5160 Label 4</strong><br>Recipient Name<br>101 Pine Blvd</td><td style="border:1px dashed #cbd5e1; padding:12px; font-size:11px;"><strong>Avery 5160 Label 5</strong><br>Recipient Name<br>202 Maple Lane</td><td style="border:1px dashed #cbd5e1; padding:12px; font-size:11px;"><strong>Avery 5160 Label 6</strong><br>Recipient Name<br>303 Cedar Court</td></tr></tbody></table><p><br></p>')}
                    title="Labels"
                  >
                    <LabelsIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Labels</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Create</span></div>
              </div>

              {/* Group 2: Start Mail Merge */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('mailMerge', e)}
                    title="Start Mail Merge"
                  >
                    <StartMailMergeIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Start Merge</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('recipients', e)}
                    title="Select Recipients"
                  >
                    <SelectRecipientsIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Recipients</span>
                      <DownChevron size={6} />
                    </div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Start Mail Merge</span></div>
              </div>

              {/* Group 3: Write & Insert Fields */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => onFormat('hiliteColor', '#fef08a')}
                    title="Highlight Merge Fields"
                  >
                    <HighlightMergeFieldsIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Highlight</span></div>
                  </button>

                  <div className="ribbon-group-column">
                    <button 
                      className="editing-row-btn" 
                      onClick={() => onFormat('insertText', '«AddressBlock»')}
                      title="Insert Address Block"
                    >
                      <AddressBlockIcon size={12} />
                      <span>Address Block</span>
                    </button>
                    <button 
                      className="editing-row-btn" 
                      onClick={() => onFormat('insertText', '«GreetingLine»')}
                      title="Insert Greeting Line"
                    >
                      <GreetingLineIcon size={12} />
                      <span>Greeting Line</span>
                    </button>
                  </div>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('mergeField', e)}
                    title="Insert Merge Field"
                  >
                    <InsertMergeFieldIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Insert Field</span>
                      <DownChevron size={6} />
                    </div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Write & Insert Fields</span></div>
              </div>

              {/* Group 4: Preview Results */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className={`ribbon-tool-large ${mailingsPreviewActive ? 'active' : ''}`}
                    onClick={handleToggleMailingsPreview}
                    title="Preview Results"
                  >
                    <PreviewResultsIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Preview</span></div>
                  </button>

                  <div className="ribbon-group-column" style={{ alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <button 
                        className="word-tool-btn" 
                        style={{ width: 18, height: 18, padding: 0 }}
                        onClick={() => setMailingsRecord(1)}
                        title="First Record"
                      >
                        |◀
                      </button>
                      <button 
                        className="word-tool-btn" 
                        style={{ width: 18, height: 18, padding: 0 }}
                        onClick={() => setMailingsRecord(Math.max(1, mailingsRecord - 1))}
                        title="Previous Record"
                      >
                        ◀
                      </button>
                      <input 
                        type="text" 
                        value={mailingsRecord} 
                        readOnly 
                        style={{ width: 20, height: 16, fontSize: 10, textAlign: 'center', border: '1px solid #d1d5db', borderRadius: 2 }}
                      />
                      <button 
                        className="word-tool-btn" 
                        style={{ width: 18, height: 18, padding: 0 }}
                        onClick={() => setMailingsRecord(mailingsRecord + 1)}
                        title="Next Record"
                      >
                        ▶
                      </button>
                      <button 
                        className="word-tool-btn" 
                        style={{ width: 18, height: 18, padding: 0 }}
                        onClick={() => setMailingsRecord(10)}
                        title="Last Record"
                      >
                        ▶|
                      </button>
                    </div>
                    <span style={{ fontSize: 9, color: '#605e5c' }}>Record {mailingsRecord} of 10</span>
                  </div>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Preview Results</span></div>
              </div>

              {/* Group 5: Finish */}
              <div className="ribbon-group" style={{ borderRight: 'none' }}>
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('finishMerge', e)}
                    title="Finish & Merge"
                  >
                    <FinishMergeIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Finish & Merge</span>
                      <DownChevron size={6} />
                    </div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Finish</span></div>
              </div>
            </>
          )}

          {/* ===================== REVIEW TAB ===================== */}
          {activeTab === 'review' && (
            <>
              {/* Group 1: Proofing */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="ribbon-tool-large" onClick={onOpenFindReplace} title="Spelling & Grammar">
                    <SpellingGrammarIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Editor</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => setShowThesaurusModal(true)}
                    title="Thesaurus"
                  >
                    <ThesaurusIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Thesaurus</span></div>
                  </button>

                  <button className="ribbon-tool-large" onClick={handleOpenWordCount} title="Word Count Statistics">
                    <WordCountIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Word Count</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => setShowWritingInsightsModal(true)}
                    title="Writing Insights — Readability, passive voice, style alerts"
                  >
                    <SpellingGrammarIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Insights</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => setShowAutoCorrectModal(true)}
                    title="AutoCorrect Options — Smart typography, replacements & capitalization"
                  >
                    <FluentEditorIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>AutoCorrect</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Proofing</span></div>
              </div>

              {/* Group 2: Speech */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="ribbon-tool-large" onClick={handleReadAloud} title="Read Aloud Document (Text to Speech)">
                    <ReadAloudIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Read Aloud</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Speech</span></div>
              </div>

              {/* Group 3: Accessibility & Language */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="ribbon-tool-large" onClick={() => setShowAccessibilityModal(true)} title="Check Accessibility">
                    <CheckAccessibilityIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Check Access.</span></div>
                  </button>

                  <div className="ribbon-group-column">
                    <button className="editing-row-btn" onClick={() => setShowTranslateModal(true)} title="Translate">
                      <TranslateIcon size={12} />
                      <span>Translate</span>
                    </button>
                    <button className="editing-row-btn" title="Proofing Language" onClick={() => addToast('Proofing Language', 'English (United States) active.', 'info')}>
                      <LanguageIcon size={12} />
                      <span>Language</span>
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Language</span></div>
              </div>

              {/* Group 4: Comments */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className={`ribbon-tool-large ${showComments ? 'active' : ''}`} 
                    onClick={() => {
                      // Get selection text as anchor
                      const sel = window.getSelection()?.toString() || undefined;
                      const anchorId = sel ? `comment-${Date.now()}` : undefined;
                      // Open sidebar
                      if (onToggleComments && !showComments) onToggleComments();
                      // Prompt for comment text
                      const commentText = prompt('Add a comment:', '');
                      if (commentText && commentText.trim() && onAddComment) {
                        onAddComment(commentText.trim(), sel, anchorId);
                      } else if (!commentText && onToggleComments) {
                        onToggleComments();
                      }
                    }}
                    title="New Comment"
                  >
                    <NewCommentIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>New Comment</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => {
                      if (onToggleComments) onToggleComments();
                    }}
                    title="Show/Hide Comments Panel"
                  >
                    <DeleteCommentIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>{showComments ? 'Hide Panel' : 'Show Panel'}</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Comments</span></div>
              </div>

              {/* Group 5: Tracking & Protect */}
              <div className="ribbon-group" style={{ borderRight: 'none' }}>
                <div className="ribbon-group-tools">
                  <button className="ribbon-tool-large" onClick={(e) => toggleDropdown('trackChanges', e)} title="Track Changes">
                    <TrackChangesIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Track</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  <div className="ribbon-group-column">
                    <button 
                      className="editing-row-btn" 
                      onClick={() => {
                        const bodies = document.querySelectorAll('.word-editor-body');
                        bodies.forEach(b => {
                          b.querySelectorAll('del, strike').forEach(d => d.remove());
                          b.querySelectorAll('ins').forEach(i => i.replaceWith(...Array.from(i.childNodes)));
                        });
                        onFormat('insertText', '');
                      }} 
                      title="Accept Change"
                    >
                      <AcceptChangesIcon size={12} />
                      <span>Accept</span>
                    </button>
                    <button 
                      className="editing-row-btn" 
                      onClick={() => {
                        const bodies = document.querySelectorAll('.word-editor-body');
                        bodies.forEach(b => {
                          b.querySelectorAll('ins').forEach(i => i.remove());
                          b.querySelectorAll('del, strike').forEach(d => d.replaceWith(...Array.from(d.childNodes)));
                        });
                        onFormat('insertText', '');
                      }} 
                      title="Reject Change"
                    >
                      <RejectChangesIcon size={12} />
                      <span>Reject</span>
                    </button>
                  </div>

                  <button 
                    className={`ribbon-tool-large ${isRestricted ? 'active' : ''}`} 
                    onClick={() => {
                      const newRestricted = !isRestricted;
                      setIsRestricted(newRestricted);
                      const editors = document.querySelectorAll('.word-editor-body');
                      editors.forEach(el => el.setAttribute('contenteditable', String(!newRestricted)));
                      addToast(
                        newRestricted ? 'Document Protected' : 'Document Unlocked',
                        newRestricted ? 'Document is now locked (Read-Only).' : 'Full editing unlocked.',
                        newRestricted ? 'warning' : 'success'
                      );
                    }} 
                    title="Restrict Editing"
                  >
                    <RestrictEditingIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Protect</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Tracking</span></div>
              </div>
            </>
          )}

          {/* ===================== VIEW TAB ===================== */}
          {activeTab === 'view' && (
            <>
              {/* Group 1: Views */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className={`ribbon-tool-large ${viewMode === 'read' ? 'active' : ''}`}
                    onClick={() => onViewModeChange?.('read')}
                    title="Read Mode"
                  >
                    <ReadModeIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Read Mode</span></div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${viewMode === 'print' ? 'active' : ''}`}
                    onClick={() => onViewModeChange?.('print')}
                    title="Print Layout"
                  >
                    <PrintLayoutIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Print Layout</span></div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${viewMode === 'web' ? 'active' : ''}`}
                    onClick={() => onViewModeChange?.('web')}
                    title="Web Layout"
                  >
                    <WebLayoutIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Web Layout</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Views</span></div>
              </div>

              {/* Group 2: Immersive */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => {
                      if (!document.fullscreenElement) {
                        document.documentElement.requestFullscreen().catch(() => {});
                      } else {
                        document.exitFullscreen().catch(() => {});
                      }
                    }}
                    title="Focus Mode (Full Screen)"
                  >
                    <FocusModeIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Focus</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => {
                      const pages = document.querySelectorAll('.office-word-page');
                      pages.forEach((p) => {
                        const page = p as HTMLElement;
                        page.style.backgroundColor = page.style.backgroundColor === 'rgb(244, 238, 224)' ? '#ffffff' : '#f4eee0';
                      });
                      addToast('Immersive Reader', 'Comfort reading theme toggled.', 'office');
                    }}
                    title="Immersive Reader"
                  >
                    <ImmersiveReaderIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Immersive</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Immersive</span></div>
              </div>

              {/* Group 3: Show */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <div className="ribbon-group-column" style={{ gap: 4 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, cursor: 'pointer', userSelect: 'none' }}>
                      <input 
                        type="checkbox" 
                        checked={showRuler} 
                        onChange={onToggleRuler} 
                      />
                      <span>Ruler</span>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, cursor: 'pointer', userSelect: 'none' }}>
                      <input 
                        type="checkbox" 
                        checked={showGridlines} 
                        onChange={() => {
                          const newShow = !showGridlines;
                          setShowGridlines(newShow);
                          const pages = document.querySelectorAll('.office-word-page');
                          pages.forEach((p) => {
                            const page = p as HTMLElement;
                            page.style.backgroundImage = newShow ? 'radial-gradient(#94a3b8 1.2px, transparent 1.2px)' : '';
                            page.style.backgroundSize = newShow ? '20px 20px' : '';
                          });
                        }} 
                      />
                      <span>Gridlines</span>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, cursor: 'pointer', userSelect: 'none' }}>
                      <input 
                        type="checkbox" 
                        checked={showNavPane} 
                        onChange={onToggleNavPane} 
                      />
                      <span>Navigation Pane</span>
                    </label>
                  </div>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Show</span></div>
              </div>

              {/* Group 4: Zoom */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={(e) => toggleDropdown('zoomDialog', e)}
                    title="Zoom Menu"
                  >
                    <ZoomIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>{zoom}%</span>
                      <DownChevron size={6} />
                    </div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${zoom === 100 ? 'active' : ''}`} 
                    onClick={() => onZoomChange?.(100)}
                    title="100% Zoom"
                  >
                    <ZoomIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>100%</span></div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${zoom === 75 ? 'active' : ''}`} 
                    onClick={() => onZoomChange?.(75)}
                    title="One Page (75%)"
                  >
                    <OnePageIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>One Page</span></div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${zoom === 60 ? 'active' : ''}`} 
                    onClick={() => onZoomChange?.(60)}
                    title="Multiple Pages (60%)"
                  >
                    <MultiplePagesIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Multiple</span></div>
                  </button>

                  <button 
                    className={`ribbon-tool-large ${zoom === 125 ? 'active' : ''}`} 
                    onClick={() => onZoomChange?.(125)}
                    title="Page Width (125%)"
                  >
                    <PageWidthIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Page Width</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Zoom</span></div>
              </div>

              {/* Group 5: Window */}
              <div className="ribbon-group" style={{ borderRight: 'none' }}>
                <div className="ribbon-group-tools">
                  <button className="ribbon-tool-large" onClick={() => window.open(window.location.href, '_blank')} title="New Window">
                    <NewWindowIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>New Window</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => {
                      const ws = document.querySelector('.word-workspace');
                      ws?.classList.toggle('split-view-active');
                      addToast('Split View', 'Document split preview toggled.', 'info');
                    }} 
                    title="Split Window"
                  >
                    <SplitWindowIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Split</span></div>
                  </button>

                  <button className="ribbon-tool-large" onClick={(e) => toggleDropdown('macros', e)} title="Macros (Alt+F8)">
                    <MacrosIcon size={20} />
                    <div className="ribbon-tool-large-label">
                      <span>Macros</span>
                      <DownChevron size={6} />
                    </div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Window</span></div>
              </div>
            </>
          )}

          {/* ===================== DEVELOPER TAB ===================== */}
          {activeTab === 'developer' && (
            <>
              {/* Group 1: Code */}
              <div className="ribbon-group" style={{ minWidth: 160 }}>
                <div className="ribbon-group-tools" style={{ gap: 4 }}>
                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => setShowVbaModal(true)} 
                    title="Visual Basic / Script Editor (Alt+F11)"
                  >
                    <VisualBasicIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Visual Basic</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => setShowVbaModal(true)} 
                    title="Macros (Alt+F8)"
                  >
                    <MacrosIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Macros</span></div>
                  </button>

                  <div className="ribbon-column" style={{ justifyContent: 'center', gap: 2 }}>
                    <button 
                      className="ribbon-tool-compact" 
                      onClick={() => addToast('Record Macro', 'Macro recording session initialized. Subsequent keystrokes are buffered.', 'info')} 
                      title="Record Macro"
                    >
                      <RecordMacroIcon size={14} />
                      <span className="ribbon-tool-text">Record Macro</span>
                    </button>
                    <button 
                      className="ribbon-tool-compact" 
                      onClick={() => addToast('Macro Security', 'Macro security: Enabled for signed scripts only (Protected Sandbox).', 'office')} 
                      title="Macro Security"
                    >
                      <MacroSecurityIcon size={14} />
                      <span className="ribbon-tool-text">Macro Security</span>
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Code</span></div>
              </div>

              {/* Group 2: Add-ins */}
              <div className="ribbon-group" style={{ minWidth: 70 }}>
                <div className="ribbon-group-tools">
                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => setShowAddInsModal(true)} 
                    title="Office Add-ins"
                  >
                    <FluentAddInsIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Add-ins</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Add-ins</span></div>
              </div>

              {/* Group 3: Controls (Matches WordCraft) */}
              <div className="ribbon-group" style={{ minWidth: 260 }}>
                <div className="ribbon-group-tools" style={{ gap: 6, alignItems: 'center' }}>
                  {/* Grid of 6 Content Control mini-buttons */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 26px)', gap: 3 }}>
                    <button 
                      className="ribbon-tool-icon-only" 
                      style={{ width: 26, height: 26, padding: 2 }}
                      onClick={() => onFormat('insertHTML', '<div class="office-content-control rich-text-control" style="border:1px dashed #2563EB; padding:6px 10px; margin:6px 0; background:rgba(37,99,235,0.04); border-radius:4px;"><span style="color:#2563EB; font-weight:600; font-size:11px; display:block; margin-bottom:2px;">[Rich Text Content Control]</span><div>Click or tap here to enter rich text.</div></div><p><br></p>')}
                      title="Rich Text Content Control"
                    >
                      <RichTextControlIcon size={16} />
                    </button>

                    <button 
                      className="ribbon-tool-icon-only" 
                      style={{ width: 26, height: 26, padding: 2 }}
                      onClick={() => onFormat('insertHTML', '<span class="office-content-control plain-text-control" style="border:1px dashed #64748B; padding:2px 8px; margin:0 2px; background:rgba(100,116,139,0.06); border-radius:3px; font-style:italic;">[Click here to enter text]</span>&nbsp;')}
                      title="Plain Text Content Control"
                    >
                      <PlainTextControlIcon size={16} />
                    </button>

                    <button 
                      className="ribbon-tool-icon-only" 
                      style={{ width: 26, height: 26, padding: 2 }}
                      onClick={() => onFormat('insertHTML', '<div class="office-content-control picture-control" style="border:2px dashed #0F6CBD; padding:16px; text-align:center; background:#F8FAFC; border-radius:6px; margin:8px 0; cursor:pointer;" onclick="this.querySelector(\'input\').click()"><span style="color:#0F6CBD; font-weight:600; font-size:12px;">📷 Click to select picture placeholder</span><input type="file" accept="image/*" style="display:none;" onchange="if(this.files[0]){const r=new FileReader();r.onload=e=>{this.parentElement.outerHTML=\'<img src=\\\'\'+e.target.result+\'\\\' style=\\\'max-width:100%; border-radius:4px; margin:8px auto; display:block;\\\' />\'};r.readAsDataURL(this.files[0]);}" /></div><p><br></p>')}
                      title="Picture Content Control"
                    >
                      <PictureControlIcon size={16} />
                    </button>

                    <button 
                      className="ribbon-tool-icon-only" 
                      style={{ width: 26, height: 26, padding: 2 }}
                      onClick={() => onFormat('insertHTML', '<span class="office-content-control checkbox-control" contenteditable="false" style="display:inline-flex; align-items:center; gap:6px; margin:2px 6px; user-select:none;"><input type="checkbox" style="cursor:pointer; width:15px; height:15px; accent-color:#0F6CBD;" /></span><span>Checkbox Item</span>&nbsp;')}
                      title="Check Box Content Control"
                    >
                      <CheckBoxControlIcon size={16} />
                    </button>

                    <button 
                      className="ribbon-tool-icon-only" 
                      style={{ width: 26, height: 26, padding: 2 }}
                      onClick={() => onFormat('insertHTML', '<span class="office-content-control combo-control" contenteditable="false" style="display:inline-block; margin:2px 4px;"><select style="padding:2px 6px; border:1px solid #CBD5E1; border-radius:4px; font-family:inherit; font-size:12px; background:#fff;"><option>Select an option...</option><option>Item 1</option><option>Item 2</option><option>Item 3</option></select></span>&nbsp;')}
                      title="Combo Box Content Control"
                    >
                      <ComboBoxControlIcon size={16} />
                    </button>

                    <button 
                      className="ribbon-tool-icon-only" 
                      style={{ width: 26, height: 26, padding: 2 }}
                      onClick={() => onFormat('insertHTML', '<span class="office-content-control date-control" contenteditable="false" style="display:inline-block; margin:2px 4px;"><input type="date" style="padding:2px 6px; border:1px solid #CBD5E1; border-radius:4px; font-family:inherit; font-size:12px; background:#fff;" /></span>&nbsp;')}
                      title="Date Picker Content Control"
                    >
                      <DatePickerControlIcon size={16} />
                    </button>
                  </div>

                  {/* Vertical separator */}
                  <div style={{ width: 1, height: 44, background: '#E2E8F0', margin: '0 2px' }} />

                  {/* Design Mode & Properties */}
                  <button 
                    className={`ribbon-tool-large ${isDesignMode ? 'active' : ''}`}
                    onClick={() => {
                      const next = !isDesignMode;
                      setIsDesignMode(next);
                      document.body.classList.toggle('word-design-mode-active', next);
                      addToast('Design Mode', next ? 'Design Mode enabled. Content control bounds visible.' : 'Design Mode disabled.', 'office');
                    }}
                    title="Design Mode: Highlight content controls and structural containers"
                  >
                    <DesignModeIcon size={20} active={isDesignMode} />
                    <div className="ribbon-tool-large-label"><span>Design Mode</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => setShowControlPropertiesModal(true)} 
                    title="Control & Document Properties"
                  >
                    <PropertiesIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Properties</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Controls</span></div>
              </div>

              {/* Group 4: Protect */}
              <div className="ribbon-group" style={{ borderRight: 'none', minWidth: 95 }}>
                <div className="ribbon-group-tools">
                  <button 
                    className={`ribbon-tool-large ${isRestricted ? 'active' : ''}`} 
                    onClick={() => {
                      const next = !isRestricted;
                      setIsRestricted(next);
                      addToast('Protect Document', next ? 'Editing restrictions active: Document is read-only.' : 'Document unprotected: Full editing restored.', 'warning');
                    }} 
                    title="Restrict Editing"
                  >
                    <RestrictEditingIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Restrict Editing</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Protect</span></div>
              </div>
            </>
          )}

          {/* ===================== HELP TAB ===================== */}
          {activeTab === 'help' && (
            <>
              <div className="ribbon-group" style={{ borderRight: 'none' }}>
                <div className="ribbon-group-tools">
                  <button className="ribbon-tool-large" onClick={() => setShowHelpModal(true)} title="Word Help (F1)">
                    <HelpIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Help</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => addToast('Contact Support', 'Connecting to Office 365 technical assistance...', 'office')} 
                    title="Contact Support"
                  >
                    <ContactSupportIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Support</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => addToast('Feedback Received', 'Thank you! Your feedback helps shape Office 365.', 'success')} 
                    title="Send Feedback"
                  >
                    <FeedbackSmileIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Feedback</span></div>
                  </button>

                  <button className="ribbon-tool-large" onClick={() => window.open('https://support.microsoft.com/word', '_blank')} title="Show Training">
                    <TrainingIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>Training</span></div>
                  </button>

                  <button 
                    className="ribbon-tool-large" 
                    onClick={() => setShowWhatsNewModal(true)} 
                    title="What's New"
                  >
                    <WhatsNewIcon size={20} />
                    <div className="ribbon-tool-large-label"><span>What's New</span></div>
                  </button>
                </div>
                <div className="ribbon-group-footer"><span className="ribbon-group-label">Help</span></div>
              </div>
            </>
          )}


          {openMenu && (
            <OfficeDropdown
              isOpen={Boolean(openMenu)}
              anchorRect={anchorRect}
              onClose={() => { setOpenMenu(null); setAnchorRect(null); }}
              width={
                openMenu === 'bullets' || openMenu === 'numbering' ? 280 :
                openMenu === 'header' || openMenu === 'footer' || openMenu === 'pageNumber' ? 260 :
                openMenu === 'underline' ? 240 :
                openMenu === 'fontColor' || openMenu === 'highlight' ? 240 :
                openMenu === 'spacing' ? 230 :
                openMenu === 'table' ? 210 :
                openMenu === 'symbol' ? 260 :
                openMenu === 'textBox' ? 290 :
                openMenu === 'citation' ? 260 :
                openMenu === 'bibliography' ? 300 :
                openMenu === 'toc' ? 290 :
                openMenu === 'pictures' ? 220 :
                openMenu === 'select' ? 180 :
                openMenu === 'find' ? 210 :
                openMenu === 'paste' ? 220 :
                openMenu === 'position' ? 200 :
                openMenu === 'wrapText' ? 190 :
                openMenu === 'finishMerge' ? 230 :
                openMenu === 'trackChanges' ? 220 :
                openMenu === 'macros' ? 210 :
                openMenu === 'zoomDialog' ? 180 : 220
              }
            >
              {openMenu === 'bullets' && (
                <BulletMenuContent
                  onSelect={(style) => {
                    onFormat('bulletStyle', style);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'numbering' && (
                <NumberingMenuContent
                  onSelect={(style) => {
                    onFormat('numberingStyle', style);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'underline' && (
                <UnderlineMenuContent
                  onSelect={(style) => {
                    onFormat('underlineStyle', style);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'fontColor' && (
                <OfficeColorPaletteContent
                  title="Font Color"
                  currentColor={activeFormatting?.fontColor}
                  onSelectColor={(color) => {
                    setFontColor(color);
                    onFormat('foreColor', color);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'highlight' && (
                <HighlightMenuContent
                  currentColor={activeFormatting?.highlightColor}
                  onSelectColor={(color) => {
                    setHighlightColor(color);
                    onFormat('hiliteColor', color);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'spacing' && (
                <LineSpacingMenuContent
                  currentSpacing={activeFormatting?.lineSpacing}
                  onSelectSpacing={(val) => {
                    onFormat('lineSpacing', val);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onAddSpaceBefore={() => {
                    onFormat('spacingBefore', '10');
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onRemoveSpaceAfter={() => {
                    onFormat('paragraphSpacing', '0');
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'table' && (
                <TableGridPickerContent
                  onSelectGrid={(r, c) => {
                    onInsertTable(r, c);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'symbol' && (
                <SymbolsMenuContent
                  onSelectSymbol={(sym) => {
                    onFormat('insertText', sym);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'case' && (
                <div>
                  <DropdownHeader title="Change Case" />
                  {[
                    ['sentence', 'Sentence case.'],
                    ['lower', 'lowercase'],
                    ['upper', 'UPPERCASE'],
                    ['title', 'Capitalize Each Word'],
                    ['toggle', 'tOGGLE cASE']
                  ].map(([val, label]) => (
                    <DropdownItem
                      key={val}
                      label={label}
                      onClick={() => {
                        onFormat('changeCase', val);
                        setOpenMenu(null);
                        setAnchorRect(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {openMenu === 'shading' && (
                <OfficeColorPaletteContent
                  title="Theme Shading"
                  onSelectColor={(color) => {
                    onFormat('shading', color);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'border' && (
                <div>
                  <DropdownHeader title="Borders" />
                  <DropdownItem label="Bottom Border" onClick={() => { onFormat('border', 'bottom'); setOpenMenu(null); setAnchorRect(null); }} />
                  <DropdownItem label="Top Border" onClick={() => { onFormat('border', 'top'); setOpenMenu(null); setAnchorRect(null); }} />
                  <DropdownItem label="Left Border" onClick={() => { onFormat('border', 'left'); setOpenMenu(null); setAnchorRect(null); }} />
                  <DropdownItem label="Right Border" onClick={() => { onFormat('border', 'right'); setOpenMenu(null); setAnchorRect(null); }} />
                  <DropdownDivider />
                  <DropdownItem label="No Border" onClick={() => { onFormat('border', 'none'); setOpenMenu(null); setAnchorRect(null); }} />
                  <DropdownItem label="All Borders" onClick={() => { onFormat('border', 'all'); setOpenMenu(null); setAnchorRect(null); }} />
                  <DropdownItem label="Outside Box Border" onClick={() => { onFormat('border', 'box'); setOpenMenu(null); setAnchorRect(null); }} />
                  <DropdownDivider />
                  <DropdownItem label="Horizontal Line" onClick={() => { onInsertHorizontalRule(); setOpenMenu(null); setAnchorRect(null); }} />
                </div>
              )}

              {openMenu === 'sort' && (
                <div>
                  <DropdownHeader title="Sort Paragraphs" />
                  <DropdownItem label="Sort Ascending (A → Z)" onClick={() => { onFormat('sort', 'asc'); setOpenMenu(null); setAnchorRect(null); }} />
                  <DropdownItem label="Sort Descending (Z → A)" onClick={() => { onFormat('sort', 'desc'); setOpenMenu(null); setAnchorRect(null); }} />
                </div>
              )}

              {openMenu === 'margins' && (
                <div>
                  <DropdownHeader title="Margins" />
                  <DropdownItem
                    label="Normal (Top 1″, Bottom 1″, Left 1″, Right 1″)"
                    active={pageSettings.margins.top === 1}
                    onClick={() => {
                      onUpdateSettings({ margins: { top: 1, bottom: 1, left: 1, right: 1 } });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem
                    label="Narrow (Top 0.5″, Bottom 0.5″, Left 0.5″, Right 0.5″)"
                    active={pageSettings.margins.top === 0.5}
                    onClick={() => {
                      onUpdateSettings({ margins: { top: 0.5, bottom: 0.5, left: 0.5, right: 0.5 } });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem
                    label="Compact (Top 0.75″, Bottom 0.75″, Left 0.75″, Right 0.75″)"
                    active={pageSettings.margins.top === 0.75 && pageSettings.margins.bottom === 0.75 && pageSettings.margins.left === 0.75 && pageSettings.margins.right === 0.75}
                    onClick={() => {
                      onUpdateSettings({ margins: { top: 0.75, bottom: 0.75, left: 0.75, right: 0.75 } });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem
                    label="Moderate (Top 1″, Bottom 1″, Left 0.75″, Right 0.75″)"
                    active={pageSettings.margins.left === 0.75}
                    onClick={() => {
                      onUpdateSettings({ margins: { top: 1, bottom: 1, left: 0.75, right: 0.75 } });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem
                    label="Wide (Top 1″, Bottom 1″, Left 2″, Right 2″)"
                    active={pageSettings.margins.left === 2}
                    onClick={() => {
                      onUpdateSettings({ margins: { top: 1, bottom: 1, left: 2, right: 2 } });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                </div>
              )}

              {openMenu === 'orientation' && (
                <div>
                  <DropdownHeader title="Page Orientation" />
                  <DropdownItem
                    label="Portrait (8.5″ × 11″)"
                    active={pageSettings.orientation === 'portrait'}
                    onClick={() => {
                      onUpdateSettings({ orientation: 'portrait' });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem
                    label="Landscape (11″ × 8.5″)"
                    active={pageSettings.orientation === 'landscape'}
                    onClick={() => {
                      onUpdateSettings({ orientation: 'landscape' });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                </div>
              )}

              {openMenu === 'size' && (
                <div>
                  <DropdownHeader title="Paper Size" />
                  {['Letter', 'A4', 'Legal', 'Executive'].map((sz) => (
                    <DropdownItem
                      key={sz}
                      label={sz === 'Letter' ? 'Letter (8.5″ × 11″)' : sz === 'A4' ? 'A4 (8.27″ × 11.69″)' : sz === 'Legal' ? 'Legal (8.5″ × 14″)' : 'Executive (7.25″ × 10.5″)'}
                      active={pageSettings.size === sz}
                      onClick={() => {
                        onUpdateSettings({ size: sz as any });
                        setOpenMenu(null);
                        setAnchorRect(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {openMenu === 'columns' && (
                <div>
                  <DropdownHeader title="Page Columns" />
                  <DropdownItem
                    label="One Column (Standard)"
                    active={!pageSettings.columns || pageSettings.columns === 1}
                    onClick={() => {
                      onUpdateSettings({ ...pageSettings, columns: 1, columnRule: false });
                      addToast('Layout', 'Document layout set to 1 column.', 'office');
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem
                    label="Two Columns"
                    active={pageSettings.columns === 2 && !pageSettings.columnRule}
                    onClick={() => {
                      onUpdateSettings({ ...pageSettings, columns: 2, columnRule: false });
                      addToast('Layout', 'Document layout set to 2 columns.', 'office');
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem
                    label="Two Columns with Divider Line"
                    active={pageSettings.columns === 2 && pageSettings.columnRule === true}
                    onClick={() => {
                      onUpdateSettings({ ...pageSettings, columns: 2, columnRule: true });
                      addToast('Layout', 'Document set to 2 columns with divider line.', 'office');
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem
                    label="Three Columns"
                    active={pageSettings.columns === 3 && !pageSettings.columnRule}
                    onClick={() => {
                      onUpdateSettings({ ...pageSettings, columns: 3, columnRule: false });
                      addToast('Layout', 'Document layout set to 3 columns.', 'office');
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem
                    label="Three Columns with Divider Line"
                    active={pageSettings.columns === 3 && pageSettings.columnRule === true}
                    onClick={() => {
                      onUpdateSettings({ ...pageSettings, columns: 3, columnRule: true });
                      addToast('Layout', 'Document set to 3 columns with divider line.', 'office');
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                </div>
              )}

              {openMenu === 'cover' && (
                <div>
                  <DropdownHeader title="Cover Pages" />
                  <DropdownItem
                    label="Modern Executive Cover"
                    onClick={() => {
                      onFormat('insertHTML', '<div style="page-break-after:always; padding:60px 40px; background:#f0f9ff; border-left:8px solid #0078d4; margin-bottom:40px;"><h1 style="font-size:32px; color:#0f6cbd; margin-bottom:12px;">ANNUAL REPORT</h1><p style="font-size:16px; color:#64748b;">Subtitle / Document Abstract</p><p style="margin-top:60px; font-size:12px; color:#94a3b8;">Author: Sai Venkat • 2026</p></div>');
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem
                    label="Formal Serif Cover"
                    onClick={() => {
                      onFormat('insertHTML', '<div style="page-break-after:always; padding:80px 40px; text-align:center; border:2px solid #334155; margin-bottom:40px;"><h1 style="font-size:36px; letter-spacing:4px; font-family:serif;">DOCUMENT TITLE</h1><p style="font-size:14px; color:#64748b; margin-top:20px;">Formal Whitepaper Publication</p></div>');
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                </div>
              )}

              {openMenu === 'themes' && (
                <div>
                  <DropdownHeader title="Built-in Document Themes" />
                  {['Office (Default)', 'Facet (Editorial)', 'Integral (Modern)', 'Ion (Vibrant)', 'Organic (Earth)', 'Retrospect (Classic)'].map(t => (
                    <DropdownItem
                      key={t}
                      label={t}
                      onClick={() => {
                        handleSelectTheme(t.toLowerCase().split(' ')[0]);
                        setOpenMenu(null);
                        setAnchorRect(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {openMenu === 'themeColors' && (
                <div>
                  <DropdownHeader title="Theme Color Palettes" />
                  {[
                    ['Office Standard', '#0078d4'],
                    ['Warm Bronze', '#d97706'],
                    ['Cool Teal', '#0d9488'],
                    ['Greyscale', '#475569'],
                    ['Executive Navy', '#1e3a8a'],
                    ['Emerald Green', '#047857']
                  ].map(([name, col]) => (
                    <DropdownItem
                      key={name}
                      icon={<span style={{ display:'inline-block', width:12, height:12, background:col, borderRadius:2 }} />}
                      label={name}
                      onClick={() => {
                        onFormat('foreColor', col);
                        setOpenMenu(null);
                        setAnchorRect(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {openMenu === 'themeFonts' && (
                <div>
                  <DropdownHeader title="Theme Font Pairings" />
                  {[
                    ['Aptos / Calibri', 'Aptos, Calibri, sans-serif'],
                    ['Georgia / Garamond', 'Georgia, serif'],
                    ['Arial / Helvetica', 'Arial, sans-serif'],
                    ['Segoe UI / Segoe UI Light', 'Segoe UI, sans-serif']
                  ].map(([name, font]) => (
                    <DropdownItem
                      key={name}
                      label={name}
                      onClick={() => {
                        onFormat('fontName', font);
                        setOpenMenu(null);
                        setAnchorRect(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {openMenu === 'themeSpacing' && (
                <div>
                  <DropdownHeader title="Paragraph Spacing Themes" />
                  {[
                    ['Compact (4pt)', '4'],
                    ['Tight (6pt)', '6'],
                    ['Normal (8pt)', '8'],
                    ['Open (12pt)', '12'],
                    ['Double (20pt)', '20']
                  ].map(([l, v]) => (
                    <DropdownItem
                      key={l}
                      label={l}
                      onClick={() => {
                        onFormat('paragraphSpacing', v);
                        setOpenMenu(null);
                        setAnchorRect(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {openMenu === 'watermark' && (
                <div>
                  <DropdownHeader title="Document Watermark" />
                  {[
                    ['No Watermark', ''],
                    ['CONFIDENTIAL', 'CONFIDENTIAL'],
                    ['DRAFT', 'DRAFT'],
                    ['DO NOT COPY', 'DO NOT COPY'],
                    ['SAMPLE', 'SAMPLE'],
                    ['URGENT', 'URGENT']
                  ].map(([l, v]) => (
                    <DropdownItem
                      key={l}
                      label={l}
                      onClick={() => {
                        handleSetWatermark(v);
                        setOpenMenu(null);
                        setAnchorRect(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {openMenu === 'pageColor' && (
                <div>
                  <DropdownHeader title="Page Background Color" />
                  {[
                    ['White', '#ffffff'],
                    ['Light Ivory', '#faf7f2'],
                    ['Pale Gray', '#f3f4f6'],
                    ['Soft Blue', '#eff6ff'],
                    ['Mint Tint', '#f0fdf4'],
                    ['Dark Slate', '#1e293b']
                  ].map(([l, c]) => (
                    <DropdownItem
                      key={l}
                      icon={<span style={{ display:'inline-block', width:12, height:12, background:c, border:'1px solid #999', borderRadius:2 }} />}
                      label={l}
                      onClick={() => {
                        handleSetPageColor(c);
                        setOpenMenu(null);
                        setAnchorRect(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {openMenu === 'pageBorder' && (
                <div>
                  <DropdownHeader title="Page Border" />
                  {[
                    ['No Border', 'none'],
                    ['Box Border', 'box'],
                    ['Double Border', 'double'],
                    ['Shadow Border', 'shadow']
                  ].map(([l, v]) => (
                    <DropdownItem
                      key={l}
                      label={l}
                      onClick={() => {
                        handleSetPageBorder(v);
                        setOpenMenu(null);
                        setAnchorRect(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {openMenu === 'mailMerge' && (
                <div>
                  <DropdownHeader title="Start Mail Merge" />
                  {['Letters', 'Email Messages', 'Envelopes', 'Labels', 'Directory'].map(m => (
                    <DropdownItem
                      key={m}
                      label={m}
                      onClick={() => {
                        addToast('Start Mail Merge', `Merge format selected: ${m}`, 'office');
                        setOpenMenu(null);
                        setAnchorRect(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {openMenu === 'recipients' && (
                <div>
                  <DropdownHeader title="Select Recipients" />
                  {['Type a New List...', 'Use an Existing List...', 'Choose from Outlook Contacts...'].map(r => (
                    <DropdownItem
                      key={r}
                      label={r}
                      onClick={() => {
                        addToast('Select Recipients', `Connected data source: ${r}`, 'info');
                        setOpenMenu(null);
                        setAnchorRect(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {openMenu === 'mergeField' && (
                <div>
                  <DropdownHeader title="Insert Merge Field" />
                  {['First_Name', 'Last_Name', 'Company', 'Address', 'Email', 'City', 'Phone'].map(f => (
                    <DropdownItem
                      key={f}
                      label={`«${f}»`}
                      onClick={() => {
                        onFormat('insertText', `«${f}»`);
                        setOpenMenu(null);
                        setAnchorRect(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {openMenu === 'header' && (
                <div>
                  <DropdownHeader title="Header Options" />
                  <DropdownItem 
                    label="Standard (Title Left)" 
                    active={Boolean(header?.enabled && header.align !== 'center' && header.align !== 'split')}
                    onClick={() => {
                      onUpdateHeader?.({ enabled: true, text: header?.text || 'Document Title', align: 'left' });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem 
                    label="Three Columns (Title / Subject / Date)" 
                    active={header?.align === 'split'}
                    onClick={() => {
                      onUpdateHeader?.({ enabled: true, text: 'Document Title | Draft | ' + new Date().toLocaleDateString(), align: 'split' });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem 
                    label="Centered Header" 
                    active={header?.align === 'center'}
                    onClick={() => {
                      onUpdateHeader?.({ enabled: true, text: header?.text || 'Header Note', align: 'center' });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem 
                    label={header?.showPageNumber ? '✓ Page Number Enabled' : 'Include Page Number in Header'}
                    onClick={() => {
                      onUpdateHeader?.({ ...(header || { enabled: true }), enabled: true, text: header?.text || 'Document Title', showPageNumber: !header?.showPageNumber });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownDivider />
                  <DropdownItem 
                    label="Edit Header Text" 
                    onClick={() => {
                      setOpenMenu(null);
                      setAnchorRect(null);
                      const zone = document.querySelector('.page-header-zone') as HTMLElement;
                      zone?.click();
                      setTimeout(() => {
                        const input = document.querySelector('.header-inline-input') as HTMLInputElement;
                        input?.focus();
                      }, 50);
                    }}
                  />
                  <DropdownItem 
                    label="Remove Header" 
                    danger
                    onClick={() => {
                      onUpdateHeader?.({ enabled: false, text: '', showPageNumber: false });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                </div>
              )}

              {openMenu === 'footer' && (
                <div>
                  <DropdownHeader title="Footer Options" />
                  <DropdownItem 
                    label="Standard (Page Number Right)" 
                    active={Boolean(footer?.enabled && footer?.showPageNumber && footer?.align === 'right')}
                    onClick={() => {
                      onUpdateFooter?.({ enabled: true, text: footer?.text || '', showPageNumber: true, align: 'right' });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem 
                    label="Confidential (Centered Note)" 
                    active={footer?.align === 'center'}
                    onClick={() => {
                      onUpdateFooter?.({ enabled: true, text: 'CONFIDENTIAL — Internal Use Only', showPageNumber: false, align: 'center' });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem 
                    label="Split (Document Name / Page Number)" 
                    active={footer?.align === 'split'}
                    onClick={() => {
                      onUpdateFooter?.({ enabled: true, text: 'Office Suite Document', showPageNumber: true, align: 'split' });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownDivider />
                  <DropdownItem 
                    label="Edit Footer Text" 
                    onClick={() => {
                      setOpenMenu(null);
                      setAnchorRect(null);
                      const zone = document.querySelector('.page-footer-zone') as HTMLElement;
                      zone?.click();
                      setTimeout(() => {
                        const input = document.querySelector('.footer-inline-input') as HTMLInputElement;
                        input?.focus();
                      }, 50);
                    }}
                  />
                  <DropdownItem 
                    label="Remove Footer" 
                    danger
                    onClick={() => {
                      onUpdateFooter?.({ enabled: false, text: '', showPageNumber: false });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                </div>
              )}

              {openMenu === 'pageNumber' && (
                <div>
                  <DropdownHeader title="Page Number Placement" />
                  <DropdownItem 
                    label="Bottom of Page - Right" 
                    active={Boolean(footer?.showPageNumber && footer?.align === 'right')}
                    onClick={() => {
                      onUpdateFooter?.({ ...(footer || { enabled: true }), enabled: true, showPageNumber: true, align: 'right' });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem 
                    label="Bottom of Page - Center" 
                    active={Boolean(footer?.showPageNumber && footer?.align === 'center')}
                    onClick={() => {
                      onUpdateFooter?.({ ...(footer || { enabled: true }), enabled: true, showPageNumber: true, align: 'center' });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownItem 
                    label="Top of Page - Right" 
                    active={Boolean(header?.showPageNumber && header?.align === 'right')}
                    onClick={() => {
                      onUpdateHeader?.({ ...(header || { enabled: true }), enabled: true, showPageNumber: true, align: 'right' });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                  <DropdownDivider />
                  <DropdownItem 
                    label="Remove Page Numbers" 
                    danger
                    onClick={() => {
                      if (footer) onUpdateFooter?.({ ...footer, showPageNumber: false });
                      if (header) onUpdateHeader?.({ ...header, showPageNumber: false });
                      setOpenMenu(null);
                      setAnchorRect(null);
                    }}
                  />
                </div>
              )}

              {openMenu === 'zoomDialog' && (
                <div>
                  <DropdownHeader title="Zoom Level" />
                  {[200, 150, 125, 100, 75, 50].map((z) => (
                    <DropdownItem
                      key={z}
                      label={`${z}%${z === 100 ? ' (Default)' : ''}`}
                      active={zoom === z}
                      onClick={() => {
                        onZoomChange?.(z);
                        setOpenMenu(null);
                        setAnchorRect(null);
                      }}
                    />
                  ))}
                </div>
              )}

              {openMenu === 'textBox' && (
                <TextBoxMenuContent
                  onSelect={(html) => {
                    onFormat('insertHTML', html);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'citation' && (
                <CitationMenuContent
                  onInsert={(citationHtml) => {
                    onFormat('insertHTML', citationHtml);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'bibliography' && (
                <BibliographyMenuContent
                  onSelect={(bibHtml) => {
                    onFormat('insertHTML', bibHtml);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'pictures' && (
                <PicturesMenuContent
                  onSelectDevice={() => {
                    onInsertImage();
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onSelectStock={() => {
                    onOpenIconsDialog?.();
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onSelectUrl={(url) => {
                    onFormat('insertImage', url);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onOpenUrlModal={() => {
                    setShowImageUrlModal(true);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'toc' && (
                <TableOfContentsMenuContent
                  onAuto1={() => {
                    onGenerateTableOfContents();
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onAuto2={() => {
                    onGenerateTableOfContents();
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onManual={() => {
                    onFormat('insertHTML', `
                      <div style="margin:24px 0; padding:16px; border:1px solid #e2e8f0; border-radius:4px; background:#f8fafc;">
                        <h2 style="font-size:16px; font-weight:bold; color:#185abd; margin-bottom:12px;">Contents</h2>
                        <div style="display:flex; justify-content:space-between; border-bottom:1px dotted #cbd5e1; padding:4px 0; font-size:13px;"><span>Chapter 1: Overview</span><span>1</span></div>
                        <div style="display:flex; justify-content:space-between; border-bottom:1px dotted #cbd5e1; padding:4px 0; font-size:13px;"><span>Chapter 2: Core Architecture</span><span>5</span></div>
                        <div style="display:flex; justify-content:space-between; border-bottom:1px dotted #cbd5e1; padding:4px 0; font-size:13px;"><span>Chapter 3: Future Outlook</span><span>12</span></div>
                      </div><p><br></p>
                    `);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onRemove={() => {
                    const tocs = document.querySelectorAll('.word-editor-body .table-of-contents, .word-editor-body [title*="Table of Contents"]');
                    tocs.forEach(el => el.remove());
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'select' && (
                <SelectMenuContent
                  onSelectAll={() => {
                    onFormat('selectAll');
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onSelectParagraph={() => {
                    const sel = window.getSelection();
                    if (sel && sel.anchorNode) {
                      const p = (sel.anchorNode as HTMLElement).closest?.('p, h1, h2, h3, li') || sel.anchorNode.parentElement;
                      if (p) {
                        const range = document.createRange();
                        range.selectNodeContents(p);
                        sel.removeAllRanges();
                        sel.addRange(range);
                      }
                    }
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onSelectObjects={() => {
                    const objs = document.querySelectorAll('.word-editor-body img, .word-editor-body table');
                    objs.forEach(el => (el as HTMLElement).style.outline = '2px dashed #0f6cbd');
                    setTimeout(() => {
                      objs.forEach(el => (el as HTMLElement).style.outline = '');
                    }, 2500);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onOpenSelectionPane={() => {
                    onToggleNavPane?.();
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'find' && (
                <FindMenuContent
                  onFind={() => {
                    onOpenFindReplace();
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onAdvancedFind={() => {
                    onOpenFindReplace();
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onGoTo={() => {
                    setShowGoToModal(true);
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'paste' && (
                <PasteMenuContent
                  onPasteKeepSource={() => {
                    if (onPaste) onPaste('source');
                    else navigator.clipboard.readText().then(text => { if (text) onFormat('insertText', text); }).catch(() => document.execCommand('paste'));
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onPasteMerge={() => {
                    if (onPaste) onPaste('merge');
                    else navigator.clipboard.readText().then(text => { if (text) onFormat('insertText', text); }).catch(() => document.execCommand('paste'));
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onPasteTextOnly={() => {
                    if (onPaste) onPaste('text');
                    else navigator.clipboard.readText().then(text => { if (text) onFormat('insertText', text); }).catch(() => document.execCommand('paste'));
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'position' && (
                <PositionMenuContent
                  onSelectPosition={(pos) => {
                    const sel = window.getSelection();
                    const el = sel?.anchorNode?.parentElement?.closest('img, table, div') as HTMLElement;
                    if (el) {
                      if (pos === 'top-left' || pos === 'middle-left') el.style.float = 'left';
                      else if (pos === 'top-right' || pos === 'middle-right') el.style.float = 'right';
                      else if (pos === 'top-center' || pos === 'middle-center' || pos === 'bottom-center') {
                        el.style.float = 'none';
                        el.style.margin = '12px auto';
                        el.style.display = 'block';
                      } else {
                        el.style.float = 'none';
                        el.style.display = 'inline';
                      }
                    }
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'wrapText' && (
                <WrapTextMenuContent
                  onSelectWrap={(wrap) => {
                    const sel = window.getSelection();
                    const el = sel?.anchorNode?.parentElement?.closest('img, table, div') as HTMLElement;
                    if (el) {
                      if (wrap === 'square' || wrap === 'tight') {
                        el.style.float = 'left';
                        el.style.margin = '8px 14px 8px 0';
                      } else if (wrap === 'top-bottom') {
                        el.style.float = 'none';
                        el.style.display = 'block';
                        el.style.margin = '14px 0';
                      } else if (wrap === 'behind') {
                        el.style.position = 'relative';
                        el.style.zIndex = '0';
                        el.style.opacity = '0.75';
                      } else {
                        el.style.float = 'none';
                        el.style.display = 'inline-block';
                      }
                    }
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'finishMerge' && (
                <FinishMergeMenuContent
                  onEditIndividual={() => {
                    addToast('Merge Output', 'Generated batch of 10 individual letters for editing.', 'success');
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onPrint={() => {
                    window.print();
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onSendEmail={() => {
                    addToast('Email Dispatch', 'Emails dispatched to 10 mail merge recipient addresses.', 'success');
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onExportPdf={() => {
                    window.print();
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'trackChanges' && (
                <TrackChangesMenuContent
                  onSelect={(mode) => {
                    addToast('Track Changes', `Tracking mode set to: ${mode}`, 'info');
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}

              {openMenu === 'macros' && (
                <MacrosMenuContent
                  onViewMacros={() => {
                    addToast('Macros', 'Visual Basic runtime active. 0 active macros found in document.', 'info');
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onRecordMacro={() => {
                    addToast('Macro Recorder', 'Macro recording started. Document actions will be logged.', 'office');
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                  onSecurity={() => {
                    addToast('Trust Center', 'Macro Security: Standard Trust Center digital signature policy active.', 'info');
                    setOpenMenu(null);
                    setAnchorRect(null);
                  }}
                />
              )}
            </OfficeDropdown>
          )}

          {/* Far Right: Ribbon Collapse Chevron */}
          <div className="ribbon-collapse-zone">
            <button 
              className="word-tool-btn" 
              onClick={() => setIsRibbonCollapsed(!isRibbonCollapsed)}
              title="Ribbon Display Options"
              style={{ width: 22, height: 22 }}
            >
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Word Count Modal */}
      {showWordCountModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }} onClick={() => setShowWordCountModal(false)}>
          <div 
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 6,
              boxShadow: '0 8px 30px rgba(0,0,0,0.2)',
              width: 320,
              padding: 16,
              fontSize: 12,
              color: '#242424'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontWeight: 600, fontSize: 14 }}>Word Count</span>
              <button 
                onClick={() => setShowWordCountModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
              >
                <X size={14} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px 12px', marginBottom: 16 }}>
              <span>Pages</span><span style={{ fontWeight: 600 }}>1</span>
              <span>Words</span><span style={{ fontWeight: 600 }}>{wordCountStats.words}</span>
              <span>Characters (no spaces)</span><span style={{ fontWeight: 600 }}>{wordCountStats.charsNoSpaces}</span>
              <span>Characters (with spaces)</span><span style={{ fontWeight: 600 }}>{wordCountStats.charsWithSpaces}</span>
              <span>Paragraphs</span><span style={{ fontWeight: 600 }}>{wordCountStats.paras}</span>
              <span>Lines</span><span style={{ fontWeight: 600 }}>{Math.max(1, wordCountStats.paras * 3)}</span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <button 
                className="word-tool-btn" 
                style={{ height: 26, padding: '0 16px', background: '#0078d4', color: '#fff', border: 'none' }}
                onClick={() => setShowWordCountModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help Modal */}
      {showHelpModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }} onClick={() => setShowHelpModal(false)}>
          <div 
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 6,
              boxShadow: '0 8px 30px rgba(0,0,0,0.2)',
              width: 440,
              padding: 20,
              fontSize: 12,
              color: '#242424'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontWeight: 600, fontSize: 15, color: '#185abd' }}>Microsoft Word 365 Help</span>
              <button 
                onClick={() => setShowHelpModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
              >
                <X size={14} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
              <div>
                <strong>Keyboard Shortcuts:</strong>
                <ul style={{ paddingLeft: 18, marginTop: 4, lineHeight: 1.6 }}>
                  <li><code>Ctrl+B</code> / <code>Ctrl+I</code> / <code>Ctrl+U</code>: Bold / Italic / Underline</li>
                  <li><code>Ctrl+L</code> / <code>Ctrl+E</code> / <code>Ctrl+R</code> / <code>Ctrl+J</code>: Alignments</li>
                  <li><code>Ctrl+K</code>: Insert Hyperlink</li>
                  <li><code>Ctrl+F</code> / <code>Ctrl+H</code>: Find / Replace</li>
                  <li><code>Ctrl+Enter</code>: Insert Page Break</li>
                </ul>
              </div>
              <div>
                <strong>Ribbon Navigation:</strong>
                <p style={{ marginTop: 4, color: '#616161' }}>
                  Use tabs: <strong>Home</strong> for typography and paragraph layout, <strong>Insert</strong> for tables, shapes, charts, and media, <strong>Draw</strong> for inking, <strong>Design</strong> for themes and page background, <strong>Layout</strong> for margins and columns, <strong>References</strong> for table of contents and footnotes, <strong>Mailings</strong> for mail merge, <strong>Review</strong> for proofing and comments, and <strong>View</strong> for display modes.
                </p>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <button 
                className="word-tool-btn" 
                style={{ height: 26, padding: '0 16px', background: '#0078d4', color: '#fff', border: 'none' }}
                onClick={() => setShowHelpModal(false)}
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Office Add-ins Modal */}
      {showAddInsModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.4)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: 8,
            boxShadow: '0 16px 40px rgba(0,0,0,0.25)',
            padding: 20,
            width: 480,
            maxHeight: '80vh',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FluentAddInsIcon size={24} />
                <span style={{ fontSize: 16, fontWeight: 700 }}>Office Add-ins for Word</span>
              </div>
              <button onClick={() => setShowAddInsModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto' }}>
              {[
                { title: 'Wikipedia Reference Lookup', desc: 'Search and cite verified Wikipedia articles directly in your document', author: 'Wikimedia' },
                { title: 'Pexels High-Res Photos', desc: 'Find free beautiful photos to enhance your documents and articles', author: 'Pexels' },
                { title: 'QR4Office Code Generator', desc: 'Generate high-res QR codes seamlessly into your Word pages', author: 'OfficeLabs' },
                { title: 'DeepL Document Translator', desc: 'Instant AI translation with full paragraph formatting preservation', author: 'DeepL SE' },
                { title: 'MathType Equation Editor', desc: 'Write mathematical notation and equations with LaTeX and MathML', author: 'WIRIS' }
              ].map((addin) => (
                <div key={addin.title} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, border: '1px solid #e5e7eb', borderRadius: 6 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{addin.title}</div>
                    <div style={{ fontSize: 11, color: '#616161', marginTop: 2 }}>{addin.desc}</div>
                  </div>
                  <button 
                    style={{
                      padding: '4px 14px',
                      backgroundColor: '#0f6cbd',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: 4,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }} 
                    onClick={() => {
                      addToast('Office Add-in', `${addin.title} enabled for Word!`, 'success');
                      setShowAddInsModal(false);
                    }}
                  >
                    Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Thesaurus Modal */}
      <ThesaurusModal
        isOpen={showThesaurusModal}
        initialWord={window.getSelection()?.toString() || 'strategy'}
        onClose={() => setShowThesaurusModal(false)}
        onApplySynonym={(synonym) => onFormat('insertText', synonym)}
      />

      {/* Accessibility Modal */}
      <AccessibilityModal
        isOpen={showAccessibilityModal}
        onClose={() => setShowAccessibilityModal(false)}
      />

      {/* Translate Modal */}
      <TranslateModal
        isOpen={showTranslateModal}
        selectedText={window.getSelection()?.toString() || ''}
        onClose={() => setShowTranslateModal(false)}
        onApplyTranslation={(translated) => onFormat('insertText', translated)}
      />

      {/* What's New Modal */}
      <WhatsNewModal
        isOpen={showWhatsNewModal}
        onClose={() => setShowWhatsNewModal(false)}
      />

      {/* Insert Hyperlink Modal */}
      <InsertHyperlinkModal
        isOpen={showHyperlinkModal}
        initialText={window.getSelection()?.toString() || ''}
        onClose={() => setShowHyperlinkModal(false)}
        onInsert={(url, text) => {
          if (text && text !== url) {
            onFormat('insertHTML', `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color:#0f6cbd; text-decoration:underline;">${text}</a>`);
          } else {
            onFormat('createLink', url);
          }
        }}
      />

      {/* Online Image Modal */}
      <InsertImageUrlModal
        isOpen={showImageUrlModal}
        onClose={() => setShowImageUrlModal(false)}
        onInsert={(url) => {
          onFormat('insertHTML', `<img src="${url}" style="max-width:100%; height:auto; margin:12px auto; display:block; border-radius:4px;" alt="Inserted Image" />`);
        }}
      />

      {/* Go To Modal */}
      <GoToModal
        isOpen={showGoToModal}
        onClose={() => setShowGoToModal(false)}
        onNavigate={(target) => {
          const num = parseInt(target, 10);
          if (!isNaN(num)) {
            const pages = document.querySelectorAll('.office-word-page');
            const pageEl = pages[num - 1] || pages[0];
            if (pageEl) {
              pageEl.scrollIntoView({ behavior: 'smooth' });
              return;
            }
          }
          const headings = Array.from(document.querySelectorAll('.word-editor-body h1, .word-editor-body h2, .word-editor-body h3'));
          const found = headings.find(h => (h.textContent || '').toLowerCase().includes(target.toLowerCase()));
          if (found) {
            found.scrollIntoView({ behavior: 'smooth' });
          }
        }}
      />

      {/* Writing Insights Modal */}
      <WritingInsightsModal
        isOpen={showWritingInsightsModal}
        onClose={() => setShowWritingInsightsModal(false)}
        text={Array.from(document.querySelectorAll('.word-editor-body')).map(e => e.textContent || '').join(' ')}
      />

      {/* AutoCorrect Options Modal */}
      <AutoCorrectModal
        isOpen={showAutoCorrectModal}
        onClose={() => setShowAutoCorrectModal(false)}
        onSaveConfig={() => addToast('AutoCorrect Updated', 'Typographic and auto-replacement rules saved.', 'success')}
      />

      {/* Floating Read Aloud Player Bar */}
      <WordReadAloudBar
        isOpen={showReadAloudBar}
        text={readAloudText}
        onClose={() => setShowReadAloudBar(false)}
      />

      {/* Visual Basic / Developer Script Console Modal */}
      {showVbaModal && (
        <div className="office-modal-overlay" onClick={() => setShowVbaModal(false)}>
          <div className="office-modal-content" style={{ width: 640, maxWidth: '92vw' }} onClick={e => e.stopPropagation()}>
            <div className="office-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <VisualBasicIcon size={20} />
                <h3 style={{ margin: 0, fontSize: 16 }}>Developer Console & Macro Automation</h3>
              </div>
              <button className="office-modal-close" onClick={() => setShowVbaModal(false)}><X size={18} /></button>
            </div>
            <div className="office-modal-body" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ margin: 0, fontSize: 13, color: '#475569' }}>
                Run JavaScript macros and OpenXML document automation directly against the active Word document model.
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="office-btn office-btn-secondary"
                  onClick={() => {
                    const editor = document.querySelector('.word-editor-body');
                    const text = editor ? editor.textContent || '' : '';
                    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
                    const paras = editor ? editor.querySelectorAll('p, h1, h2, h3, li, table').length : 0;
                    addToast('DOM Inspection', `Analyzed ${paras} elements, ${words} words. Structure: valid OpenXML.`, 'office');
                  }}
                >
                  Inspect DOM Nodes
                </button>
                <button
                  className="office-btn office-btn-secondary"
                  onClick={() => {
                    onFormat('insertHTML', '<div style="margin: 16px 0; padding: 12px 16px; border-left: 4px solid #0f6cbd; background: #f0f7ff; font-family: monospace; font-size: 13px;"><strong>// Macro Timestamp:</strong> ' + new Date().toISOString() + '</div><p><br></p>');
                    addToast('Macro Executed', 'Timestamped log block inserted into active document.', 'success');
                    setShowVbaModal(false);
                  }}
                >
                  Insert Macro Stamp
                </button>
                <button
                  className="office-btn office-btn-secondary"
                  onClick={() => {
                    onFormat('insertHTML', '<div style="margin-top:24px; border-top:1px solid #cbd5e1; padding-top:12px; display:flex; justify-content:space-between; font-size:12px; color:#64748b;"><span>Approved by: _______________________</span><span>Date: ' + new Date().toLocaleDateString() + '</span></div><p><br></p>');
                    addToast('Macro Executed', 'Executive sign-off section inserted.', 'success');
                    setShowVbaModal(false);
                  }}
                >
                  Insert Sign-off Block
                </button>
              </div>
              <div style={{ background: '#1e1e1e', color: '#e2e8f0', padding: 12, borderRadius: 6, fontFamily: 'Consolas, monospace', fontSize: 12, height: 140, overflowY: 'auto' }}>
                <div style={{ color: '#94a3b8' }}>// Active Document Automation Sandbox</div>
                <div style={{ color: '#38bdf8' }}>const doc = Office.context.document;</div>
                <div style={{ color: '#4ade80' }}>console.log("Document ready: ISO/IEC 29500 OpenXML");</div>
                <div style={{ color: '#fbbf24' }}>status: "Protected Sandbox Active"</div>
              </div>
            </div>
            <div className="office-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 16px' }}>
              <button className="office-btn office-btn-primary" onClick={() => setShowVbaModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Control & Document Properties Modal */}
      {showControlPropertiesModal && (
        <div className="office-modal-overlay" onClick={() => setShowControlPropertiesModal(false)}>
          <div className="office-modal-content" style={{ width: 480, maxWidth: '92vw' }} onClick={e => e.stopPropagation()}>
            <div className="office-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <PropertiesIcon size={20} />
                <h3 style={{ margin: 0, fontSize: 16 }}>Document & Control Properties</h3>
              </div>
              <button className="office-modal-close" onClick={() => setShowControlPropertiesModal(false)}><X size={18} /></button>
            </div>
            <div className="office-modal-body" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '6px 0', color: '#64748b' }}>Format Specification</td>
                    <td style={{ padding: '6px 0', fontWeight: 600 }}>ECMA-376 / OpenXML DOCX</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '6px 0', color: '#64748b' }}>Design Mode</td>
                    <td style={{ padding: '6px 0', fontWeight: 600 }}>{isDesignMode ? 'Enabled (Guides Visible)' : 'Disabled'}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '6px 0', color: '#64748b' }}>Content Control Count</td>
                    <td style={{ padding: '6px 0', fontWeight: 600 }}>{document.querySelectorAll('.office-content-control').length}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '6px 0', color: '#64748b' }}>Protection Mode</td>
                    <td style={{ padding: '6px 0', fontWeight: 600 }}>{isRestricted ? 'Restricted (Read Only)' : 'Unrestricted'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="office-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 16px' }}>
              <button className="office-btn office-btn-primary" onClick={() => setShowControlPropertiesModal(false)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* Office Toast Container */}
      <OfficeToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

