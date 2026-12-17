import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  WordDocument, 
  AnyOfficeDoc,
  SaveStatus, 
  WordShape, 
  WordIconItemDoc, 
  InkStroke, 
  WordPageDecoration,
  ActiveFormatting,
  WordHeaderFooter,
  WordComment
} from '../types/document';
import { WordCommentsSidebar } from './WordCommentsSidebar';
import { TitleBar } from './common/TitleBar';
import { BackstageModal } from './common/BackstageModal';
import { FindReplaceModal } from './common/FindReplaceModal';
import { WordRibbon } from './WordRibbon';
import { WordRuler } from './WordRuler';
import { WordNavigationPane } from './WordNavigationPane';
import { WordCanvas, WordCanvasHandle, PAGE_BREAK_MARKER } from './WordCanvas';
import { WordStatusBar } from './WordStatusBar';
import { ShapeDefinition } from './common/OfficeShapesGallery';
import { OfficeIconsDialog, OfficeIconItem } from './common/OfficeIconsDialog';
import { cleanAndSanitizePastedHtml } from '../services/smartContentParser';
import { deleteDocument, saveDocument, saveDraftRevision, markDraftExported } from '../services/storage';
import { exportWordToDocx } from '../services/docxService';
import { exportWordElementToPdf } from '../services/pdfService';
import { saveBlobToFile, promptOpenFile } from '../services/fileOps';
import { convertPdfToWord, ConvertedPdfDocument } from '../services/pdfToWordService';
import { ExitDraftConfirmModal } from './common/ExitDraftConfirmModal';
import { PdfConversionDialog } from './common/PdfConversionDialog';

interface WordAppProps {
  initialDocument: WordDocument;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onBackToHome: () => void;
  onNewDocument: (templateType?: any) => void;
  onOpenDocument: () => void;
}

interface WordHistorySnapshot {
  content: WordDocument['content'];
  wordCount: number;
  charCount: number;
}

function normalizePageSettings(
  current: WordDocument['content']['settings'],
  patch: Partial<Omit<WordDocument['content']['settings'], 'margins'>> & {
    margins?: Partial<WordDocument['content']['settings']['margins']>;
  }
): WordDocument['content']['settings'] {
  const margins = {
    ...current.margins,
    ...(patch.margins || {})
  };
  const clampMargin = (value: number) => Math.round(Math.min(3, Math.max(0, Number.isFinite(value) ? value : 1)) * 100) / 100;
  let normalized = {
    ...current,
    ...patch,
    margins: {
      top: clampMargin(margins.top),
      bottom: clampMargin(margins.bottom),
      left: clampMargin(margins.left),
      right: clampMargin(margins.right)
    }
  };

  const pageWidth = normalized.size === 'A4' ? 8.27 : 8.5;
  const pageHeight = normalized.size === 'A4' ? 11.69 : normalized.size === 'Legal' ? 14 : 11;
  const horizontalLimit = Math.max(1, pageWidth - 0.5);
  const verticalLimit = Math.max(1, pageHeight - 0.5);
  const fitPair = (a: number, b: number, limit: number) => {
    const total = a + b;
    if (total <= limit) return [a, b] as const;
    const scale = limit / total;
    return [Math.round(a * scale * 100) / 100, Math.round(b * scale * 100) / 100] as const;
  };
  const [left, right] = fitPair(normalized.margins.left, normalized.margins.right, horizontalLimit);
  const [top, bottom] = fitPair(normalized.margins.top, normalized.margins.bottom, verticalLimit);
  normalized = { ...normalized, margins: { left, right, top, bottom } };
  return normalized;
}

export const WordApp: React.FC<WordAppProps> = ({
  initialDocument,
  theme,
  onToggleTheme,
  onBackToHome,
  onNewDocument,
  onOpenDocument
}) => {
  const [doc, setDoc] = useState<WordDocument>(initialDocument);
  const docRef = useRef<WordDocument>(initialDocument);
  docRef.current = doc;

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [isDirty, setIsDirty] = useState(false);
  const isDirtyRef = useRef(false);
  const initialDocSnapshotRef = useRef<string>(JSON.stringify(initialDocument));
  const isNewBlankDocRef = useRef<boolean>(
    Boolean(
      initialDocument.meta.createdAt &&
      Math.abs(initialDocument.meta.createdAt - initialDocument.meta.updatedAt) < 2000 &&
      (initialDocument.meta.title?.toLowerCase().startsWith('document ') || initialDocument.meta.title?.toLowerCase().startsWith('untitled')) &&
      (!initialDocument.content.html || initialDocument.content.html.trim() === '<p><br></p>' || initialDocument.content.html.trim() === '<p></p>' || initialDocument.content.html.trim() === '')
    )
  );
  const [showExitConfirmModal, setShowExitConfirmModal] = useState(false);
  const pendingExitCallbackRef = useRef<(() => void) | null>(null);

  const [isBackstageOpen, setIsBackstageOpen] = useState(false);
  const [isFindReplaceOpen, setIsFindReplaceOpen] = useState(false);
  const [showRuler, setShowRuler] = useState(true);
  const [showNavPane, setShowNavPane] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [viewMode, setViewMode] = useState<'print' | 'web' | 'read'>('print');
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [wordCount, setWordCount] = useState(doc.meta.wordCount || 0);
  const [charCount, setCharCount] = useState(0);

  // Comments state
  const [comments, setComments] = useState<WordComment[]>(
    () => (initialDocument.content.comments || []) as WordComment[]
  );

  const AUTHOR_COLORS_LIST = ['#0f6cbd', '#107c41', '#d83b01', '#7719aa', '#038387', '#b146c2'];

  const handleAddComment = useCallback((text: string, anchorText?: string, anchorId?: string) => {
    const idx = comments.length % AUTHOR_COLORS_LIST.length;
    const newComment: WordComment = {
      id: 'cmt_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      author: 'You',
      authorInitials: 'YO',
      authorColor: AUTHOR_COLORS_LIST[idx],
      text,
      anchorText,
      anchorId,
      createdAt: Date.now(),
      resolved: false,
      replies: []
    };
    // Highlight the anchor in the document
    if (anchorText && anchorId) {
      const editors = document.querySelectorAll('.word-editor-body');
      editors.forEach(ed => {
        const html = ed.innerHTML;
        if (html.includes(anchorText)) {
          ed.innerHTML = html.replace(
            anchorText,
            `<mark data-comment-id="${anchorId}" style="background:#fef08a; cursor:pointer;" title="Comment: ${text}">${anchorText}</mark>`
          );
        }
      });
    }
    setComments(prev => {
      const next = [...prev, newComment];
      setDoc(d => ({ ...d, content: { ...d.content, comments: next } }));
      return next;
    });
    setShowComments(true);
  }, [comments.length]);

  const handleAddReply = useCallback((commentId: string, text: string) => {
    setComments(prev => {
      const next = prev.map(c => c.id === commentId
        ? {
            ...c,
            replies: [...c.replies, {
              id: 'reply_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
              author: 'You',
              authorInitials: 'YO',
              text,
              createdAt: Date.now()
            }]
          }
        : c
      );
      setDoc(d => ({ ...d, content: { ...d.content, comments: next } }));
      return next;
    });
  }, []);

  const handleResolveComment = useCallback((commentId: string) => {
    setComments(prev => {
      const next = prev.map(c => c.id === commentId ? { ...c, resolved: !c.resolved } : c);
      setDoc(d => ({ ...d, content: { ...d.content, comments: next } }));
      return next;
    });
  }, []);

  const handleDeleteComment = useCallback((commentId: string) => {
    setComments(prev => {
      const comment = prev.find(c => c.id === commentId);
      // Remove highlight in editor if anchor exists
      if (comment?.anchorId) {
        const marks = document.querySelectorAll(`[data-comment-id="${comment.anchorId}"]`);
        marks.forEach(mark => {
          const parent = mark.parentNode;
          if (parent) {
            parent.replaceChild(document.createTextNode(mark.textContent || ''), mark);
          }
        });
      }
      const next = prev.filter(c => c.id !== commentId);
      setDoc(d => ({ ...d, content: { ...d.content, comments: next } }));
      return next;
    });
  }, []);

  const handleCommentAnchorClick = useCallback((anchorId?: string) => {
    if (!anchorId) return;
    const mark = document.querySelector(`[data-comment-id="${anchorId}"]`);
    if (mark) {
      mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
      (mark as HTMLElement).style.outline = '2px solid #0f6cbd';
      setTimeout(() => { (mark as HTMLElement).style.outline = ''; }, 1500);
    }
  }, []);

  // Snapshot-based History Stack for Complete Undo / Redo
  const initialSnapshotRef = useRef<WordHistorySnapshot>({
    content: JSON.parse(JSON.stringify(initialDocument.content)),
    wordCount: initialDocument.meta.wordCount || 0,
    charCount: (initialDocument.content.rawText || '').length
  });

  const [history, setHistory] = useState<WordHistorySnapshot[]>([initialSnapshotRef.current]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const historyRef = useRef<WordHistorySnapshot[]>([initialSnapshotRef.current]);
  historyRef.current = history;
  const historyIndexRef = useRef(0);
  historyIndexRef.current = historyIndex;

  const pendingTypingRef = useRef<WordHistorySnapshot | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Real Shapes, Icons & Inking State
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [activeDrawTool, setActiveDrawTool] = useState<'select' | 'pen' | 'highlighter' | 'eraser'>('select');
  const [penColor, setPenColor] = useState<string>('#1e1e1e');
  const [penWidth, setPenWidth] = useState<number>(2);
  const [isIconsDialogOpen, setIsIconsDialogOpen] = useState(false);

  // Active Formatting state for Ribbon Highlighting
  const [activeFormatting, setActiveFormatting] = useState<ActiveFormatting>({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
    subscript: false,
    superscript: false,
    align: 'left',
    bullet: false,
    numbering: false,
    fontName: 'Aptos (Body)',
    fontSize: '11',
    fontColor: '#242424',
    highlightColor: '',
    styleId: 'normal',
    lineSpacing: '1.15'
  });
  const [canvasScrollLeft, setCanvasScrollLeft] = useState(0);
  const scrollRafRef = useRef<number | null>(null);
  const handleCanvasScroll = useCallback((scrollLeft: number) => {
    if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
    scrollRafRef.current = requestAnimationFrame(() => {
      setCanvasScrollLeft(scrollLeft);
    });
  }, []);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<WordCanvasHandle | null>(null);
  const lastRangeRef = useRef<Range | null>(null);

  // Auto-focus canvas on mount/document switch so caret (|) is immediately blinking
  useEffect(() => {
    const timer = setTimeout(() => {
      canvasRef.current?.focusActivePage(false);
    }, 80);
    return () => clearTimeout(timer);
  }, [initialDocument.meta.id]);

  // Sync active document ID to localStorage
  useEffect(() => {
    if (doc?.meta?.id) {
      try {
        localStorage.setItem('word_last_active_doc_id', doc.meta.id);
      } catch {}
    }
  }, [doc?.meta?.id]);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const autosaveChainRef = useRef<Promise<void>>(Promise.resolve());
  const autosaveRunRef = useRef(0);

  // Reset history when initialDocument changes
  useEffect(() => {
    const snap: WordHistorySnapshot = {
      content: JSON.parse(JSON.stringify(initialDocument.content)),
      wordCount: initialDocument.meta.wordCount || 0,
      charCount: (initialDocument.content.rawText || '').length
    };
    setDoc(initialDocument);
    docRef.current = initialDocument;
    setWordCount(initialDocument.meta.wordCount || 0);
    setCharCount((initialDocument.content.rawText || '').length);
    setHistory([snap]);
    historyRef.current = [snap];
    setHistoryIndex(0);
    historyIndexRef.current = 0;
    pendingTypingRef.current = null;
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
  }, [initialDocument.meta.id]);

  // Core History Actions
  const pushSnapshot = useCallback((newSnapshot: WordHistorySnapshot) => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    pendingTypingRef.current = null;

    const prev = historyRef.current;
    const curIdx = historyIndexRef.current;
    const currentSnap = prev[curIdx];

    if (
      currentSnap &&
      currentSnap.content.html === newSnapshot.content.html &&
      JSON.stringify(currentSnap.content.settings) === JSON.stringify(newSnapshot.content.settings) &&
      JSON.stringify(currentSnap.content.shapes || []) === JSON.stringify(newSnapshot.content.shapes || []) &&
      JSON.stringify(currentSnap.content.icons || []) === JSON.stringify(newSnapshot.content.icons || []) &&
      JSON.stringify(currentSnap.content.inkStrokes || []) === JSON.stringify(newSnapshot.content.inkStrokes || []) &&
      JSON.stringify(currentSnap.content.header || {}) === JSON.stringify(newSnapshot.content.header || {}) &&
      JSON.stringify(currentSnap.content.footer || {}) === JSON.stringify(newSnapshot.content.footer || {}) &&
      JSON.stringify(currentSnap.content.decoration || {}) === JSON.stringify(newSnapshot.content.decoration || {})
    ) {
      return;
    }

    const next = prev.slice(0, curIdx + 1);
    next.push(newSnapshot);
    const trimmed = next.length > 50 ? next.slice(-50) : next;
    const newIdx = trimmed.length - 1;

    historyRef.current = trimmed;
    historyIndexRef.current = newIdx;
    setHistory(trimmed);
    setHistoryIndex(newIdx);
  }, []);

  const flushPendingTyping = useCallback(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (pendingTypingRef.current) {
      const snap = pendingTypingRef.current;
      pendingTypingRef.current = null;
      pushSnapshot(snap);
    }
  }, [pushSnapshot]);

  const applySnapshot = useCallback((snapshot: WordHistorySnapshot) => {
    const updatedDoc: WordDocument = {
      ...docRef.current,
      content: JSON.parse(JSON.stringify(snapshot.content)),
      meta: {
        ...docRef.current.meta,
        wordCount: snapshot.wordCount,
        updatedAt: Date.now()
      }
    };
    docRef.current = updatedDoc;
    setDoc(updatedDoc);
    setWordCount(snapshot.wordCount);
    setCharCount(snapshot.charCount);
    // Trigger autosave debouncer with restored doc
    setSaveStatus('unsaved');
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      setSaveStatus('saving');
      try {
        await saveDocument(updatedDoc);
        setSaveStatus('saved');
      } catch (err) {
        console.error('Failed to autosave Word document', err);
        setSaveStatus('unsaved');
      }
    }, 800);
  }, []);

  const handleUndo = useCallback(() => {
    if (pendingTypingRef.current) {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      const typingSnap = pendingTypingRef.current;
      pendingTypingRef.current = null;

      const curIdx = historyIndexRef.current;
      const currentSnapshot = historyRef.current[curIdx];

      if (!currentSnapshot || currentSnapshot.content.html !== typingSnap.content.html) {
        const prev = historyRef.current;
        const next = prev.slice(0, curIdx + 1);
        next.push(typingSnap);
        const trimmed = next.length > 50 ? next.slice(-50) : next;
        const uncommittedIndex = trimmed.length - 1;
        historyRef.current = trimmed;
        setHistory(trimmed);

        const targetIdx = uncommittedIndex - 1;
        if (targetIdx >= 0) {
          historyIndexRef.current = targetIdx;
          setHistoryIndex(targetIdx);
          applySnapshot(trimmed[targetIdx]);
          return;
        }
      }
    }

    const curIdx = historyIndexRef.current;
    if (curIdx > 0) {
      const targetIdx = curIdx - 1;
      const targetSnap = historyRef.current[targetIdx];
      historyIndexRef.current = targetIdx;
      setHistoryIndex(targetIdx);
      applySnapshot(targetSnap);
    }
  }, [applySnapshot]);

  const handleRedo = useCallback(() => {
    flushPendingTyping();
    const curIdx = historyIndexRef.current;
    const historyList = historyRef.current;
    if (curIdx < historyList.length - 1) {
      const targetIdx = curIdx + 1;
      const targetSnap = historyList[targetIdx];
      historyIndexRef.current = targetIdx;
      setHistoryIndex(targetIdx);
      applySnapshot(targetSnap);
    }
  }, [flushPendingTyping, applySnapshot]);

  // Active formatting detection
  const updateActiveFormatting = useCallback(() => {
    if (!editorRef.current) return;
    try {
      const isBold = document.queryCommandState('bold');
      const isItalic = document.queryCommandState('italic');
      const isUnderline = document.queryCommandState('underline');
      const isStrike = document.queryCommandState('strikeThrough');
      const isSubscript = document.queryCommandState('subscript');
      const isSuperscript = document.queryCommandState('superscript');

      let align: 'left' | 'center' | 'right' | 'justify' = 'left';
      if (document.queryCommandState('justifyCenter')) align = 'center';
      else if (document.queryCommandState('justifyRight')) align = 'right';
      else if (document.queryCommandState('justifyFull')) align = 'justify';

      const isBullet = document.queryCommandState('insertUnorderedList');
      const isNumbered = document.queryCommandState('insertOrderedList');

      let fontName = document.queryCommandValue('fontName') || 'Aptos (Body)';
      fontName = fontName.replace(/['"]/g, '');

      let fontSize = '11';
      let styleId = 'normal';
      let bulletStyle = 'disc';
      let numberingStyle = 'decimal';

      const sel = window.getSelection();
      if (sel && sel.anchorNode) {
        const el = (sel.anchorNode.nodeType === Node.TEXT_NODE ? sel.anchorNode.parentElement : sel.anchorNode) as HTMLElement | null;
        if (el && editorRef.current.contains(el)) {
          const cs = window.getComputedStyle(el);
          const px = parseFloat(cs.fontSize);
          if (!isNaN(px)) {
            fontSize = String(Math.round(px * 0.75));
          }
          const tag = el.tagName?.toLowerCase();
          const block = el.closest('h1, h2, h3, blockquote, p') as HTMLElement | null;
          const bTag = block?.tagName?.toLowerCase();
          if (bTag === 'h1' || tag === 'h1') styleId = 'h1';
          else if (bTag === 'h2' || tag === 'h2') styleId = 'h2';
          else if (bTag === 'h3' || tag === 'h3') styleId = 'h3';
          else if (bTag === 'blockquote' || tag === 'blockquote') styleId = 'quote';
          else if (block && (block.style.margin === '0px' || block.style.margin === '0px 0px 2pt')) styleId = 'no-spacing';

          const ul = el.closest('ul');
          if (ul) bulletStyle = ul.style.listStyleType || 'disc';
          const ol = el.closest('ol');
          if (ol) numberingStyle = ol.style.listStyleType || 'decimal';
        }
      }

      setActiveFormatting({
        bold: isBold,
        italic: isItalic,
        underline: isUnderline,
        strikeThrough: isStrike,
        subscript: isSubscript,
        superscript: isSuperscript,
        align,
        bullet: isBullet,
        bulletStyle,
        numbering: isNumbered,
        numberingStyle,
        fontName,
        fontSize,
        fontColor: document.queryCommandValue('foreColor') || '#242424',
        highlightColor: document.queryCommandValue('hiliteColor') || document.queryCommandValue('backColor') || '',
        styleId,
        lineSpacing: '1.15'
      });
    } catch {
      // Ignored if document selection unavailable
    }
  }, []);

  useEffect(() => {
    const onSelectionChange = () => {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && editorRef.current && editorRef.current.contains(sel.anchorNode)) {
        lastRangeRef.current = sel.getRangeAt(0).cloneRange();
      }
      updateActiveFormatting();
    };
    document.addEventListener('selectionchange', onSelectionChange);
    return () => {
      document.removeEventListener('selectionchange', onSelectionChange);
    };
  }, [updateActiveFormatting]);

  // PDF Conversion Dialog State
  const [isPdfConversionDialogOpen, setIsPdfConversionDialogOpen] = useState<boolean>(false);
  const [pdfFileToConvert, setPdfFileToConvert] = useState<File | null>(null);

  // Convert PDF to Word handler - opens rich conversion dialog
  const handleConvertPdfToWord = (fileOrEvent?: any) => {
    const candidateFile = fileOrEvent instanceof File ? fileOrEvent : null;
    setPdfFileToConvert(candidateFile);
    setIsPdfConversionDialogOpen(true);
    setIsBackstageOpen(false);
  };

  const handlePdfConverted = (converted: ConvertedPdfDocument) => {
    const updatedDoc: WordDocument = {
      ...doc,
      meta: {
        ...doc.meta,
        title: converted.title,
        wordCount: converted.wordCount,
        updatedAt: Date.now()
      },
      content: {
        ...doc.content,
        html: converted.html,
        rawText: converted.rawText,
        header: converted.header || doc.content.header,
        footer: converted.footer || doc.content.footer,
        settings: converted.settings || doc.content.settings
      }
    };
    setDoc(updatedDoc);
    setWordCount(converted.wordCount);
    triggerAutosave(updatedDoc);
  };

  // Autosave debouncer
  const triggerAutosave = useCallback((updatedDoc: WordDocument) => {
    isDirtyRef.current = true;
    setIsDirty(true);
    setSaveStatus('unsaved');
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      const runId = ++autosaveRunRef.current;
      const saveJob = async () => {
        setSaveStatus('saving');
        try {
          const draftDoc: WordDocument = {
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
          const words = draftDoc.meta.wordCount || 0;
          await saveDraftRevision(draftDoc, `Autosaved draft (${words} words)`);
          if (runId === autosaveRunRef.current) setSaveStatus('saved');
        } catch (err) {
          console.error('Failed to autosave Word document', err);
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
      const savedDoc = {
        ...docRef.current,
        meta: {
          ...docRef.current.meta,
          updatedAt: Date.now()
        }
      };
      await saveDocument(savedDoc);
      const words = savedDoc.meta.wordCount || 0;
      await saveDraftRevision(savedDoc, `Manual save checkpoint (${words} words)`, false);
      isDirtyRef.current = false;
      setIsDirty(false);
      initialDocSnapshotRef.current = JSON.stringify(savedDoc);
      setSaveStatus('saved');
    } catch (err) {
      console.error('Failed to save document', err);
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
      const draftDoc: WordDocument = {
        ...docRef.current,
        meta: {
          ...docRef.current.meta,
          isDraft: true,
          draftStatus: 'draft',
          lastAutosavedAt: Date.now(),
          updatedAt: Date.now()
        }
      };
      await saveDocument(draftDoc);
      const words = draftDoc.meta.wordCount || 0;
      await saveDraftRevision(draftDoc, `Autosaved draft on exit (${words} words)`, false);
    } catch (err) {
      console.error('Failed to save draft before exit', err);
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
        const initial = JSON.parse(initialDocSnapshotRef.current) as WordDocument;
        if (isNewBlankDocRef.current) {
          await deleteDocument(initial.meta.id);
        } else {
          await saveDocument(initial);
        }
      }
    } catch (err) {
      console.error('Failed to discard changes on exit', err);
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

  const handleTitleChange = (newTitle: string) => {
    const updated = {
      ...docRef.current,
      meta: { ...docRef.current.meta, title: newTitle, updatedAt: Date.now() }
    };
    docRef.current = updated;
    setDoc(updated);
    triggerAutosave(updated);
  };

  const handleContentChange = (newHtml: string, rawText: string, immediate: boolean = false) => {
    const curSnap = historyRef.current[historyIndexRef.current];
    const isIdentical = curSnap && curSnap.content.html === newHtml;

    const words = rawText.trim().split(/\s+/).filter(Boolean).length;
    setWordCount(words);
    setCharCount(rawText.length);

    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        html: newHtml,
        rawText
      },
      meta: {
        ...docRef.current.meta,
        wordCount: words,
        updatedAt: Date.now()
      }
    };
    docRef.current = updated;
    setDoc(updated);
    triggerAutosave(updated);

    if (isIdentical) {
      return;
    }

    const snap: WordHistorySnapshot = {
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount: words,
      charCount: rawText.length
    };

    if (immediate) {
      pushSnapshot(snap);
    } else {
      pendingTypingRef.current = snap;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        if (pendingTypingRef.current) {
          pushSnapshot(pendingTypingRef.current);
          pendingTypingRef.current = null;
        }
      }, 600);
    }
  };

  // Real Shapes Handlers
  const handleAddWordShape = (shapeDef: ShapeDefinition) => {
    flushPendingTyping();
    const newShape: WordShape = {
      id: `shape_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      shapeId: shapeDef.id,
      name: shapeDef.name,
      x: 80,
      y: 120,
      width: shapeDef.id.includes('line') ? 160 : 130,
      height: shapeDef.id.includes('line') ? 60 : 75,
      fill: '#0078d4',
      stroke: '#106ebe',
      strokeWidth: 1.5,
      text: '',
      textColor: '#ffffff',
      fontSize: 13
    };
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        shapes: [...(docRef.current.content.shapes || []), newShape]
      }
    };
    docRef.current = updated;
    setDoc(updated);
    setSelectedObjectId(newShape.id);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  const handleUpdateWordShape = (updatedShape: WordShape) => {
    flushPendingTyping();
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        shapes: (docRef.current.content.shapes || []).map(s => s.id === updatedShape.id ? updatedShape : s)
      }
    };
    docRef.current = updated;
    setDoc(updated);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  const handleDeleteWordShape = (id: string) => {
    flushPendingTyping();
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        shapes: (docRef.current.content.shapes || []).filter(s => s.id !== id)
      }
    };
    docRef.current = updated;
    setDoc(updated);
    setSelectedObjectId(null);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  // Real Stock Icons Handlers
  const handleAddWordIcon = (icon: OfficeIconItem, color: string) => {
    flushPendingTyping();
    const newIcon: WordIconItemDoc = {
      id: `icon_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      iconId: icon.id,
      name: icon.name,
      x: 100,
      y: 140,
      size: 56,
      color
    };
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        icons: [...(docRef.current.content.icons || []), newIcon]
      }
    };
    docRef.current = updated;
    setDoc(updated);
    setSelectedObjectId(newIcon.id);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  const handleUpdateWordIcon = (updatedIcon: WordIconItemDoc) => {
    flushPendingTyping();
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        icons: (docRef.current.content.icons || []).map(i => i.id === updatedIcon.id ? updatedIcon : i)
      }
    };
    docRef.current = updated;
    setDoc(updated);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  const handleDeleteWordIcon = (id: string) => {
    flushPendingTyping();
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        icons: (docRef.current.content.icons || []).filter(i => i.id !== id)
      }
    };
    docRef.current = updated;
    setDoc(updated);
    setSelectedObjectId(null);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  // Real Inking Handlers
  const handleInkStrokesChange = (strokes: InkStroke[]) => {
    flushPendingTyping();
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        inkStrokes: strokes
      }
    };
    docRef.current = updated;
    setDoc(updated);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  const handleClearInking = () => {
    flushPendingTyping();
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        inkStrokes: []
      }
    };
    docRef.current = updated;
    setDoc(updated);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  // Real Design & Page Decoration Handlers
  const handleSetWatermark = (text?: string) => {
    flushPendingTyping();
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        decoration: {
          ...(docRef.current.content.decoration || {}),
          watermark: text
        }
      }
    };
    docRef.current = updated;
    setDoc(updated);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  const handleSetPageColor = (color: string) => {
    flushPendingTyping();
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        decoration: {
          ...(docRef.current.content.decoration || {}),
          pageColor: color
        }
      }
    };
    docRef.current = updated;
    setDoc(updated);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  const handleSetPageBorder = (border: 'none' | 'box' | 'double' | 'shadow', color?: string) => {
    flushPendingTyping();
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        decoration: {
          ...(docRef.current.content.decoration || {}),
          pageBorder: border,
          pageBorderColor: color || '#0078d4'
        }
      }
    };
    docRef.current = updated;
    setDoc(updated);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  const handleApplyTheme = (themeId: string) => {
    flushPendingTyping();
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        decoration: {
          ...(docRef.current.content.decoration || {}),
          theme: themeId
        }
      }
    };
    docRef.current = updated;
    setDoc(updated);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  const handleUpdateHeader = (header: WordHeaderFooter) => {
    flushPendingTyping();
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        header
      }
    };
    docRef.current = updated;
    setDoc(updated);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  const handleUpdateFooter = (footer: WordHeaderFooter) => {
    flushPendingTyping();
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        footer
      }
    };
    docRef.current = updated;
    setDoc(updated);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  const handleMarginChange = (margins: { left?: number; right?: number }) => {
    flushPendingTyping();
    const updatedSettings = normalizePageSettings(docRef.current.content.settings, { margins });
    const updated: WordDocument = {
      ...docRef.current,
      content: {
        ...docRef.current.content,
        settings: updatedSettings
      }
    };
    docRef.current = updated;
    setDoc(updated);
    triggerAutosave(updated);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(updated.content)),
      wordCount,
      charCount
    });
  };

  const painterRef = useRef<{ fontFamily: string; fontSize: string; color: string; fontWeight: string; fontStyle: string } | null>(null);

  const selectedBlocks = (): HTMLElement[] => {
    const sel = window.getSelection();
    const root = editorRef.current;
    if (!sel || !sel.rangeCount || !root) return [];
    const range = sel.getRangeAt(0);
    const blocks: HTMLElement[] = [];
    root.querySelectorAll<HTMLElement>('p,h1,h2,h3,li,blockquote,div').forEach(el => {
      if (el !== root && range.intersectsNode(el) && !el.querySelector('p,h1,h2,h3,li,blockquote')) blocks.push(el);
    });
    if (!blocks.length) {
      let n: Node | null = sel.anchorNode;
      while (n && n.parentNode !== root) n = n.parentNode;
      if (n instanceof HTMLElement) blocks.push(n);
    }
    return blocks;
  };

  // Custom (non-execCommand) formatting actions
  const runCustomFormat = (command: string, value?: string): boolean => {
    const root = editorRef.current;
    if (!root) return false;
    switch (command) {
      case 'fontSizePt': {
        document.execCommand('fontSize', false, '7');
        root.querySelectorAll('font[size="7"]').forEach(f => {
          const span = document.createElement('span');
          span.style.fontSize = `${value}pt`;
          span.innerHTML = f.innerHTML;
          f.replaceWith(span);
        });
        return true;
      }
      case 'fontName': {
        if (!value) return true;
        document.execCommand('fontName', false, value);
        root.querySelectorAll(`font[face="${value}"]`).forEach(f => {
          const span = document.createElement('span');
          span.style.fontFamily = value;
          span.innerHTML = f.innerHTML;
          f.replaceWith(span);
        });
        return true;
      }
      case 'lineSpacing':
        selectedBlocks().forEach(b => (b.style.lineHeight = value || '1.15'));
        return true;
      case 'paragraphSpacing':
        selectedBlocks().forEach(b => (b.style.marginBottom = `${value || 10}pt`));
        return true;
      case 'spacingBefore':
        selectedBlocks().forEach(b => (b.style.marginTop = `${(value || '0').replace(/\D/g, '') || 0}pt`));
        return true;
      case 'indentLeft':
        selectedBlocks().forEach(b => (b.style.marginLeft = value?.includes('px') || value?.includes('cm') || value?.includes('in') ? value : `${value || 0}px`));
        return true;
      case 'indentRight':
        selectedBlocks().forEach(b => (b.style.marginRight = value?.includes('px') || value?.includes('cm') || value?.includes('in') ? value : `${value || 0}px`));
        return true;
      case 'toggleMarks':
        root.classList.toggle('show-marks');
        return true;
      case 'shading':
        selectedBlocks().forEach(b => (b.style.backgroundColor = value || ''));
        return true;
      case 'border':
        selectedBlocks().forEach(b => {
          b.style.border = value === 'none' ? '' : '1px solid #242424';
          b.style.padding = value === 'none' ? '' : '4px 6px';
        });
        return true;
      case 'changeCase': {
        const text = window.getSelection()?.toString();
        if (!text) return true;
        const out = value === 'upper' ? text.toUpperCase()
          : value === 'lower' ? text.toLowerCase()
          : text.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
        document.execCommand('insertText', false, out);
        return true;
      }
      case 'sort': {
        const blocks = selectedBlocks();
        if (blocks.length < 2) return true;
        const sorted = [...blocks].sort((a, b) => (a.textContent || '').localeCompare(b.textContent || ''));
        if (value === 'desc') sorted.reverse();
        const parent = blocks[0].parentNode as HTMLElement;
        const anchor = blocks[0].previousSibling;
        blocks.forEach(b => b.remove());
        sorted.forEach(b => parent.insertBefore(b, anchor ? anchor.nextSibling : parent.firstChild));
        return true;
      }
      case 'formatPainter': {
        const sel = window.getSelection();
        if (painterRef.current) {
          const p = painterRef.current;
          if (sel && !sel.isCollapsed) {
            document.execCommand('fontName', false, p.fontFamily);
            document.execCommand('foreColor', false, p.color);
            if (p.fontWeight === '700' || p.fontWeight === 'bold') document.execCommand('bold');
            if (p.fontStyle === 'italic') document.execCommand('italic');
          }
          painterRef.current = null;
        } else if (sel && sel.anchorNode) {
          const el = (sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode) as HTMLElement;
          const cs = getComputedStyle(el);
          painterRef.current = { fontFamily: cs.fontFamily, fontSize: cs.fontSize, color: cs.color, fontWeight: cs.fontWeight, fontStyle: cs.fontStyle };
        }
        return true;
      }
      case 'bulletStyle': {
        if (value === 'none') {
          if (document.queryCommandState('insertUnorderedList')) {
            document.execCommand('insertUnorderedList');
          }
          return true;
        }
        if (!document.queryCommandState('insertUnorderedList')) {
          document.execCommand('insertUnorderedList');
        }
        const sel = window.getSelection();
        if (sel && sel.anchorNode) {
          const el = (sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode) as HTMLElement | null;
          const ul = el?.closest('ul');
          if (ul) {
            if (value === 'checkmark') {
              ul.style.listStyle = '"\\2714  "';
            } else if (value === 'arrow') {
              ul.style.listStyle = '"\\27A2  "';
            } else if (value === 'diamond') {
              ul.style.listStyle = '"\\25C6  "';
            } else {
              ul.style.listStyle = '';
              ul.style.listStyleType = value || 'disc';
            }
          }
        }
        return true;
      }
      case 'numberingStyle': {
        if (value === 'none') {
          if (document.queryCommandState('insertOrderedList')) {
            document.execCommand('insertOrderedList');
          }
          return true;
        }
        if (!document.queryCommandState('insertOrderedList')) {
          document.execCommand('insertOrderedList');
        }
        const sel = window.getSelection();
        if (sel && sel.anchorNode) {
          const el = (sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode) as HTMLElement | null;
          const ol = el?.closest('ol');
          if (ol) {
            ol.style.listStyleType = value || 'decimal';
          }
        }
        return true;
      }
      case 'underlineStyle': {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) {
          document.execCommand('underline');
          return true;
        }
        const range = sel.getRangeAt(0);
        const span = document.createElement('span');
        if (value === 'double') span.style.textDecoration = 'underline double';
        else if (value === 'thick') span.style.textDecoration = 'underline 2px';
        else if (value === 'dotted') span.style.textDecoration = 'underline dotted';
        else if (value === 'dashed') span.style.textDecoration = 'underline dashed';
        else if (value === 'wavy') span.style.textDecoration = 'underline wavy';
        else span.style.textDecoration = 'underline';

        const contents = range.extractContents();
        span.appendChild(contents);
        range.insertNode(span);
        return true;
      }
      case 'applyStyle': {
        if (value === 'h1') {
          document.execCommand('formatBlock', false, 'h1');
        } else if (value === 'h2') {
          document.execCommand('formatBlock', false, 'h2');
        } else if (value === 'h3') {
          document.execCommand('formatBlock', false, 'h3');
        } else if (value === 'quote') {
          document.execCommand('formatBlock', false, 'blockquote');
        } else if (value === 'no-spacing') {
          document.execCommand('formatBlock', false, 'p');
          selectedBlocks().forEach(b => {
            b.style.margin = '0 0 2pt 0';
            b.style.lineHeight = '1.15';
          });
        } else {
          document.execCommand('formatBlock', false, 'p');
          selectedBlocks().forEach(b => {
            b.style.margin = '0 0 10pt 0';
            b.style.lineHeight = '1.35';
          });
        }
        return true;
      }
      default:
        return false;
    }
  };


  // Helper to extract the complete multi-page document HTML across all page editors
  const getFullDocumentHtml = (): { html: string; rawText: string } => {
    if (containerRef.current) {
      const pageBodies = Array.from(containerRef.current.querySelectorAll('.word-editor-body')) as HTMLElement[];
      if (pageBodies.length > 0) {
        const pageHtmls = pageBodies.map(b => b.innerHTML);
        const fullHtml = pageHtmls.join(PAGE_BREAK_MARKER);
        const dummy = document.createElement('div');
        dummy.innerHTML = fullHtml;
        const rawText = dummy.innerText || '';
        return { html: fullHtml, rawText };
      }
    }
    if (editorRef.current) {
      return { html: editorRef.current.innerHTML, rawText: editorRef.current.innerText || '' };
    }
    return { html: doc.content.html, rawText: doc.content.rawText || '' };
  };

  const handleFormat = (command: string, value?: string) => {
    if (command === 'undo') {
      handleUndo();
      return;
    }
    if (command === 'redo') {
      handleRedo();
      return;
    }

    if (editorRef.current) {
      editorRef.current.focus({ preventScroll: true });
      const sel = window.getSelection();
      // Restore range if lost by clicking ribbon dropdowns
      if (lastRangeRef.current && sel && (!sel.rangeCount || !editorRef.current.contains(sel.anchorNode))) {
        try {
          sel.removeAllRanges();
          sel.addRange(lastRangeRef.current);
        } catch {}
      }
      if (!runCustomFormat(command, value)) {
        document.execCommand(command, false, value);
      }
      const { html: newHtml, rawText } = getFullDocumentHtml();
      handleContentChange(newHtml, rawText, true);
      updateActiveFormatting();
    }
  };

  const handleInsertTable = (rows: number, cols: number) => {
    if (!editorRef.current) return;
    flushPendingTyping();
    editorRef.current.focus({ preventScroll: true });

    // Generate table matching user grid dimensions exactly
    let tableHtml = '<table style="width:100%; border-collapse:collapse; margin:16px 0;"><thead><tr style="background-color:#f1f5f9;">';
    for (let c = 0; c < cols; c++) {
      tableHtml += `<th style="border:1px solid #cbd5e1; padding:8px 12px; text-align:left;">Header ${c + 1}</th>`;
    }
    tableHtml += '</tr></thead><tbody>';
    const bodyRows = Math.max(1, rows - 1);
    for (let r = 0; r < bodyRows; r++) {
      tableHtml += '<tr>';
      for (let c = 0; c < cols; c++) {
        tableHtml += `<td style="border:1px solid #cbd5e1; padding:8px 12px;">Cell ${r + 1},${c + 1}</td>`;
      }
      tableHtml += '</tr>';
    }
    tableHtml += '</tbody></table><p><br></p>';

    document.execCommand('insertHTML', false, tableHtml);
    const { html: newHtml, rawText } = getFullDocumentHtml();
    handleContentChange(newHtml, rawText, true);
  };

  const handleInsertImage = () => {
    flushPendingTyping();
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (re) => {
          const base64 = re.target?.result as string;
          if (editorRef.current && base64) {
            editorRef.current.focus({ preventScroll: true });
            const imgHtml = `<img src="${base64}" alt="Document Image" style="max-width:100%; height:auto; margin:14px 0; border-radius:3px;" /><p><br></p>`;
            document.execCommand('insertHTML', false, imgHtml);
            const { html: newHtml, rawText } = getFullDocumentHtml();
            handleContentChange(newHtml, rawText, true);
          }
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const handleInsertLink = () => {
    handleFormat('createLink', 'https://');
  };

  const handleInsertBlankPage = () => {
    flushPendingTyping();
    canvasRef.current?.insertBlankPage();
  };

  const handleInsertPageBreak = () => {
    flushPendingTyping();
    canvasRef.current?.insertPageBreak();
  };

  const handleInsertHorizontalRule = () => {
    handleFormat('insertHorizontalRule');
  };

  const handlePaste = useCallback(async (mode: 'source' | 'merge' | 'text' = 'merge') => {
    try {
      flushPendingTyping();
      let rawHtml = '';
      let rawText = '';
      if (mode !== 'text' && navigator.clipboard?.read) {
        try {
          const items = await navigator.clipboard.read();
          for (const item of items) {
            if (item.types.includes('text/html')) {
              const blob = await item.getType('text/html');
              rawHtml = await blob.text();
            }
            if (item.types.includes('text/plain')) {
              const blob = await item.getType('text/plain');
              rawText = await blob.text();
            }
          }
        } catch {
          rawText = (await navigator.clipboard?.readText()) || '';
        }
      } else {
        rawText = (await navigator.clipboard?.readText()) || '';
      }

      const cleanHtml = mode === 'text'
        ? cleanAndSanitizePastedHtml('', rawText)
        : cleanAndSanitizePastedHtml(rawHtml, rawText);

      canvasRef.current?.insertCleanHtml(cleanHtml);
    } catch (err) {
      console.warn('Clipboard paste error', err);
    }
  }, [flushPendingTyping]);

  const handleGenerateTableOfContents = () => {
    if (!editorRef.current) return;
    flushPendingTyping();
    const headings = containerRef.current
      ? containerRef.current.querySelectorAll('.word-editor-body h1, .word-editor-body h2, .word-editor-body h3')
      : editorRef.current.querySelectorAll('h1, h2, h3');
    
    let tocHtml = '<div style="background-color:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; padding:16px 20px; margin:20px 0;"><h3 style="margin-top:0; color:#185abd;">Table of Contents</h3><ul style="list-style-type:none; padding-left:0; margin-bottom:0;">';
    if (headings.length === 0) {
      tocHtml += '<li style="padding:4px 0; font-size:12px; border-bottom:1px dotted #e2e8f0; display:flex; justify-content:space-between;"><span>1. Executive Summary (Heading 1)</span><span style="color:#94a3b8;">1</span></li><li style="padding:4px 0; padding-left:18px; font-size:12px; border-bottom:1px dotted #e2e8f0; display:flex; justify-content:space-between;"><span>1.1 Strategic Deliverables (Heading 2)</span><span style="color:#94a3b8;">1</span></li>';
    } else {
      headings.forEach((h, idx) => {
        const text = h.textContent || `Section ${idx + 1}`;
        const indent = h.tagName.toLowerCase() === 'h1' ? '0px' : h.tagName.toLowerCase() === 'h2' ? '18px' : '36px';
        tocHtml += `<li style="padding:4px 0; padding-left:${indent}; font-size:12px; border-bottom:1px dotted #e2e8f0; display:flex; justify-content:space-between;"><span>${text}</span><span style="color:#94a3b8;">${idx + 1}</span></li>`;
      });
    }
    tocHtml += '</ul></div><p><br></p>';

    editorRef.current.focus({ preventScroll: true });
    document.execCommand('insertHTML', false, tocHtml);
    const { html: newHtml, rawText } = getFullDocumentHtml();
    handleContentChange(newHtml, rawText, true);
  };

  // Find & Replace
  const handleFind = (query: string) => {
    if (!query) return;
    (window as any).find(query, false, false, true, false, true, false);
  };

  const handleReplace = (query: string, replacement: string, all: boolean) => {
    if (!editorRef.current || !query) return;
    flushPendingTyping();
    if (all) {
      const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(safeQuery, 'g');
      if (containerRef.current) {
        const pages = containerRef.current.querySelectorAll('.word-editor-body');
        pages.forEach(p => {
          p.innerHTML = p.innerHTML.replace(regex, replacement);
        });
      } else if (editorRef.current) {
        editorRef.current.innerHTML = editorRef.current.innerHTML.replace(regex, replacement);
      }
    } else {
      const selection = window.getSelection();
      if (selection && selection.toString().toLowerCase() === query.toLowerCase()) {
        document.execCommand('insertText', false, replacement);
      } else {
        handleFind(query);
      }
    }
    const { html: newHtml, rawText } = getFullDocumentHtml();
    handleContentChange(newHtml, rawText, true);
  };

  // Headings for NavPane across all pages
  const getExtractedHeadings = () => {
    const rawHtml = doc.content.html || '';
    if (!rawHtml.trim()) return [];

    // Query all rendered pages inside containerRef if available
    if (containerRef.current) {
      const elements = containerRef.current.querySelectorAll('.word-editor-body h1, .word-editor-body h2, .word-editor-body h3');
      if (elements.length > 0) {
        const result: Array<{ id: string; text: string; level: number }> = [];
        elements.forEach((el, index) => {
          const id = el.id || `heading_${index}`;
          el.id = id;
          result.push({
            id,
            text: el.textContent?.trim() || `Heading ${index + 1}`,
            level: el.tagName === 'H1' ? 1 : el.tagName === 'H2' ? 2 : 3
          });
        });
        return result;
      }
    }

    // Fallback to parsing from doc.content.html directly
    try {
      const parser = new DOMParser();
      const parsedDoc = parser.parseFromString(`<div>${rawHtml}</div>`, 'text/html');
      const headings = parsedDoc.querySelectorAll('h1, h2, h3');
      const result: Array<{ id: string; text: string; level: number }> = [];
      headings.forEach((el, index) => {
        const text = (el.textContent || '').trim();
        if (!text) return;
        result.push({
          id: el.id || `heading_${index}`,
          text,
          level: el.tagName === 'H1' ? 1 : el.tagName === 'H2' ? 2 : 3
        });
      });
      return result;
    } catch (e) {
      return [];
    }
  };

  // Export handlers
  const handleExportDocx = async () => {
    const current = docRef.current;
    const blob = await exportWordToDocx(current);
    await saveBlobToFile(blob, `${current.meta.title}.docx`, 'Microsoft Word Document', '.docx');
    await markDraftExported(current.meta.id);
    const updated: WordDocument = {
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
    await saveDraftRevision(updated, 'Exported to Microsoft Word (.docx)', false);
    isDirtyRef.current = false;
    setIsDirty(false);
    initialDocSnapshotRef.current = JSON.stringify(updated);
  };

  const handleExportPdf = async () => {
    if (containerRef.current) {
      const current = docRef.current;
      const fileName = `${current.meta.title}.pdf`;
      const blob = await exportWordElementToPdf(containerRef.current, fileName, current.content.settings);
      await saveBlobToFile(blob, fileName, 'PDF Document', '.pdf');
      await markDraftExported(current.meta.id);
      const updated: WordDocument = {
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
      await saveDraftRevision(updated, 'Exported to PDF Document (.pdf)', false);
      isDirtyRef.current = false;
      setIsDirty(false);
      initialDocSnapshotRef.current = JSON.stringify(updated);
    }
  };

  const handleRestoreDraft = (newDoc: AnyOfficeDoc) => {
    const wordDoc = newDoc as WordDocument;
    setDoc(wordDoc);
    docRef.current = wordDoc;
    const words = wordDoc.meta.wordCount || (wordDoc.content.rawText || '').trim().split(/\s+/).filter(Boolean).length;
    setWordCount(words);
    setCharCount((wordDoc.content.rawText || '').length);
    pushSnapshot({
      content: JSON.parse(JSON.stringify(wordDoc.content)),
      wordCount: words,
      charCount: (wordDoc.content.rawText || '').length
    });
    isDirtyRef.current = false;
    setIsDirty(false);
    initialDocSnapshotRef.current = JSON.stringify(wordDoc);
    isNewBlankDocRef.current = false;
    setIsBackstageOpen(false);
    setTimeout(() => {
      canvasRef.current?.focusActivePage(false);
    }, 80);
  };

  const handleExportText = () => {
    const textBlob = new Blob([doc.content.rawText || ''], { type: 'text/plain;charset=utf-8' });
    saveBlobToFile(textBlob, `${doc.meta.title}.txt`, 'Text Document', '.txt');
  };

  const handleExportHtml = () => {
    const fullHtml = getFullDocumentHtml();
    const styledHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${doc.meta.title || 'Document'}</title>
  <style>
    body { font-family: 'Aptos', Calibri, Arial, sans-serif; max-width: 820px; margin: 40px auto; padding: 0 24px; color: #1e1e1e; line-height: 1.6; }
    table { border-collapse: collapse; width: 100%; margin: 16px 0; }
    th, td { border: 1px solid #d1d5db; padding: 8px 12px; }
    th { background: #f3f2f1; text-align: left; }
    img { max-width: 100%; height: auto; }
  </style>
</head>
<body>
${fullHtml}
</body>
</html>`;
    const textBlob = new Blob([styledHtml], { type: 'text/html;charset=utf-8' });
    saveBlobToFile(textBlob, `${doc.meta.title}.html`, 'HTML Document', '.html');
  };

  const handlePrint = () => {
    window.print();
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target && (
        target.tagName === 'INPUT' || 
        target.tagName === 'TEXTAREA' || 
        (target.isContentEditable && target !== editorRef.current && !editorRef.current?.contains(target))
      );

      // Undo: Ctrl+Z or Cmd+Z (without Shift)
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (isInput) return;
        e.preventDefault();
        e.stopPropagation();
        handleUndo();
        return;
      }
      // Redo: Ctrl+Y or Cmd+Y or Ctrl+Shift+Z or Cmd+Shift+Z
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        if (isInput) return;
        e.preventDefault();
        e.stopPropagation();
        handleRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveDocument(docRef.current).then(() => setSaveStatus('saved'));
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handlePrint();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        if (isInput) return;
        e.preventDefault();
        setIsFindReplaceOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [handleUndo, handleRedo]);

  const canUndo = historyIndex > 0 || !!pendingTypingRef.current;
  const canRedo = historyIndex < history.length - 1;

  return (
    <div className="office-chrome">
      {/* Title Bar */}
      <TitleBar
        mode="word"
        title={doc.meta.title}
        saveStatus={saveStatus}
        canUndo={canUndo}
        canRedo={canRedo}
        theme={theme}
        onTitleChange={handleTitleChange}
        onSave={handleManualSave}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onPrint={handlePrint}
        onBackToHome={() => handleRequestExit(onBackToHome)}
        onToggleTheme={onToggleTheme}
        onExport={handleExportDocx}
        onClose={() => handleRequestExit()}
      />

      {/* Ribbon */}
      <WordRibbon
        onOpenFileMenu={() => setIsBackstageOpen(true)}
        pageSettings={doc.content.settings}
        onUpdateSettings={(newSettings) => {
          flushPendingTyping();
          const updated: WordDocument = {
            ...docRef.current,
            content: {
              ...docRef.current.content,
              settings: normalizePageSettings(docRef.current.content.settings, newSettings)
            }
          };
          docRef.current = updated;
          setDoc(updated);
          triggerAutosave(updated);
          pushSnapshot({
            content: JSON.parse(JSON.stringify(updated.content)),
            wordCount,
            charCount
          });
        }}
        activeFormatting={activeFormatting}
        onFormat={handleFormat}
        onPaste={handlePaste}
        onInsertTable={handleInsertTable}
        onInsertImage={handleInsertImage}
        onInsertLink={handleInsertLink}
        onInsertBlankPage={handleInsertBlankPage}
        onInsertPageBreak={handleInsertPageBreak}
        onInsertHorizontalRule={handleInsertHorizontalRule}
        onOpenFindReplace={() => setIsFindReplaceOpen(true)}
        showRuler={showRuler}
        onToggleRuler={() => setShowRuler(!showRuler)}
        showNavPane={showNavPane}
        onToggleNavPane={() => setShowNavPane(!showNavPane)}
        onGenerateTableOfContents={handleGenerateTableOfContents}
        onAddShape={handleAddWordShape}
        onOpenIconsDialog={() => setIsIconsDialogOpen(true)}
        activeDrawTool={activeDrawTool}
        penColor={penColor}
        penWidth={penWidth}
        onSelectDrawTool={(tool, color, width) => {
          setActiveDrawTool(tool);
          if (color) setPenColor(color);
          if (width) setPenWidth(width);
        }}
        onClearInking={handleClearInking}
        onApplyTheme={handleApplyTheme}
        onSetWatermark={handleSetWatermark}
        onSetPageColor={handleSetPageColor}
        onSetPageBorder={handleSetPageBorder}
        zoom={zoom}
        onZoomChange={setZoom}
        header={doc.content.header}
        footer={doc.content.footer}
        onUpdateHeader={handleUpdateHeader}
        onUpdateFooter={handleUpdateFooter}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onToggleComments={() => setShowComments(prev => !prev)}
        showComments={showComments}
        onAddComment={handleAddComment}
      />

      {/* Main Area: Navigation Pane + Ruler + Canvas */}
      <div className="word-workspace">
        <div className="word-main-area">
          {showNavPane && (
            <WordNavigationPane
              headings={getExtractedHeadings()}
              onSelectHeading={(id) => {
                let el = containerRef.current?.querySelector(`#${id}`) || document.getElementById(id);
                if (!el) {
                  const idx = parseInt(id.replace('heading_', ''), 10);
                  const elements = containerRef.current?.querySelectorAll('.word-editor-body h1, .word-editor-body h2, .word-editor-body h3');
                  if (elements && !isNaN(idx) && elements[idx]) {
                    el = elements[idx];
                  }
                }
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  el.classList.add('heading-nav-highlight');
                  setTimeout(() => el.classList.remove('heading-nav-highlight'), 1500);
                }
              }}
              onClose={() => setShowNavPane(false)}
            />
          )}

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden', height: '100%' }}>
            {showRuler && (
              <WordRuler
                pageWidth={doc.content.settings.orientation === 'landscape'
                  ? (doc.content.settings.size === 'A4' ? 1123 : doc.content.settings.size === 'Legal' ? 1344 : 1056)
                  : (doc.content.settings.size === 'A4' ? 794 : 816)}
                leftMargin={doc.content.settings.margins.left}
                rightMargin={doc.content.settings.margins.right}
                zoom={zoom}
                scrollLeft={canvasScrollLeft}
                containerRef={containerRef}
                onMarginChange={handleMarginChange}
              />
            )}

            <WordCanvas
              ref={canvasRef}
              html={doc.content.html}
              settings={doc.content.settings}
              zoom={zoom}
              onZoomChange={setZoom}
              viewMode={viewMode}
              currentPage={currentPage}
              onCurrentPageChange={setCurrentPage}
              header={doc.content.header}
              footer={doc.content.footer}
              onUpdateHeader={handleUpdateHeader}
              onUpdateFooter={handleUpdateFooter}
              onChange={handleContentChange}
              onPageCountChange={setTotalPages}
              containerRef={containerRef}
              editorRef={editorRef}
              onScroll={(e) => handleCanvasScroll(e.currentTarget.scrollLeft)}
              shapes={doc.content.shapes || []}
              icons={doc.content.icons || []}
              selectedObjectId={selectedObjectId}
              onSelectObject={setSelectedObjectId}
              onUpdateShape={handleUpdateWordShape}
              onDeleteShape={handleDeleteWordShape}
              onUpdateIcon={handleUpdateWordIcon}
              onDeleteIcon={handleDeleteWordIcon}
              inkStrokes={doc.content.inkStrokes || []}
              activeDrawTool={activeDrawTool}
              penColor={penColor}
              penWidth={penWidth}
              onInkStrokesChange={handleInkStrokesChange}
              decoration={doc.content.decoration}
              onFormatText={handleFormat}
              onAddComment={handleAddComment}
            />
          </div>

          {/* Comments Sidebar */}
          {showComments && (
            <WordCommentsSidebar
              comments={comments}
              onAddComment={handleAddComment}
              onAddReply={handleAddReply}
              onResolveComment={handleResolveComment}
              onDeleteComment={handleDeleteComment}
              onCommentClick={handleCommentAnchorClick}
              isOpen={showComments}
              onClose={() => setShowComments(false)}
              theme={theme}
            />
          )}
        </div>
      </div>

      {/* Status Bar */}
      <WordStatusBar
        currentPage={currentPage}
        totalPages={totalPages}
        wordCount={wordCount}
        charCount={charCount}
        zoom={zoom}
        onZoomChange={setZoom}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onGoToPage={(pageIndex) => canvasRef.current?.scrollToPage(pageIndex)}
        onOpenWordCountModal={() => {
          const statsBtn = document.querySelector('.ribbon-tool-large[title="Word Count Statistics"]') as HTMLElement;
          if (statsBtn) statsBtn.click();
        }}
        onOpenLanguageModal={() => {
          const langBtn = document.querySelector('.ribbon-tool-large[title="Language & Proofing"]') as HTMLElement;
          if (langBtn) langBtn.click();
        }}
      />

      {/* Backstage (File Menu) */}
      <BackstageModal
        isOpen={isBackstageOpen}
        mode="word"
        meta={doc.meta}
        currentDoc={doc}
        onClose={() => {
          setIsBackstageOpen(false);
          setTimeout(() => canvasRef.current?.focusActivePage(false), 80);
        }}
        onBackToHome={() => handleRequestExit(onBackToHome)}
        onNew={(templateType?: any) => handleRequestExit(() => onNewDocument(templateType))}
        onOpen={() => handleRequestExit(onOpenDocument)}
        onSave={() => {
          handleManualSave();
          setIsBackstageOpen(false);
          setTimeout(() => canvasRef.current?.focusActivePage(false), 80);
        }}
        onExportDocxOrPptx={handleExportDocx}
        onExportPdf={handleExportPdf}
        onExportText={handleExportText}
        onExportHtml={handleExportHtml}
        onPrint={handlePrint}
        onConvertPdfToWord={handleConvertPdfToWord}
        onLoadDoc={handleRestoreDraft}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      {/* Find and Replace Modal */}
      <FindReplaceModal
        isOpen={isFindReplaceOpen}
        onClose={() => setIsFindReplaceOpen(false)}
        onFind={handleFind}
        onReplace={handleReplace}
      />

      {/* Stock Icons Modal */}
      <OfficeIconsDialog
        isOpen={isIconsDialogOpen}
        onClose={() => setIsIconsDialogOpen(false)}
        onInsertIcon={handleAddWordIcon}
      />

      {/* Exit Draft Confirmation Modal */}
      <ExitDraftConfirmModal
        isOpen={showExitConfirmModal}
        docTitle={doc.meta.title}
        appType="word"
        onSaveAndExit={handleConfirmSaveDraft}
        onDiscardAndExit={handleConfirmDiscard}
        onCancel={handleCancelExit}
      />

      {/* PDF to Word Conversion Dialog */}
      <PdfConversionDialog
        isOpen={isPdfConversionDialogOpen}
        initialFile={pdfFileToConvert}
        onClose={() => {
          setIsPdfConversionDialogOpen(false);
          setPdfFileToConvert(null);
        }}
        onSuccess={handlePdfConverted}
        theme={theme}
      />
    </div>
  );
};
