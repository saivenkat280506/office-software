import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { PanelLeftOpen, PanelRightOpen } from 'lucide-react';
import { 
  PresentationDocument, 
  Slide, 
  SlideObject, 
  ShapeType, 
  SlideLayoutType, 
  PresentationTheme, 
  SaveStatus 
} from '../types/document';
import { TitleBar } from './common/TitleBar';
import { BackstageModal } from './common/BackstageModal';
import { PptRibbon } from './PptRibbon';
import { SlideThumbnailPane } from './SlideThumbnailPane';
import { SlideCanvas } from './SlideCanvas';
import { PropertyInspector } from './PropertyInspector';
import { NotesPane } from './NotesPane';
import { PptStatusBar } from './PptStatusBar';
import { SlideShowView } from './SlideShowView';
import { ObjectRenderer } from './ObjectRenderer';
import { deleteDocument, saveDocument, saveDraftRevision, markDraftExported, createDefaultPresentation } from '../services/storage';
import { exportPresentationToPptx } from '../services/pptxService';
import { exportAllSlidesToPdf } from '../services/pdfService';
import { saveBlobToFile } from '../services/fileOps';
import { convertPdfToDeck } from '../services/pdfToDeckService';
import { ExitDraftConfirmModal } from './common/ExitDraftConfirmModal';
import { FindReplaceModal } from './common/FindReplaceModal';
import { PdfConversionDialog } from './common/PdfConversionDialog';
import { OfficeToastContainer, ToastMessage } from './common/OfficeToast';
import { PresentationStatsModal, GoToModal } from './common/OfficeReviewModals';

interface PptAppProps {
  initialDocument: PresentationDocument;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onBackToHome: () => void;
  onNewPresentation: () => void;
  onOpenPresentation: () => void;
}

export const PptApp: React.FC<PptAppProps> = ({
  initialDocument,
  theme,
  onToggleTheme,
  onBackToHome,
  onNewPresentation,
  onOpenPresentation
}) => {
  const [doc, setDoc] = useState<PresentationDocument>(initialDocument);
  const docRef = useRef<PresentationDocument>(initialDocument);
  docRef.current = doc;

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [isBackstageOpen, setIsBackstageOpen] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isSlideShowOpen, setIsSlideShowOpen] = useState(false);
  const [slideShowStartIndex, setSlideShowStartIndex] = useState(0);
  const [isPresenterMode, setIsPresenterMode] = useState(false);
  const [showThumbnails, setShowThumbnails] = useState(true);
  const [showInspector, setShowInspector] = useState(false);
  const [showGridlines, setShowGridlines] = useState(false);
  const [showGuides, setShowGuides] = useState(false);
  const [showRuler, setShowRuler] = useState(false);
  const [zoom, setZoom] = useState(100);

  const [history, setHistory] = useState<PresentationDocument[]>([initialDocument]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const slideRef = useRef<HTMLDivElement | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const autosaveChainRef = useRef<Promise<void>>(Promise.resolve());
  const autosaveRunRef = useRef(0);

  const [isDirty, setIsDirty] = useState(false);
  const isDirtyRef = useRef(false);
  const initialDocSnapshotRef = useRef<string>(JSON.stringify(initialDocument));
  const isNewBlankDocRef = useRef<boolean>(
    Boolean(
      initialDocument.meta.createdAt &&
      Math.abs(initialDocument.meta.createdAt - initialDocument.meta.updatedAt) < 2000 &&
      (initialDocument.meta.title?.toLowerCase().startsWith('presentation ') || initialDocument.meta.title?.toLowerCase().startsWith('untitled')) &&
      (!initialDocument.content.slides || initialDocument.content.slides.length === 0 || (
        initialDocument.content.slides.length === 1 &&
        initialDocument.content.slides[0].objects.every(o => !o.text || o.text === 'Click to add title' || o.text === 'Click to add subtitle')
      ))
    )
  );
  const [showExitConfirmModal, setShowExitConfirmModal] = useState(false);
  const pendingExitCallbackRef = useRef<(() => void) | null>(null);

  // Parity & Review Modals
  const [isFindReplaceOpen, setIsFindReplaceOpen] = useState(false);
  const [showPdfConvertModal, setShowPdfConvertModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showGoToModal, setShowGoToModal] = useState(false);

  // Inking Layer State
  const [activeDrawTool, setActiveDrawTool] = useState<'select' | 'pen' | 'highlighter' | 'eraser'>('select');
  const [drawPenColor, setDrawPenColor] = useState<string>('#1E1E1E');
  const [drawPenWidth, setDrawPenWidth] = useState<number>(2);

  // Clipboard Reference
  const clipboardRef = useRef<{ type: 'object' | 'slide'; data: any } | null>(null);

  // Office Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const showToast = (message: string, type: 'info' | 'success' | 'warning' | 'office' = 'office', title: string = 'Deck') => {
    const newToast: ToastMessage = {
      id: 'toast_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      title,
      message,
      type
    };
    setToasts((prev) => [...prev, newToast]);
  };
  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const activeSlide = doc.content.slides[activeSlideIndex] || doc.content.slides[0];
  const selectedObject = activeSlide ? activeSlide.objects.find((o) => o.id === selectedObjectId) || null : null;

  // Autosave debouncer
  const triggerAutosave = useCallback((updatedDoc: PresentationDocument) => {
    isDirtyRef.current = true;
    setIsDirty(true);
    setSaveStatus('unsaved');
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      const runId = ++autosaveRunRef.current;
      const saveJob = async () => {
        setSaveStatus('saving');
        try {
          const draftDoc: PresentationDocument = {
            ...updatedDoc,
            meta: {
              ...updatedDoc.meta,
              isDraft: true,
              draftStatus: 'draft',
              lastAutosavedAt: Date.now(),
              updatedAt: Date.now()
            }
          };
          await saveDocument(draftDoc);
          await saveDraftRevision(draftDoc, `Autosaved draft (${draftDoc.content.slides.length} ${draftDoc.content.slides.length === 1 ? 'slide' : 'slides'})`);
          if (runId === autosaveRunRef.current) setSaveStatus('saved');
        } catch (err) {
          console.error('Failed to autosave Presentation', err);
          if (runId === autosaveRunRef.current) setSaveStatus('unsaved');
        }
      };
      autosaveChainRef.current = autosaveChainRef.current.then(saveJob, saveJob);
    }, 800);
  }, []);

  const handleManualSave = useCallback(async () => {
    setSaveStatus('saving');
    try {
      await autosaveChainRef.current;
      const current = docRef.current;
      const savedDoc: PresentationDocument = {
        ...current,
        meta: {
          ...current.meta,
          updatedAt: Date.now()
        }
      };
      await saveDocument(savedDoc);
      await saveDraftRevision(savedDoc, `Manual save (${savedDoc.content.slides.length} ${savedDoc.content.slides.length === 1 ? 'slide' : 'slides'})`, false);
      isDirtyRef.current = false;
      setIsDirty(false);
      initialDocSnapshotRef.current = JSON.stringify(savedDoc);
      setSaveStatus('saved');
    } catch (err) {
      console.error('Failed to save presentation', err);
      setSaveStatus('unsaved');
    }
  }, []);

  const handleRequestExit = useCallback((targetAction?: () => void) => {
    if (!isDirtyRef.current) {
      if (targetAction) {
        targetAction();
      } else {
        const electronAPI = (window as any).electronAPI;
        if (electronAPI?.forceClose) {
          electronAPI.forceClose();
        } else if (electronAPI?.close) {
          electronAPI.close();
        } else {
          onBackToHome();
        }
      }
      return;
    }

    pendingExitCallbackRef.current = targetAction || null;
    setShowExitConfirmModal(true);
  }, [onBackToHome]);

  const handleConfirmSaveDraft = async () => {
    try {
      const current = docRef.current;
      const draftDoc: PresentationDocument = {
        ...current,
        meta: {
          ...current.meta,
          isDraft: true,
          draftStatus: 'draft',
          lastAutosavedAt: Date.now(),
          updatedAt: Date.now()
        }
      };
      await saveDocument(draftDoc);
      await saveDraftRevision(draftDoc, `Autosaved draft on exit (${draftDoc.content.slides.length} ${draftDoc.content.slides.length === 1 ? 'slide' : 'slides'})`, false);
    } catch (err) {
      console.error('Failed to save presentation draft before exit', err);
    }
    isDirtyRef.current = false;
    setIsDirty(false);
    setShowExitConfirmModal(false);

    if (pendingExitCallbackRef.current) {
      const cb = pendingExitCallbackRef.current;
      pendingExitCallbackRef.current = null;
      cb();
    } else {
      const electronAPI = (window as any).electronAPI;
      if (electronAPI?.forceClose) {
        electronAPI.forceClose();
      } else if (electronAPI?.close) {
        electronAPI.close();
      } else {
        onBackToHome();
      }
    }
  };

  const handleConfirmDiscard = async () => {
    try {
      if (initialDocSnapshotRef.current) {
        const initial = JSON.parse(initialDocSnapshotRef.current) as PresentationDocument;
        if (isNewBlankDocRef.current) {
          await deleteDocument(initial.meta.id);
        } else {
          await saveDocument(initial);
        }
      }
    } catch (err) {
      console.error('Failed to discard presentation changes on exit', err);
    }
    isDirtyRef.current = false;
    setIsDirty(false);
    setShowExitConfirmModal(false);

    if (pendingExitCallbackRef.current) {
      const cb = pendingExitCallbackRef.current;
      pendingExitCallbackRef.current = null;
      cb();
    } else {
      const electronAPI = (window as any).electronAPI;
      if (electronAPI?.forceClose) {
        electronAPI.forceClose();
      } else if (electronAPI?.close) {
        electronAPI.close();
      } else {
        onBackToHome();
      }
    }
  };

  const handleCancelExit = () => {
    setShowExitConfirmModal(false);
    pendingExitCallbackRef.current = null;
  };

  // Listen for window close request from Electron
  useEffect(() => {
    const electronAPI = (window as any).electronAPI;
    if (electronAPI?.onRequestClose) {
      const unlisten = electronAPI.onRequestClose(() => {
        handleRequestExit();
      });
      return () => unlisten();
    }
  }, [handleRequestExit]);

  // Listen for browser tab close / refresh
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirtyRef.current) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).__deckDoc = doc;
      (window as any).__setDeckDoc = (newDoc: PresentationDocument) => {
        setDoc(newDoc);
        triggerAutosave(newDoc);
      };
    }
  }, [doc, triggerAutosave]);

  const updatePresentation = (
    mutator: (draft: PresentationDocument) => void,
    saveHistory: boolean = true
  ) => {
    const clone: PresentationDocument = JSON.parse(JSON.stringify(doc));
    mutator(clone);
    clone.meta.slideCount = clone.content.slides.length;
    clone.meta.updatedAt = Date.now();
    setDoc(clone);

    if (saveHistory) {
      const nextHistory = history.slice(0, historyIndex + 1);
      nextHistory.push(clone);
      const maxHistory = 50;
      let finalHistory = nextHistory;
      if (nextHistory.length > maxHistory) {
        finalHistory = nextHistory.slice(nextHistory.length - maxHistory);
      }
      setHistory(finalHistory);
      setHistoryIndex(finalHistory.length - 1);
    }
    triggerAutosave(clone);
  };

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const targetIdx = historyIndex - 1;
      const targetDoc = history[targetIdx];
      if (targetDoc) {
        const cloned: PresentationDocument = JSON.parse(JSON.stringify(targetDoc));
        setHistoryIndex(targetIdx);
        setDoc(cloned);
        triggerAutosave(cloned);
      }
    }
  }, [historyIndex, history, triggerAutosave]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const targetIdx = historyIndex + 1;
      const targetDoc = history[targetIdx];
      if (targetDoc) {
        const cloned: PresentationDocument = JSON.parse(JSON.stringify(targetDoc));
        setHistoryIndex(targetIdx);
        setDoc(cloned);
        triggerAutosave(cloned);
      }
    }
  }, [historyIndex, history, triggerAutosave]);

  const handleTitleChange = (newTitle: string) => {
    updatePresentation((draft) => {
      draft.meta.title = newTitle;
    });
  };

  // Slide CRUD
  const generateLayoutObjects = (
    layout: SlideLayoutType,
    slideId: string,
    existingTitle?: string,
    existingSubtitle?: string
  ): SlideObject[] => {
    const titleText = existingTitle || (layout === 'title' ? doc.meta.title || 'Office Studio Presentation' : 'Slide Title Here');
    const bodyText = existingSubtitle || '• Click to add key discussion points\n• Reorder, align, or format your text easily\n• Add graphics, shapes, or tables from the ribbon';

    switch (layout) {
      case 'title':
        return [
          {
            id: `obj_${slideId}_title`,
            type: 'textbox',
            x: 100,
            y: 170,
            width: 760,
            height: 100,
            rotation: 0,
            zIndex: 1,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: titleText,
            fontSize: 48,
            fontFamily: 'Aptos Display, Calibri, sans-serif',
            fontColor: '#4472c4',
            fontWeight: '700',
            textAlign: 'center',
            verticalAlign: 'middle'
          },
          {
            id: `obj_${slideId}_subtitle`,
            type: 'textbox',
            x: 140,
            y: 285,
            width: 680,
            height: 60,
            rotation: 0,
            zIndex: 2,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: existingSubtitle || 'Subtitle or Presenter Information Here',
            fontSize: 22,
            fontFamily: 'Aptos, Calibri, sans-serif',
            fontColor: '#64748b',
            fontWeight: '400',
            textAlign: 'center',
            verticalAlign: 'middle'
          }
        ];

      case 'section-header':
        return [
          {
            id: `obj_${slideId}_title`,
            type: 'textbox',
            x: 80,
            y: 180,
            width: 800,
            height: 80,
            rotation: 0,
            zIndex: 1,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: titleText,
            fontSize: 42,
            fontFamily: 'Aptos Display, Calibri, sans-serif',
            fontColor: '#1e293b',
            fontWeight: '700',
            textAlign: 'left',
            verticalAlign: 'bottom'
          },
          {
            id: `obj_${slideId}_sub`,
            type: 'textbox',
            x: 80,
            y: 270,
            width: 800,
            height: 70,
            rotation: 0,
            zIndex: 2,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: existingSubtitle || 'Section overview and key takeaways',
            fontSize: 20,
            fontFamily: 'Aptos, Calibri, sans-serif',
            fontColor: '#64748b',
            fontWeight: '400',
            textAlign: 'left',
            verticalAlign: 'top'
          }
        ];

      case 'two-content':
        return [
          {
            id: `obj_${slideId}_title`,
            type: 'textbox',
            x: 60,
            y: 40,
            width: 840,
            height: 60,
            rotation: 0,
            zIndex: 1,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: titleText,
            fontSize: 34,
            fontFamily: 'Aptos Display, Calibri, sans-serif',
            fontColor: '#1e293b',
            fontWeight: '700',
            textAlign: 'left'
          },
          {
            id: `obj_${slideId}_col1`,
            type: 'textbox',
            x: 60,
            y: 115,
            width: 400,
            height: 370,
            rotation: 0,
            zIndex: 2,
            fill: '#f8fafc',
            stroke: '#e2e8f0',
            strokeWidth: 1,
            opacity: 1,
            text: '• Column 1 Key Point\n• Strategic analysis & insights\n• Quantitative metrics',
            fontSize: 18,
            fontFamily: 'Aptos, Calibri, sans-serif',
            fontColor: '#334155',
            fontWeight: '400',
            textAlign: 'left'
          },
          {
            id: `obj_${slideId}_col2`,
            type: 'textbox',
            x: 500,
            y: 115,
            width: 400,
            height: 370,
            rotation: 0,
            zIndex: 3,
            fill: '#f8fafc',
            stroke: '#e2e8f0',
            strokeWidth: 1,
            opacity: 1,
            text: '• Column 2 Key Point\n• Execution timelines & milestones\n• Deliverables and next steps',
            fontSize: 18,
            fontFamily: 'Aptos, Calibri, sans-serif',
            fontColor: '#334155',
            fontWeight: '400',
            textAlign: 'left'
          }
        ];

      case 'comparison':
        return [
          {
            id: `obj_${slideId}_title`,
            type: 'textbox',
            x: 60,
            y: 35,
            width: 840,
            height: 55,
            rotation: 0,
            zIndex: 1,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: titleText,
            fontSize: 32,
            fontFamily: 'Aptos Display, Calibri, sans-serif',
            fontColor: '#1e293b',
            fontWeight: '700',
            textAlign: 'left'
          },
          {
            id: `obj_${slideId}_h1`,
            type: 'textbox',
            x: 60,
            y: 100,
            width: 400,
            height: 40,
            rotation: 0,
            zIndex: 2,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: 'Option A (Current State)',
            fontSize: 18,
            fontFamily: 'Aptos, Calibri, sans-serif',
            fontColor: '#4472c4',
            fontWeight: '600',
            textAlign: 'left'
          },
          {
            id: `obj_${slideId}_c1`,
            type: 'textbox',
            x: 60,
            y: 145,
            width: 400,
            height: 340,
            rotation: 0,
            zIndex: 3,
            fill: '#f8fafc',
            stroke: '#cbd5e1',
            strokeWidth: 1,
            opacity: 1,
            text: '• Legacy workflow constraints\n• Higher maintenance overhead\n• Manual verification steps',
            fontSize: 16,
            fontFamily: 'Aptos, Calibri, sans-serif',
            fontColor: '#334155',
            fontWeight: '400',
            textAlign: 'left'
          },
          {
            id: `obj_${slideId}_h2`,
            type: 'textbox',
            x: 500,
            y: 100,
            width: 400,
            height: 40,
            rotation: 0,
            zIndex: 4,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: 'Option B (Proposed Architecture)',
            fontSize: 18,
            fontFamily: 'Aptos, Calibri, sans-serif',
            fontColor: '#ed7d31',
            fontWeight: '600',
            textAlign: 'left'
          },
          {
            id: `obj_${slideId}_c2`,
            type: 'textbox',
            x: 500,
            y: 145,
            width: 400,
            height: 340,
            rotation: 0,
            zIndex: 5,
            fill: '#f8fafc',
            stroke: '#cbd5e1',
            strokeWidth: 1,
            opacity: 1,
            text: '• Hardware-accelerated transforms\n• 100% offline local storage\n• Automated revision tracking',
            fontSize: 16,
            fontFamily: 'Aptos, Calibri, sans-serif',
            fontColor: '#334155',
            fontWeight: '400',
            textAlign: 'left'
          }
        ];

      case 'title-only':
        return [
          {
            id: `obj_${slideId}_title`,
            type: 'textbox',
            x: 60,
            y: 40,
            width: 840,
            height: 60,
            rotation: 0,
            zIndex: 1,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: titleText,
            fontSize: 36,
            fontFamily: 'Aptos Display, Calibri, sans-serif',
            fontColor: '#1e293b',
            fontWeight: '700',
            textAlign: 'left'
          }
        ];

      case 'content-caption':
        return [
          {
            id: `obj_${slideId}_title`,
            type: 'textbox',
            x: 60,
            y: 35,
            width: 840,
            height: 50,
            rotation: 0,
            zIndex: 1,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: titleText,
            fontSize: 32,
            fontFamily: 'Aptos Display, Calibri, sans-serif',
            fontColor: '#1e293b',
            fontWeight: '700',
            textAlign: 'left'
          },
          {
            id: `obj_${slideId}_content`,
            type: 'textbox',
            x: 60,
            y: 95,
            width: 530,
            height: 390,
            rotation: 0,
            zIndex: 2,
            fill: '#f8fafc',
            stroke: '#e2e8f0',
            strokeWidth: 1,
            opacity: 1,
            text: '• Core Content Area\n• Add graphics, process diagrams, or charts here\n• High visual density layout',
            fontSize: 18,
            fontFamily: 'Aptos, Calibri, sans-serif',
            fontColor: '#334155',
            fontWeight: '400',
            textAlign: 'left'
          },
          {
            id: `obj_${slideId}_caption`,
            type: 'textbox',
            x: 615,
            y: 95,
            width: 285,
            height: 390,
            rotation: 0,
            zIndex: 3,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: 'Caption & Details\n\nProvide complementary explanation, source citations, or context for the displayed media.',
            fontSize: 15,
            fontFamily: 'Aptos, Calibri, sans-serif',
            fontColor: '#64748b',
            fontWeight: '400',
            textAlign: 'left'
          }
        ];

      case 'picture-caption':
        return [
          {
            id: `obj_${slideId}_pic`,
            type: 'shape',
            shapeType: 'rectangle',
            x: 100,
            y: 50,
            width: 760,
            height: 340,
            rotation: 0,
            zIndex: 1,
            fill: '#e2e8f0',
            stroke: '#94a3b8',
            strokeWidth: 1,
            opacity: 1,
            text: 'Click Picture or Icon in Ribbon to insert media',
            fontSize: 18,
            fontFamily: 'Aptos, Calibri, sans-serif',
            fontColor: '#475569',
            fontWeight: '500'
          },
          {
            id: `obj_${slideId}_caption`,
            type: 'textbox',
            x: 100,
            y: 405,
            width: 760,
            height: 75,
            rotation: 0,
            zIndex: 2,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: titleText + ' — Photo Caption and Narrative Description',
            fontSize: 18,
            fontFamily: 'Aptos, Calibri, sans-serif',
            fontColor: '#334155',
            fontWeight: '500',
            textAlign: 'center'
          }
        ];

      case 'blank':
        return [];

      case 'title-content':
      default:
        return [
          {
            id: `obj_${slideId}_title`,
            type: 'textbox',
            x: 60,
            y: 40,
            width: 840,
            height: 60,
            rotation: 0,
            zIndex: 1,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: titleText,
            fontSize: 36,
            fontFamily: 'Aptos Display, Calibri, sans-serif',
            fontColor: '#1e293b',
            fontWeight: '700',
            textAlign: 'left'
          },
          {
            id: `obj_${slideId}_body`,
            type: 'textbox',
            x: 60,
            y: 120,
            width: 840,
            height: 360,
            rotation: 0,
            zIndex: 2,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: bodyText,
            fontSize: 20,
            fontFamily: 'Aptos, Calibri, sans-serif',
            fontColor: '#475569',
            fontWeight: '400',
            textAlign: 'left'
          }
        ];
    }
  };

  const handleAddSlide = (layout: SlideLayoutType = 'title-content') => {
    const newSlideId = 'slide_' + Date.now();
    const newSlide: Slide = {
      id: newSlideId,
      layout,
      background: { type: 'color', value: doc.content.theme?.colorBackground || '#ffffff' },
      notes: '',
      transition: 'fade',
      objects: generateLayoutObjects(layout, newSlideId)
    };

    updatePresentation((draft) => {
      draft.content.slides.splice(activeSlideIndex + 1, 0, newSlide);
    });
    setActiveSlideIndex(activeSlideIndex + 1);
    setSelectedObjectId(null);
  };

  const handleChangeSlideLayout = (layout: SlideLayoutType) => {
    const slide = activeSlide;
    if (!slide) return;
    const existingTitle = slide.objects.find(o => o.type === 'textbox' && (o.text?.length || 0) < 60)?.text;
    const existingSubtitle = slide.objects.find(o => o.type === 'textbox' && o.text !== existingTitle)?.text;

    updatePresentation((draft) => {
      const targetSlide = draft.content.slides[activeSlideIndex];
      if (!targetSlide) return;
      targetSlide.layout = layout;
      targetSlide.objects = generateLayoutObjects(layout, targetSlide.id, existingTitle, existingSubtitle);
    });
    setSelectedObjectId(null);
  };

  const handleDuplicateSlide = (index: number = activeSlideIndex) => {
    const target = doc.content.slides[index];
    if (!target) return;
    const duplicated: Slide = JSON.parse(JSON.stringify(target));
    duplicated.id = 'slide_' + Date.now();
    duplicated.objects.forEach((o) => {
      o.id = 'obj_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4);
    });

    updatePresentation((draft) => {
      draft.content.slides.splice(index + 1, 0, duplicated);
    });
    setActiveSlideIndex(index + 1);
  };

  const handleDeleteSlide = (index: number = activeSlideIndex) => {
    if (doc.content.slides.length <= 1) return;
    updatePresentation((draft) => {
      draft.content.slides.splice(index, 1);
    });
    setActiveSlideIndex(Math.max(0, index - 1));
    setSelectedObjectId(null);
  };

  const handleMoveSlide = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= doc.content.slides.length) return;

    updatePresentation((draft) => {
      const temp = draft.content.slides[index];
      draft.content.slides[index] = draft.content.slides[targetIdx];
      draft.content.slides[targetIdx] = temp;
    });
    setActiveSlideIndex(targetIdx);
  };

  // Object Operations
  const handleUpdateObject = (updated: SlideObject, saveHistory: boolean = true) => {
    updatePresentation((draft) => {
      const slide = draft.content.slides[activeSlideIndex];
      if (!slide) return;
      const objIndex = slide.objects.findIndex((o) => o.id === updated.id);
      if (objIndex !== -1) {
        slide.objects[objIndex] = updated;
      }
    }, saveHistory);
  };

  const handleDeleteObject = (id: string) => {
    updatePresentation((draft) => {
      const slide = draft.content.slides[activeSlideIndex];
      if (!slide) return;
      slide.objects = slide.objects.filter((o) => o.id !== id);
    });
    setSelectedObjectId(null);
  };

  const handleAddTextBox = () => {
    const newObj: SlideObject = {
      id: 'obj_' + Date.now(),
      type: 'textbox',
      x: 180,
      y: 160,
      width: 400,
      height: 100,
      rotation: 0,
      zIndex: activeSlide.objects.length + 1,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
      text: 'Double click to edit text',
      fontSize: 22,
      fontFamily: 'Segoe UI, Aptos, sans-serif',
      fontColor: '#1e293b',
      fontWeight: '400',
      textAlign: 'left'
    };

    updatePresentation((draft) => {
      draft.content.slides[activeSlideIndex].objects.push(newObj);
    });
    setSelectedObjectId(newObj.id);
  };

  const handleAddShape = (shapeType: any) => {
    const newObj: SlideObject = {
      id: 'obj_' + Date.now(),
      type: 'shape',
      shapeType,
      x: 240,
      y: 140,
      width: 200,
      height: 160,
      rotation: 0,
      zIndex: activeSlide.objects.length + 1,
      fill: '#0f6cbd',
      stroke: '#0c3877',
      strokeWidth: 2,
      opacity: 1
    };

    updatePresentation((draft) => {
      draft.content.slides[activeSlideIndex].objects.push(newObj);
    });
    setSelectedObjectId(newObj.id);
  };

  const handleAddIcon = (iconId: string, color: string) => {
    const newObj: SlideObject = {
      id: 'obj_' + Date.now(),
      type: 'shape',
      shapeType: 'rectangle',
      iconId,
      iconColor: color,
      x: 280,
      y: 160,
      width: 110,
      height: 110,
      rotation: 0,
      zIndex: activeSlide.objects.length + 1,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1
    };

    updatePresentation((draft) => {
      draft.content.slides[activeSlideIndex].objects.push(newObj);
    });
    setSelectedObjectId(newObj.id);
  };

  const handleAddImage = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (re) => {
          const base64 = re.target?.result as string;
          if (base64) {
            const newObj: SlideObject = {
              id: 'obj_' + Date.now(),
              type: 'image',
              src: base64,
              x: 200,
              y: 120,
              width: 380,
              height: 260,
              rotation: 0,
              zIndex: activeSlide.objects.length + 1,
              fill: 'transparent',
              stroke: 'transparent',
              strokeWidth: 0,
              opacity: 1
            };
            updatePresentation((draft) => {
              draft.content.slides[activeSlideIndex].objects.push(newObj);
            });
            setSelectedObjectId(newObj.id);
          }
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const handleAddTable = () => {
    const newObj: SlideObject = {
      id: 'obj_' + Date.now(),
      type: 'table',
      tableData: [
        ['Phase', 'Milestone', 'Status'],
        ['Phase 1', 'UI Reverse Engineering', 'Completed'],
        ['Phase 2', 'Document Engine', 'Active']
      ],
      x: 140,
      y: 160,
      width: 540,
      height: 180,
      rotation: 0,
      zIndex: activeSlide.objects.length + 1,
      fill: '#ffffff',
      stroke: '#cbd5e1',
      strokeWidth: 1,
      opacity: 1
    };
    updatePresentation((draft) => {
      draft.content.slides[activeSlideIndex].objects.push(newObj);
    });
    setSelectedObjectId(newObj.id);
  };

  const handleAddImageUrl = (url: string) => {
    const newObj: SlideObject = {
      id: 'obj_' + Date.now(),
      type: 'image',
      src: url,
      x: 200,
      y: 120,
      width: 380,
      height: 260,
      rotation: 0,
      zIndex: activeSlide.objects.length + 1,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1
    };
    updatePresentation((draft) => {
      draft.content.slides[activeSlideIndex].objects.push(newObj);
    });
    setSelectedObjectId(newObj.id);
    showToast('Image inserted onto slide', 'success');
  };

  const handleStrokesChange = (strokes: any[]) => {
    updatePresentation((draft) => {
      draft.content.slides[activeSlideIndex].inkStrokes = strokes;
    });
  };

  const handleBringToFront = () => {
    if (!selectedObjectId) return;
    updatePresentation((draft) => {
      const slide = draft.content.slides[activeSlideIndex];
      const maxZ = Math.max(...slide.objects.map((o) => o.zIndex || 1), 1);
      const obj = slide.objects.find((o) => o.id === selectedObjectId);
      if (obj) obj.zIndex = maxZ + 1;
    });
  };

  const handleSendToBack = () => {
    if (!selectedObjectId) return;
    updatePresentation((draft) => {
      const slide = draft.content.slides[activeSlideIndex];
      const minZ = Math.min(...slide.objects.map((o) => o.zIndex || 1), 1);
      const obj = slide.objects.find((o) => o.id === selectedObjectId);
      if (obj) obj.zIndex = Math.max(1, minZ - 1);
    });
  };

  const handleBringForward = () => {
    if (!selectedObjectId) return;
    updatePresentation((draft) => {
      const slide = draft.content.slides[activeSlideIndex];
      const obj = slide.objects.find((o) => o.id === selectedObjectId);
      if (obj) obj.zIndex += 1;
    });
  };

  const handleSendBackward = () => {
    if (!selectedObjectId) return;
    updatePresentation((draft) => {
      const slide = draft.content.slides[activeSlideIndex];
      const obj = slide.objects.find((o) => o.id === selectedObjectId);
      if (obj) obj.zIndex = Math.max(1, obj.zIndex - 1);
    });
  };

  const handleAlignObject = (type: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
    if (!selectedObjectId) return;
    updatePresentation((draft) => {
      const slide = draft.content.slides[activeSlideIndex];
      const obj = slide.objects.find((o) => o.id === selectedObjectId);
      if (!obj) return;
      if (type === 'left') obj.x = 60;
      else if (type === 'center') obj.x = Math.round((960 - obj.width) / 2);
      else if (type === 'right') obj.x = Math.round(960 - 60 - obj.width);
      else if (type === 'top') obj.y = 50;
      else if (type === 'middle') obj.y = Math.round((540 - obj.height) / 2);
      else if (type === 'bottom') obj.y = Math.round(540 - 50 - obj.height);
    });
  };

  const handleRotateObject = (deltaDeg: number) => {
    if (!selectedObjectId) return;
    updatePresentation((draft) => {
      const slide = draft.content.slides[activeSlideIndex];
      const obj = slide.objects.find((o) => o.id === selectedObjectId);
      if (obj) {
        let newRot = ((obj.rotation || 0) + deltaDeg) % 360;
        if (newRot < 0) newRot += 360;
        obj.rotation = newRot;
      }
    });
  };

  // Export
  const handleExportPptx = async () => {
    const current = docRef.current;
    const blob = await exportPresentationToPptx(current);
    await saveBlobToFile(blob, `${current.meta.title}.pptx`, 'Microsoft PowerPoint Presentation', '.pptx');
    await markDraftExported(current.meta.id);
    const updated: PresentationDocument = {
      ...current,
      meta: {
        ...current.meta,
        isDraft: false,
        draftStatus: 'exported',
        exportedAt: Date.now()
      }
    };
    setDoc(updated);
    docRef.current = updated;
    await saveDraftRevision(updated, 'Exported to Microsoft PowerPoint (.pptx)', false);
    isDirtyRef.current = false;
    setIsDirty(false);
    initialDocSnapshotRef.current = JSON.stringify(updated);
  };

  const handleExportPdf = async () => {
    if (slideRef.current) {
      const current = docRef.current;
      const fileName = `${current.meta.title}.pdf`;
      const blob = await exportAllSlidesToPdf(slideRef.current, fileName);
      await saveBlobToFile(blob, fileName, 'PDF Document', '.pdf');
      await markDraftExported(current.meta.id);
      const updated: PresentationDocument = {
        ...current,
        meta: {
          ...current.meta,
          isDraft: false,
          draftStatus: 'exported',
          exportedAt: Date.now()
        }
      };
      setDoc(updated);
      docRef.current = updated;
      await saveDraftRevision(updated, 'Exported to PDF (.pdf)', false);
      isDirtyRef.current = false;
      setIsDirty(false);
      initialDocSnapshotRef.current = JSON.stringify(updated);
    }
  };

  const handleExportText = () => {
    const current = docRef.current;
    let outline = `${current.meta.title}\n${'='.repeat(Math.max(12, current.meta.title.length))}\n\n`;
    current.content.slides.forEach((slide, idx) => {
      outline += `[Slide ${idx + 1}]\n`;
      slide.objects.forEach((obj) => {
        if (obj.text && obj.text.trim()) {
          outline += `  • ${obj.text.trim()}\n`;
        }
      });
      if (slide.notes && slide.notes.trim()) {
        outline += `  (Speaker Notes: ${slide.notes.trim()})\n`;
      }
      outline += '\n';
    });
    const blob = new Blob([outline], { type: 'text/plain;charset=utf-8' });
    saveBlobToFile(blob, `${current.meta.title}.txt`, 'Text Document', '.txt');
    showToast('Exported presentation outline to Text (.txt)', 'success');
  };

  const handleExportHtml = () => {
    const current = docRef.current;
    const slides = current.content.slides;
    const ratio = current.content.aspectRatio || '16:9';
    const width = 960;
    const height = ratio === '4:3' ? 720 : 540;

    let slidesHtml = '';
    slides.forEach((slide, idx) => {
      let objectsHtml = '';
      slide.objects.forEach((obj) => {
        const x = obj.x;
        const y = obj.y;
        const w = obj.width;
        const h = obj.height;
        const rot = obj.rotation || 0;
        const bg = obj.fill || 'transparent';
        const color = obj.color || '#1e1e1e';
        const fs = obj.fontSize || 16;
        const fw = obj.fontWeight || 'normal';
        const ta = obj.textAlign || 'left';
        const style = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:rotate(${rot}deg);background:${bg};color:${color};font-size:${fs}px;font-weight:${fw};text-align:${ta};overflow:hidden;box-sizing:border-box;display:flex;align-items:center;padding:8px;`;

        if (obj.type === 'image' && obj.src) {
          objectsHtml += `<div style="${style}"><img src="${obj.src}" style="width:100%;height:100%;object-fit:contain;" alt="" /></div>`;
        } else {
          objectsHtml += `<div style="${style}"><div>${(obj.text || '').replace(/\n/g, '<br/>')}</div></div>`;
        }
      });

      slidesHtml += `
        <section class="slide ${idx === 0 ? 'active' : ''}" data-slide="${idx + 1}" style="width:${width}px;height:${height}px;">
          <div class="slide-canvas" style="background:${slide.background?.value || '#ffffff'};width:100%;height:100%;position:relative;">
            ${objectsHtml}
          </div>
          ${slide.notes ? `<aside class="notes">${slide.notes}</aside>` : ''}
        </section>
      `;
    });

    const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${current.meta.title || 'Presentation'}</title>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { background:#0f172a; color:#f8fafc; font-family:'Segoe UI',-apple-system,sans-serif; display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:100vh; overflow:hidden; }
    .stage { position:relative; box-shadow:0 25px 50px -12px rgba(0,0,0,0.5); border-radius:8px; overflow:hidden; }
    .slide { display:none; }
    .slide.active { display:block; }
    .controls { position:fixed; bottom:20px; left:50%; transform:translateX(-50%); background:rgba(15,23,42,0.85); backdrop-filter:blur(8px); padding:8px 16px; border-radius:999px; display:flex; align-items:center; gap:16px; border:1px solid rgba(255,255,255,0.15); z-index:100; font-size:13px; }
    .controls button { background:rgba(255,255,255,0.1); border:none; color:#ffffff; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:12px; font-weight:600; }
    .controls button:hover { background:rgba(255,255,255,0.2); }
  </style>
</head>
<body>
  <div class="stage">
    ${slidesHtml}
  </div>
  <div class="controls">
    <button id="prevBtn">← Previous</button>
    <span id="counter">1 / ${slides.length}</span>
    <button id="nextBtn">Next →</button>
    <button id="fullscreenBtn">⛶ Fullscreen</button>
  </div>
  <script>
    let cur = 0;
    const slides = document.querySelectorAll('.slide');
    const counter = document.getElementById('counter');
    function show(idx) {
      if (idx < 0 || idx >= slides.length) return;
      slides[cur].classList.remove('active');
      cur = idx;
      slides[cur].classList.add('active');
      counter.textContent = (cur + 1) + ' / ' + slides.length;
    }
    document.getElementById('prevBtn').onclick = () => show(cur - 1);
    document.getElementById('nextBtn').onclick = () => show(cur + 1);
    document.getElementById('fullscreenBtn').onclick = () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen();
      else document.exitFullscreen();
    };
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') show(cur + 1);
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') show(cur - 1);
      if (e.key === 'Home') show(0);
      if (e.key === 'End') show(slides.length - 1);
    });
  </script>
</body>
</html>`;

    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
    saveBlobToFile(blob, `${current.meta.title}.html`, 'Web Presentation', '.html');
    showToast('Exported standalone Web Presentation (.html)', 'success');
  };

  const handleConvertPdfToDeck = () => {
    setIsBackstageOpen(false);
    setShowPdfConvertModal(true);
  };

  // Clipboard operations
  const handleCopy = () => {
    if (selectedObject) {
      clipboardRef.current = {
        type: 'object',
        data: JSON.parse(JSON.stringify(selectedObject))
      };
      if (selectedObject.text) {
        navigator.clipboard?.writeText(selectedObject.text).catch(() => {});
      }
      showToast('Object copied to clipboard', 'office');
    } else if (activeSlide) {
      clipboardRef.current = {
        type: 'slide',
        data: JSON.parse(JSON.stringify(activeSlide))
      };
      showToast(`Slide ${activeSlideIndex + 1} copied to clipboard`, 'office');
    }
  };

  const handleCut = () => {
    if (selectedObjectId && selectedObject) {
      clipboardRef.current = {
        type: 'object',
        data: JSON.parse(JSON.stringify(selectedObject))
      };
      if (selectedObject.text) {
        navigator.clipboard?.writeText(selectedObject.text).catch(() => {});
      }
      handleDeleteObject(selectedObjectId);
      showToast('Object cut to clipboard', 'office');
    } else if (doc.content.slides.length > 1) {
      clipboardRef.current = {
        type: 'slide',
        data: JSON.parse(JSON.stringify(activeSlide))
      };
      handleDeleteSlide(activeSlideIndex);
      showToast(`Slide cut to clipboard`, 'office');
    }
  };

  const pasteTextIntoSlide = (rawText: string) => {
    if (!rawText) return;
    const text = rawText
      .replace(/(?:[a-z0-9_-]+)?\.[a-z0-9_-]+\s*\{[^}]*\}/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .trim();
    if (!text) return;

    // 1. If an object is currently selected and it's a textbox, update it
    if (selectedObjectId) {
      const selectedObj = activeSlide.objects.find(o => o.id === selectedObjectId);
      if (selectedObj && selectedObj.type === 'textbox') {
        updatePresentation((draft) => {
          const target = draft.content.slides[activeSlideIndex].objects.find(o => o.id === selectedObjectId);
          if (target) {
            target.text = text;
          }
        });
        showToast('Text pasted into selected textbox', 'office');
        return;
      }
    }

    // 2. If the active slide has an empty placeholder or default placeholder textbox, populate it
    const placeholderObj = activeSlide.objects.find(o =>
      o.type === 'textbox' && (
        !o.text || [
          'Click to add title',
          'Click to add subtitle',
          'Click to add text',
          'Slide Title Here',
          'Subtitle or Presenter Information Here',
          'Double click to edit text'
        ].includes(o.text.trim())
      )
    );

    if (placeholderObj) {
      updatePresentation((draft) => {
        const target = draft.content.slides[activeSlideIndex].objects.find(o => o.id === placeholderObj.id);
        if (target) {
          target.text = text;
        }
      });
      setSelectedObjectId(placeholderObj.id);
      showToast('Text pasted into slide placeholder', 'office');
      return;
    }

    // 3. Otherwise, place a new textbox without overlapping existing titles
    const titles = activeSlide.objects.filter(o => o.type === 'textbox' && (o.fontSize || 0) >= 28);
    let startY = 160;
    if (titles.length > 0) {
      const maxTitleBottom = Math.max(...titles.map(t => t.y + t.height));
      startY = Math.min(320, maxTitleBottom + 20);
    }

    const boxWidth = 800;
    const boxHeight = Math.min(300, Math.max(120, text.split('\n').length * 26));
    const hasCollision = activeSlide.objects.some(o =>
      80 < (o.x + o.width) && (80 + boxWidth) > o.x &&
      startY < (o.y + o.height) && (startY + boxHeight) > o.y
    );
    const finalY = hasCollision ? Math.min(340, startY + 20) : startY;

    const newObj: SlideObject = {
      id: 'obj_' + Date.now(),
      type: 'textbox',
      text,
      x: 80,
      y: finalY,
      width: boxWidth,
      height: boxHeight,
      rotation: 0,
      zIndex: activeSlide.objects.length + 1,
      fill: hasCollision ? '#ffffff' : 'transparent',
      stroke: hasCollision ? '#cbd5e1' : 'transparent',
      strokeWidth: hasCollision ? 1 : 0,
      opacity: 1,
      boxShadow: hasCollision ? '0 4px 16px rgba(0,0,0,0.12)' : undefined,
      fontSize: text.length > 300 ? 14 : 18,
      fontFamily: 'Segoe UI, Aptos, sans-serif',
      fontColor: '#1e293b',
      fontWeight: '400',
      textAlign: 'left'
    };

    updatePresentation((draft) => {
      draft.content.slides[activeSlideIndex].objects.push(newObj);
    });
    setSelectedObjectId(newObj.id);
    showToast('Text pasted as textbox', 'office');
  };

  const handlePaste = async () => {
    if (clipboardRef.current?.type === 'object') {
      const origObj = clipboardRef.current.data;
      const newObj: SlideObject = {
        ...origObj,
        id: 'obj_' + Date.now(),
        x: origObj.x + 20,
        y: origObj.y + 20,
        zIndex: activeSlide.objects.length + 1
      };
      updatePresentation((draft) => {
        draft.content.slides[activeSlideIndex].objects.push(newObj);
      });
      setSelectedObjectId(newObj.id);
      showToast('Object pasted', 'office');
      return;
    }
    if (clipboardRef.current?.type === 'slide') {
      const origSlide = clipboardRef.current.data;
      const newSlide: Slide = {
        ...origSlide,
        id: 'slide_' + Date.now(),
        objects: origSlide.objects.map((o: any, idx: number) => ({
          ...o,
          id: 'obj_' + Date.now() + '_' + idx
        }))
      };
      const insertIdx = activeSlideIndex + 1;
      updatePresentation((draft) => {
        draft.content.slides.splice(insertIdx, 0, newSlide);
      });
      setActiveSlideIndex(insertIdx);
      setSelectedObjectId(null);
      showToast('Slide pasted', 'office');
      return;
    }
    try {
      const rawText = await navigator.clipboard?.readText();
      if (rawText) {
        pasteTextIntoSlide(rawText);
      }
    } catch {
      // System clipboard not available
    }
  };

  // Find & Replace
  const handleFind = (query: string) => {
    if (!query.trim()) return;
    const q = query.toLowerCase();
    const total = doc.content.slides.length;
    for (let offset = 0; offset < total; offset++) {
      const idx = (activeSlideIndex + offset) % total;
      const slide = doc.content.slides[idx];
      const matchObj = slide.objects.find((o) => o.text && o.text.toLowerCase().includes(q));
      if (matchObj) {
        setActiveSlideIndex(idx);
        setSelectedObjectId(matchObj.id);
        showToast(`Found on Slide ${idx + 1}`, 'office');
        return;
      }
      if (slide.notes && slide.notes.toLowerCase().includes(q)) {
        setActiveSlideIndex(idx);
        setIsNotesOpen(true);
        showToast(`Found in Speaker Notes on Slide ${idx + 1}`, 'office');
        return;
      }
    }
    showToast(`"${query}" not found in presentation`, 'warning');
  };

  const handleReplace = (query: string, replacement: string, all: boolean) => {
    if (!query) return;
    let count = 0;
    if (all) {
      updatePresentation((draft) => {
        draft.content.slides.forEach((slide) => {
          slide.objects.forEach((obj) => {
            if (obj.text && obj.text.includes(query)) {
              obj.text = obj.text.replaceAll(query, replacement);
              count++;
            }
            if (obj.tableData) {
              obj.tableData = obj.tableData.map((row) =>
                row.map((cell) => {
                  if (cell && cell.includes(query)) {
                    count++;
                    return cell.replaceAll(query, replacement);
                  }
                  return cell;
                })
              );
            }
          });
          if (slide.notes && slide.notes.includes(query)) {
            slide.notes = slide.notes.replaceAll(query, replacement);
            count++;
          }
        });
      });
      showToast(`Replaced ${count} occurrences across presentation`, 'success');
    } else {
      if (selectedObject && selectedObject.text && selectedObject.text.includes(query)) {
        handleUpdateObject({
          ...selectedObject,
          text: selectedObject.text.replace(query, replacement)
        });
        showToast('Replaced in selected object', 'success');
      } else {
        let replaced = false;
        updatePresentation((draft) => {
          const slide = draft.content.slides[activeSlideIndex];
          for (const obj of slide.objects) {
            if (obj.text && obj.text.includes(query)) {
              obj.text = obj.text.replace(query, replacement);
              replaced = true;
              break;
            }
          }
        });
        if (replaced) {
          showToast(`Replaced on Slide ${activeSlideIndex + 1}`, 'success');
        } else {
          handleFind(query);
        }
      }
    }
  };

  const handleApplyTransitionToAll = (transition: string) => {
    updatePresentation((draft) => {
      draft.content.slides.forEach((s) => {
        s.transition = transition as any;
      });
    });
    showToast(`Applied "${transition}" transition to all slides`, 'success');
  };

  const totalWordCount = useMemo(() => {
    let count = 0;
    doc.content.slides.forEach((slide) => {
      slide.objects.forEach((obj) => {
        if (obj.text) {
          count += obj.text.trim().split(/\s+/).filter(Boolean).length;
        }
        if (obj.tableData) {
          obj.tableData.forEach((row) => {
            row.forEach((cell) => {
              if (cell) count += cell.trim().split(/\s+/).filter(Boolean).length;
            });
          });
        }
      });
      if (slide.notes) {
        count += slide.notes.trim().split(/\s+/).filter(Boolean).length;
      }
    });
    return count;
  }, [doc]);

  const handleNewPresentation = (templateType: string = 'blank') => {
    const blankDoc = createDefaultPresentation('Presentation 1', templateType as any);
    setDoc(blankDoc);
    setActiveSlideIndex(0);
    setSelectedObjectId(null);
    setHistoryIndex(0);
    setHistory([blankDoc]);
    saveDocument(blankDoc);
    saveDraftRevision(blankDoc, 'Created blank presentation', false);
    setIsBackstageOpen(false);
    if (onNewPresentation) onNewPresentation();
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isSlideShowOpen) return;

      const activeEl = document.activeElement as HTMLElement | null;
      const isEditingText = activeEl && (
        activeEl.isContentEditable ||
        activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.getAttribute('contenteditable') === 'true'
      );

      // Save: Ctrl/Cmd + S
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleManualSave();
        return;
      }

      // Undo / Redo
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (isEditingText) {
          // Allow browser to perform native text undo inside textboxes and inputs
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        if (isEditingText) {
          // Allow browser to perform native text redo inside textboxes and inputs
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        handleRedo();
        return;
      }

      // Slide Show: F5 / Shift+F5
      if (e.key === 'F5') {
        e.preventDefault();
        setSlideShowStartIndex(e.shiftKey ? activeSlideIndex : 0);
        setIsSlideShowOpen(true);
        return;
      }

      // Text Formatting Shortcuts (Ctrl/Cmd + B, I, U)
      if ((e.ctrlKey || e.metaKey) && selectedObject) {
        if (e.key.toLowerCase() === 'b') {
          e.preventDefault();
          const isBold = selectedObject.fontWeight === 'bold' || selectedObject.fontWeight === '700';
          handleUpdateObject({ ...selectedObject, fontWeight: isBold ? 'normal' : 'bold' });
          return;
        }
        if (e.key.toLowerCase() === 'i') {
          e.preventDefault();
          const isItalic = selectedObject.fontStyle === 'italic';
          handleUpdateObject({ ...selectedObject, fontStyle: isItalic ? 'normal' : 'italic' });
          return;
        }
        if (e.key.toLowerCase() === 'u') {
          e.preventDefault();
          const isUnderline = (selectedObject as any).textDecoration === 'underline' || (selectedObject as any).textDecoration?.includes('underline');
          handleUpdateObject({ ...selectedObject, textDecoration: isUnderline ? 'none' : 'underline' } as any);
          return;
        }
      }

      // Escape key to deselect object
      if (e.key === 'Escape') {
        if (selectedObjectId) {
          e.preventDefault();
          setSelectedObjectId(null);
        }
        if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.isContentEditable)) {
          activeEl.blur();
        }
        return;
      }

      // If user is actively typing inside an input/contentEditable, do not hijack arrows/delete
      if (isEditingText) {
        return;
      }

      // Find: Ctrl/Cmd + F
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsFindReplaceOpen(true);
        return;
      }

      // Copy: Ctrl/Cmd + C
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopy();
        return;
      }

      // Cut: Ctrl/Cmd + X
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        handleCut();
        return;
      }

      // Paste: Ctrl/Cmd + V
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        handlePaste();
        return;
      }

      // New Slide: Ctrl/Cmd + M
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleAddSlide('title-content');
        return;
      }

      // Duplicate: Ctrl/Cmd + D (Object if selected, else Slide)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (selectedObject) {
          const dupObj: SlideObject = {
            ...selectedObject,
            id: 'obj_' + Date.now(),
            x: selectedObject.x + 20,
            y: selectedObject.y + 20,
            zIndex: activeSlide.objects.length + 1
          };
          updatePresentation((draft) => {
            draft.content.slides[activeSlideIndex].objects.push(dupObj);
          });
          setSelectedObjectId(dupObj.id);
        } else {
          handleDuplicateSlide(activeSlideIndex);
        }
        return;
      }

      // Delete / Backspace: Delete object if selected, else delete slide (if > 1)
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (selectedObjectId) {
          handleDeleteObject(selectedObjectId);
        } else if (doc.content.slides.length > 1) {
          handleDeleteSlide(activeSlideIndex);
        }
        return;
      }

      // Arrow keys: Nudge selected object, OR navigate slides if no object selected
      if (selectedObject) {
        const step = e.shiftKey ? 10 : 2;
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          handleUpdateObject({ ...selectedObject, y: selectedObject.y - step });
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          handleUpdateObject({ ...selectedObject, y: selectedObject.y + step });
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handleUpdateObject({ ...selectedObject, x: selectedObject.x - step });
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          handleUpdateObject({ ...selectedObject, x: selectedObject.x + step });
        }
      } else {
        // No object selected: Arrow navigation between slides in normal editor!
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          setActiveSlideIndex((prev) => Math.max(0, prev - 1));
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') {
          e.preventDefault();
          setActiveSlideIndex((prev) => Math.min(doc.content.slides.length - 1, prev + 1));
        } else if (e.key === 'Home') {
          e.preventDefault();
          setActiveSlideIndex(0);
        } else if (e.key === 'End') {
          e.preventDefault();
          setActiveSlideIndex(doc.content.slides.length - 1);
        }
      }
    };

    const handleWindowPaste = (e: ClipboardEvent) => {
      const activeEl = document.activeElement;
      const isInput = activeEl && (
        activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.getAttribute('contenteditable') === 'true'
      );
      if (isInput) return;

      const rawText = e.clipboardData?.getData('text/plain');
      if (rawText) {
        e.preventDefault();
        pasteTextIntoSlide(rawText);
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('paste', handleWindowPaste);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('paste', handleWindowPaste);
    };
  }, [doc, activeSlideIndex, selectedObjectId, selectedObject, isSlideShowOpen, historyIndex, history]);

  return (
    <div className="office-chrome">
      {/* Title Bar */}
      <TitleBar
        mode="powerpoint"
        title={doc.meta.title}
        saveStatus={saveStatus}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        theme={theme}
        onTitleChange={handleTitleChange}
        onSave={handleManualSave}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onPrint={() => window.print()}
        onBackToHome={() => handleRequestExit(onBackToHome)}
        onToggleTheme={onToggleTheme}
        onExport={handleExportPptx}
        onClose={() => handleRequestExit()}
        onStartSlideShow={() => {
          setSlideShowStartIndex(0);
          setIsSlideShowOpen(true);
        }}
      />

      {/* Ribbon */}
      <PptRibbon
        onOpenFileMenu={() => setIsBackstageOpen(true)}
        onAddSlide={handleAddSlide}
        onDuplicateSlide={() => handleDuplicateSlide(activeSlideIndex)}
        onDeleteSlide={() => handleDeleteSlide(activeSlideIndex)}
        onAddShape={handleAddShape}
        onAddIcon={handleAddIcon}
        onAddTextBox={handleAddTextBox}
        onAddImage={handleAddImage}
        onAddTable={handleAddTable}
        onStartSlideShow={(fromBeginning) => {
          setSlideShowStartIndex(fromBeginning ? 0 : activeSlideIndex);
          setIsPresenterMode(false);
          setIsSlideShowOpen(true);
        }}
        onStartPresenterView={() => {
          setSlideShowStartIndex(0);
          setIsPresenterMode(true);
          setIsSlideShowOpen(true);
        }}
        onApplyTheme={(theme) => {
          updatePresentation((draft) => {
            draft.content.theme = theme;
            draft.content.slides.forEach((s) => {
              s.background = { type: 'color', value: theme.colorBackground };
            });
          });
        }}
        aspectRatio={doc.content.aspectRatio}
        onChangeAspectRatio={(ratio) => {
          updatePresentation((draft) => {
            draft.content.aspectRatio = ratio;
          });
        }}
        hasSelectedObject={!!selectedObjectId}
        selectedObject={selectedObject}
        currentLayout={activeSlide?.layout || 'title-content'}
        onChangeLayout={handleChangeSlideLayout}
        onUpdateSelectedObject={handleUpdateObject}
        onBringToFront={handleBringToFront}
        onSendToBack={handleSendToBack}
        onBringForward={handleBringForward}
        onSendBackward={handleSendBackward}
        onAlignObject={handleAlignObject}
        onRotateObject={handleRotateObject}
        currentTransition={activeSlide.transition}
        onSetTransition={(trans) => {
          updatePresentation((draft) => {
            draft.content.slides[activeSlideIndex].transition = trans;
          });
        }}
        currentAnimation={selectedObject?.animation}
        onSetAnimation={(anim) => {
          if (!selectedObjectId) return;
          updatePresentation((draft) => {
            const obj = draft.content.slides[activeSlideIndex].objects.find((o) => o.id === selectedObjectId);
            if (obj) obj.animation = anim;
          });
        }}
        showThumbnails={showThumbnails}
        onToggleThumbnails={() => setShowThumbnails(!showThumbnails)}
        showInspector={showInspector}
        onToggleInspector={() => setShowInspector(!showInspector)}
        showGridlines={showGridlines}
        onToggleGridlines={() => setShowGridlines(!showGridlines)}
        showGuides={showGuides}
        onToggleGuides={() => setShowGuides(!showGuides)}
        showRuler={showRuler}
        onToggleRuler={() => setShowRuler(!showRuler)}
        isNotesOpen={isNotesOpen}
        onToggleNotes={() => setIsNotesOpen(!isNotesOpen)}
        zoom={zoom}
        onZoomChange={setZoom}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onCopy={handleCopy}
        onCut={handleCut}
        onPaste={handlePaste}
        onOpenFind={() => setIsFindReplaceOpen(true)}
        onOpenReplace={() => setIsFindReplaceOpen(true)}
        onApplyTransitionToAll={handleApplyTransitionToAll}
        onSelectDrawTool={(tool, color, width) => {
          setActiveDrawTool(tool);
          if (color) setDrawPenColor(color);
          if (width) setDrawPenWidth(width);
        }}
        drawTool={activeDrawTool}
        drawPenColor={drawPenColor}
        drawPenWidth={drawPenWidth}
        onAddImageUrl={handleAddImageUrl}
        allSlidesText={doc.content.slides.map(s => [s.notes || '', ...s.objects.map(o => o.text || '')].join(' ')).join(' ')}
      />

      {/* Main Workspace */}
      <div className="ppt-workspace">
        {/* Left Thumbnails or Collapsed Rail */}
        {showThumbnails ? (
          <SlideThumbnailPane
            slides={doc.content.slides}
            activeSlideIndex={activeSlideIndex}
            onSelectSlide={(idx) => {
              setActiveSlideIndex(idx);
              setSelectedObjectId(null);
            }}
            onAddSlide={() => handleAddSlide('title-content')}
            onDuplicateSlide={handleDuplicateSlide}
            onDeleteSlide={handleDeleteSlide}
            onMoveSlide={handleMoveSlide}
            onToggleCollapse={() => setShowThumbnails(false)}
          />
        ) : (
          <button
            className="ppt-rail-toggle-btn left"
            onClick={() => setShowThumbnails(true)}
            title="Expand Slides Pane"
          >
            <PanelLeftOpen size={14} />
            <span className="rail-label">Slides</span>
          </button>
        )}

        {/* Center Canvas */}
        <div className="ppt-center-stage">
          <SlideCanvas
            slide={activeSlide}
            selectedObjectId={selectedObjectId}
            onSelectObject={setSelectedObjectId}
            onUpdateObject={handleUpdateObject}
            aspectRatio={doc.content.aspectRatio}
            zoom={zoom}
            slideRef={slideRef}
            showGridlines={showGridlines}
            showGuides={showGuides}
            activeDrawTool={activeDrawTool}
            penColor={drawPenColor}
            penWidth={drawPenWidth}
            onStrokesChange={handleStrokesChange}
          />

          {/* Notes Bottom Drawer */}
          <NotesPane
            notes={activeSlide.notes || ''}
            isOpen={isNotesOpen}
            onToggle={() => setIsNotesOpen(!isNotesOpen)}
            onChange={(newNotes) => {
              updatePresentation((draft) => {
                draft.content.slides[activeSlideIndex].notes = newNotes;
              });
            }}
          />
        </div>

        {/* Right Property Inspector or Collapsed Rail */}
        {showInspector ? (
          <PropertyInspector
            slide={activeSlide}
            selectedObject={selectedObject}
            onUpdateSlide={(partial) => {
              updatePresentation((draft) => {
                Object.assign(draft.content.slides[activeSlideIndex], partial);
              });
            }}
            onUpdateObject={handleUpdateObject}
            onDeleteObject={handleDeleteObject}
            onBringForward={handleBringForward}
            onSendBackward={handleSendBackward}
            onToggleCollapse={() => setShowInspector(false)}
          />
        ) : (
          <button
            className="ppt-rail-toggle-btn right"
            onClick={() => setShowInspector(true)}
            title="Expand Format Pane"
          >
            <PanelRightOpen size={14} />
            <span className="rail-label">Format</span>
          </button>
        )}
      </div>

      {/* Status Bar */}
      <PptStatusBar
        currentSlide={activeSlideIndex + 1}
        totalSlides={doc.content.slides.length}
        wordCount={totalWordCount}
        onOpenStats={() => setShowStatsModal(true)}
        onOpenGoTo={() => setShowGoToModal(true)}
        zoom={zoom}
        onZoomChange={setZoom}
        isNotesOpen={isNotesOpen}
        onToggleNotes={() => setIsNotesOpen(!isNotesOpen)}
        onStartSlideShow={() => {
          setSlideShowStartIndex(activeSlideIndex);
          setIsSlideShowOpen(true);
        }}
        showThumbnails={showThumbnails}
        onToggleThumbnails={() => setShowThumbnails(!showThumbnails)}
        showInspector={showInspector}
        onToggleInspector={() => setShowInspector(!showInspector)}
      />

      {/* Hidden Container for Multi-Page PDF Export */}
      <div
        id="pdf-export-all-slides"
        style={{
          position: 'fixed',
          left: -10000,
          top: 0,
          width: 960,
          pointerEvents: 'none',
          opacity: 1,
          zIndex: -9999
        }}
      >
        {doc.content.slides.map((s) => (
          <div
            key={s.id}
            className="pdf-slide-render-item"
            style={{
              width: 960,
              height: 540,
              background: s.background.value,
              position: 'relative',
              overflow: 'hidden',
              marginBottom: 20
            }}
          >
            {s.objects.map((obj) => (
              <ObjectRenderer
                key={obj.id}
                object={obj}
                isSelected={false}
                onSelect={() => {}}
                isPresentationMode={true}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Backstage (File Menu) */}
      <BackstageModal
        isOpen={isBackstageOpen}
        mode="powerpoint"
        meta={doc.meta}
        currentDoc={doc}
        onClose={() => setIsBackstageOpen(false)}
        onBackToHome={() => handleRequestExit(onBackToHome)}
        onNew={(templateType?: string) => handleRequestExit(() => handleNewPresentation(templateType || 'blank'))}
        onOpen={() => handleRequestExit(onOpenPresentation)}
        onSave={() => {
          handleManualSave();
          setIsBackstageOpen(false);
        }}
        onExportDocxOrPptx={handleExportPptx}
        onExportPdf={handleExportPdf}
        onExportText={handleExportText}
        onExportHtml={handleExportHtml}
        onPrint={() => window.print()}
        onConvertPdfToDeck={handleConvertPdfToDeck}
        onLoadDoc={(newDoc) => {
          const pptDoc = newDoc as PresentationDocument;
          setDoc(pptDoc);
          docRef.current = pptDoc;
          setActiveSlideIndex(0);
          setHistoryIndex(0);
          setHistory([pptDoc]);
          isDirtyRef.current = false;
          setIsDirty(false);
          initialDocSnapshotRef.current = JSON.stringify(pptDoc);
          isNewBlankDocRef.current = false;
          setIsBackstageOpen(false);
        }}
      />

      {/* Fullscreen Presentation Mode */}
      <SlideShowView
        slides={doc.content.slides}
        initialSlideIndex={slideShowStartIndex}
        isOpen={isSlideShowOpen}
        onClose={() => setIsSlideShowOpen(false)}
        presenterMode={isPresenterMode}
      />

      {/* Exit Draft Confirmation Modal */}
      <ExitDraftConfirmModal
        isOpen={showExitConfirmModal}
        docTitle={doc.meta.title}
        appType="deck"
        onSaveAndExit={handleConfirmSaveDraft}
        onDiscardAndExit={handleConfirmDiscard}
        onCancel={handleCancelExit}
      />

      {/* Find and Replace Modal */}
      <FindReplaceModal
        isOpen={isFindReplaceOpen}
        onClose={() => setIsFindReplaceOpen(false)}
        onFind={handleFind}
        onReplace={handleReplace}
      />

      {/* PDF to Deck Conversion Modal */}
      <PdfConversionDialog
        isOpen={showPdfConvertModal}
        onClose={() => setShowPdfConvertModal(false)}
        onSuccess={(convertedDoc: PresentationDocument) => {
          setDoc(convertedDoc);
          docRef.current = convertedDoc;
          setActiveSlideIndex(0);
          setSelectedObjectId(null);
          setHistoryIndex(0);
          setHistory([convertedDoc]);
          saveDocument(convertedDoc);
          saveDraftRevision(convertedDoc, 'Converted from PDF', false);
          setShowPdfConvertModal(false);
          setIsBackstageOpen(false);
          showToast('PDF successfully converted to editable slides!', 'success');
        }}
      />

      {/* Presentation Statistics Modal */}
      <PresentationStatsModal
        isOpen={showStatsModal}
        doc={doc}
        onClose={() => setShowStatsModal(false)}
      />

      {/* Go To Slide Modal */}
      <GoToModal
        isOpen={showGoToModal}
        totalSlides={doc.content.slides.length}
        onClose={() => setShowGoToModal(false)}
        onNavigate={(slideNumber: number) => {
          const clamped = Math.max(0, Math.min(doc.content.slides.length - 1, slideNumber - 1));
          setActiveSlideIndex(clamped);
          setSelectedObjectId(null);
        }}
      />

      {/* Modern Office Toast Container */}
      <OfficeToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
};
