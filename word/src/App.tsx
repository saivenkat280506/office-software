import React, { useState, useEffect } from 'react';
import { WordDocument } from './types/document';
import { 
  getAllDocuments, 
  saveDocument, 
  createDefaultWordDocument, 
  seedInitialDocumentsIfEmpty 
} from './services/storage';
import { importDocxFile } from './services/docxService';
import { promptOpenFile } from './services/fileOps';
import { convertPdfToWord, ConvertedPdfDocument } from './services/pdfToWordService';
import { convertRtfToWord } from './services/rtfToWordService';
import { convertMarkdownToWord } from './services/markdownToWordService';
import { WordApp } from './components/WordApp';
import { WordLogoIcon } from './components/WordIcons';
import { HomePage } from './components/common/HomePage';
import { PdfConversionDialog } from './components/common/PdfConversionDialog';

import './styles/fluent.css';
import './styles/ribbon.css';
import './styles/word.css';
import './styles/index.css';

export const App: React.FC = () => {
  const [currentDoc, setCurrentDoc] = useState<WordDocument | null>(null);
  // Light mode permanently enabled per requirements
  const theme = 'light' as const;
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState<'home' | 'editor'>('home');
  // A PDF that was opened and still waits for the user to choose how it
  // should become a Word document.
  const [pendingPdfFile, setPendingPdfFile] = useState<File | null>(null);
  const [pendingPdfName, setPendingPdfName] = useState<string>('');

  const buildWordDocFromConversion = (converted: ConvertedPdfDocument, fallbackName: string): WordDocument => ({
    meta: {
      id: 'word_' + Date.now(),
      title: converted.title || fallbackName.replace(/\.[^/.]+$/, ''),
      type: 'word',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      wordCount: converted.wordCount
    },
    content: {
      settings: converted.settings || {
        size: 'Letter',
        orientation: 'portrait',
        margins: { top: 1, bottom: 1, left: 1, right: 1 }
      },
      header: converted.header,
      footer: converted.footer,
      html: converted.html,
      rawText: converted.rawText
    }
  });

  // Enforce light theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    try {
      localStorage.removeItem('word_app_theme');
      localStorage.setItem('word_app_theme', 'light');
    } catch {}
  }, []);

  const activateLoadedDoc = (doc: WordDocument) => {
    try {
      localStorage.setItem('word_last_active_doc_id', doc.meta.id);
    } catch {}
    setCurrentDoc(doc);
    setView('editor');
  };

  // Helper to load file from disk or payload
  const loadFilePayload = async (name: string, blob: Blob) => {
    const fileName = name.toLowerCase();
    const file = new File([blob], name);

    if (fileName.endsWith('.pdf')) {
      // A PDF can become a Word document in two very different ways. Let the
      // user choose instead of silently picking one for them.
      setPendingPdfFile(file);
      setPendingPdfName(name);
      return;
    } else if (fileName.endsWith('.docx') || fileName.endsWith('.doc') || fileName.endsWith('.dotx') || fileName.endsWith('.docm')) {
      try {
        const imported = await importDocxFile(file);
        const newWordDoc: WordDocument = {
          meta: {
            id: 'word_' + Date.now(),
            title: imported.title || name.replace(/\.[^/.]+$/, ''),
            type: 'word',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            wordCount: imported.wordCount
          },
          content: {
            settings: imported.settings,
            header: imported.header,
            footer: imported.footer,
            html: imported.html,
            rawText: imported.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
          }
        };
        await saveDocument(newWordDoc);
        activateLoadedDoc(newWordDoc);
      } catch (err) {
        console.error('Failed to parse docx/doc file', err);
        // Fallback text extraction if mammoth encounters legacy binary doc
        try {
          const text = await file.text();
          const cleanText = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ' ').trim();
          const paragraphs = cleanText.split(/\r?\n/).filter(l => l.trim().length > 0).map(l => `<p>${l.trim()}</p>`).join('');
          const newWordDoc: WordDocument = {
            meta: {
              id: 'word_' + Date.now(),
              title: name.replace(/\.[^/.]+$/, ''),
              type: 'word',
              createdAt: Date.now(),
              updatedAt: Date.now(),
              wordCount: cleanText.split(/\s+/).filter(Boolean).length
            },
            content: {
              settings: {
                size: 'Letter',
                orientation: 'portrait',
                margins: { top: 1, bottom: 1, left: 1, right: 1 }
              },
              html: paragraphs || '<p>Document content imported.</p>'
            }
          };
          await saveDocument(newWordDoc);
          activateLoadedDoc(newWordDoc);
        } catch (e2) {
          console.error('Fallback text extraction failed', e2);
        }
      }
    } else if (fileName.endsWith('.gdoc')) {
      try {
        const text = await file.text();
        let gdocTitle = name.replace(/\.[^/.]+$/, '');
        let gdocUrl = '';
        try {
          const parsed = JSON.parse(text);
          if (parsed.url) gdocUrl = parsed.url;
          if (parsed.doc_id) gdocTitle = parsed.doc_id;
        } catch (e) {}
        const html = `<h2>${gdocTitle}</h2><p><strong>Google Docs reference:</strong> <a href="${gdocUrl}" target="_blank" rel="noreferrer">${gdocUrl || 'Online Document'}</a></p><p>Document loaded from Google Drive / Google Doc link.</p>`;
        const newWordDoc: WordDocument = {
          meta: {
            id: 'word_' + Date.now(),
            title: gdocTitle,
            type: 'word',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            wordCount: 15
          },
          content: {
            settings: {
              size: 'Letter',
              orientation: 'portrait',
              margins: { top: 1, bottom: 1, left: 1, right: 1 }
            },
            html,
            rawText: `${gdocTitle}\n${gdocUrl}`
          }
        };
        await saveDocument(newWordDoc);
        activateLoadedDoc(newWordDoc);
      } catch (err) {
        console.error('Failed to parse gdoc file', err);
      }
    } else if (fileName.endsWith('.md') || fileName.endsWith('.markdown')) {
      try {
        const converted = await convertMarkdownToWord(file);
        const newWordDoc: WordDocument = {
          meta: {
            id: 'word_' + Date.now(),
            title: converted.title || name.replace(/\.[^/.]+$/, ''),
            type: 'word',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            wordCount: converted.wordCount
          },
          content: {
            settings: converted.settings || {
              size: 'Letter',
              orientation: 'portrait',
              margins: { top: 1, bottom: 1, left: 1, right: 1 }
            },
            header: converted.header,
            footer: converted.footer,
            html: converted.html,
            rawText: converted.rawText
          }
        };
        await saveDocument(newWordDoc);
        activateLoadedDoc(newWordDoc);
      } catch (err) {
        console.error('Failed to convert Markdown file', err);
      }
    } else if (fileName.endsWith('.html') || fileName.endsWith('.htm')) {
      try {
        const text = await file.text();
        const docTitleMatch = text.match(/<title>([^<]+)<\/title>/i);
        const docTitle = docTitleMatch ? docTitleMatch[1].trim() : name.replace(/\.[^/.]+$/, '');
        let bodyContent = text;
        const bodyMatch = text.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        if (bodyMatch) {
          bodyContent = bodyMatch[1];
        }
        const cleanRawText = bodyContent.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        const newWordDoc: WordDocument = {
          meta: {
            id: 'word_' + Date.now(),
            title: docTitle,
            type: 'word',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            wordCount: cleanRawText.split(/\s+/).filter(Boolean).length
          },
          content: {
            settings: {
              size: 'Letter',
              orientation: 'portrait',
              margins: { top: 1, bottom: 1, left: 1, right: 1 }
            },
            html: bodyContent,
            rawText: cleanRawText
          }
        };
        await saveDocument(newWordDoc);
        activateLoadedDoc(newWordDoc);
      } catch (err) {
        console.error('Failed to parse HTML file', err);
      }
    } else if (fileName.endsWith('.rtf')) {
      // RTF carries alignment and character formatting. Converting it to DOCX
      // first keeps that; a plain text import showed the raw control words.
      let converted: Awaited<ReturnType<typeof convertRtfToWord>> | null = null;
      try {
        converted = await convertRtfToWord(file);
      } catch (err) {
        console.warn('RTF conversion engine unavailable, falling back to text import', err);
      }

      if (converted) {
        const newWordDoc: WordDocument = {
          meta: {
            id: 'word_' + Date.now(),
            title: converted.title || name.replace(/\.[^/.]+$/, ''),
            type: 'word',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            wordCount: converted.wordCount
          },
          content: {
            settings: converted.settings || {
              size: 'Letter',
              orientation: 'portrait',
              margins: { top: 1, bottom: 1, left: 1, right: 1 }
            },
            html: converted.html,
            rawText: converted.rawText
          }
        };
        await saveDocument(newWordDoc);
        activateLoadedDoc(newWordDoc);
      } else {
        const text = await file.text();
        const paragraphs = text.split(/\r?\n/).map(line => `<p>${line.trim() || '<br>'}</p>`).join('');
        const newWordDoc: WordDocument = {
          meta: {
            id: 'word_' + Date.now(),
            title: name.replace(/\.[^/.]+$/, ''),
            type: 'word',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            wordCount: text.trim().split(/\s+/).filter(Boolean).length
          },
          content: {
            settings: {
              size: 'Letter',
              orientation: 'portrait',
              margins: { top: 1, bottom: 1, left: 1, right: 1 }
            },
            html: paragraphs,
            rawText: text
          }
        };
        await saveDocument(newWordDoc);
        activateLoadedDoc(newWordDoc);
      }
    } else if (fileName.endsWith('.txt')) {
      try {
        const text = await file.text();
        const paragraphs = text.split(/\r?\n/).map(line => `<p>${line.trim() || '<br>'}</p>`).join('');
        const words = text.trim().split(/\s+/).filter(Boolean).length;
        const newWordDoc: WordDocument = {
          meta: {
            id: 'word_' + Date.now(),
            title: name.replace(/\.[^/.]+$/, ''),
            type: 'word',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            wordCount: words
          },
          content: {
            settings: {
              size: 'Letter',
              orientation: 'portrait',
              margins: { top: 1, bottom: 1, left: 1, right: 1 }
            },
            html: paragraphs,
            rawText: text
          }
        };
        await saveDocument(newWordDoc);
        activateLoadedDoc(newWordDoc);
      } catch (err) {
        console.error('Failed to parse text file', err);
      }
    } else if (fileName.endsWith('.json')) {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as WordDocument;
        if (parsed.meta && parsed.content) {
          parsed.meta.id = 'word_' + Date.now();
          await saveDocument(parsed);
          activateLoadedDoc(parsed);
        }
      } catch (err) {
        console.error('Failed to parse json file', err);
      }
    }
  };
  (window as any).loadFilePayload = loadFilePayload;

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

  // Load or create initial Word document + check file routes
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
            // A PDF only opens the conversion dialog, so a document still has to
            // be loaded behind it or the app never leaves the splash screen.
            if (!/\.pdf$/i.test(opened.name)) {
              setIsLoading(false);
              return;
            }
          }
        }

        // 2. Check URL search param (?file=... or ?doc=...)
        const urlParams = new URLSearchParams(window.location.search);
        const fileParam = urlParams.get('file');
        if (fileParam) {
          try {
            const res = await fetch(fileParam);
            const blob = await res.blob();
            const fileName = fileParam.split('/').pop() || 'Imported Document.docx';
            await loadFilePayload(fileName, blob);
            setIsLoading(false);
            return;
          } catch (e) {
            console.warn('Could not fetch fileParam URL', e);
          }
        }

        // 3. Fallback to active word doc or clean blank doc
        const docs = await getAllDocuments();
        const wordDocs = docs.filter((d) => d.meta.type === 'word') as WordDocument[];
        
        let wordDoc: WordDocument | undefined;

        // Respect last active doc if valid, otherwise most recently updated doc
        const lastActiveId = localStorage.getItem('word_last_active_doc_id');
        if (lastActiveId) {
          wordDoc = wordDocs.find((d) => d.meta.id === lastActiveId);
        }
        if (!wordDoc && wordDocs.length > 0) {
          // Sort by updatedAt descending
          const sorted = [...wordDocs].sort((a, b) => (b.meta.updatedAt || 0) - (a.meta.updatedAt || 0));
          wordDoc = sorted[0];
        }

        if (wordDoc) {
          try {
            localStorage.setItem('word_last_active_doc_id', wordDoc.meta.id);
          } catch {}
          setCurrentDoc(wordDoc);
        } else {
          const newDoc = createDefaultWordDocument('Document 1', 'blank');
          await saveDocument(newDoc);
          try {
            localStorage.setItem('word_last_active_doc_id', newDoc.meta.id);
          } catch {}
          setCurrentDoc(newDoc);
        }
      } catch (err) {
        console.error('Failed to initialize Word database', err);
        const fallbackDoc = createDefaultWordDocument('Document 1', 'blank');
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

    (window as any).__wordLoadFile = async (name: string, base64OrBlob: string | Blob) => {
      const blob = typeof base64OrBlob === 'string' ? base64ToBlob(base64OrBlob) : base64OrBlob;
      await loadFilePayload(name, blob);
    };

    return () => {
      if (unlisten) unlisten();
      delete (window as any).__wordLoadFile;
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
    const newDoc = createDefaultWordDocument(title || 'Untitled Document', templateType || 'blank');
    await saveDocument(newDoc);
    activateLoadedDoc(newDoc);
  };

  const handleOpenFileFromDisk = async () => {
    const file = await promptOpenFile('.docx,.doc,.pdf,.md,.markdown,.html,.htm,.txt,.rtf,.json');
    if (!file) return;
    await loadFilePayload(file.name, file);
  };

  const handleConvertPdf = async () => {
    const file = await promptOpenFile('.pdf');
    if (!file) return;
    await loadFilePayload(file.name, file);
  };

  const handleSelectDraft = (doc: WordDocument) => {
    activateLoadedDoc(doc);
  };

  const handleRestoreRevision = async (doc: WordDocument) => {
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
        <WordLogoIcon size={48} />
        <span>Starting Word...</span>
      </div>
    );
  }

  const handlePdfConverted = async (converted: ConvertedPdfDocument) => {
    const newWordDoc = buildWordDocFromConversion(converted, pendingPdfName);
    await saveDocument(newWordDoc);
    activateLoadedDoc(newWordDoc);
  };

  const pdfDialog = (
    <PdfConversionDialog
      isOpen={Boolean(pendingPdfFile)}
      initialFile={pendingPdfFile}
      onClose={() => {
        setPendingPdfFile(null);
        setPendingPdfName('');
      }}
      onSuccess={handlePdfConverted}
      theme={theme}
    />
  );

  if (view === 'home') {
    return (
      <>
        <HomePage
          currentDoc={currentDoc}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onResumeCurrentDoc={handleResumeCurrentDoc}
          onNewDocument={(templateType) => handleCreateNew('Untitled Document', templateType)}
          onOpenDocument={handleOpenFileFromDisk}
          onConvertPdf={handleConvertPdf}
          onSelectDraft={handleSelectDraft}
          onRestoreRevision={handleRestoreRevision}
        />
        {pdfDialog}
      </>
    );
  }

  return (
    <>
      <WordApp
        key={currentDoc.meta.id}
        initialDocument={currentDoc}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onBackToHome={() => setView('home')}
        onNewDocument={(templateType?: any) => handleCreateNew('Untitled Document', templateType)}
        onOpenDocument={handleOpenFileFromDisk}
      />
      {pdfDialog}
    </>
  );
};

export default App;
