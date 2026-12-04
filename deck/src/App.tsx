import React, { useState, useEffect } from 'react';
import { PresentationDocument } from './types/document';
import { 
  getAllDocuments, 
  saveDocument, 
  createDefaultPresentation, 
  seedInitialDocumentsIfEmpty 
} from './services/storage';
import { importPresentationFile } from './services/pptxService';
import { promptOpenFile } from './services/fileOps';
import { convertPdfToDeck } from './services/pdfToDeckService';
import { convertMarkdownToDeck, parseMarkdownToDeck } from './services/markdownToDeckService';
import { PptApp } from './components/PptApp';
import { HomePage } from './components/common/HomePage';

import './styles/fluent.css';
import './styles/ribbon.css';
import './styles/ppt.css';
import './styles/index.css';

export const App: React.FC = () => {
  const [currentDoc, setCurrentDoc] = useState<PresentationDocument | null>(null);
  const theme = 'light' as const;
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState<'home' | 'editor'>('home');

  // Enforce light theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    try {
      localStorage.removeItem('deck_app_theme');
      localStorage.setItem('deck_app_theme', 'light');
    } catch {}
  }, []);

  const activateLoadedDoc = (doc: PresentationDocument) => {
    try {
      localStorage.setItem('deck_last_active_doc_id', doc.meta.id);
    } catch {}
    setCurrentDoc(doc);
    setView('editor');
  };

  // Helper to load presentation from disk or payload
  const loadFilePayload = async (name: string, blob: Blob) => {
    const fileName = name.toLowerCase();
    const file = new File([blob], name);

    if (fileName.endsWith('.pdf')) {
      try {
        const converted = await convertPdfToDeck(file);
        await saveDocument(converted);
        activateLoadedDoc(converted);
      } catch (err) {
        console.error('Failed to convert PDF to presentation', err);
      }
    } else if (fileName.endsWith('.pptx') || fileName.endsWith('.ppt') || fileName.endsWith('.potx') || fileName.endsWith('.ppsx') || fileName.endsWith('.pptm') || fileName.endsWith('.potm')) {
      try {
        const imported = await importPresentationFile(file);
        const newPptDoc: PresentationDocument = {
          meta: {
            id: 'ppt_' + Date.now(),
            title: imported.title || name.replace(/\.[^/.]+$/, ''),
            type: 'powerpoint',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            slideCount: imported.slides.length
          },
          content: {
            aspectRatio: imported.aspectRatio || '16:9',
            theme: imported.theme || {
              id: 'imported',
              name: 'Imported Theme',
              fontHeading: 'Segoe UI, sans-serif',
              fontBody: 'Segoe UI, sans-serif',
              colorPrimary: '#d83b01',
              colorSecondary: '#ea580c',
              colorAccent: '#0f6cbd',
              colorBackground: '#ffffff',
              colorSurface: '#f8fafc',
              colorText: '#1e293b'
            },
            slides: imported.slides
          }
        };
        await saveDocument(newPptDoc);
        activateLoadedDoc(newPptDoc);
      } catch (err) {
        console.error('Failed to parse PowerPoint file', err);
        // Fallback slide with message if binary ppt format
        const fallbackPptDoc: PresentationDocument = {
          meta: {
            id: 'ppt_' + Date.now(),
            title: name.replace(/\.[^/.]+$/, ''),
            type: 'powerpoint',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            slideCount: 1
          },
          content: {
            aspectRatio: '16:9',
            theme: {
              id: 'imported',
              name: 'Imported Presentation',
              fontHeading: 'Segoe UI, sans-serif',
              fontBody: 'Segoe UI, sans-serif',
              colorPrimary: '#d83b01',
              colorSecondary: '#ea580c',
              colorAccent: '#0f6cbd',
              colorBackground: '#ffffff',
              colorSurface: '#f8fafc',
              colorText: '#1e293b'
            },
            slides: [
              {
                id: 'slide_fallback_1',
                layout: 'title',
                background: { type: 'color', value: '#ffffff' },
                notes: '',
                objects: [
                  {
                    id: 'obj_fallback_title',
                    type: 'textbox',
                    x: 100,
                    y: 200,
                    width: 760,
                    height: 90,
                    rotation: 0,
                    zIndex: 1,
                    fill: 'transparent',
                    stroke: 'transparent',
                    strokeWidth: 0,
                    opacity: 1,
                    text: name.replace(/\.[^/.]+$/, ''),
                    fontSize: 40,
                    fontFamily: 'Segoe UI, sans-serif',
                    fontColor: '#1e293b',
                    textAlign: 'center'
                  },
                  {
                    id: 'obj_fallback_sub',
                    type: 'textbox',
                    x: 100,
                    y: 310,
                    width: 760,
                    height: 60,
                    rotation: 0,
                    zIndex: 2,
                    fill: 'transparent',
                    stroke: 'transparent',
                    strokeWidth: 0,
                    opacity: 1,
                    text: 'Imported presentation file',
                    fontSize: 20,
                    fontFamily: 'Segoe UI, sans-serif',
                    fontColor: '#64748b',
                    textAlign: 'center'
                  }
                ]
              }
            ]
          }
        };
        await saveDocument(fallbackPptDoc);
        activateLoadedDoc(fallbackPptDoc);
      }
    } else if (fileName.endsWith('.gslides')) {
      try {
        const text = await file.text();
        let slideTitle = name.replace(/\.[^/.]+$/, '');
        let slideUrl = '';
        try {
          const parsed = JSON.parse(text);
          if (parsed.url) slideUrl = parsed.url;
          if (parsed.doc_id) slideTitle = parsed.doc_id;
        } catch (e) {}
        const newPptDoc: PresentationDocument = {
          meta: {
            id: 'ppt_' + Date.now(),
            title: slideTitle,
            type: 'powerpoint',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            slideCount: 1
          },
          content: {
            aspectRatio: '16:9',
            theme: {
              id: 'imported',
              name: 'Google Slides Reference',
              fontHeading: 'Segoe UI, sans-serif',
              fontBody: 'Segoe UI, sans-serif',
              colorPrimary: '#f59e0b',
              colorSecondary: '#d97706',
              colorAccent: '#b45309',
              colorBackground: '#ffffff',
              colorSurface: '#fef3c7',
              colorText: '#1e293b'
            },
            slides: [
              {
                id: 'slide_1',
                layout: 'title',
                background: { type: 'color', value: '#ffffff' },
                notes: '',
                objects: [
                  {
                    id: 'obj_1',
                    type: 'textbox',
                    x: 100,
                    y: 180,
                    width: 760,
                    height: 100,
                    rotation: 0,
                    zIndex: 1,
                    fill: 'transparent',
                    stroke: 'transparent',
                    strokeWidth: 0,
                    opacity: 1,
                    text: slideTitle,
                    fontSize: 40,
                    fontFamily: 'Segoe UI, sans-serif',
                    fontColor: '#1e293b',
                    textAlign: 'center'
                  },
                  {
                    id: 'obj_2',
                    type: 'textbox',
                    x: 100,
                    y: 300,
                    width: 760,
                    height: 80,
                    rotation: 0,
                    zIndex: 2,
                    fill: 'transparent',
                    stroke: 'transparent',
                    strokeWidth: 0,
                    opacity: 1,
                    text: slideUrl ? `Google Slides URL:\n${slideUrl}` : 'Downloaded Google Slides Presentation',
                    fontSize: 18,
                    fontFamily: 'Segoe UI, sans-serif',
                    fontColor: '#64748b',
                    textAlign: 'center'
                  }
                ]
              }
            ]
          }
        };
        await saveDocument(newPptDoc);
        activateLoadedDoc(newPptDoc);
      } catch (err) {
        console.error('Failed to parse gslides file', err);
      }
    } else if (fileName.endsWith('.md') || fileName.endsWith('.markdown')) {
      try {
        const converted = await convertMarkdownToDeck(file);
        await saveDocument(converted);
        activateLoadedDoc(converted);
      } catch (err) {
        console.error('Failed to convert Markdown to presentation', err);
      }
    } else if (fileName.endsWith('.txt')) {
      try {
        const text = await file.text();
        const converted = parseMarkdownToDeck(text, name.replace(/\.[^/.]+$/, ''));
        await saveDocument(converted);
        activateLoadedDoc(converted);
      } catch (err) {
        console.error('Failed to convert Text to presentation', err);
      }
    } else if (fileName.endsWith('.html') || fileName.endsWith('.htm')) {
      try {
        const text = await file.text();
        const cleanText = text.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
          .replace(/<h[1-2][^>]*>(.*?)<\/h[1-2]>/gi, '\n# $1\n')
          .replace(/<h[3-6][^>]*>(.*?)<\/h[3-6]>/gi, '\n## $1\n')
          .replace(/<li[^>]*>(.*?)<\/li>/gi, '\n- $1')
          .replace(/<p[^>]*>(.*?)<\/p>/gi, '\n$1\n')
          .replace(/<[^>]+>/g, '');
        const converted = parseMarkdownToDeck(cleanText, name.replace(/\.[^/.]+$/, ''));
        await saveDocument(converted);
        activateLoadedDoc(converted);
      } catch (err) {
        console.error('Failed to convert HTML to presentation', err);
      }
    } else if (fileName.endsWith('.json')) {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as PresentationDocument;
        if (parsed.meta && parsed.content) {
          parsed.meta.id = 'ppt_' + Date.now();
          await saveDocument(parsed);
          activateLoadedDoc(parsed);
        }
      } catch (err) {
        console.error('Failed to parse JSON file', err);
      }
    }
  };

  // Helper to convert base64 to Blob
  const base64ToBlob = (base64: string, type: string = 'application/octet-stream') => {
    const binStr = atob(base64);
    const len = binStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binStr.charCodeAt(i);
    }
    return new Blob([bytes], { type });
  };

  // Load or create initial presentation + check file routes
  useEffect(() => {
    let unlisten: (() => void) | undefined;

    const init = async () => {
      try {
        await seedInitialDocumentsIfEmpty();

        // 1. Check if Electron opened a file
        const electronAPI = (window as any).electronAPI;
        if (electronAPI?.getOpenedFile) {
          const opened = await electronAPI.getOpenedFile();
          if (opened && opened.base64) {
            const blob = base64ToBlob(opened.base64);
            await loadFilePayload(opened.name, blob);
            setIsLoading(false);
            return;
          }
        }

        // 2. Check URL search param (?file=...)
        const urlParams = new URLSearchParams(window.location.search);
        const fileParam = urlParams.get('file');
        if (fileParam) {
          try {
            const res = await fetch(fileParam);
            const blob = await res.blob();
            const fileName = fileParam.split('/').pop() || 'Presentation.pptx';
            await loadFilePayload(fileName, blob);
            setIsLoading(false);
            return;
          } catch (e) {
            console.warn('Could not fetch fileParam URL', e);
          }
        }

        // 3. Fallback to active presentation or clean blank presentation
        const docs = await getAllDocuments();
        const pptDocs = docs.filter((d) => d.meta.type === 'powerpoint') as PresentationDocument[];
        let pptDoc: PresentationDocument | undefined;
        const lastActiveId = localStorage.getItem('deck_last_active_doc_id');
        if (lastActiveId) {
          pptDoc = pptDocs.find((d) => d.meta.id === lastActiveId);
        }
        if (!pptDoc && pptDocs.length > 0) {
          pptDoc = pptDocs[0];
        }

        if (pptDoc) {
          try {
            localStorage.setItem('deck_last_active_doc_id', pptDoc.meta.id);
          } catch {}
          setCurrentDoc(pptDoc);
        } else {
          const newDoc = createDefaultPresentation('Presentation 1', 'blank');
          await saveDocument(newDoc);
          try {
            localStorage.setItem('deck_last_active_doc_id', newDoc.meta.id);
          } catch {}
          setCurrentDoc(newDoc);
        }
      } catch (err) {
        console.error('Failed to initialize Deck database', err);
        const fallbackDoc = createDefaultPresentation('Presentation 1', 'blank');
        setCurrentDoc(fallbackDoc);
      } finally {
        setIsLoading(false);
      }
    };

    init();

    // Listen for future file open events from Electron
    const electronAPI = (window as any).electronAPI;
    if (electronAPI?.onFileOpened) {
      unlisten = electronAPI.onFileOpened(async (opened: any) => {
        if (opened && opened.base64) {
          const blob = base64ToBlob(opened.base64);
          await loadFilePayload(opened.name, blob);
        }
      });
    }

    (window as any).__deckLoadFile = async (name: string, base64OrBlob: string | Blob) => {
      const blob = typeof base64OrBlob === 'string' ? base64ToBlob(base64OrBlob) : base64OrBlob;
      await loadFilePayload(name, blob);
    };

    return () => {
      if (unlisten) unlisten();
      delete (window as any).__deckLoadFile;
    };
  }, []);

  const handleToggleTheme = () => {
    // Dark mode removed per user request
  };

  const handleResumeCurrentDoc = () => {
    if (currentDoc) {
      setView('editor');
    }
  };

  const handleCreateNew = async (title?: string, templateType?: any) => {
    const newDoc = createDefaultPresentation(title || 'Untitled Presentation', templateType || 'blank');
    await saveDocument(newDoc);
    activateLoadedDoc(newDoc);
  };

  const handleOpenFileFromDisk = async () => {
    const file = await promptOpenFile('.pptx,.ppt,.potx,.pdf,.md,.markdown,.txt,.html,.htm,.gslides,.json');
    if (!file) return;
    await loadFilePayload(file.name, file);
  };

  const handleConvertPdf = async () => {
    const file = await promptOpenFile('.pdf');
    if (!file) return;
    await loadFilePayload(file.name, file);
  };

  const handleSelectDraft = (doc: PresentationDocument) => {
    activateLoadedDoc(doc);
  };

  const handleRestoreRevision = async (doc: PresentationDocument) => {
    await saveDocument(doc);
    activateLoadedDoc(doc);
  };

  if (isLoading || !currentDoc) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100vw',
        height: '100vh',
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-secondary)',
        fontSize: 14,
        gap: 16
      }}>
        <img src="/logo.png" alt="Deck" style={{ width: 48, height: 48, borderRadius: 8 }} />
        <span>Starting Deck...</span>
      </div>
    );
  }

  if (view === 'home') {
    return (
      <HomePage
        currentDoc={currentDoc}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onResumeCurrentDoc={handleResumeCurrentDoc}
        onNewPresentation={(templateType) => handleCreateNew('Untitled Presentation', templateType)}
        onOpenPresentation={handleOpenFileFromDisk}
        onConvertPdf={handleConvertPdf}
        onSelectDraft={handleSelectDraft}
        onRestoreRevision={handleRestoreRevision}
      />
    );
  }

  return (
    <PptApp
      key={currentDoc.meta.id}
      initialDocument={currentDoc}
      theme={theme}
      onToggleTheme={handleToggleTheme}
      onBackToHome={() => setView('home')}
      onNewPresentation={(templateType?: any) => handleCreateNew('Untitled Presentation', templateType)}
      onOpenPresentation={handleOpenFileFromDisk}
    />
  );
};

export default App;
