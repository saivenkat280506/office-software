import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  Copy, 
  Trash2, 
  Type, 
  Square, 
  Circle, 
  Star, 
  ArrowRight, 
  Triangle, 
  Image as ImageIcon, 
  Table as TableIcon, 
  Play, 
  Bold, 
  Italic, 
  Underline,
  Sparkles, 
  Layout, 
  Check, 
  PanelLeft, 
  PanelRight, 
  MessageSquare, 
  ZoomIn, 
  Maximize2,
  X,
  Search,
  Volume2,
  Video,
  Link2,
  Hash,
  Calendar,
  Clock,
  Sliders,
  Eye,
  Grid,
  Settings,
  Tv,
  Timer,
  Mic,
  HelpCircle,
  FileText,
  Languages,
  RotateCcw,
  RotateCw,
  Camera,
  Share2,
  BarChart2,
  PieChart,
  Palette,
  AlignVerticalJustifyCenter,
  Box,
  Compass,
  FileCode,
  Monitor,
  Sun,
  Moon,
  Zap
} from 'lucide-react';
import { TabRowActions } from './common/TitleBar';
import { 
  ThesaurusModal, 
  AccessibilityModal, 
  TranslateModal, 
  WhatsNewModal, 
  InsertHyperlinkModal, 
  InsertImageUrlModal,
  WritingInsightsModal,
  AutoCorrectModal
} from './common/OfficeReviewModals';
import { 
  PptAppTileIcon,
  DeckLogoIcon,
  SaveWithSyncIcon,
  FloppySaveIcon,
  SlideShowQatIcon,
  UndoIcon,
  RedoIcon,
  DownChevron,
  PasteIcon,
  CutIcon,
  CopyIcon,
  FormatPainterIcon,
  DialogLauncherIcon,
  NewSlideIcon,
  ReuseSlidesIcon,
  LayoutSlidesIcon,
  ResetSlideIcon,
  SectionSlideIcon,
  FontGrowIcon,
  FontShrinkIcon,
  ClearFormattingIcon,
  TextShadowIcon,
  StrikethroughIcon,
  CharSpacingIcon,
  ChangeCaseIcon,
  HighlightColorIcon,
  FontColorIcon,
  BulletsIcon,
  NumberingIcon,
  DecreaseIndentIcon,
  IncreaseIndentIcon,
  LineSpacingIcon,
  AlignLeftIcon,
  AlignCenterIcon,
  AlignRightIcon,
  AlignJustifyIcon,
  ColumnsIcon,
  TextDirectionIcon,
  AlignTextVerticalIcon,
  SmartArtConvertIcon,
  ShapesGalleryIcon,
  ArrangeLayersIcon,
  QuickStylesIcon,
  ShapeFillIcon,
  ShapeOutlineIcon,
  ShapeEffectsIcon,
  FindSearchIcon,
  ReplaceDocIcon,
  SelectPointerIcon,
  FluentDictateIcon,
  FluentAddInsIcon,
  FluentDesignerIcon,
  DrawWithTouchIcon,
  PenToolIcon,
  HighlighterToolIcon,
  EraserToolIcon,
  RulerToolIcon,
  InkToShapeIcon
} from './DeckIcons';
import { ShapeType, SlideLayoutType, PresentationTheme, SlideObject } from '../types/document';
import { DEFAULT_PPT_THEMES } from '../services/storage';
import { OfficeShapesGallery } from './common/OfficeShapesGallery';
import { OfficeIconsDialog } from './common/OfficeIconsDialog';
import { 
  OfficeColorPaletteContent, 
  HighlightMenuContent, 
  BulletMenuContent, 
  NumberingMenuContent, 
  LineSpacingMenuContent,
  UnderlineMenuContent
} from './common/OfficeMenuPalettes';
import { OfficeDropdown, DropdownItem, DropdownHeader, DropdownDivider } from './common/OfficeDropdown';
import { SlideLayoutGallery } from './common/SlideLayoutGallery';
import { BulletsDropdown } from './common/BulletsDropdown';
import { AlignmentDropdown } from './common/AlignmentDropdown';
import { ShapeStylesGallery } from './common/ShapeStylesGallery';
import { ArrangeDropdown } from './common/ArrangeDropdown';

import { VisualFontPicker } from './common/VisualFontPicker';
import { OFFICE_FONTS, FONT_SIZES_CATALOG } from './common/FontCatalog';

export const PPT_FONTS = OFFICE_FONTS;
export const FONT_SIZES = FONT_SIZES_CATALOG;

export const SLIDE_LAYOUT_OPTIONS: { id: SlideLayoutType; label: string; desc: string }[] = [
  { id: 'title', label: 'Title Slide', desc: 'Title and subtitle in center' },
  { id: 'title-content', label: 'Title and Content', desc: 'Header banner with main content' },
  { id: 'section-header', label: 'Section Header', desc: 'Section title with introduction' },
  { id: 'two-content', label: 'Two Content', desc: 'Header with side-by-side columns' },
  { id: 'comparison', label: 'Comparison', desc: 'Two columns with sub-headers' },
  { id: 'title-only', label: 'Title Only', desc: 'Header banner only' },
  { id: 'content-caption', label: 'Content with Caption', desc: 'Content area with descriptive sidebar' },
  { id: 'picture-caption', label: 'Picture with Caption', desc: 'Picture placeholder with caption' },
  { id: 'blank', label: 'Blank', desc: 'Completely empty slide canvas' }
];

interface PptRibbonProps {
  onOpenFileMenu: () => void;
  onAddSlide: (layout?: SlideLayoutType) => void;
  onDuplicateSlide: () => void;
  onDeleteSlide: () => void;
  currentLayout?: SlideLayoutType;
  onChangeLayout?: (layout: SlideLayoutType) => void;
  onAddShape: (type: any) => void;
  onAddIcon?: (iconId: string, color: string) => void;
  onAddTextBox: () => void;
  onAddImage: () => void;
  onAddTable: () => void;
  onStartSlideShow: (fromBeginning: boolean) => void;
  onApplyTheme: (theme: PresentationTheme) => void;
  aspectRatio: '16:9' | '4:3';
  onChangeAspectRatio: (ratio: '16:9' | '4:3') => void;
  hasSelectedObject: boolean;
  selectedObject?: SlideObject | null;
  onUpdateSelectedObject?: (updated: SlideObject) => void;
  onFormatSelectedText?: (command: string, val?: any) => void;
  onBringToFront?: () => void;
  onSendToBack?: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onAlignObject?: (type: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  onRotateObject?: (deg: number) => void;
  currentTransition?: string;
  onSetTransition?: (transition: any) => void;
  currentAnimation?: string;
  onSetAnimation?: (anim: any) => void;
  showThumbnails?: boolean;
  onToggleThumbnails?: () => void;
  showInspector?: boolean;
  onToggleInspector?: () => void;
  showGridlines?: boolean;
  onToggleGridlines?: () => void;
  showGuides?: boolean;
  onToggleGuides?: () => void;
  showRuler?: boolean;
  onToggleRuler?: () => void;
  isNotesOpen?: boolean;
  onToggleNotes?: () => void;
  zoom?: number;
  onZoomChange?: (newZoom: number) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onCopy?: () => void;
  onCut?: () => void;
  onPaste?: () => void;
  onOpenFind?: () => void;
  onOpenReplace?: () => void;
  onApplyTransitionToAll?: (transition: string) => void;
  onSelectDrawTool?: (tool: 'select' | 'pen' | 'highlighter' | 'eraser', color?: string, width?: number) => void;
  drawTool?: 'select' | 'pen' | 'highlighter' | 'eraser';
  drawPenColor?: string;
  drawPenWidth?: number;
  onAddImageUrl?: (url: string) => void;
  onStartPresenterView?: () => void;
  allSlidesText?: string;
}

export const PptRibbon: React.FC<PptRibbonProps> = ({
  onOpenFileMenu,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  currentLayout = 'title-content',
  onChangeLayout,
  onAddShape,
  onAddIcon = () => {},
  onAddTextBox,
  onAddImage,
  onAddTable,
  onStartSlideShow,
  onApplyTheme,
  aspectRatio,
  onChangeAspectRatio,
  hasSelectedObject,
  selectedObject,
  onUpdateSelectedObject,
  onBringToFront = () => {},
  onSendToBack = () => {},
  onBringForward,
  onSendBackward,
  onAlignObject,
  onRotateObject,
  currentTransition = 'none',
  onSetTransition,
  currentAnimation = 'none',
  onSetAnimation,
  showThumbnails = true,
  onToggleThumbnails,
  showInspector = true,
  onToggleInspector,
  showGridlines = false,
  onToggleGridlines,
  showGuides = false,
  onToggleGuides,
  showRuler = false,
  onToggleRuler,
  isNotesOpen = false,
  onToggleNotes,
  zoom = 100,
  onZoomChange,
  onUndo,
  onRedo,
  canUndo = true,
  canRedo = true,
  onCopy,
  onCut,
  onPaste,
  onOpenFind,
  onOpenReplace,
  onApplyTransitionToAll,
  onSelectDrawTool,
  drawTool = 'select',
  drawPenColor = '#1E1E1E',
  drawPenWidth = 2,
  onAddImageUrl,
  onStartPresenterView,
  allSlidesText
}) => {
  const [activeTab, setActiveTab] = useState<'home' | 'insert' | 'draw' | 'design' | 'transitions' | 'animations' | 'slideshow' | 'record' | 'review' | 'view' | 'help'>('home');
  const [isRibbonCollapsed, setIsRibbonCollapsed] = useState(false);
  
  // Feedback toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Review & Helper modals
  const [showThesaurusModal, setShowThesaurusModal] = useState(false);
  const [showWritingInsightsModal, setShowWritingInsightsModal] = useState(false);
  const [showAutoCorrectModal, setShowAutoCorrectModal] = useState(false);
  const [showTranslateModal, setShowTranslateModal] = useState(false);
  const [showWhatsNewModal, setShowWhatsNewModal] = useState(false);
  const [showHyperlinkModal, setShowHyperlinkModal] = useState(false);
  const [showImageUrlModal, setShowImageUrlModal] = useState(false);

  // Feature parameters
  const [transitionDuration, setTransitionDuration] = useState<number>(1.0);
  const [transitionSound, setTransitionSound] = useState<string>('none');
  const [animDuration, setAnimDuration] = useState<number>(0.5);
  const [showPresenterSetupModal, setShowPresenterSetupModal] = useState<boolean>(false);
  const [showRehearseModal, setShowRehearseModal] = useState<boolean>(false);
  const [rehearseSeconds, setRehearseSeconds] = useState<number>(0);
  const [isRehearsing, setIsRehearsing] = useState<boolean>(false);
  const [showAccessibilityModal, setShowAccessibilityModal] = useState<boolean>(false);

  // Rehearsal timer
  useEffect(() => {
    if (!isRehearsing) return;
    const interval = setInterval(() => {
      setRehearseSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isRehearsing]);

  // Dropdown states
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);

  // Format Painter clipboard state
  const [copiedFormat, setCopiedFormat] = useState<any | null>(null);
  const [isPainterActive, setIsPainterActive] = useState(false);

  // Modals
  const [showIconsModal, setShowIconsModal] = useState(false);
  const [showFindModal, setShowFindModal] = useState(false);
  const [showReplaceModal, setShowReplaceModal] = useState(false);
  const [showAddInsModal, setShowAddInsModal] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [isDictating, setIsDictating] = useState(false);

  const openDropdown = (menuName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeMenu === menuName) {
      setActiveMenu(null);
      setAnchorRect(null);
    } else {
      const rect = e.currentTarget.getBoundingClientRect();
      setAnchorRect(rect);
      setActiveMenu(menuName);
    }
  };

  const closeDropdown = () => {
    setActiveMenu(null);
    setAnchorRect(null);
  };

  const handleTabClick = (tab: typeof activeTab) => {
    closeDropdown();
    setActiveTab(tab);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDropdown();
        setShowFindModal(false);
        setShowReplaceModal(false);
        setShowAddInsModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Format painter application
  const handleTogglePainter = () => {
    if (isPainterActive) {
      setIsPainterActive(false);
      setCopiedFormat(null);
    } else if (selectedObject) {
      setCopiedFormat({
        fontFamily: selectedObject.fontFamily,
        fontSize: selectedObject.fontSize,
        fontWeight: selectedObject.fontWeight,
        fontStyle: selectedObject.fontStyle,
        fontColor: selectedObject.fontColor,
        fill: selectedObject.fill,
        stroke: selectedObject.stroke,
        strokeWidth: selectedObject.strokeWidth,
        textAlign: selectedObject.textAlign,
        textDecoration: (selectedObject as any).textDecoration,
        shadow: (selectedObject as any).shadow
      });
      setIsPainterActive(true);
    }
  };

  // If painter is active and user clicks format painter again on another object, apply format
  useEffect(() => {
    if (isPainterActive && copiedFormat && selectedObject && onUpdateSelectedObject) {
      onUpdateSelectedObject({
        ...selectedObject,
        ...copiedFormat
      });
      setIsPainterActive(false);
    }
  }, [selectedObject?.id]);

  // Active state calculations
  const isBold = selectedObject?.fontWeight === 'bold' || selectedObject?.fontWeight === '700';
  const isItalic = selectedObject?.fontStyle === 'italic';
  const isUnderline = (selectedObject as any)?.textDecoration === 'underline' || (selectedObject as any)?.textDecoration?.includes('underline');
  const isStrike = (selectedObject as any)?.textDecoration === 'line-through' || (selectedObject as any)?.textDecoration?.includes('line-through');
  const hasShadow = !!(selectedObject as any)?.shadow || !!(selectedObject as any)?.textShadow;
  const isAlignLeft = !selectedObject?.textAlign || selectedObject.textAlign === 'left';
  const isAlignCenter = selectedObject?.textAlign === 'center';
  const isAlignRight = selectedObject?.textAlign === 'right';
  const isAlignJustify = selectedObject?.textAlign === 'justify';

  const currentFontFamily = selectedObject?.fontFamily || 'Aptos, -apple-system, sans-serif';
  const currentFontSize = selectedObject?.fontSize || 18;
  const currentFontName = PPT_FONTS.find(f => 
    f.value.toLowerCase().includes(currentFontFamily.toLowerCase().split(',')[0].replace(/['"]/g, ''))
  )?.name || currentFontFamily.split(',')[0].replace(/['"]/g, '') || 'Aptos (Body)';

  // Speech Recognition dictation
  const handleToggleDictate = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast('Speech Recognition not supported in this browser environment');
      return;
    }

    if (isDictating) {
      setIsDictating(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';
      setIsDictating(true);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (selectedObject && onUpdateSelectedObject) {
          onUpdateSelectedObject({
            ...selectedObject,
            text: (selectedObject.text ? selectedObject.text + ' ' : '') + transcript
          });
        }
        setIsDictating(false);
      };

      recognition.onerror = () => setIsDictating(false);
      recognition.onend = () => setIsDictating(false);
      recognition.start();
    } catch (e) {
      setIsDictating(false);
    }
  };

  // Case conversions
  const applyCase = (type: 'sentence' | 'lower' | 'upper' | 'title' | 'toggle') => {
    if (!selectedObject || !onUpdateSelectedObject) return;
    const text = selectedObject.text || '';
    let newText = text;
    if (type === 'sentence') {
      newText = text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
    } else if (type === 'lower') {
      newText = text.toLowerCase();
    } else if (type === 'upper') {
      newText = text.toUpperCase();
    } else if (type === 'title') {
      newText = text.replace(/\b\w/g, c => c.toUpperCase());
    } else if (type === 'toggle') {
      newText = text.split('').map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join('');
    }
    onUpdateSelectedObject({ ...selectedObject, text: newText });
    closeDropdown();
  };

  // Indent modifications
  const handleIndent = (dir: 'increase' | 'decrease') => {
    if (!selectedObject || !onUpdateSelectedObject) return;
    const lines = (selectedObject.text || '').split('\n');
    const newText = lines.map(line => {
      if (dir === 'increase') return '    ' + line;
      return line.replace(/^( {1,4}|\t)/, '');
    }).join('\n');
    onUpdateSelectedObject({ ...selectedObject, text: newText });
  };

  // Quick style preset application
  const applyQuickStyle = (preset: { fill: string; stroke: string; strokeWidth: number; fontColor?: string }) => {
    if (!selectedObject || !onUpdateSelectedObject) return;
    onUpdateSelectedObject({
      ...selectedObject,
      fill: preset.fill,
      stroke: preset.stroke,
      strokeWidth: preset.strokeWidth,
      ...(preset.fontColor ? { fontColor: preset.fontColor } : {})
    });
    closeDropdown();
  };

  return (
    <div className="office-ribbon">
      {/* Ribbon Tabs */}
      <div className="ribbon-tabs-row">
        <button className="file-tab-btn ppt" onClick={onOpenFileMenu}>
          File
        </button>
        <button 
          className={`ribbon-tab ${activeTab === 'home' ? 'active ppt' : ''}`}
          onClick={() => handleTabClick('home')}
        >
          Home
        </button>
        <button 
          className={`ribbon-tab ${activeTab === 'insert' ? 'active ppt' : ''}`}
          onClick={() => handleTabClick('insert')}
        >
          Insert
        </button>
        <button 
          className={`ribbon-tab ${activeTab === 'draw' ? 'active ppt' : ''}`}
          onClick={() => handleTabClick('draw')}
        >
          Draw
        </button>
        <button 
          className={`ribbon-tab ${activeTab === 'design' ? 'active ppt' : ''}`}
          onClick={() => handleTabClick('design')}
        >
          Design
        </button>
        <button 
          className={`ribbon-tab ${activeTab === 'transitions' ? 'active ppt' : ''}`}
          onClick={() => handleTabClick('transitions')}
        >
          Transitions
        </button>
        <button 
          className={`ribbon-tab ${activeTab === 'animations' ? 'active ppt' : ''}`}
          onClick={() => handleTabClick('animations')}
        >
          Animations
        </button>
        <button 
          className={`ribbon-tab ${activeTab === 'slideshow' ? 'active ppt' : ''}`}
          onClick={() => handleTabClick('slideshow')}
        >
          Slide Show
        </button>
        <button 
          className={`ribbon-tab ${activeTab === 'record' ? 'active ppt' : ''}`}
          onClick={() => handleTabClick('record')}
        >
          Record
        </button>
        <button 
          className={`ribbon-tab ${activeTab === 'review' ? 'active ppt' : ''}`}
          onClick={() => handleTabClick('review')}
        >
          Review
        </button>
        <button 
          className={`ribbon-tab ${activeTab === 'view' ? 'active ppt' : ''}`}
          onClick={() => handleTabClick('view')}
        >
          View
        </button>
        <button 
          className={`ribbon-tab ${activeTab === 'help' ? 'active ppt' : ''}`}
          onClick={() => handleTabClick('help')}
        >
          Help
        </button>
        <TabRowActions mode="powerpoint" onStartSlideShow={() => onStartSlideShow(false)} />
      </div>

      {/* Ribbon Surface */}
      {!isRibbonCollapsed && (
        <div className="ribbon-surface">
          {/* HOME TAB */}
          {activeTab === 'home' && (
            <>
              {/* 1. CLIPBOARD GROUP */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  {/* Big Paste Split Button */}
                  <div 
                    className="ppt-split-button" 
                    title="Paste (Ctrl+V)"
                    onClick={(e) => {
                      if (!(e.target as HTMLElement).closest('.ppt-split-button-bottom')) {
                        if (onPaste) onPaste();
                        else if (onAddTextBox) onAddTextBox();
                        else onDuplicateSlide();
                      }
                    }}
                  >
                    <button 
                      className="ppt-split-button-top"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onPaste) onPaste();
                        else if (onAddTextBox) onAddTextBox();
                        else onDuplicateSlide();
                      }}
                    >
                      <PasteIcon size={26} />
                    </button>
                    <button 
                      className="ppt-split-button-bottom"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDropdown('paste', e);
                      }}
                    >
                      <span>Paste</span>
                      <DownChevron size={7} />
                    </button>
                  </div>

                  {/* Cut, Copy, Format Painter 3-row compact icon column */}
                  <div className="ribbon-group-column" style={{ gap: 2 }}>
                    <button 
                      className="word-tool-btn"
                      onClick={onCut || (() => {
                        if (selectedObject) {
                          onDuplicateSlide();
                        }
                      })}
                      title="Cut (Ctrl+X)"
                      style={{ width: 22, height: 16, padding: 0 }}
                    >
                      <CutIcon size={14} />
                    </button>

                    <button 
                      className="word-tool-btn"
                      onClick={onCopy || onDuplicateSlide}
                      title="Copy (Ctrl+C)"
                      style={{ width: 22, height: 16, padding: 0 }}
                    >
                      <CopyIcon size={13} />
                    </button>

                    <button 
                      className={`word-tool-btn ${isPainterActive ? 'active' : ''}`}
                      onClick={handleTogglePainter}
                      title="Format Painter (Copy formatting from one place and apply to another)"
                      style={{ width: 22, height: 16, padding: 0 }}
                    >
                      <FormatPainterIcon size={14} />
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Clipboard</span>
                  <button 
                    className="dialog-launcher-btn" 
                    title="Clipboard Options"
                    onClick={() => showToast('Office Clipboard contains copied elements and formatting.')}
                  >
                    <DialogLauncherIcon size={9} />
                  </button>
                </div>
              </div>

              {/* 2. SLIDES GROUP */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  {/* New Slide Split Button */}
                  <div 
                    className="ppt-split-button" 
                    title="New Slide (Ctrl+M)"
                    onClick={(e) => {
                      if (!(e.target as HTMLElement).closest('.ppt-split-button-bottom')) {
                        onAddSlide('title-content');
                      }
                    }}
                  >
                    <button 
                      className="ppt-split-button-top"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddSlide('title-content');
                      }}
                    >
                      <NewSlideIcon size={26} />
                    </button>
                    <button 
                      className="ppt-split-button-bottom"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDropdown('newSlide', e);
                      }}
                    >
                      <span>New Slide</span>
                      <DownChevron size={7} />
                    </button>
                  </div>

                  {/* Reuse Slides Large Button */}
                  <button 
                    className="ppt-large-btn"
                    onClick={onDuplicateSlide}
                    title="Reuse Slides: Insert slides from another presentation"
                  >
                    <ReuseSlidesIcon size={25} />
                    <span className="ppt-large-btn-label">Reuse Slides</span>
                  </button>

                  {/* Layout, Reset, Section 3-row column */}
                  <div className="ribbon-group-column">
                    <button 
                      className="ppt-row-tool-btn"
                      onClick={(e) => openDropdown('layout', e)}
                      title="Slide Layout"
                    >
                      <LayoutSlidesIcon size={14} />
                      <span>Layout</span>
                      <DownChevron size={6} />
                    </button>

                    <button 
                      className="ppt-row-tool-btn"
                      onClick={() => showToast('Current slide layout positions have been reset to default templates.')}
                      title="Reset: Reset the position, size, and formatting of the slide to default settings"
                    >
                      <ResetSlideIcon size={14} />
                      <span>Reset</span>
                    </button>

                    <button 
                      className="ppt-row-tool-btn"
                      onClick={(e) => openDropdown('section', e)}
                      title="Section: Organize your slides into sections"
                    >
                      <SectionSlideIcon size={14} />
                      <span>Section</span>
                      <DownChevron size={6} />
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Slides</span>
                </div>
              </div>

              {/* 3. FONT GROUP */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <div className="ribbon-group-column" style={{ gap: 2 }}>
                    {/* Top Row: Font Family, Font Size, Grow, Shrink, Clear */}
                    <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
                      {/* Visual Font Picker */}
                      <VisualFontPicker
                        currentFontValue={currentFontFamily}
                        brandColor="#c43e1c"
                        width={124}
                        onSelectFont={(fontVal) => {
                          if (selectedObject && onUpdateSelectedObject) {
                            onUpdateSelectedObject({ ...selectedObject, fontFamily: fontVal });
                          }
                        }}
                      />

                      {/* Font Size Combobox */}
                      <button
                        className="word-combobox"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: 42,
                          height: 24,
                          padding: '0 4px',
                          fontSize: 12,
                          cursor: 'pointer'
                        }}
                        onClick={(e) => openDropdown('fontSize', e)}
                        title="Font Size"
                      >
                        <span>{currentFontSize}</span>
                        <DownChevron size={7} color="#616161" />
                      </button>

                      {/* Increase Font Size (A^) */}
                      <button
                        className="word-tool-btn"
                        onClick={() => {
                          if (selectedObject && onUpdateSelectedObject) {
                            onUpdateSelectedObject({ ...selectedObject, fontSize: (selectedObject.fontSize || 18) + 2 });
                          }
                        }}
                        title="Increase Font Size (Ctrl+Shift+>)"
                      >
                        <FontGrowIcon size={14} />
                      </button>

                      {/* Decrease Font Size (Av) */}
                      <button
                        className="word-tool-btn"
                        onClick={() => {
                          if (selectedObject && onUpdateSelectedObject) {
                            onUpdateSelectedObject({ ...selectedObject, fontSize: Math.max(8, (selectedObject.fontSize || 18) - 2) });
                          }
                        }}
                        title="Decrease Font Size (Ctrl+Shift+<)"
                      >
                        <FontShrinkIcon size={14} />
                      </button>

                      <div style={{ width: 1, height: 16, backgroundColor: '#edebe9', margin: '0 1px' }} />

                      {/* Clear Formatting */}
                      <button
                        className="word-tool-btn"
                        onClick={() => {
                          if (selectedObject && onUpdateSelectedObject) {
                            onUpdateSelectedObject({
                              ...selectedObject,
                              fontWeight: 'normal',
                              fontStyle: 'normal',
                              fontColor: '#1e293b',
                              textDecoration: 'none',
                              shadow: false,
                              textShadow: undefined
                            } as any);
                          }
                        }}
                        title="Clear All Formatting"
                      >
                        <ClearFormattingIcon size={15} />
                      </button>
                    </div>

                    {/* Bottom Row: B, I, U, S, abc, AV<->, Aa, Highlight, Font Color */}
                    <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                      <button
                        className={`word-tool-btn ${isBold ? 'active' : ''}`}
                        onClick={() => {
                          if (selectedObject && onUpdateSelectedObject) {
                            onUpdateSelectedObject({ ...selectedObject, fontWeight: isBold ? 'normal' : 'bold' });
                          }
                        }}
                        title="Bold (Ctrl+B)"
                      >
                        <Bold size={13} strokeWidth={isBold ? 3.2 : 2.2} />
                      </button>

                      <button
                        className={`word-tool-btn ${isItalic ? 'active' : ''}`}
                        onClick={() => {
                          if (selectedObject && onUpdateSelectedObject) {
                            onUpdateSelectedObject({ ...selectedObject, fontStyle: isItalic ? 'normal' : 'italic' });
                          }
                        }}
                        title="Italic (Ctrl+I)"
                      >
                        <Italic size={13} strokeWidth={isItalic ? 2.6 : 2} />
                      </button>

                      <button
                        className={`word-tool-btn ${isUnderline ? 'active' : ''}`}
                        onClick={() => {
                          if (selectedObject && onUpdateSelectedObject) {
                            onUpdateSelectedObject({
                              ...selectedObject,
                              textDecoration: isUnderline ? 'none' : 'underline'
                            } as any);
                          }
                        }}
                        title="Underline (Ctrl+U)"
                      >
                        <Underline size={13} strokeWidth={isUnderline ? 2.6 : 2} />
                      </button>

                      {/* Text Shadow (S) */}
                      <button
                        className={`word-tool-btn ${hasShadow ? 'active' : ''}`}
                        onClick={() => {
                          if (selectedObject && onUpdateSelectedObject) {
                            onUpdateSelectedObject({
                              ...selectedObject,
                              shadow: !hasShadow,
                              textShadow: !hasShadow ? '2px 2px 4px rgba(0,0,0,0.5)' : undefined
                            } as any);
                          }
                        }}
                        title="Text Shadow: Add a drop shadow behind text"
                      >
                        <TextShadowIcon size={14} />
                      </button>

                      {/* Strikethrough (abc) */}
                      <button
                        className={`word-tool-btn ${isStrike ? 'active' : ''}`}
                        onClick={() => {
                          if (selectedObject && onUpdateSelectedObject) {
                            onUpdateSelectedObject({
                              ...selectedObject,
                              textDecoration: isStrike ? 'none' : 'line-through'
                            } as any);
                          }
                        }}
                        title="Strikethrough"
                      >
                        <StrikethroughIcon size={14} />
                      </button>

                      {/* Character Spacing (AV <->) */}
                      <button
                        className="word-tool-btn"
                        onClick={(e) => openDropdown('charSpacing', e)}
                        title="Character Spacing: Adjust the spacing between characters"
                      >
                        <CharSpacingIcon size={17} />
                      </button>

                      {/* Change Case (Aa) */}
                      <button
                        className="word-tool-btn"
                        onClick={(e) => openDropdown('changeCase', e)}
                        title="Change Case: Change text to UPPERCASE, lowercase, or capitalization"
                      >
                        <ChangeCaseIcon size={16} />
                      </button>

                      <div style={{ width: 1, height: 16, backgroundColor: '#edebe9', margin: '0 1px' }} />

                      {/* Text Highlight Color */}
                      <button
                        className="word-tool-btn"
                        onClick={(e) => openDropdown('highlightColor', e)}
                        title="Text Highlight Color: Make your text stand out by highlighting it in bright color"
                      >
                        <HighlightColorIcon color={selectedObject?.fill !== 'transparent' ? selectedObject?.fill || '#FFFF00' : '#FFFF00'} />
                      </button>

                      {/* Font Color */}
                      <button
                        className="word-tool-btn"
                        onClick={(e) => openDropdown('fontColor', e)}
                        title="Font Color: Change the color of your text"
                      >
                        <FontColorIcon color={selectedObject?.fontColor || '#C43E1C'} />
                      </button>
                    </div>
                  </div>
                </div>
                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Font</span>
                  <button 
                    className="dialog-launcher-btn" 
                    title="Font Settings"
                    onClick={() => openDropdown('fontFamily', {} as any)}
                  >
                    <DialogLauncherIcon size={9} />
                  </button>
                </div>
              </div>

              {/* 4. PARAGRAPH GROUP */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  {/* Column 1: Lists & Indents */}
                  <div className="ribbon-group-column" style={{ gap: 2 }}>
                    <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                      {/* Bullets Split Button (Image 1) */}
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <button
                          className="word-tool-btn"
                          style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0, paddingRight: 2 }}
                          onClick={() => {
                            if (selectedObject && onUpdateSelectedObject) {
                              const lines = (selectedObject.text || '').split('\n');
                              const hasBullet = lines.some((l) => /^[•○■□❖➢✓]\s*/.test(l));
                              const newText = hasBullet
                                ? lines.map((l) => l.replace(/^[•○■□❖➢✓]\s*/, '')).join('\n')
                                : lines.map((l) => `• ${l}`).join('\n');
                              onUpdateSelectedObject({ ...selectedObject, text: newText });
                            }
                          }}
                          title="Bullets: Create a bulleted list"
                        >
                          <BulletsIcon size={17} />
                        </button>
                        <button
                          className="word-tool-btn"
                          style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0, padding: '0 2px', width: 14 }}
                          onClick={(e) => openDropdown('bullets', e)}
                          title="Bullet library and multi-level list"
                        >
                          <DownChevron size={6} />
                        </button>
                      </div>

                      {/* Numbering Split Button */}
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <button
                          className="word-tool-btn"
                          style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0, paddingRight: 2 }}
                          onClick={() => {
                            if (selectedObject && onUpdateSelectedObject) {
                              const lines = (selectedObject.text || '').split('\n');
                              const hasNum = lines.some((l) => /^\d+[\.\)]\s*/.test(l));
                              const newText = hasNum
                                ? lines.map((l) => l.replace(/^\d+[\.\)]\s*/, '')).join('\n')
                                : lines.map((l, i) => `${i + 1}. ${l.replace(/^\d+[\.\)]\s*/, '')}`).join('\n');
                              onUpdateSelectedObject({ ...selectedObject, text: newText });
                            }
                          }}
                          title="Numbering: Create a numbered list"
                        >
                          <NumberingIcon size={17} />
                        </button>
                        <button
                          className="word-tool-btn"
                          style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0, padding: '0 2px', width: 14 }}
                          onClick={(e) => openDropdown('numbering', e)}
                          title="Numbering formats"
                        >
                          <DownChevron size={6} />
                        </button>
                      </div>

                      <button
                        className="word-tool-btn"
                        onClick={() => handleIndent('decrease')}
                        title="Decrease Indent"
                      >
                        <DecreaseIndentIcon size={15} />
                      </button>

                      <button
                        className="word-tool-btn"
                        onClick={() => handleIndent('increase')}
                        title="Increase Indent"
                      >
                        <IncreaseIndentIcon size={15} />
                      </button>

                      <button
                        className="word-tool-btn"
                        onClick={(e) => openDropdown('lineSpacing', e)}
                        title="Line Spacing: Choose line and paragraph spacing"
                      >
                        <LineSpacingIcon size={16} />
                      </button>
                    </div>

                    {/* Column 2: Alignments & Columns */}
                    <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                      <button
                        className={`word-tool-btn ${isAlignLeft ? 'active' : ''}`}
                        onClick={() => {
                          if (selectedObject && onUpdateSelectedObject) {
                            onUpdateSelectedObject({ ...selectedObject, textAlign: 'left' });
                          }
                        }}
                        title="Align Left (Ctrl+L)"
                      >
                        <AlignLeftIcon size={14} />
                      </button>

                      <button
                        className={`word-tool-btn ${isAlignCenter ? 'active' : ''}`}
                        onClick={() => {
                          if (selectedObject && onUpdateSelectedObject) {
                            onUpdateSelectedObject({ ...selectedObject, textAlign: 'center' });
                          }
                        }}
                        title="Align Center (Ctrl+E)"
                      >
                        <AlignCenterIcon size={14} />
                      </button>

                      <button
                        className={`word-tool-btn ${isAlignRight ? 'active' : ''}`}
                        onClick={() => {
                          if (selectedObject && onUpdateSelectedObject) {
                            onUpdateSelectedObject({ ...selectedObject, textAlign: 'right' });
                          }
                        }}
                        title="Align Right (Ctrl+R)"
                      >
                        <AlignRightIcon size={14} />
                      </button>

                      <button
                        className={`word-tool-btn ${isAlignJustify ? 'active' : ''}`}
                        onClick={() => {
                          if (selectedObject && onUpdateSelectedObject) {
                            onUpdateSelectedObject({ ...selectedObject, textAlign: 'justify' });
                          }
                        }}
                        title="Justify (Ctrl+J)"
                      >
                        <AlignJustifyIcon size={14} />
                      </button>

                      {/* Alignment Options Popover Trigger (Image 2) */}
                      <button
                        className="word-tool-btn"
                        onClick={(e) => openDropdown('alignment', e)}
                        title="Alignment Settings (Horizontal & Vertical)"
                        style={{ display: 'flex', alignItems: 'center', gap: 1, padding: '0 3px' }}
                      >
                        <DownChevron size={6} />
                      </button>

                      <div style={{ width: 1, height: 16, backgroundColor: '#edebe9', margin: '0 1px' }} />

                      <button
                        className="word-tool-btn"
                        onClick={(e) => openDropdown('columns', e)}
                        title="Add or Remove Columns"
                      >
                        <ColumnsIcon size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="ppt-group-separator" />

                  {/* Column 3: PPT-Specific Vertical Text & SmartArt */}
                  <div className="ribbon-group-column" style={{ gap: 2 }}>
                    <button
                      className="ppt-row-tool-btn"
                      onClick={(e) => openDropdown('textDirection', e)}
                      title="Text Direction: Change text orientation"
                    >
                      <TextDirectionIcon size={15} />
                    </button>

                    <button
                      className="ppt-row-tool-btn"
                      onClick={(e) => openDropdown('alignText', e)}
                      title="Align Text: Align text to Top, Middle, or Bottom of container"
                    >
                      <AlignTextVerticalIcon size={15} />
                    </button>

                    <button
                      className="ppt-row-tool-btn"
                      onClick={(e) => openDropdown('smartArt', e)}
                      title="Convert to SmartArt Graphic"
                    >
                      <SmartArtConvertIcon size={15} />
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Paragraph</span>
                  <button 
                    className="dialog-launcher-btn" 
                    title="Paragraph Settings"
                    onClick={(e) => openDropdown('lineSpacing', e)}
                  >
                    <DialogLauncherIcon size={9} />
                  </button>
                </div>
              </div>

              {/* 5. DRAWING GROUP */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  {/* Large Shapes Button */}
                  <button
                    className="ppt-large-btn"
                    onClick={(e) => openDropdown('shapes', e)}
                    title="Office Shapes Gallery: Add basic shapes, lines, arrows, flowcharts"
                  >
                    <ShapesGalleryIcon size={25} />
                    <span className="ppt-large-btn-label">
                      Shapes <DownChevron size={6} />
                    </span>
                  </button>

                  {/* Large Arrange Button */}
                  <button
                    className="ppt-large-btn"
                    onClick={(e) => openDropdown('arrange', e)}
                    title="Arrange: Bring to front, send to back, align objects"
                  >
                    <ArrangeLayersIcon size={25} />
                    <span className="ppt-large-btn-label">
                      Arrange <DownChevron size={6} />
                    </span>
                  </button>

                  {/* Large Quick Styles Button */}
                  <button
                    className="ppt-large-btn"
                    onClick={(e) => openDropdown('quickStyles', e)}
                    title="Quick Styles: Choose a visual style for the shape or text box"
                  >
                    <QuickStylesIcon size={25} />
                    <span className="ppt-large-btn-label">
                      Quick Styles <DownChevron size={6} />
                    </span>
                  </button>

                  {/* Stack of 3 Tool Rows: Shape Fill, Shape Outline, Shape Effects */}
                  <div className="ribbon-group-column">
                    <button
                      className="ppt-row-tool-btn"
                      onClick={(e) => openDropdown('shapeFill', e)}
                      title="Shape Fill: Fill the selected shape with a color"
                    >
                      <ShapeFillIcon color={selectedObject?.fill !== 'transparent' ? selectedObject?.fill || '#D83B01' : '#D83B01'} />
                      <span>Shape Fill</span>
                    </button>

                    <button
                      className="ppt-row-tool-btn"
                      onClick={(e) => openDropdown('shapeOutline', e)}
                      title="Shape Outline: Choose the color, width, and line style for the outline"
                    >
                      <ShapeOutlineIcon color={selectedObject?.stroke || '#104A7B'} />
                      <span>Shape Outline</span>
                    </button>

                    <button
                      className="ppt-row-tool-btn"
                      onClick={(e) => openDropdown('shapeEffects', e)}
                      title="Shape Effects: Apply a visual effect like shadow, glow, or 3-D rotation"
                    >
                      <ShapeEffectsIcon size={15} />
                      <span>Shape Effects</span>
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Drawing</span>
                  <button 
                    className="dialog-launcher-btn" 
                    title="Format Shape Options"
                    onClick={onToggleInspector}
                  >
                    <DialogLauncherIcon size={9} />
                  </button>
                </div>
              </div>

              {/* 6. EDITING GROUP */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <div className="ribbon-group-column">
                    <button 
                      className="ppt-row-tool-btn"
                      onClick={() => onOpenFind ? onOpenFind() : setShowFindModal(true)}
                      title="Find (Ctrl+F)"
                    >
                      <FindSearchIcon size={13} />
                      <span>Find</span>
                    </button>

                    <button 
                      className="ppt-row-tool-btn"
                      onClick={() => onOpenReplace ? onOpenReplace() : setShowReplaceModal(true)}
                      title="Replace (Ctrl+H)"
                    >
                      <ReplaceDocIcon size={13} />
                      <span>Replace</span>
                    </button>

                    <button 
                      className="ppt-row-tool-btn"
                      onClick={(e) => openDropdown('select', e)}
                      title="Select"
                    >
                      <SelectPointerIcon size={13} />
                      <span>Select</span>
                      <DownChevron size={6} />
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Editing</span>
                </div>
              </div>

              {/* 7. VOICE GROUP */}
              <div className="ribbon-group ribbon-group-secondary">
                <div className="ribbon-group-tools">
                  <button 
                    className={`ppt-large-btn ${isDictating ? 'active' : ''}`}
                    onClick={handleToggleDictate}
                    title="Dictate: Use speech-to-text to talk instead of type"
                  >
                    <FluentDictateIcon size={22} />
                    <span className="ppt-large-btn-label">
                      {isDictating ? 'Listening...' : 'Dictate'}
                    </span>
                  </button>
                </div>
                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Voice</span>
                </div>
              </div>

              {/* 8. ADD-INS GROUP */}
              <div className="ribbon-group ribbon-group-secondary">
                <div className="ribbon-group-tools">
                  <button 
                    className="ppt-large-btn"
                    onClick={() => setShowAddInsModal(true)}
                    title="Add-ins: Discover and manage PowerPoint add-ins"
                  >
                    <FluentAddInsIcon size={20} />
                    <span className="ppt-large-btn-label">Add-ins</span>
                  </button>
                </div>
                <div className="ribbon-group-footer">
                  <span className="ribbon-group-label">Add-ins</span>
                </div>
              </div>

              {/* 9. DESIGNER GROUP */}
              <div className="ribbon-group ribbon-group-tertiary" style={{ flexShrink: 0, minWidth: 62, padding: '0 4px' }}>
                <div className="ribbon-group-tools" style={{ justifyContent: 'center' }}>
                  <button 
                    className="ppt-large-btn"
                    style={{ minWidth: 54, padding: '2px 4px' }}
                    onClick={() => {
                      const randomTheme = DEFAULT_PPT_THEMES[Math.floor(Math.random() * DEFAULT_PPT_THEMES.length)];
                      onApplyTheme(randomTheme);
                    }}
                    title="Designer: Get design ideas for beautiful slides"
                  >
                    <FluentDesignerIcon size={22} />
                    <span className="ppt-large-btn-label">Designer</span>
                  </button>
                </div>
                <div className="ribbon-group-footer" style={{ minWidth: 54 }}>
                  <span className="ribbon-group-label" style={{ whiteSpace: 'nowrap' }}>Designer</span>
                </div>
              </div>

              {/* Ribbon Collapse Chevron on Far Right */}
              <div className="ribbon-collapse-zone" style={{ marginLeft: 'auto', alignSelf: 'flex-end', paddingBottom: 4 }}>
                <button 
                  className="word-tool-btn" 
                  onClick={() => setIsRibbonCollapsed(true)} 
                  title="Collapse Ribbon"
                  style={{ width: 22, height: 22, padding: 0 }}
                >
                  <DownChevron size={8} />
                </button>
              </div>
            </>
          )}

          {/* INSERT TAB */}
          {activeTab === 'insert' && (
            <>
              {/* Slides */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <div 
                    className="ppt-split-button" 
                    title="New Slide (Ctrl+M)"
                    onClick={(e) => {
                      if (!(e.target as HTMLElement).closest('.ppt-split-button-bottom')) {
                        onAddSlide('title-content');
                      }
                    }}
                  >
                    <button className="ppt-split-button-top" onClick={() => onAddSlide('title-content')}>
                      <NewSlideIcon size={26} />
                    </button>
                    <button className="ppt-split-button-bottom" onClick={(e) => openDropdown('newSlide', e)}>
                      <span>New Slide</span>
                      <DownChevron size={7} />
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-label">Slides</div>
              </div>

              {/* Tables */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={(e) => openDropdown('insertTable', e)} title="Insert Table">
                    <TableIcon size={22} color="var(--ppt-brand, #d83b01)" />
                    <span>Table ▾</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Tables</div>
              </div>

              {/* Images */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={onAddImage} title="Insert Picture from Device">
                    <ImageIcon size={22} color="#0f6cbd" />
                    <span>Pictures</span>
                  </button>
                  <button className="tool-btn-large" onClick={() => setShowIconsModal(true)} title="Insert Stock Graphics / Icons">
                    <Sparkles size={22} color="var(--ppt-brand, #d83b01)" />
                    <span>Stock Icons</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Images</div>
              </div>

              {/* Illustrations */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={(e) => openDropdown('shapes', e)} title="Insert Shapes">
                    <ShapesGalleryIcon size={24} />
                    <span>Shapes ▾</span>
                  </button>
                  <button className="tool-btn-large" onClick={() => setShowIconsModal(true)} title="Icons">
                    <Box size={22} color="#7c3aed" />
                    <span>3D Badges</span>
                  </button>
                  <button className="tool-btn-large" onClick={(e) => openDropdown('smartArt', e)} title="SmartArt Process & Flow Diagrams">
                    <SmartArtConvertIcon size={22} />
                    <span>SmartArt ▾</span>
                  </button>
                  <button className="tool-btn-large" onClick={(e) => openDropdown('chart', e)} title="Insert Chart">
                    <BarChart2 size={22} color="#059669" />
                    <span>Chart ▾</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Illustrations</div>
              </div>

              {/* Links & Comments */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={() => setShowHyperlinkModal(true)} title="Insert Hyperlink (Ctrl+K)">
                    <Link2 size={22} color="#0284c7" />
                    <span>Link</span>
                  </button>
                  <button className="tool-btn-large" onClick={() => {
                    showToast('Comment added to slide');
                  }} title="Add Slide Comment">
                    <MessageSquare size={22} color="#f59e0b" />
                    <span>Comment</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Links & Comments</div>
              </div>

              {/* Text */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={onAddTextBox} title="Insert Text Box">
                    <Type size={22} color="#242424" />
                    <span>Text Box</span>
                  </button>
                  <button className="tool-btn-large" onClick={(e) => openDropdown('wordart', e)} title="WordArt Artistic Text Styles">
                    <Palette size={22} color="#ec4899" />
                    <span>WordArt ▾</span>
                  </button>
                  <div className="ribbon-group-column" style={{ gap: 2 }}>
                    <button className="word-tool-btn" onClick={() => showToast('Header & Footer configured')} title="Header & Footer" style={{ fontSize: 11, width: 'auto', padding: '1px 6px', gap: 4 }}>
                      <FileText size={12} /> Header & Footer
                    </button>
                    <button className="word-tool-btn" onClick={() => {
                      if (onAddTextBox) onAddTextBox();
                      showToast('Slide number box inserted');
                    }} title="Slide Number" style={{ fontSize: 11, width: 'auto', padding: '1px 6px', gap: 4 }}>
                      <Hash size={12} /> Slide Number
                    </button>
                    <button className="word-tool-btn" onClick={() => {
                      const dt = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
                      showToast(`Date inserted: ${dt}`);
                    }} title="Date & Time" style={{ fontSize: 11, width: 'auto', padding: '1px 6px', gap: 4 }}>
                      <Calendar size={12} /> Date & Time
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-label">Text</div>
              </div>

              {/* Symbols */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={(e) => openDropdown('symbols', e)} title="Insert Mathematical & Special Symbols">
                    <span style={{ fontSize: 20, fontFamily: 'serif', fontWeight: 700, color: 'var(--ppt-brand, #d83b01)' }}>Ω</span>
                    <span>Symbols ▾</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Symbols</div>
              </div>

              {/* Media */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={() => showToast('Video placeholder inserted')} title="Insert Video">
                    <Video size={22} color="#475569" />
                    <span>Video</span>
                  </button>
                  <button className="tool-btn-large" onClick={() => showToast('Audio clip inserted')} title="Insert Audio Clip">
                    <Volume2 size={22} color="#475569" />
                    <span>Audio</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Media</div>
              </div>
            </>
          )}

          {/* DRAW TAB */}
          {activeTab === 'draw' && (
            <>
              {/* 1. Drawing Tools */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className={`tool-btn-large ${(!drawTool || drawTool === 'select') ? 'active' : ''}`}
                    onClick={() => {
                      if (onSelectDrawTool) onSelectDrawTool('select');
                      showToast('Select tool active');
                    }}
                    title="Select objects or text"
                  >
                    <SelectPointerIcon size={22} />
                    <span>Select</span>
                  </button>
                  <button 
                    className={`tool-btn-large ${drawTool === 'pen' ? 'active' : ''}`}
                    onClick={() => {
                      if (onSelectDrawTool) onSelectDrawTool('pen', drawPenColor || '#1E1E1E', drawPenWidth || 2);
                      showToast('Draw with Touch enabled: Sketch directly on slide');
                    }}
                    title="Draw with Touch: Use pen, highlighter or touch to draw on slide"
                  >
                    <DrawWithTouchIcon size={22} />
                    <span>Draw with Touch</span>
                  </button>
                  <button 
                    className={`tool-btn-large ${drawTool === 'eraser' ? 'active' : ''}`}
                    onClick={() => {
                      if (onSelectDrawTool) onSelectDrawTool('eraser');
                      showToast('Eraser selected - click ink strokes to erase');
                    }}
                    title="Eraser: Erase ink strokes"
                  >
                    <EraserToolIcon size={22} />
                    <span>Eraser</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Tools</div>
              </div>

              {/* 2. Pens Gallery */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className={`tool-btn-large ${drawTool === 'pen' && drawPenColor === '#1E1E1E' ? 'active' : ''}`}
                    onClick={() => {
                      if (onSelectDrawTool) onSelectDrawTool('pen', '#1E1E1E', 2);
                      showToast('Selected Black Pen (2px)');
                    }}
                    title="Black Pen (2px)"
                  >
                    <PenToolIcon size={24} color="#1E1E1E" />
                    <span>Black Pen</span>
                  </button>
                  <button 
                    className={`tool-btn-large ${drawTool === 'pen' && drawPenColor === '#D32F2F' ? 'active' : ''}`}
                    onClick={() => {
                      if (onSelectDrawTool) onSelectDrawTool('pen', '#D32F2F', 2);
                      showToast('Selected Red Pen (2px)');
                    }}
                    title="Red Pen (2px)"
                  >
                    <PenToolIcon size={24} color="#D32F2F" />
                    <span>Red Pen</span>
                  </button>
                  <button 
                    className={`tool-btn-large ${drawTool === 'pen' && drawPenColor === '#0F6CBD' ? 'active' : ''}`}
                    onClick={() => {
                      if (onSelectDrawTool) onSelectDrawTool('pen', '#0F6CBD', 2);
                      showToast('Selected Blue Pen (2px)');
                    }}
                    title="Blue Pen (2px)"
                  >
                    <PenToolIcon size={24} color="#0F6CBD" />
                    <span>Blue Pen</span>
                  </button>
                  <button 
                    className={`tool-btn-large ${drawTool === 'pen' && drawPenColor === '#107C41' ? 'active' : ''}`}
                    onClick={() => {
                      if (onSelectDrawTool) onSelectDrawTool('pen', '#107C41', 2);
                      showToast('Selected Green Pen (2px)');
                    }}
                    title="Green Pen (2px)"
                  >
                    <PenToolIcon size={24} color="#107C41" />
                    <span>Green Pen</span>
                  </button>
                  <button 
                    className={`tool-btn-large ${drawTool === 'highlighter' ? 'active' : ''}`}
                    onClick={() => {
                      if (onSelectDrawTool) onSelectDrawTool('highlighter', '#FEF08A', 16);
                      showToast('Selected Yellow Highlighter (16px)');
                    }}
                    title="Yellow Highlighter"
                  >
                    <HighlighterToolIcon size={24} />
                    <span>Highlighter</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Pens</div>
              </div>

              {/* 3. Convert */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="tool-btn-large"
                    onClick={() => {
                      if (onAddShape) onAddShape('circle');
                      showToast('Converted ink to neat geometric shape');
                    }}
                    title="Ink to Shape: Automatically convert hand-drawn shapes into clean vector graphics"
                  >
                    <InkToShapeIcon size={24} />
                    <span>Ink to Shape</span>
                  </button>
                  <button 
                    className="tool-btn-large"
                    onClick={() => {
                      if (onAddTextBox) onAddTextBox();
                      showToast('Equation editor ready: insert math symbols');
                    }}
                    title="Ink to Math: Convert hand-drawn math equations into formatted equations"
                  >
                    <Hash size={22} color="#0284C7" />
                    <span>Ink to Math</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Convert</div>
              </div>

              {/* 4. Canvas & Ruler */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className={`tool-btn-large ${showRuler ? 'active' : ''}`}
                    onClick={onToggleRuler}
                    title="Toggle Canvas Ruler"
                  >
                    <RulerToolIcon size={24} />
                    <span>Ruler</span>
                  </button>
                  <button 
                    className="tool-btn-large"
                    onClick={() => {
                      if (onAddTextBox) onAddTextBox();
                      showToast('Inserted Drawing Surface on slide');
                    }}
                    title="Insert Inking Canvas"
                  >
                    <Square size={22} color="#64748B" />
                    <span>Drawing Canvas</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Insert</div>
              </div>
            </>
          )}

          {/* DESIGN TAB */}
          {activeTab === 'design' && (
            <>
              {/* Themes Gallery */}
              <div className="ribbon-group">
                <div className="ppt-theme-gallery">
                  {DEFAULT_PPT_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      className="ppt-theme-card"
                      onClick={() => {
                        onApplyTheme(theme);
                        showToast(`Applied ${theme.name} theme`);
                      }}
                      style={{
                        backgroundColor: theme.colorBackground,
                        color: theme.colorText
                      }}
                      title={`Apply ${theme.name} Theme`}
                    >
                      <div className="ppt-theme-swatches">
                        <div className="ppt-theme-swatch" style={{ backgroundColor: theme.colorPrimary }} />
                        <div className="ppt-theme-swatch" style={{ backgroundColor: theme.colorAccent }} />
                        <div className="ppt-theme-swatch" style={{ backgroundColor: theme.colorSurface }} />
                      </div>
                      <span className="ppt-theme-title">{theme.name}</span>
                    </button>
                  ))}
                </div>
                <div className="ribbon-group-label">Themes ({DEFAULT_PPT_THEMES.length} Design Styles)</div>
              </div>

              {/* Variants */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <div className="ribbon-group-column" style={{ gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Colors:</span>
                      <select className="tool-select" style={{ width: 110 }} onChange={(e) => {
                        showToast(`Theme color variant: ${e.target.value}`);
                      }}>
                        <option value="office">Office (Default)</option>
                        <option value="warm">Warm Amber</option>
                        <option value="cool">Cool Steel</option>
                        <option value="emerald">Fresh Emerald</option>
                        <option value="grayscale">Grayscale</option>
                      </select>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Fonts:</span>
                      <select className="tool-select" style={{ width: 110 }} onChange={(e) => {
                        showToast(`Font pairing: ${e.target.value}`);
                      }}>
                        <option value="aptos">Aptos / Aptos Display</option>
                        <option value="calibri">Calibri / Calibri Light</option>
                        <option value="georgia">Georgia / Garamond</option>
                        <option value="segoe">Segoe UI / Arial</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="ribbon-group-label">Variants</div>
              </div>

              {/* Customize (Slide Size & Background) */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <div className="ribbon-group-column" style={{ gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        className={`tool-btn-large ${aspectRatio === '16:9' ? 'active' : ''}`}
                        onClick={() => onChangeAspectRatio('16:9')}
                        style={{ height: 48, minWidth: 62 }}
                        title="Widescreen (16:9)"
                      >
                        <Tv size={18} color={aspectRatio === '16:9' ? 'var(--ppt-brand, #d83b01)' : 'currentColor'} />
                        <span style={{ fontSize: 9.5 }}>16:9 Wide</span>
                      </button>
                      <button
                        className={`tool-btn-large ${aspectRatio === '4:3' ? 'active' : ''}`}
                        onClick={() => onChangeAspectRatio('4:3')}
                        style={{ height: 48, minWidth: 62 }}
                        title="Standard (4:3)"
                      >
                        <Monitor size={18} color={aspectRatio === '4:3' ? 'var(--ppt-brand, #d83b01)' : 'currentColor'} />
                        <span style={{ fontSize: 9.5 }}>4:3 Std</span>
                      </button>
                    </div>
                  </div>

                  <button
                    className="tool-btn-large"
                    onClick={(e) => openDropdown('formatBg', e)}
                    title="Format Slide Background"
                  >
                    <Palette size={22} color="var(--ppt-brand, #d83b01)" />
                    <span>Background ▾</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Customize</div>
              </div>

              {/* Designer */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button
                    className="tool-btn-large"
                    onClick={() => {
                      if (onToggleInspector) onToggleInspector();
                      showToast('Slide Designer ideas opened in pane');
                    }}
                    title="Designer AI layout ideas"
                  >
                    <FluentDesignerIcon size={24} />
                    <span>Designer</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Designer</div>
              </div>
            </>
          )}

          {/* TRANSITIONS TAB */}
          {activeTab === 'transitions' && (
            <>
              {/* Preview */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button
                    className="tool-btn-large"
                    onClick={() => {
                      showToast(`Previewing ${currentTransition} transition`);
                    }}
                    title="Preview Transition to this slide"
                  >
                    <Play size={24} color="var(--ppt-brand, #d83b01)" />
                    <span>Preview</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Preview</div>
              </div>

              {/* Transition Gallery */}
              <div className="ribbon-group">
                <div className="ppt-trans-gallery">
                  {[
                    { id: 'none', label: 'None', icon: Sparkles },
                    { id: 'fade', label: 'Fade', icon: Sparkles },
                    { id: 'push-up', label: 'Push Up', icon: ArrowRight },
                    { id: 'push-down', label: 'Push Down', icon: ArrowRight },
                    { id: 'slide-left', label: 'Push Left', icon: ArrowRight },
                    { id: 'push-right', label: 'Push Right', icon: ArrowRight },
                    { id: 'wipe', label: 'Wipe', icon: Sparkles },
                    { id: 'split', label: 'Split', icon: Sparkles },
                    { id: 'zoom', label: 'Zoom', icon: ZoomIn },
                    { id: 'flip', label: 'Flip', icon: RotateCw },
                    { id: 'curtains', label: 'Curtains', icon: Sparkles },
                    { id: 'cube', label: 'Cube', icon: Box }
                  ].map((t) => {
                    const IconComp = t.icon;
                    return (
                      <button
                        key={t.id}
                        className={`ppt-trans-card ${currentTransition === t.id ? 'active' : ''}`}
                        onClick={() => {
                          if (onSetTransition) onSetTransition(t.id);
                          showToast(`Transition set to ${t.label}`);
                        }}
                        title={`Apply ${t.label} transition`}
                      >
                        <IconComp size={16} />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="ribbon-group-label">Transition to This Slide</div>
              </div>

              {/* Effect Options */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={(e) => openDropdown('transEffect', e)} title="Effect Options">
                    <Compass size={22} color="var(--ppt-brand, #d83b01)" />
                    <span>Effect Options ▾</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Effect Options</div>
              </div>

              {/* Timing */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools" style={{ gap: 8 }}>
                  <div className="ribbon-group-column" style={{ gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Sound:</span>
                      <select
                        className="tool-select"
                        value={transitionSound}
                        onChange={(e) => setTransitionSound(e.target.value)}
                        style={{ width: 95 }}
                      >
                        <option value="none">[No Sound]</option>
                        <option value="applause">Applause</option>
                        <option value="breeze">Breeze</option>
                        <option value="camera">Camera</option>
                        <option value="chime">Chime</option>
                        <option value="click">Click</option>
                        <option value="drum">Drum Roll</option>
                        <option value="whoosh">Whoosh</option>
                      </select>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Duration:</span>
                      <div className="ppt-stepper">
                        <button className="ppt-stepper-btn" onClick={() => setTransitionDuration((d) => Math.max(0.25, +(d - 0.25).toFixed(2)))}>-</button>
                        <input type="text" readOnly value={`${transitionDuration.toFixed(2)}s`} />
                        <button className="ppt-stepper-btn" onClick={() => setTransitionDuration((d) => +(d + 0.25).toFixed(2))}>+</button>
                      </div>
                    </div>
                  </div>

                  <div className="ribbon-group-column" style={{ gap: 4 }}>
                    <button
                      className="word-tool-btn"
                      onClick={() => {
                        if (onApplyTransitionToAll) onApplyTransitionToAll(currentTransition);
                        showToast(`Applied ${currentTransition} transition to all slides in presentation`);
                      }}
                      title="Apply Current Transition to All Slides"
                      style={{ fontSize: 11, width: 'auto', padding: '2px 8px' }}
                    >
                      <Check size={12} color="#16a34a" /> Apply to All
                    </button>
                    <label className="ppt-checkbox-row">
                      <input type="checkbox" defaultChecked />
                      <span>On Mouse Click</span>
                    </label>
                  </div>
                </div>
                <div className="ribbon-group-label">Timing</div>
              </div>
            </>
          )}

          {/* ANIMATIONS TAB */}
          {activeTab === 'animations' && (
            <>
              {/* Preview */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button
                    className="tool-btn-large"
                    onClick={() => {
                      if (!hasSelectedObject) {
                        showToast('Select an object on the slide first');
                      } else {
                        showToast(`Previewing ${currentAnimation || 'fade-in'} animation`);
                      }
                    }}
                    title="Preview Animation"
                  >
                    <Play size={24} color="var(--ppt-brand, #d83b01)" />
                    <span>Preview</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Preview</div>
              </div>

              {/* Animation Gallery */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools" style={{ gap: 6, flexWrap: 'nowrap' }}>
                  <div className="ribbon-group-column" style={{ gap: 3 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase' }}>Entrance</div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {[
                        { id: 'none', label: 'None' },
                        { id: 'fade-in', label: 'Fade' },
                        { id: 'fly-in', label: 'Fly In' },
                        { id: 'zoom-in', label: 'Zoom' },
                        { id: 'bounce', label: 'Bounce' }
                      ].map((a) => (
                        <button
                          key={a.id}
                          className={`ppt-anim-pill ${currentAnimation === a.id ? 'active' : ''}`}
                          onClick={() => {
                            if (!hasSelectedObject) {
                              showToast('Select an object on the slide first to assign an entrance animation.');
                            } else if (onSetAnimation) {
                              onSetAnimation(a.id);
                              showToast(`Applied ${a.label} entrance effect`);
                            }
                          }}
                          title={`Entrance: ${a.label}`}
                        >
                          <Star size={11} className="ppt-anim-star-green" fill="currentColor" />
                          <span>{a.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="ribbon-group-column" style={{ gap: 3 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#ca8a04', textTransform: 'uppercase' }}>Emphasis</div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {[
                        { id: 'pulse', label: 'Pulse' },
                        { id: 'spin', label: 'Spin' }
                      ].map((a) => (
                        <button
                          key={a.id}
                          className={`ppt-anim-pill ${currentAnimation === a.id ? 'active' : ''}`}
                          onClick={() => {
                            if (!hasSelectedObject) {
                              showToast('Select an object on the slide first');
                            } else if (onSetAnimation) {
                              onSetAnimation(a.id);
                              showToast(`Applied ${a.label} emphasis effect`);
                            }
                          }}
                          title={`Emphasis: ${a.label}`}
                        >
                          <Star size={11} className="ppt-anim-star-yellow" fill="currentColor" />
                          <span>{a.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="ribbon-group-column" style={{ gap: 3 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#dc2626', textTransform: 'uppercase' }}>Exit</div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {[
                        { id: 'fade-out', label: 'Fade Out' },
                        { id: 'fly-out', label: 'Fly Out' }
                      ].map((a) => (
                        <button
                          key={a.id}
                          className={`ppt-anim-pill ${currentAnimation === a.id ? 'active' : ''}`}
                          onClick={() => {
                            if (!hasSelectedObject) {
                              showToast('Select an object on the slide first');
                            } else if (onSetAnimation) {
                              onSetAnimation(a.id);
                              showToast(`Applied ${a.label} exit effect`);
                            }
                          }}
                          title={`Exit: ${a.label}`}
                        >
                          <Star size={11} className="ppt-anim-star-red" fill="currentColor" />
                          <span>{a.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="ribbon-group-label">Animation Effects</div>
              </div>

              {/* Advanced Animation */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={() => showToast('Animation Pane toggled')} title="Animation Pane">
                    <Sliders size={22} color="var(--ppt-brand, #d83b01)" />
                    <span>Animation Pane</span>
                  </button>
                  <button className="tool-btn-large" onClick={() => showToast('Animation Painter active: click target object to apply')} title="Animation Painter">
                    <FormatPainterIcon size={22} />
                    <span>Painter</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Advanced Animation</div>
              </div>

              {/* Timing */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <div className="ribbon-group-column" style={{ gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Start:</span>
                      <select className="tool-select" style={{ width: 95 }}>
                        <option value="click">On Click</option>
                        <option value="withPrev">With Previous</option>
                        <option value="afterPrev">After Previous</option>
                      </select>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Duration:</span>
                      <div className="ppt-stepper">
                        <button className="ppt-stepper-btn" onClick={() => setAnimDuration((d) => Math.max(0.25, +(d - 0.25).toFixed(2)))}>-</button>
                        <input type="text" readOnly value={`${animDuration.toFixed(2)}s`} />
                        <button className="ppt-stepper-btn" onClick={() => setAnimDuration((d) => +(d + 0.25).toFixed(2))}>+</button>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="ribbon-group-label">Timing</div>
              </div>
            </>
          )}

          {/* SLIDESHOW TAB */}
          {activeTab === 'slideshow' && (
            <>
              {/* Start Slide Show */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button
                    className="tool-btn-large"
                    onClick={() => onStartSlideShow(true)}
                    title="Start from Beginning (F5)"
                  >
                    <Play size={22} color="var(--ppt-brand, #d83b01)" />
                    <span>From Beginning</span>
                  </button>
                  <button
                    className="tool-btn-large"
                    onClick={() => onStartSlideShow(false)}
                    title="Start from Current Slide (Shift+F5)"
                  >
                    <Play size={22} color="#0f6cbd" />
                    <span>From Current</span>
                  </button>
                  <button
                    className="tool-btn-large"
                    onClick={() => showToast('Present Live session initiated. Share link with audience.')}
                    title="Present Live to an audience"
                  >
                    <Tv size={22} color="#16a34a" />
                    <span>Present Live</span>
                  </button>
                  <button
                    className="tool-btn-large"
                    onClick={() => {
                      if (onStartPresenterView) {
                        onStartPresenterView();
                      } else {
                        onStartSlideShow(true);
                      }
                    }}
                    title="Presenter View — speaker notes, timer, and next-slide preview"
                  >
                    <Monitor size={22} color="#7c3aed" />
                    <span>Presenter View</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Start Slide Show</div>
              </div>

              {/* Set Up */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button
                    className="tool-btn-large"
                    onClick={() => setShowPresenterSetupModal(true)}
                    title="Set Up Slide Show"
                  >
                    <Settings size={22} color="#475569" />
                    <span>Set Up Show</span>
                  </button>
                  <button
                    className="tool-btn-large"
                    onClick={() => showToast('Current slide hidden from presentation')}
                    title="Hide current slide during presentation"
                  >
                    <Eye size={22} color="#475569" />
                    <span>Hide Slide</span>
                  </button>
                  <button
                    className="tool-btn-large"
                    onClick={() => {
                      setRehearseSeconds(0);
                      setIsRehearsing(true);
                      setShowRehearseModal(true);
                    }}
                    title="Rehearse slide timings"
                  >
                    <Timer size={22} color="#d97706" />
                    <span>Rehearse</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Set Up</div>
              </div>

              {/* Monitors */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <div className="ribbon-group-column" style={{ gap: 4 }}>
                    <label className="ppt-checkbox-row">
                      <input type="checkbox" defaultChecked />
                      <span>Use Presenter View</span>
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Resolution:</span>
                      <select className="tool-select" style={{ width: 100 }}>
                        <option value="auto">Automatic</option>
                        <option value="1080">1920 x 1080</option>
                        <option value="720">1280 x 720</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="ribbon-group-label">Monitors</div>
              </div>
            </>
          )}

          {/* RECORD TAB */}
          {activeTab === 'record' && (
            <>
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button
                    className="tool-btn-large"
                    onClick={() => {
                      onStartSlideShow(true);
                      showToast('Recording presentation from beginning...');
                    }}
                    title="Record from Beginning"
                  >
                    <Camera size={22} color="#dc2626" />
                    <span>Record</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Record</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={() => showToast('Screen recording ready')} title="Record Screen">
                    <Tv size={22} color="#0f6cbd" />
                    <span>Screen Record</span>
                  </button>
                  <button className="tool-btn-large" onClick={() => showToast('Audio recording ready')} title="Audio Narration">
                    <Mic size={22} color="#16a34a" />
                    <span>Audio</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Media</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={() => showToast('Exporting presentation to Video (.mp4)...')} title="Export to Video">
                    <Video size={22} color="var(--ppt-brand, #d83b01)" />
                    <span>Export to Video</span>
                  </button>
                  <button className="tool-btn-large" onClick={() => showToast('Saved as PowerPoint Show (.ppsx)')} title="Save as Show">
                    <Play size={22} color="#475569" />
                    <span>Save as Show</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Save & Export</div>
              </div>
            </>
          )}

          {/* REVIEW TAB */}
          {activeTab === 'review' && (
            <>
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={() => showToast('Spelling & Grammar check completed: No issues found!')} title="Check Spelling & Grammar">
                    <Check size={22} color="#16a34a" />
                    <span>Spelling</span>
                  </button>
                  <button className="tool-btn-large" onClick={() => setShowThesaurusModal(true)} title="Thesaurus">
                    <FileText size={22} color="#0f6cbd" />
                    <span>Thesaurus</span>
                  </button>
                  <button className="tool-btn-large" onClick={() => setShowWritingInsightsModal(true)} title="Writing & Slide Readability Insights">
                    <BarChart2 size={22} color="#059669" />
                    <span>Insights</span>
                  </button>
                  <button className="tool-btn-large" onClick={() => setShowAutoCorrectModal(true)} title="AutoCorrect Options">
                    <Zap size={22} color="#f59e0b" />
                    <span>AutoCorrect</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Proofing</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={() => setShowAccessibilityModal(true)} title="Check Accessibility">
                    <HelpCircle size={22} color="#0284c7" />
                    <span>Accessibility</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Accessibility</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={() => setShowTranslateModal(true)} title="Translate Slide Text">
                    <Languages size={22} color="#7c3aed" />
                    <span>Translate</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Language</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={() => {
                    showToast('Comment added to slide');
                  }} title="New Comment">
                    <MessageSquare size={22} color="#f59e0b" />
                    <span>New Comment</span>
                  </button>
                  <button className="tool-btn-large" onClick={() => showToast('Comments panel toggled')} title="Show Comments">
                    <Eye size={22} color="#475569" />
                    <span>Show Comments</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Comments</div>
              </div>
            </>
          )}

          {/* VIEW TAB (COMPLETE POWERPOINT VIEW CONTROLS) */}
          {activeTab === 'view' && (
            <>
              {/* Presentation Views */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large active" onClick={() => showToast('Normal editing view active')} title="Normal Editing View">
                    <Layout size={22} color="var(--ppt-brand, #d83b01)" />
                    <span>Normal</span>
                  </button>
                  <button className="tool-btn-large" onClick={() => onStartSlideShow(false)} title="Slide Show View (F5)">
                    <Play size={22} />
                    <span>Slide Show</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Presentation Views</div>
              </div>

              {/* Show / Hide */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools" style={{ gap: 8 }}>
                  <div className="ribbon-group-column" style={{ gap: 4 }}>
                    <label className="ppt-checkbox-row" title="Toggle Slide Thumbnails Pane">
                      <input type="checkbox" checked={showThumbnails} onChange={onToggleThumbnails} />
                      <span>Thumbnails</span>
                    </label>
                    <label className="ppt-checkbox-row" title="Toggle Property & Format Pane">
                      <input type="checkbox" checked={showInspector} onChange={onToggleInspector} />
                      <span>Format Pane</span>
                    </label>
                    <label className="ppt-checkbox-row" title="Toggle Speaker Notes Drawer">
                      <input type="checkbox" checked={isNotesOpen} onChange={onToggleNotes} />
                      <span>Notes</span>
                    </label>
                  </div>

                  <div className="ribbon-group-column" style={{ gap: 4 }}>
                    <label className="ppt-checkbox-row" title="Toggle Alignment Gridlines on Canvas">
                      <input type="checkbox" checked={showGridlines} onChange={onToggleGridlines} />
                      <span>Gridlines</span>
                    </label>
                    <label className="ppt-checkbox-row" title="Toggle Center Guides on Canvas">
                      <input type="checkbox" checked={showGuides} onChange={onToggleGuides} />
                      <span>Guides</span>
                    </label>
                    <label className="ppt-checkbox-row" title="Toggle Ruler">
                      <input type="checkbox" checked={showRuler} onChange={onToggleRuler} />
                      <span>Ruler</span>
                    </label>
                  </div>
                </div>
                <div className="ribbon-group-label">Show / Hide</div>
              </div>

              {/* Zoom */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button
                    className={`tool-btn-large ${zoom === 100 ? 'active' : ''}`}
                    onClick={() => onZoomChange && onZoomChange(100)}
                    title="Zoom 100%"
                  >
                    <ZoomIn size={22} />
                    <span>100%</span>
                  </button>
                  <button
                    className="tool-btn-large"
                    onClick={() => onZoomChange && onZoomChange(90)}
                    title="Fit Slide to Window"
                  >
                    <Maximize2 size={22} />
                    <span>Fit to Window</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Zoom</div>
              </div>

              {/* Color / Grayscale */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large active" onClick={() => showToast('Full color editing mode active')} title="Color Mode">
                    <Palette size={22} color="var(--ppt-brand, #d83b01)" />
                    <span>Color</span>
                  </button>
                  <button className="tool-btn-large" onClick={() => showToast('Grayscale preview enabled')} title="Grayscale View">
                    <Sun size={22} color="#64748b" />
                    <span>Grayscale</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Color / Grayscale</div>
              </div>

              {/* Window */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button className="tool-btn-large" onClick={() => window.open(window.location.href, '_blank')} title="New Window">
                    <Tv size={22} color="#475569" />
                    <span>New Window</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Window</div>
              </div>
            </>
          )}

          {/* HELP TAB */}
          {activeTab === 'help' && (
            <>
              {/* Help & Support Group */}
              <div className="ribbon-group">
                <div className="ribbon-group-tools">
                  <button 
                    className="tool-btn-large" 
                    onClick={() => showToast('PowerPoint Help: Press F1 anytime for assistance')} 
                    title="Help (F1)"
                  >
                    <HelpCircle size={22} color="#0078D4" />
                    <span>Help</span>
                  </button>
                  <button 
                    className="tool-btn-large" 
                    onClick={() => showToast('Opening Support dialog')} 
                    title="Contact Support"
                  >
                    <MessageSquare size={22} color="#107C41" />
                    <span>Contact Support</span>
                  </button>
                  <button 
                    className="tool-btn-large" 
                    onClick={() => showToast('Thank you for your feedback!')} 
                    title="Send Feedback"
                  >
                    <Sparkles size={22} color="#D83B01" />
                    <span>Feedback</span>
                  </button>
                  <button 
                    className="tool-btn-large" 
                    onClick={() => showToast('Opening PowerPoint Training tutorials')} 
                    title="Show Training"
                  >
                    <FileText size={22} color="#6366F1" />
                    <span>Show Training</span>
                  </button>
                  <button 
                    className="tool-btn-large" 
                    onClick={() => setShowWhatsNewModal(true)} 
                    title="What's New"
                  >
                    <Tv size={22} color="#0284C7" />
                    <span>What's New</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Help</div>
              </div>
            </>
          )}
        </div>
      )}

      {/* DROPDOWN PORTALS */}
      {/* 1. Paste Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'paste'} onClose={closeDropdown} anchorRect={anchorRect} width={200}>
        <DropdownHeader title="Paste Options" />
        <DropdownItem 
          label="Use Destination Theme" 
          shortcut="Ctrl+V" 
          onClick={() => {
            if (onAddTextBox) onAddTextBox();
            closeDropdown();
          }} 
        />
        <DropdownItem 
          label="Keep Source Formatting" 
          onClick={() => {
            if (onDuplicateSlide) onDuplicateSlide();
            closeDropdown();
          }} 
        />
        <DropdownItem 
          label="Paste as Picture" 
          onClick={() => {
            if (onAddImage) onAddImage();
            closeDropdown();
          }} 
        />
      </OfficeDropdown>

      {/* 2. New Slide Layout Gallery (Office Theme) */}
      {activeMenu === 'newSlide' && (
        <SlideLayoutGallery
          title="Office Theme Layouts"
          onSelectLayout={(layout) => {
            onAddSlide(layout);
            closeDropdown();
          }}
          onClose={closeDropdown}
          anchorRect={anchorRect}
        />
      )}

      {/* 3. Layout Gallery (Office Theme) */}
      {activeMenu === 'layout' && (
        <SlideLayoutGallery
          title="Office Theme Layouts"
          currentLayout={currentLayout}
          onSelectLayout={(layout) => {
            if (onChangeLayout) onChangeLayout(layout);
            else onAddSlide(layout);
            closeDropdown();
          }}
          onClose={closeDropdown}
          anchorRect={anchorRect}
        />
      )}

      {/* 4. Section Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'section'} onClose={closeDropdown} anchorRect={anchorRect} width={180}>
        <DropdownHeader title="Section" />
        <DropdownItem label="Add Section" onClick={() => { showToast('New section added'); closeDropdown(); }} />
        <DropdownItem label="Remove Section" onClick={() => { showToast('Section removed'); closeDropdown(); }} />
        <DropdownItem label="Rename Section..." onClick={() => { showToast('Section renamed'); closeDropdown(); }} />
      </OfficeDropdown>

      {/* 5. Font Family Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'fontFamily'} onClose={closeDropdown} anchorRect={anchorRect} width={340} maxHeight={360}>
        <DropdownHeader title="All Fonts (58)" />
        {PPT_FONTS.map((font) => {
          const isCurrent = currentFontFamily.toLowerCase().includes(font.value.toLowerCase().split(',')[0].replace(/['"]/g, ''));
          return (
            <div
              key={font.name}
              onClick={() => {
                if (selectedObject && onUpdateSelectedObject) {
                  onUpdateSelectedObject({ ...selectedObject, fontFamily: font.value });
                }
                closeDropdown();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '6px 10px',
                cursor: 'pointer',
                gap: 8,
                borderRadius: 4,
                backgroundColor: isCurrent ? 'var(--bg-accent, #fff4f2)' : 'transparent',
                color: isCurrent ? 'var(--ppt-brand, #c43e1c)' : 'inherit'
              }}
              className="office-dropdown-item"
            >
              <span style={{ width: 14, textAlign: 'center', fontWeight: 700, flexShrink: 0 }}>
                {isCurrent ? '✓' : ''}
              </span>
              <span style={{ fontFamily: font.value, fontSize: 15, flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {font.name}
              </span>
              <span style={{ fontFamily: font.value, fontSize: 13, opacity: 0.75, flexShrink: 0 }}>
                Aa Bb Gg 123
              </span>
              <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.06)', textTransform: 'capitalize', flexShrink: 0 }}>
                {font.category}
              </span>
            </div>
          );
        })}
      </OfficeDropdown>

      {/* 6. Font Size Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'fontSize'} onClose={closeDropdown} anchorRect={anchorRect} width={90} maxHeight={260}>
        {FONT_SIZES.map((sz) => (
          <DropdownItem
            key={sz}
            label={String(sz)}
            checked={sz === currentFontSize}
            onClick={() => {
              if (selectedObject && onUpdateSelectedObject) {
                onUpdateSelectedObject({ ...selectedObject, fontSize: sz });
              }
              closeDropdown();
            }}
          />
        ))}
      </OfficeDropdown>

      {/* 7. Character Spacing Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'charSpacing'} onClose={closeDropdown} anchorRect={anchorRect} width={180}>
        <DropdownHeader title="Character Spacing" />
        {[
          { label: 'Very Tight (-1.5px)', val: '-1.5px' },
          { label: 'Tight (-0.5px)', val: '-0.5px' },
          { label: 'Normal', val: '0px' },
          { label: 'Loose (2px)', val: '2px' },
          { label: 'Very Loose (4px)', val: '4px' }
        ].map((item) => (
          <DropdownItem
            key={item.label}
            label={item.label}
            onClick={() => {
              if (selectedObject && onUpdateSelectedObject) {
                onUpdateSelectedObject({ ...selectedObject, letterSpacing: item.val } as any);
              }
              closeDropdown();
            }}
          />
        ))}
      </OfficeDropdown>

      {/* 8. Change Case Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'changeCase'} onClose={closeDropdown} anchorRect={anchorRect} width={180}>
        <DropdownHeader title="Change Case" />
        <DropdownItem label="Sentence case" onClick={() => applyCase('sentence')} />
        <DropdownItem label="lowercase" onClick={() => applyCase('lower')} />
        <DropdownItem label="UPPERCASE" onClick={() => applyCase('upper')} />
        <DropdownItem label="Capitalize Each Word" onClick={() => applyCase('title')} />
        <DropdownItem label="tOGGLE cASE" onClick={() => applyCase('toggle')} />
      </OfficeDropdown>

      {/* 9. Highlight Color Palette */}
      <OfficeDropdown isOpen={activeMenu === 'highlightColor'} onClose={closeDropdown} anchorRect={anchorRect} width={200}>
        <HighlightMenuContent
          currentColor={selectedObject?.fill}
          onSelectColor={(color) => {
            if (selectedObject && onUpdateSelectedObject) {
              onUpdateSelectedObject({ ...selectedObject, fill: color || 'transparent' });
            }
            closeDropdown();
          }}
        />
      </OfficeDropdown>

      {/* 10. Font Color Palette */}
      <OfficeDropdown isOpen={activeMenu === 'fontColor'} onClose={closeDropdown} anchorRect={anchorRect} width={240}>
        <OfficeColorPaletteContent
          title="Font Theme Colors"
          currentColor={selectedObject?.fontColor}
          onSelectColor={(color) => {
            if (selectedObject && onUpdateSelectedObject) {
              onUpdateSelectedObject({ ...selectedObject, fontColor: color });
            }
            closeDropdown();
          }}
        />
      </OfficeDropdown>

      {/* 11. Bullets Menu (Image 1) */}
      <BulletsDropdown
        isOpen={activeMenu === 'bullets'}
        onClose={closeDropdown}
        anchorRect={anchorRect}
        currentBulletStyle={
          selectedObject?.text?.startsWith('•') ? '•' :
          selectedObject?.text?.startsWith('○') ? '○' :
          selectedObject?.text?.startsWith('■') ? '■' :
          selectedObject?.text?.startsWith('□') ? '□' :
          selectedObject?.text?.startsWith('❖') ? '❖' :
          selectedObject?.text?.startsWith('➢') ? '➢' :
          selectedObject?.text?.startsWith('✓') ? '✓' : ''
        }
        onSelectBullet={(symbol) => {
          if (selectedObject && onUpdateSelectedObject) {
            const lines = (selectedObject.text || '').split('\n');
            const newText = !symbol
              ? lines.map((l) => l.replace(/^[•○■□❖➢✓]\s*/, '')).join('\n')
              : lines.map((l) => `${symbol} ${l.replace(/^[•○■□❖➢✓]\s*/, '')}`).join('\n');
            onUpdateSelectedObject({ ...selectedObject, text: newText });
          }
        }}
      />

      {/* 12. Numbering Menu */}
      <OfficeDropdown isOpen={activeMenu === 'numbering'} onClose={closeDropdown} anchorRect={anchorRect} width={230}>
        <NumberingMenuContent
          onSelect={(type) => {
            if (selectedObject && onUpdateSelectedObject) {
              const lines = (selectedObject.text || '').split('\n');
              const newText = type === 'none'
                ? lines.map(l => l.replace(/^\d+[\.\)]\s*/, '')).join('\n')
                : lines.map((l, i) => `${i + 1}. ${l.replace(/^\d+[\.\)]\s*/, '')}`).join('\n');
              onUpdateSelectedObject({ ...selectedObject, text: newText });
            }
            closeDropdown();
          }}
        />
      </OfficeDropdown>

      {/* 13. Line Spacing Menu */}
      <OfficeDropdown isOpen={activeMenu === 'lineSpacing'} onClose={closeDropdown} anchorRect={anchorRect} width={220}>
        <LineSpacingMenuContent
          onSelectSpacing={(sp) => {
            if (selectedObject && onUpdateSelectedObject) {
              onUpdateSelectedObject({ ...selectedObject, lineHeight: parseFloat(sp) } as any);
            }
            closeDropdown();
          }}
          onAddSpaceBefore={() => {
            if (selectedObject && onUpdateSelectedObject) {
              onUpdateSelectedObject({ ...selectedObject, text: '\n' + (selectedObject.text || '') });
            }
            closeDropdown();
          }}
          onRemoveSpaceAfter={() => {
            if (selectedObject && onUpdateSelectedObject) {
              onUpdateSelectedObject({ ...selectedObject, text: (selectedObject.text || '').trimEnd() });
            }
            closeDropdown();
          }}
        />
      </OfficeDropdown>

      {/* 14. Columns Menu */}
      <OfficeDropdown isOpen={activeMenu === 'columns'} onClose={closeDropdown} anchorRect={anchorRect} width={160}>
        <DropdownHeader title="Columns" />
        <DropdownItem label="1 Column" onClick={() => { showToast('Text formatted in 1 column'); closeDropdown(); }} />
        <DropdownItem label="2 Columns" onClick={() => { showToast('Text formatted in 2 columns'); closeDropdown(); }} />
        <DropdownItem label="3 Columns" onClick={() => { showToast('Text formatted in 3 columns'); closeDropdown(); }} />
      </OfficeDropdown>

      {/* 15. Text Direction Menu */}
      <OfficeDropdown isOpen={activeMenu === 'textDirection'} onClose={closeDropdown} anchorRect={anchorRect} width={190}>
        <DropdownHeader title="Text Direction" />
        <DropdownItem label="Horizontal" onClick={() => { showToast('Text direction: Horizontal'); closeDropdown(); }} />
        <DropdownItem label="Rotate all text 90°" onClick={() => { showToast('Text rotated 90°'); closeDropdown(); }} />
        <DropdownItem label="Rotate all text 270°" onClick={() => { showToast('Text rotated 270°'); closeDropdown(); }} />
        <DropdownItem label="Stacked" onClick={() => { showToast('Text stacked vertically'); closeDropdown(); }} />
      </OfficeDropdown>

      {/* 16. Align Text & Alignment Popover (Image 2) */}
      <AlignmentDropdown
        isOpen={activeMenu === 'alignment' || activeMenu === 'alignText'}
        onClose={closeDropdown}
        anchorRect={anchorRect}
        currentAlign={selectedObject?.textAlign || 'left'}
        currentVerticalAlign={selectedObject?.verticalAlign || 'top'}
        onSelectAlign={(align) => {
          if (selectedObject && onUpdateSelectedObject) {
            onUpdateSelectedObject({ ...selectedObject, textAlign: align });
          }
        }}
        onSelectVerticalAlign={(vAlign) => {
          if (selectedObject && onUpdateSelectedObject) {
            onUpdateSelectedObject({ ...selectedObject, verticalAlign: vAlign });
          }
        }}
      />

      {/* 17. SmartArt Menu */}
      <OfficeDropdown isOpen={activeMenu === 'smartArt'} onClose={closeDropdown} anchorRect={anchorRect} width={200}>
        <DropdownHeader title="Convert to SmartArt" />
        <DropdownItem label="Vertical Bullet List" onClick={() => { showToast('Converted to Vertical Bullet List'); closeDropdown(); }} />
        <DropdownItem label="Step Process Diagram" onClick={() => { showToast('Converted to Step Process Diagram'); closeDropdown(); }} />
        <DropdownItem label="Cycle Matrix" onClick={() => { showToast('Converted to Cycle Matrix'); closeDropdown(); }} />
        <DropdownItem label="Hierarchy Organization Chart" onClick={() => { showToast('Converted to Hierarchy Chart'); closeDropdown(); }} />
      </OfficeDropdown>

      {/* 18. Shapes Gallery Dropdown (Image 3) */}
      {activeMenu === 'shapes' && (
        <OfficeShapesGallery
          onSelectShape={(shape) => {
            onAddShape(shape.id);
            closeDropdown();
          }}
          onClose={closeDropdown}
          anchorRect={anchorRect}
        />
      )}

      {/* 19. Arrange / Order Objects Dropdown (Image 5) */}
      <ArrangeDropdown
        isOpen={activeMenu === 'arrange'}
        onClose={closeDropdown}
        anchorRect={anchorRect}
        onBringToFront={() => {
          if (onBringToFront) onBringToFront();
          else onBringForward();
        }}
        onSendToBack={() => {
          if (onSendToBack) onSendToBack();
          else onSendBackward();
        }}
        onBringForward={onBringForward}
        onSendBackward={onSendBackward}
        onAlign={(type) => {
          if (onAlignObject) onAlignObject(type);
          else if (selectedObject && onUpdateSelectedObject) {
            if (type === 'left') onUpdateSelectedObject({ ...selectedObject, x: 60 });
            else if (type === 'center') onUpdateSelectedObject({ ...selectedObject, x: Math.round((960 - (selectedObject.width || 200)) / 2) });
            else if (type === 'right') onUpdateSelectedObject({ ...selectedObject, x: Math.round(960 - 60 - (selectedObject.width || 200)) });
            else if (type === 'top') onUpdateSelectedObject({ ...selectedObject, y: 50 });
            else if (type === 'middle') onUpdateSelectedObject({ ...selectedObject, y: Math.round((540 - (selectedObject.height || 100)) / 2) });
            else if (type === 'bottom') onUpdateSelectedObject({ ...selectedObject, y: Math.round(540 - 50 - (selectedObject.height || 100)) });
          }
        }}
        onRotate={(deg) => {
          if (onRotateObject) onRotateObject(deg);
          else if (selectedObject && onUpdateSelectedObject) {
            const currentRot = selectedObject.rotation || 0;
            onUpdateSelectedObject({ ...selectedObject, rotation: (currentRot + deg + 360) % 360 });
          }
        }}
        onToggleSelectionPane={() => {
          if (onToggleInspector) onToggleInspector();
        }}
      />

      {/* 20. Shape Styles Gallery (Image 4 - 7x6 Matrix) */}
      <ShapeStylesGallery
        isOpen={activeMenu === 'quickStyles'}
        onClose={closeDropdown}
        anchorRect={anchorRect}
        onSelectStyle={(style) => {
          if (selectedObject && onUpdateSelectedObject) {
            onUpdateSelectedObject({
              ...selectedObject,
              fill: style.fill,
              stroke: style.stroke,
              strokeWidth: style.strokeWidth,
              fontColor: style.fontColor,
              boxShadow: style.boxShadow
            });
          }
        }}
      />

      {/* 21. Shape Fill Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'shapeFill'} onClose={closeDropdown} anchorRect={anchorRect} width={240}>
        <OfficeColorPaletteContent
          title="Shape Fill Colors"
          currentColor={selectedObject?.fill}
          onSelectColor={(color) => {
            if (selectedObject && onUpdateSelectedObject) {
              onUpdateSelectedObject({ ...selectedObject, fill: color });
            }
            closeDropdown();
          }}
        />
      </OfficeDropdown>

      {/* 22. Shape Outline Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'shapeOutline'} onClose={closeDropdown} anchorRect={anchorRect} width={240}>
        <OfficeColorPaletteContent
          title="Shape Outline Colors"
          currentColor={selectedObject?.stroke}
          onSelectColor={(color) => {
            if (selectedObject && onUpdateSelectedObject) {
              onUpdateSelectedObject({ ...selectedObject, stroke: color, strokeWidth: selectedObject.strokeWidth || 1.5 });
            }
            closeDropdown();
          }}
        />
        <DropdownDivider />
        <DropdownHeader title="Outline Weight" />
        {[1, 1.5, 2, 3, 4, 6].map((w) => (
          <DropdownItem
            key={w}
            label={`${w} pt`}
            onClick={() => {
              if (selectedObject && onUpdateSelectedObject) {
                onUpdateSelectedObject({ ...selectedObject, strokeWidth: w });
              }
              closeDropdown();
            }}
          />
        ))}
      </OfficeDropdown>

      {/* 23. Shape Effects Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'shapeEffects'} onClose={closeDropdown} anchorRect={anchorRect} width={180}>
        <DropdownHeader title="Shape Effects" />
        <DropdownItem label="Shadow" onClick={() => { if (selectedObject && onUpdateSelectedObject) onUpdateSelectedObject({ ...selectedObject, shadow: true } as any); closeDropdown(); }} />
        <DropdownItem label="Reflection" onClick={() => { showToast('Reflection effect applied'); closeDropdown(); }} />
        <DropdownItem label="Glow" onClick={() => { showToast('Glow effect applied'); closeDropdown(); }} />
        <DropdownItem label="Soft Edges" onClick={() => { showToast('Soft Edges applied'); closeDropdown(); }} />
        <DropdownItem label="3-D Rotation" onClick={() => { if (selectedObject && onUpdateSelectedObject) onUpdateSelectedObject({ ...selectedObject, rotation: 15 }); closeDropdown(); }} />
      </OfficeDropdown>

      {/* 24. Select Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'select'} onClose={closeDropdown} anchorRect={anchorRect} width={160}>
        <DropdownHeader title="Select" />
        <DropdownItem label="Select All" shortcut="Ctrl+A" onClick={() => { showToast('All slide objects selected'); closeDropdown(); }} />
        <DropdownItem label="Select Objects" onClick={() => { closeDropdown(); }} />
        <DropdownItem label="Selection Pane..." onClick={() => { if (onToggleInspector) onToggleInspector(); closeDropdown(); }} />
      </OfficeDropdown>

      {/* Find Search Modal */}
      {showFindModal && (
        <div style={{
          position: 'fixed',
          top: 80,
          right: 24,
          backgroundColor: '#ffffff',
          border: '1px solid #d1d5db',
          borderRadius: 6,
          boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
          padding: '10px 14px',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          width: 300
        }}>
          <Search size={16} color="#616161" />
          <input
            type="text"
            placeholder="Search slides..."
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            style={{ flex: 1, border: 'none', outline: 'none', fontSize: 13 }}
            autoFocus
          />
          <button 
            onClick={() => setShowFindModal(false)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#616161' }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Replace Text Modal */}
      {showReplaceModal && (
        <div style={{
          position: 'fixed',
          top: 100,
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: '#ffffff',
          border: '1px solid #d1d5db',
          borderRadius: 8,
          boxShadow: '0 12px 32px rgba(0,0,0,0.22)',
          padding: 16,
          zIndex: 9999,
          width: 360
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Find and Replace</span>
            <button onClick={() => setShowReplaceModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
              <X size={16} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <label style={{ fontSize: 11, color: '#616161' }}>Find what:</label>
              <input
                type="text"
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                style={{ width: '100%', height: 26, border: '1px solid #d1d5db', borderRadius: 4, padding: '0 8px', fontSize: 12 }}
              />
            </div>
            <div>
              <label style={{ fontSize: 11, color: '#616161' }}>Replace with:</label>
              <input
                type="text"
                value={replaceQuery}
                onChange={(e) => setReplaceQuery(e.target.value)}
                style={{ width: '100%', height: 26, border: '1px solid #d1d5db', borderRadius: 4, padding: '0 8px', fontSize: 12 }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button
                className="titlebar-action-btn"
                onClick={() => {
                  if (selectedObject && onUpdateSelectedObject && findQuery) {
                    const text = selectedObject.text || '';
                    onUpdateSelectedObject({ ...selectedObject, text: text.replaceAll(findQuery, replaceQuery) });
                  }
                  setShowReplaceModal(false);
                }}
              >
                Replace All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add-ins Store Modal */}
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
                <span style={{ fontSize: 16, fontWeight: 700 }}>Office Add-ins</span>
              </div>
              <button onClick={() => setShowAddInsModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto' }}>
              {[
                { title: 'Pexels High-Res Photos', desc: 'Find free beautiful photos to enhance your presentations', author: 'Pexels' },
                { title: 'Icons8 Symbols & Stickers', desc: 'Over 1,000,000 curated vector icons and sticker illustrations', author: 'Icons8' },
                { title: 'QR4Office Code Generator', desc: 'Generate high-res QR codes seamlessly directly in your slides', author: 'OfficeLabs' },
                { title: 'Mentimeter Live Polling', desc: 'Engage audience with live question polls and word clouds', author: 'Mentimeter' }
              ].map((addin) => (
                <div key={addin.title} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, border: '1px solid #e5e7eb', borderRadius: 6 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{addin.title}</div>
                    <div style={{ fontSize: 11, color: '#616161', marginTop: 2 }}>{addin.desc}</div>
                  </div>
                  <button className="titlebar-action-btn" onClick={() => { showToast(`${addin.title} installed!`); setShowAddInsModal(false); }}>
                    Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Office Icons Dialog */}
      <OfficeIconsDialog
        isOpen={showIconsModal}
        onClose={() => setShowIconsModal(false)}
        onInsertIcon={(icon, color) => {
          onAddIcon(icon.id, color);
          setShowIconsModal(false);
        }}
      />

      {/* Insert Table Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'insertTable'} onClose={closeDropdown} anchorRect={anchorRect} width={220}>
        <DropdownHeader title="Insert Table" />
        <DropdownItem 
          label="Quick 3 x 3 Table" 
          shortcut="3x3"
          onClick={() => {
            onAddTable();
            closeDropdown();
            showToast('Inserted 3x3 table');
          }} 
        />
        <DropdownItem 
          label="Quick 4 x 4 Matrix" 
          shortcut="4x4"
          onClick={() => {
            onAddTable();
            closeDropdown();
            showToast('Inserted 4x4 matrix table');
          }} 
        />
        <DropdownItem 
          label="Quick 5 x 3 Data Grid" 
          shortcut="5x3"
          onClick={() => {
            onAddTable();
            closeDropdown();
            showToast('Inserted 5x3 data table');
          }} 
        />
      </OfficeDropdown>

      {/* WordArt Styles Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'wordart'} onClose={closeDropdown} anchorRect={anchorRect} width={260}>
        <DropdownHeader title="WordArt Typography Styles" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, padding: 8 }}>
          {[
            { name: 'Sky Glow', fontColor: '#0284c7', fill: '#f0f9ff', stroke: '#0284c7' },
            { name: 'Sunset Flame', fontColor: '#ea580c', fill: '#fff7ed', stroke: '#ea580c' },
            { name: 'Regal Purple', fontColor: '#7c3aed', fill: '#faf5ff', stroke: '#7c3aed' },
            { name: 'Emerald Sleek', fontColor: '#059669', fill: '#f0fdf4', stroke: '#059669' },
            { name: 'Luxury Gold', fontColor: '#ca8a04', fill: '#fefce8', stroke: '#ca8a04' },
            { name: 'Cyber Neon', fontColor: '#06b6d4', fill: '#0b1120', stroke: '#06b6d4' }
          ].map((style) => (
            <button
              key={style.name}
              className="wordart-preset-pill"
              onClick={() => {
                if (onAddTextBox) {
                  onAddTextBox();
                  showToast(`Inserted ${style.name} WordArt`);
                }
                closeDropdown();
              }}
              style={{
                color: style.fontColor,
                backgroundColor: style.fill,
                borderColor: style.stroke
              }}
            >
              {style.name}
            </button>
          ))}
        </div>
      </OfficeDropdown>

      {/* Symbols Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'symbols'} onClose={closeDropdown} anchorRect={anchorRect} width={260}>
        <DropdownHeader title="Insert Mathematical & Special Symbols" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4, padding: 8, textAlign: 'center' }}>
          {['π', 'Σ', 'Ω', 'Δ', 'α', 'β', 'θ', 'λ', 'μ', '∞', '≈', '≠', '≤', '≥', '±', '×', '÷', '√', '∫', '©', '®', '™', '€', '£', '¥', '§', '¶', '✓', '★', '♥'].map((sym) => (
            <button
              key={sym}
              style={{
                fontSize: 16,
                padding: '6px 4px',
                border: '1px solid #e2e8f0',
                borderRadius: 4,
                background: '#ffffff',
                cursor: 'pointer'
              }}
              onClick={() => {
                if (selectedObject && onUpdateSelectedObject) {
                  const txt = (selectedObject.text || '') + sym;
                  onUpdateSelectedObject({ ...selectedObject, text: txt });
                  showToast(`Inserted symbol ${sym}`);
                } else if (onAddTextBox) {
                  onAddTextBox();
                  showToast(`Inserted symbol ${sym}`);
                }
                closeDropdown();
              }}
            >
              {sym}
            </button>
          ))}
        </div>
      </OfficeDropdown>

      {/* Chart Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'chart'} onClose={closeDropdown} anchorRect={anchorRect} width={200}>
        <DropdownHeader title="Insert Chart" />
        <DropdownItem label="Clustered Column Chart" icon={<BarChart2 size={16} color="#0f6cbd" />} onClick={() => { onAddTable(); closeDropdown(); showToast('Column Chart inserted'); }} />
        <DropdownItem label="Line Trend Chart" icon={<Sliders size={16} color="#059669" />} onClick={() => { onAddTable(); closeDropdown(); showToast('Line Chart inserted'); }} />
        <DropdownItem label="Pie Distribution Chart" icon={<PieChart size={16} color="#d83b01" />} onClick={() => { onAddTable(); closeDropdown(); showToast('Pie Chart inserted'); }} />
      </OfficeDropdown>

      {/* SmartArt Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'smartArt'} onClose={closeDropdown} anchorRect={anchorRect} width={220}>
        <DropdownHeader title="Insert SmartArt Graphic" />
        <DropdownItem label="Step Process Diagram" icon={<ArrowRight size={16} color="#0f6cbd" />} onClick={() => { onAddShape('right-arrow'); closeDropdown(); showToast('Process Flow diagram inserted'); }} />
        <DropdownItem label="Cycle / Loop Diagram" icon={<RotateCw size={16} color="#059669" />} onClick={() => { onAddShape('circle'); closeDropdown(); showToast('Cycle diagram inserted'); }} />
        <DropdownItem label="Hierarchy / Org Chart" icon={<Layout size={16} color="#7c3aed" />} onClick={() => { onAddShape('rectangle'); closeDropdown(); showToast('Hierarchy diagram inserted'); }} />
        <DropdownItem label="Relationship / Matrix" icon={<Grid size={16} color="#d83b01" />} onClick={() => { onAddShape('diamond'); closeDropdown(); showToast('Matrix diagram inserted'); }} />
      </OfficeDropdown>

      {/* Format Background Color Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'formatBg'} onClose={closeDropdown} anchorRect={anchorRect} width={240}>
        <DropdownHeader title="Slide Background Color" />
        <OfficeColorPaletteContent
          currentColor="#ffffff"
          onSelectColor={(col) => {
            onApplyTheme({
              id: 'custom',
              name: 'Custom',
              fontHeading: 'Segoe UI',
              fontBody: 'Segoe UI',
              colorPrimary: '#0f6cbd',
              colorSecondary: '#115ea3',
              colorAccent: '#d83b01',
              colorBackground: col,
              colorSurface: '#f3f2f1',
              colorText: '#242424'
            });
            closeDropdown();
            showToast(`Slide background changed to ${col}`);
          }}
        />
        <DropdownDivider />
        <DropdownItem 
          label="Reset to Default White" 
          onClick={() => {
            onApplyTheme({
              id: 'executive',
              name: 'Modern Executive',
              fontHeading: 'Aptos Display',
              fontBody: 'Aptos',
              colorPrimary: '#0f6cbd',
              colorSecondary: '#115ea3',
              colorAccent: '#d83b01',
              colorBackground: '#ffffff',
              colorSurface: '#f3f2f1',
              colorText: '#242424'
            });
            closeDropdown();
            showToast('Slide background reset to default white');
          }} 
        />
      </OfficeDropdown>

      {/* Transition Effect Options Dropdown */}
      <OfficeDropdown isOpen={activeMenu === 'transEffect'} onClose={closeDropdown} anchorRect={anchorRect} width={200}>
        <DropdownHeader title="Effect Direction" />
        <DropdownItem label="From Bottom" onClick={() => { if (onSetTransition) onSetTransition('push-up'); closeDropdown(); showToast('Transition direction: From Bottom'); }} />
        <DropdownItem label="From Left" onClick={() => { if (onSetTransition) onSetTransition('slide-left'); closeDropdown(); showToast('Transition direction: From Left'); }} />
        <DropdownItem label="From Right" onClick={() => { if (onSetTransition) onSetTransition('push-right'); closeDropdown(); showToast('Transition direction: From Right'); }} />
        <DropdownItem label="From Top" onClick={() => { if (onSetTransition) onSetTransition('push-down'); closeDropdown(); showToast('Transition direction: From Top'); }} />
      </OfficeDropdown>

      {/* Rehearse Timings Modal */}
      {showRehearseModal && (
        <div style={{
          position: 'fixed',
          top: 48,
          left: 48,
          backgroundColor: '#18181b',
          color: '#ffffff',
          borderRadius: 8,
          padding: '12px 18px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: 16
        }}>
          <div>
            <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94a3b8' }}>Recording Timings</div>
            <div style={{ fontSize: 24, fontWeight: 700, fontFamily: 'monospace' }}>
              {Math.floor(rehearseSeconds / 60).toString().padStart(2, '0')}:{(rehearseSeconds % 60).toString().padStart(2, '0')}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="titlebar-action-btn"
              onClick={() => setIsRehearsing(!isRehearsing)}
              style={{ padding: '4px 10px', fontSize: 12 }}
            >
              {isRehearsing ? 'Pause' : 'Resume'}
            </button>
            <button
              className="titlebar-action-btn"
              onClick={() => setRehearseSeconds(0)}
              style={{ padding: '4px 10px', fontSize: 12 }}
            >
              Restart
            </button>
            <button
              className="titlebar-action-btn"
              onClick={() => {
                setIsRehearsing(false);
                setShowRehearseModal(false);
                showToast(`Rehearsal finished: Total time ${rehearseSeconds}s saved.`);
              }}
              style={{ padding: '4px 10px', fontSize: 12, backgroundColor: 'var(--ppt-brand, #d83b01)' }}
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Accessibility Checker Modal */}
      {showAccessibilityModal && (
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
            width: 440,
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <HelpCircle size={22} color="#16a34a" />
                <span style={{ fontSize: 16, fontWeight: 700 }}>Accessibility Inspection</span>
              </div>
              <button onClick={() => setShowAccessibilityModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
              <div style={{ padding: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, color: '#166534' }}>
                ✓ <strong>Slide Titles:</strong> All slides have clear slide titles and headers.
              </div>
              <div style={{ padding: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, color: '#166534' }}>
                ✓ <strong>Color Contrast:</strong> Text colors meet WCAG AA contrast standards against slide backgrounds.
              </div>
              <div style={{ padding: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, color: '#166534' }}>
                ✓ <strong>Reading Order:</strong> Objects have sequential z-index orders for screen readers.
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="titlebar-action-btn" onClick={() => setShowAccessibilityModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Presenter Setup Modal */}
      {showPresenterSetupModal && (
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
            width: 440,
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Settings size={22} color="#0f6cbd" />
                <span style={{ fontSize: 16, fontWeight: 700 }}>Set Up Slide Show</span>
              </div>
              <button onClick={() => setShowPresenterSetupModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <strong>Show Type:</strong>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                  <label><input type="radio" name="showtype" defaultChecked /> Presented by a speaker (full screen)</label>
                  <label><input type="radio" name="showtype" /> Browsed by an individual (window)</label>
                  <label><input type="radio" name="showtype" /> Browsed at a kiosk (full screen)</label>
                </div>
              </div>
              <div>
                <strong>Show Options:</strong>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                  <label><input type="checkbox" defaultChecked /> Loop continuously until 'Esc'</label>
                  <label><input type="checkbox" /> Show without narration</label>
                  <label><input type="checkbox" /> Show without animation</label>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button className="tool-btn" onClick={() => setShowPresenterSetupModal(false)}>Cancel</button>
              <button className="titlebar-action-btn" onClick={() => {
                setShowPresenterSetupModal(false);
                showToast('Slide show settings saved');
              }}>
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Thesaurus Modal */}
      <ThesaurusModal
        isOpen={showThesaurusModal}
        initialWord={selectedObject?.text || 'presentation'}
        onClose={() => setShowThesaurusModal(false)}
        onApplySynonym={(synonym) => {
          if (selectedObject && onUpdateSelectedObject) {
            onUpdateSelectedObject({ ...selectedObject, text: synonym });
            showToast(`Applied synonym: ${synonym}`);
          }
        }}
      />

      {/* Accessibility Modal */}
      <AccessibilityModal
        isOpen={showAccessibilityModal}
        onClose={() => setShowAccessibilityModal(false)}
      />

      {/* Translate Modal */}
      <TranslateModal
        isOpen={showTranslateModal}
        selectedText={selectedObject?.text || ''}
        onClose={() => setShowTranslateModal(false)}
        onApplyTranslation={(translated) => {
          if (selectedObject && onUpdateSelectedObject) {
            onUpdateSelectedObject({ ...selectedObject, text: translated });
            showToast('Translation applied to object');
          }
        }}
      />

      {/* What's New Modal */}
      <WhatsNewModal
        isOpen={showWhatsNewModal}
        onClose={() => setShowWhatsNewModal(false)}
      />

      {/* Insert Hyperlink Modal */}
      <InsertHyperlinkModal
        isOpen={showHyperlinkModal}
        initialText={selectedObject?.text || ''}
        onClose={() => setShowHyperlinkModal(false)}
        onInsert={(url, linkText) => {
          if (selectedObject && onUpdateSelectedObject) {
            onUpdateSelectedObject({
              ...selectedObject,
              text: linkText || selectedObject.text || url,
              url
            } as any);
          } else {
            onAddTextBox();
          }
          showToast(`Attached link: ${url}`);
        }}
      />

      {/* Writing Insights Modal */}
      <WritingInsightsModal
        isOpen={showWritingInsightsModal}
        text={allSlidesText || selectedObject?.text || ''}
        onClose={() => setShowWritingInsightsModal(false)}
      />

      {/* AutoCorrect Modal */}
      <AutoCorrectModal
        isOpen={showAutoCorrectModal}
        onClose={() => setShowAutoCorrectModal(false)}
        onSaveConfig={() => showToast('AutoCorrect rules updated')}
      />

      {/* Online / Stock Image Modal */}
      <InsertImageUrlModal
        isOpen={showImageUrlModal}
        onClose={() => setShowImageUrlModal(false)}
        onInsert={(url) => {
          if (onAddImageUrl) {
            onAddImageUrl(url);
          }
          showToast('Image inserted onto slide');
        }}
      />

      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="ppt-toast-banner">
          <Check size={14} color="#4ade80" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
