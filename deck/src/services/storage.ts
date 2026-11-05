import { AnyOfficeDoc, WordDocument, PresentationDocument, PresentationTheme, Slide, DraftRevision } from '../types/document';

const DB_NAME = 'DeckStudioDB';
const DB_VERSION = 2;
const DOCS_STORE = 'documents';
const SETTINGS_STORE = 'settings';
const REVISIONS_STORE = 'revisions';
const DRAFTS_KEY_PREFIX = 'office_draft_rev_';

export async function saveDraftRevision(
  doc: AnyOfficeDoc, 
  summary?: string, 
  isAutosave: boolean = true
): Promise<DraftRevision> {
  const timestamp = Date.now();
  const revision: DraftRevision = {
    id: `${doc.meta.id}_${timestamp}_${Math.random().toString(36).substring(2, 7)}`,
    docId: doc.meta.id,
    title: doc.meta.title || 'Untitled',
    type: doc.meta.type,
    timestamp,
    slideCount: (doc as any).content?.slides?.length,
    wordCount: (doc as any).meta?.wordCount,
    summary: summary || (isAutosave ? `Autosaved draft (${(doc as any).content?.slides?.length || 0} slides)` : `Manual save`),
    docSnapshot: JSON.parse(JSON.stringify(doc)),
    isAutosave,
    exported: !!doc.meta.exportedAt
  };

  // 1. Persist revision in IndexedDB
  try {
    const db = await openDB();
    if (db.objectStoreNames.contains(REVISIONS_STORE)) {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(REVISIONS_STORE, 'readwrite');
        const store = tx.objectStore(REVISIONS_STORE);
        const req = store.put({ ...revision, meta: { id: revision.id } });
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
  } catch (err) {
    console.warn('Could not save revision to IndexedDB', err);
  }

  // 2. Persist in localStorage with quota safety
  try {
    const key = `${DRAFTS_KEY_PREFIX}${doc.meta.id}`;
    let list: DraftRevision[] = [];
    try {
      const stored = localStorage.getItem(key);
      if (stored) list = JSON.parse(stored);
    } catch {
      list = [];
    }
    list.unshift(revision);
    if (list.length > 30) list = list.slice(0, 30);
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch (quotaErr) {
      try {
        list = list.slice(0, 10);
        localStorage.setItem(key, JSON.stringify(list));
      } catch {
        console.warn('localStorage quota reached; revision preserved in IndexedDB');
      }
    }
  } catch (err) {
    console.warn('Failed to store draft revision in localStorage', err);
  }

  return revision;
}

export async function getDraftRevisions(docId: string): Promise<DraftRevision[]> {
  // 1. Try IndexedDB first
  try {
    const db = await openDB();
    if (db.objectStoreNames.contains(REVISIONS_STORE)) {
      const revs = await new Promise<DraftRevision[]>((resolve, reject) => {
        const tx = db.transaction(REVISIONS_STORE, 'readonly');
        const store = tx.objectStore(REVISIONS_STORE);
        if (store.indexNames && store.indexNames.contains('docId')) {
          const index = store.index('docId');
          const req = index.getAll(docId);
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        } else {
          const req = store.getAll();
          req.onsuccess = () => {
            const all = (req.result || []) as DraftRevision[];
            resolve(all.filter(r => r.docId === docId));
          };
          req.onerror = () => reject(req.error);
        }
      });
      if (revs && revs.length > 0) {
        revs.sort((a, b) => b.timestamp - a.timestamp);
        return revs;
      }
    }
  } catch (err) {
    console.warn('Could not read revisions from IndexedDB, falling back to localStorage', err);
  }

  // 2. Fallback to localStorage
  try {
    const key = `${DRAFTS_KEY_PREFIX}${docId}`;
    const stored = localStorage.getItem(key);
    if (stored) {
      const parsed = JSON.parse(stored) as DraftRevision[];
      parsed.sort((a, b) => b.timestamp - a.timestamp);
      return parsed;
    }
  } catch (err) {
    console.error('Failed to get draft revisions', err);
  }
  return [];
}

export async function deleteDraftRevision(docId: string, revisionId: string): Promise<void> {
  try {
    const db = await openDB();
    if (db.objectStoreNames.contains(REVISIONS_STORE)) {
      const tx = db.transaction(REVISIONS_STORE, 'readwrite');
      tx.objectStore(REVISIONS_STORE).delete(revisionId);
    }
  } catch {}

  try {
    const key = `${DRAFTS_KEY_PREFIX}${docId}`;
    const stored = localStorage.getItem(key);
    if (stored) {
      const parsed = JSON.parse(stored) as DraftRevision[];
      const filtered = parsed.filter(r => r.id !== revisionId);
      localStorage.setItem(key, JSON.stringify(filtered));
    }
  } catch (err) {
    console.error('Failed to delete draft revision', err);
  }
}

export async function deleteDraftRevisions(docId: string, revisionIds: string[]): Promise<void> {
  try {
    const db = await openDB();
    if (db.objectStoreNames.contains(REVISIONS_STORE)) {
      const tx = db.transaction(REVISIONS_STORE, 'readwrite');
      const store = tx.objectStore(REVISIONS_STORE);
      for (const id of revisionIds) {
        store.delete(id);
      }
    }
  } catch {}

  try {
    const key = `${DRAFTS_KEY_PREFIX}${docId}`;
    const stored = localStorage.getItem(key);
    if (stored) {
      const parsed = JSON.parse(stored) as DraftRevision[];
      const idSet = new Set(revisionIds);
      const filtered = parsed.filter(r => !idSet.has(r.id));
      localStorage.setItem(key, JSON.stringify(filtered));
    }
  } catch (err) {
    console.error('Failed to delete draft revisions', err);
  }
}

export async function clearDraftRevisions(docId: string): Promise<void> {
  try {
    const db = await openDB();
    if (db.objectStoreNames.contains(REVISIONS_STORE)) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(REVISIONS_STORE, 'readwrite');
        const store = tx.objectStore(REVISIONS_STORE);
        if (store.indexNames && store.indexNames.contains('docId')) {
          const index = store.index('docId');
          const req = index.getAllKeys(docId);
          req.onsuccess = () => {
            const keys = req.result || [];
            for (const k of keys) store.delete(k);
            resolve();
          };
          req.onerror = () => resolve();
        } else if (store.getAll) {
          const req = store.getAll();
          req.onsuccess = () => {
            const items = (req.result || []) as any[];
            for (const item of items) {
              if (item.docId === docId) {
                store.delete(item.id || item.meta?.id);
              }
            }
            resolve();
          };
          req.onerror = () => resolve();
        } else {
          resolve();
        }
      });
    }
  } catch {}

  try {
    const key = `${DRAFTS_KEY_PREFIX}${docId}`;
    localStorage.removeItem(key);
  } catch (err) {
    console.error('Failed to clear draft revisions', err);
  }
}

export async function getAllDrafts(): Promise<AnyOfficeDoc[]> {
  const docs = await getAllDocuments();
  return docs.map(d => ({
    ...d,
    meta: {
      ...d.meta,
      isDraft: !d.meta.exportedAt || (d.meta.updatedAt > (d.meta.exportedAt || 0)),
      draftStatus: (!d.meta.exportedAt || (d.meta.updatedAt > (d.meta.exportedAt || 0))) ? 'draft' : 'exported'
    }
  }));
}

export async function markDraftExported(docId: string): Promise<void> {
  const doc = await getDocument(docId);
  if (doc) {
    doc.meta.exportedAt = Date.now();
    doc.meta.draftStatus = 'exported';
    doc.meta.isDraft = false;
    await saveDocument(doc);
  }
}

export async function updateDocumentTitle(id: string, title: string): Promise<void> {
  const doc = await getDocument(id);
  if (doc) {
    doc.meta.title = title.trim() || 'Untitled Presentation';
    doc.meta.updatedAt = Date.now();
    await saveDocument(doc);
  }
}

export const DEFAULT_PPT_THEMES: PresentationTheme[] = [
  {
    id: 'office',
    name: 'Office Theme',
    fontHeading: 'Aptos Display, Calibri, sans-serif',
    fontBody: 'Aptos, Calibri, sans-serif',
    colorPrimary: '#4472c4',
    colorSecondary: '#ed7d31',
    colorAccent: '#a5a5a5',
    colorBackground: '#ffffff',
    colorSurface: '#f2f2f2',
    colorText: '#242424'
  },
  {
    id: 'executive',
    name: 'Modern Executive',
    fontHeading: 'Aptos Display, Segoe UI, sans-serif',
    fontBody: 'Aptos, Segoe UI, sans-serif',
    colorPrimary: '#0f6cbd',
    colorSecondary: '#115ea3',
    colorAccent: '#d83b01',
    colorBackground: '#ffffff',
    colorSurface: '#f3f2f1',
    colorText: '#242424'
  },
  {
    id: 'graphite',
    name: 'Graphite Dark',
    fontHeading: 'Aptos Display, system-ui, sans-serif',
    fontBody: 'Aptos, system-ui, sans-serif',
    colorPrimary: '#60a5fa',
    colorSecondary: '#93c5fd',
    colorAccent: '#f59e0b',
    colorBackground: '#18181b',
    colorSurface: '#27272a',
    colorText: '#f4f4f5'
  },
  {
    id: 'emerald',
    name: 'Emerald Tech',
    fontHeading: 'Aptos Display, Inter, sans-serif',
    fontBody: 'Aptos, Inter, sans-serif',
    colorPrimary: '#059669',
    colorSecondary: '#10b981',
    colorAccent: '#f59e0b',
    colorBackground: '#ffffff',
    colorSurface: '#f0fdf4',
    colorText: '#1f2937'
  },
  {
    id: 'sunset',
    name: 'Sunset Creative',
    fontHeading: 'Georgia, serif',
    fontBody: 'Aptos, Segoe UI, sans-serif',
    colorPrimary: '#e11d48',
    colorSecondary: '#fb7185',
    colorAccent: '#ea580c',
    colorBackground: '#fffbf5',
    colorSurface: '#fff1f2',
    colorText: '#27272a'
  },
  {
    id: 'cobalt',
    name: 'Circuit Cobalt',
    fontHeading: 'Segoe UI, Aptos, sans-serif',
    fontBody: 'Segoe UI, Aptos, sans-serif',
    colorPrimary: '#2563eb',
    colorSecondary: '#3b82f6',
    colorAccent: '#06b6d4',
    colorBackground: '#0b1120',
    colorSurface: '#1e293b',
    colorText: '#f8fafc'
  },
  {
    id: 'facet',
    name: 'Facet Mint',
    fontHeading: 'Aptos Display, sans-serif',
    fontBody: 'Aptos, sans-serif',
    colorPrimary: '#0d9488',
    colorSecondary: '#14b8a6',
    colorAccent: '#0284c7',
    colorBackground: '#f8fafc',
    colorSurface: '#ccfbf1',
    colorText: '#0f172a'
  },
  {
    id: 'violet',
    name: 'Ion Violet',
    fontHeading: 'Aptos Display, sans-serif',
    fontBody: 'Aptos, sans-serif',
    colorPrimary: '#7c3aed',
    colorSecondary: '#8b5cf6',
    colorAccent: '#ec4899',
    colorBackground: '#ffffff',
    colorSurface: '#faf5ff',
    colorText: '#1e1b4b'
  },
  {
    id: 'amber',
    name: 'Retrospect Amber',
    fontHeading: 'Georgia, Times New Roman, serif',
    fontBody: 'Calibri, sans-serif',
    colorPrimary: '#d97706',
    colorSecondary: '#f59e0b',
    colorAccent: '#b45309',
    colorBackground: '#fffdf5',
    colorSurface: '#fef3c7',
    colorText: '#451a03'
  },
  {
    id: 'celestial',
    name: 'Celestial Blue',
    fontHeading: 'Aptos Display, Segoe UI, sans-serif',
    fontBody: 'Aptos, Segoe UI, sans-serif',
    colorPrimary: '#0284c7',
    colorSecondary: '#38bdf8',
    colorAccent: '#6366f1',
    colorBackground: '#f0f9ff',
    colorSurface: '#e0f2fe',
    colorText: '#082f49'
  },
  {
    id: 'slate',
    name: 'Nordic Slate',
    fontHeading: 'Inter, system-ui, sans-serif',
    fontBody: 'Inter, system-ui, sans-serif',
    colorPrimary: '#334155',
    colorSecondary: '#475569',
    colorAccent: '#0ea5e9',
    colorBackground: '#ffffff',
    colorSurface: '#f1f5f9',
    colorText: '#0f172a'
  },
  {
    id: 'crimson',
    name: 'Crimson Bold',
    fontHeading: 'Aptos Display, sans-serif',
    fontBody: 'Aptos, sans-serif',
    colorPrimary: '#991b1b',
    colorSecondary: '#dc2626',
    colorAccent: '#f97316',
    colorBackground: '#ffffff',
    colorSurface: '#fee2e2',
    colorText: '#450a0a'
  },
  {
    id: 'luxury',
    name: 'Midnight Luxury',
    fontHeading: 'Georgia, serif',
    fontBody: 'Aptos, Segoe UI, sans-serif',
    colorPrimary: '#eab308',
    colorSecondary: '#facc15',
    colorAccent: '#ca8a04',
    colorBackground: '#09090b',
    colorSurface: '#18181b',
    colorText: '#fef08a'
  }
];

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(DOCS_STORE)) {
        const store = db.createObjectStore(DOCS_STORE, { keyPath: 'meta.id' });
        store.createIndex('updatedAt', 'meta.updatedAt', { unique: false });
        store.createIndex('type', 'meta.type', { unique: false });
      }
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE);
      }
      if (!db.objectStoreNames.contains(REVISIONS_STORE)) {
        const revStore = db.createObjectStore(REVISIONS_STORE, { keyPath: 'id' });
        revStore.createIndex('docId', 'docId', { unique: false });
        revStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllDocuments(): Promise<AnyOfficeDoc[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DOCS_STORE, 'readonly');
      const store = tx.objectStore(DOCS_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const docs = req.result as AnyOfficeDoc[];
        docs.sort((a, b) => b.meta.updatedAt - a.meta.updatedAt);
        resolve(docs);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('Failed to get documents from IndexedDB', err);
    return [];
  }
}

export async function getDocument(id: string): Promise<AnyOfficeDoc | null> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DOCS_STORE, 'readonly');
      const store = tx.objectStore(DOCS_STORE);
      const req = store.get(id);
      req.onsuccess = () => resolve((req.result as AnyOfficeDoc) || null);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('Failed to get document', id, err);
    return null;
  }
}

export async function saveDocument(doc: AnyOfficeDoc): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DOCS_STORE, 'readwrite');
      const store = tx.objectStore(DOCS_STORE);
      doc.meta.updatedAt = Date.now();
      const req = store.put(doc);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('Failed to save document', err);
    throw err;
  }
}

export async function deleteDocument(id: string): Promise<void> {
  try {
    await clearDraftRevisions(id);
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DOCS_STORE, 'readwrite');
      const store = tx.objectStore(DOCS_STORE);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('Failed to delete document', id, err);
    throw err;
  }
}

export async function duplicateDocument(id: string): Promise<AnyOfficeDoc | null> {
  const original = await getDocument(id);
  if (!original) return null;
  const clone = JSON.parse(JSON.stringify(original)) as AnyOfficeDoc;
  clone.meta.id = 'doc_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
  clone.meta.title = original.meta.title + ' (Copy)';
  clone.meta.createdAt = Date.now();
  clone.meta.updatedAt = Date.now();
  await saveDocument(clone);
  return clone;
}

// Initial Templates
export function createDefaultWordDocument(title: string = 'Untitled Document', templateType: 'blank' | 'report' | 'resume' | 'notes' = 'blank'): WordDocument {
  const now = Date.now();
  let html = '<p><br></p>';
  let wordCount = 0;

  if (templateType === 'report' || title.includes('Report')) {
    html = `
      <h1>Quarterly Business Strategy & Roadmap</h1>
      <p style="color: #605e5c; font-size: 1.1em; margin-bottom: 24px;">Prepared for Office Studio Executive Committee • Aptos Typography Standard</p>
      
      <h2>1. Executive Summary</h2>
      <p>This document outlines strategic initiatives, technical deliverables, and milestones for the upcoming fiscal quarter. Our primary focus is delivering high-performance, local-first document and presentation tools that meet the highest standards of professional document authoring.</p>
      <p>Through robust OpenXML roundtrip fidelity, real-time pagination, and cross-platform keyboard shortcuts, the suite provides an experience comparable to industry-leading desktop office applications.</p>
      
      <h2>2. Strategic Deliverables & Performance Targets</h2>
      <ul>
        <li><strong>Real-time Document Pagination:</strong> Dynamic layout computation matching exact US Letter and A4 print dimensions.</li>
        <li><strong>High-fidelity Presentation Engine:</strong> Full drag-and-drop object orchestration, alignment guides, and PPTX roundtripping.</li>
        <li><strong>Offline-First Persistence:</strong> Zero data-loss guarantees with local IndexedDB write-ahead debouncing.</li>
        <li><strong>Multi-Page Navigation:</strong> Seamless page breaks, repeating running headers and footers with dynamic page numbering.</li>
      </ul>

      <div class="office-page-break" style="page-break-after: always; display: none;"></div>

      <h2>3. Resource Allocation Matrix</h2>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <thead>
          <tr style="background-color: #f3f2f1;">
            <th style="border: 1px solid #d1d5db; padding: 8px 12px; text-align: left;">Track</th>
            <th style="border: 1px solid #d1d5db; padding: 8px 12px; text-align: left;">Lead</th>
            <th style="border: 1px solid #d1d5db; padding: 8px 12px; text-align: left;">Priority</th>
            <th style="border: 1px solid #d1d5db; padding: 8px 12px; text-align: left;">Target Date</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px;">Word Core & Pagination</td>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px;">Engineering Team</td>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px;"><span style="color: #0f6cbd; font-weight: 600;">P0</span></td>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px;">End of Q1</td>
          </tr>
          <tr>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px;">PowerPoint Canvas</td>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px;">Interactive Studio</td>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px;"><span style="color: #0f6cbd; font-weight: 600;">P0</span></td>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px;">End of Q1</td>
          </tr>
          <tr>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px;">Export & Roundtrip</td>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px;">Document Architecture</td>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px;"><span style="color: #0f6cbd; font-weight: 600;">P1</span></td>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px;">Mid Q2</td>
          </tr>
        </tbody>
      </table>

      <h2>4. Risk Analysis & Contingency Planning</h2>
      <p>Key operational dependencies include IndexedDB storage quotas on mobile browsers and font metric parity across different operating systems. Automated integration test suites run regularly to ensure cross-platform compatibility.</p>

      <h2>5. Governance & Executive Sign-off</h2>
      <table style="width: 100%; border-collapse: collapse; margin-top: 12px;">
        <tbody>
          <tr>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px; width: 50%;"><strong>Approved By:</strong> Product Steering Board</td>
            <td style="border: 1px solid #d1d5db; padding: 8px 12px; width: 50%;"><strong>Date:</strong> October 2026</td>
          </tr>
        </tbody>
      </table>
    `;
    wordCount = 280;
  } else if (templateType === 'resume' || title.includes('Resume')) {
    html = `
      <h1 style="color: #1e3a8a; margin-bottom: 4px;">Tonnie Thomsen</h1>
      <p style="color: #4b5563; font-size: 1.1em; margin-bottom: 20px;">Senior Software Architect & Design Technologist • contact@tonnie.io • +1 (555) 019-2834</p>
      
      <h2>Professional Objective</h2>
      <p>Passionate software engineer with over 10 years of experience building productivity applications, desktop suites, and high-performance interactive canvases.</p>
      
      <h2>Core Experience</h2>
      <p><strong>Lead Application Engineer</strong> — Office Studio Inc. (2022 – Present)</p>
      <ul>
        <li>Architected local-first OpenXML import and export systems supporting DOCX and PPTX specifications.</li>
        <li>Implemented interactive 60fps presentation canvas with 8-handle transformation and drag constraints.</li>
      </ul>
      
      <h2>Education & Honors</h2>
      <p>B.S. in Computer Science — Stanford University (First Class Honors)</p>
    `;
    wordCount = 95;
  } else if (templateType === 'notes' || title.includes('Notes') || title.includes('Meeting')) {
    html = `
      <h1>Team Meeting Agenda & Minutes</h1>
      <p style="color: #605e5c; margin-bottom: 20px;">Date: October 14, 2026 • Attendees: Product, Design, Engineering Leads</p>
      
      <h2>1. Agenda Items</h2>
      <ol>
        <li>Review reference screenshots from Microsoft Word & PowerPoint.</li>
        <li>Finalize ribbon command groupings and Aptos typography hierarchy.</li>
        <li>Review file compatibility with OpenXML test suites.</li>
      </ol>
      
      <h2>2. Action Items & Decisions</h2>
      <ul>
        <li><strong>Decision:</strong> Use native 16:9 canvas coordinates with real CSS slide transitions.</li>
        <li><strong>Action:</strong> Engineering to finalize automated DOCX / PPTX roundtrip test matrix.</li>
      </ul>
    `;
    wordCount = 70;
  }

  return {
    meta: {
      id: 'word_' + now + '_' + Math.random().toString(36).substr(2, 6),
      title,
      type: 'word',
      createdAt: now,
      updatedAt: now,
      pageSize: 'Letter',
      wordCount
    },
    content: {
      settings: {
        size: 'Letter',
        orientation: 'portrait',
        margins: { top: 1, bottom: 1, left: 1, right: 1 }
      },
      header: {
        enabled: true,
        text: 'Quarterly Business Strategy',
        align: 'left',
        showPageNumber: true
      },
      footer: {
        enabled: true,
        text: 'CONFIDENTIAL — Office Studio Corporation',
        align: 'split',
        showPageNumber: true
      },
      html
    }
  };
}

export function createDefaultPresentation(
  title: string = 'Presentation 1', 
  templateType: 'blank' | 'executive' | 'tech' | 'academic' | 'portfolio' = 'blank'
): PresentationDocument {
  const now = Date.now();
  const theme = DEFAULT_PPT_THEMES[0];

  // If blank template is requested (or default for new), return clean blank sample template
  if (templateType === 'blank' || !templateType) {
    const blankSlides: Slide[] = [
      {
        id: 'slide_1',
        layout: 'title' as const,
        background: {
          type: 'color' as const,
          value: '#ffffff'
        },
        notes: '',
        transition: 'none' as const,
        objects: [
          {
            id: 's1_title',
            type: 'textbox' as const,
            x: 100,
            y: 180,
            width: 760,
            height: 90,
            rotation: 0,
            zIndex: 1,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
            text: 'Click to add title',
            fontSize: 44,
            fontFamily: theme.fontHeading || 'Aptos Display, Calibri, sans-serif',
            fontColor: theme.colorText || '#242424',
            fontWeight: '700',
            textAlign: 'center' as const
          },
          {
            id: 's1_sub',
            type: 'textbox' as const,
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
            text: 'Click to add subtitle',
            fontSize: 22,
            fontFamily: theme.fontBody || 'Aptos, Calibri, sans-serif',
            fontColor: '#605e5c',
            fontWeight: '400',
            textAlign: 'center' as const
          }
        ]
      }
    ];

    return {
      meta: {
        id: 'ppt_' + now + '_' + Math.random().toString(36).substr(2, 6),
        title: title && title !== 'Next-Gen AI Office Platform' ? title : 'Presentation 1',
        type: 'powerpoint',
        createdAt: now,
        updatedAt: now,
        slideCount: 1,
        isDraft: true,
        draftStatus: 'draft',
        lastAutosavedAt: now
      },
      content: {
        aspectRatio: '16:9',
        theme,
        slides: blankSlides
      }
    };
  }

  const slides: Slide[] = [
    // Slide 1: Hero Cover
    {
      id: 'slide_1',
      layout: 'title' as const,
      background: {
        type: 'gradient' as const,
        value: 'linear-gradient(135deg, #090d16 0%, #0f172a 45%, #1e1b4b 100%)'
      },
      notes: 'Welcome to the Next-Gen AI Office Platform executive briefing. Demonstrating autonomous presentation engineering with 100% OpenXML fidelity.',
      transition: 'fade' as const,
      objects: [
        {
          id: 's1_badge',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 340,
          y: 55,
          width: 280,
          height: 32,
          rotation: 0,
          zIndex: 1,
          fill: 'rgba(59, 130, 246, 0.18)',
          stroke: '#3b82f6',
          strokeWidth: 1.5,
          opacity: 1,
          text: '★ ENTERPRISE AI PLATFORM 2026',
          fontSize: 12,
          fontColor: '#60a5fa',
          fontWeight: '700',
          textAlign: 'center' as const
        },
        {
          id: 's1_title',
          type: 'textbox' as const,
          x: 60,
          y: 105,
          width: 840,
          height: 95,
          rotation: 0,
          zIndex: 2,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Next-Gen AI Office Platform',
          fontSize: 52,
          fontFamily: 'Aptos Display, Segoe UI, sans-serif',
          fontColor: '#ffffff',
          fontWeight: '800',
          textAlign: 'center' as const
        },
        {
          id: 's1_sub',
          type: 'textbox' as const,
          x: 80,
          y: 205,
          width: 800,
          height: 50,
          rotation: 0,
          zIndex: 3,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Autonomous Presentation Engineering • Real-Time OpenXML Architecture',
          fontSize: 20,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#94a3b8',
          fontWeight: '400',
          textAlign: 'center' as const
        },
        {
          id: 's1_card1',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 80,
          y: 285,
          width: 240,
          height: 180,
          rotation: 0,
          zIndex: 4,
          fill: 'rgba(30, 41, 59, 0.75)',
          stroke: '#1e3a8a',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)'
        },
        {
          id: 's1_icon1',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          iconId: 'analytics-trending-up',
          iconColor: '#38bdf8',
          x: 100,
          y: 305,
          width: 40,
          height: 40,
          rotation: 0,
          zIndex: 5,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1
        },
        {
          id: 's1_text1',
          type: 'textbox' as const,
          x: 100,
          y: 355,
          width: 200,
          height: 95,
          rotation: 0,
          zIndex: 6,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Ultra-Low Latency\n\nSub-15ms canvas dragging & 60 FPS transform pipeline.',
          fontSize: 13,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#f1f5f9',
          fontWeight: '500',
          textAlign: 'left' as const
        },
        {
          id: 's1_card2',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 360,
          y: 285,
          width: 240,
          height: 180,
          rotation: 0,
          zIndex: 4,
          fill: 'rgba(30, 41, 59, 0.75)',
          stroke: '#065f46',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)'
        },
        {
          id: 's1_icon2',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          iconId: 'analytics-target',
          iconColor: '#34d399',
          x: 380,
          y: 305,
          width: 40,
          height: 40,
          rotation: 0,
          zIndex: 5,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1
        },
        {
          id: 's1_text2',
          type: 'textbox' as const,
          x: 380,
          y: 355,
          width: 200,
          height: 95,
          rotation: 0,
          zIndex: 6,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: '100% Roundtrip\n\nPure OpenXML PPTX & vector PDF export fidelity.',
          fontSize: 13,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#f1f5f9',
          fontWeight: '500',
          textAlign: 'left' as const
        },
        {
          id: 's1_card3',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 640,
          y: 285,
          width: 240,
          height: 180,
          rotation: 0,
          zIndex: 4,
          fill: 'rgba(30, 41, 59, 0.75)',
          stroke: '#701a75',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)'
        },
        {
          id: 's1_icon3',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          iconId: 'analytics-pie-chart',
          iconColor: '#f472b6',
          x: 660,
          y: 305,
          width: 40,
          height: 40,
          rotation: 0,
          zIndex: 5,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1
        },
        {
          id: 's1_text3',
          type: 'textbox' as const,
          x: 660,
          y: 355,
          width: 200,
          height: 95,
          rotation: 0,
          zIndex: 6,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Local Persistence\n\nZero cloud lock-in with write-ahead debounced IndexedDB.',
          fontSize: 13,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#f1f5f9',
          fontWeight: '500',
          textAlign: 'left' as const
        }
      ]
    },

    // Slide 2: Architectural Pillars
    {
      id: 'slide_2',
      layout: 'two-content' as const,
      background: { type: 'color' as const, value: '#0b0f19' },
      notes: 'Slide 2 breaks down the three foundational layers: the vector canvas engine, the OpenXML roundtrip pipeline, and the offline inking and AI authoring layer.',
      transition: 'slide-left' as const,
      objects: [
        {
          id: 's2_title',
          type: 'textbox' as const,
          x: 60,
          y: 30,
          width: 840,
          height: 44,
          rotation: 0,
          zIndex: 1,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Core Architectural Pillars',
          fontSize: 32,
          fontFamily: 'Aptos Display, Segoe UI, sans-serif',
          fontColor: '#f8fafc',
          fontWeight: '700',
          textAlign: 'left' as const
        },
        {
          id: 's2_sub',
          type: 'textbox' as const,
          x: 60,
          y: 75,
          width: 840,
          height: 28,
          rotation: 0,
          zIndex: 2,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Engineered from the ground up for high fidelity, multi-threaded responsiveness, and zero data loss.',
          fontSize: 14,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#94a3b8',
          fontWeight: '400',
          textAlign: 'left' as const
        },
        {
          id: 's2_p1',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 60,
          y: 115,
          width: 260,
          height: 385,
          rotation: 0,
          zIndex: 3,
          fill: '#111a2e',
          stroke: '#1d4ed8',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 10px 30px rgba(0,0,0,0.4)'
        },
        {
          id: 's2_p1_icon',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          iconId: 'analytics-trending-up',
          iconColor: '#60a5fa',
          x: 85,
          y: 135,
          width: 38,
          height: 38,
          rotation: 0,
          zIndex: 4,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1
        },
        {
          id: 's2_p1_t',
          type: 'textbox' as const,
          x: 85,
          y: 185,
          width: 210,
          height: 30,
          rotation: 0,
          zIndex: 5,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: '01. Canvas Engine',
          fontSize: 18,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#ffffff',
          fontWeight: '700',
          textAlign: 'left' as const
        },
        {
          id: 's2_p1_desc',
          type: 'textbox' as const,
          x: 85,
          y: 225,
          width: 210,
          height: 250,
          rotation: 0,
          zIndex: 6,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: '• 60 FPS transform pipeline\n• SVG paths & bezier vectors\n• Multi-object group rotation\n• Dynamic alignment snap guides\n• Sub-pixel typography rendering\n• Responsive canvas zoom\n• Zero jitter interactions',
          fontSize: 13,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#94a3b8',
          fontWeight: '400',
          textAlign: 'left' as const
        },
        {
          id: 's2_p2',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 350,
          y: 115,
          width: 260,
          height: 385,
          rotation: 0,
          zIndex: 3,
          fill: '#0d201a',
          stroke: '#059669',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 10px 30px rgba(0,0,0,0.4)'
        },
        {
          id: 's2_p2_icon',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          iconId: 'analytics-target',
          iconColor: '#34d399',
          x: 375,
          y: 135,
          width: 38,
          height: 38,
          rotation: 0,
          zIndex: 4,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1
        },
        {
          id: 's2_p2_t',
          type: 'textbox' as const,
          x: 375,
          y: 185,
          width: 210,
          height: 30,
          rotation: 0,
          zIndex: 5,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: '02. OpenXML Fidelity',
          fontSize: 18,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#ffffff',
          fontWeight: '700',
          textAlign: 'left' as const
        },
        {
          id: 's2_p2_desc',
          type: 'textbox' as const,
          x: 375,
          y: 225,
          width: 210,
          height: 250,
          rotation: 0,
          zIndex: 6,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: '• Native ECMA-376 packages\n• Full PowerPoint 365 compatibility\n• Preserves slides & notes XML\n• Vector PDF direct export\n• Lossless asset extraction\n• Strict Schema Validation\n• Keynote roundtrip verified',
          fontSize: 13,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#94a3b8',
          fontWeight: '400',
          textAlign: 'left' as const
        },
        {
          id: 's2_p3',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 640,
          y: 115,
          width: 260,
          height: 385,
          rotation: 0,
          zIndex: 3,
          fill: '#1e1329',
          stroke: '#7e22ce',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 10px 30px rgba(0,0,0,0.4)'
        },
        {
          id: 's2_p3_icon',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          iconId: 'analytics-bar-chart',
          iconColor: '#c084fc',
          x: 665,
          y: 135,
          width: 38,
          height: 38,
          rotation: 0,
          zIndex: 4,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1
        },
        {
          id: 's2_p3_t',
          type: 'textbox' as const,
          x: 665,
          y: 185,
          width: 210,
          height: 30,
          rotation: 0,
          zIndex: 5,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: '03. Inking & Local AI',
          fontSize: 18,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#ffffff',
          fontWeight: '700',
          textAlign: 'left' as const
        },
        {
          id: 's2_p3_desc',
          type: 'textbox' as const,
          x: 665,
          y: 225,
          width: 210,
          height: 250,
          rotation: 0,
          zIndex: 6,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: '• Smooth pressure ink strokes\n• Highlighter & eraser layer\n• IndexedDB debounced auto-save\n• Fullscreen presentation mode\n• Cross-platform keyboard parity\n• Offline-first design\n• Hardware accelerated',
          fontSize: 13,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#94a3b8',
          fontWeight: '400',
          textAlign: 'left' as const
        }
      ]
    },

    // Slide 3: Performance & Benchmarks
    {
      id: 'slide_3',
      layout: 'comparison' as const,
      background: { type: 'color' as const, value: '#090d16' },
      notes: 'Slide 3 highlights benchmark results: sub-15ms canvas latency, 100% roundtrip fidelity, zero data loss, and a 10x improvement in authoring speed.',
      transition: 'fade' as const,
      objects: [
        {
          id: 's3_title',
          type: 'textbox' as const,
          x: 60,
          y: 30,
          width: 840,
          height: 44,
          rotation: 0,
          zIndex: 1,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Performance & Benchmark Results',
          fontSize: 32,
          fontFamily: 'Aptos Display, Segoe UI, sans-serif',
          fontColor: '#f8fafc',
          fontWeight: '700',
          textAlign: 'left' as const
        },
        {
          id: 's3_sub',
          type: 'textbox' as const,
          x: 60,
          y: 75,
          width: 840,
          height: 28,
          rotation: 0,
          zIndex: 2,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Validated across 10,000+ presentations and cross-checked against native desktop suites.',
          fontSize: 14,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#94a3b8',
          fontWeight: '400',
          textAlign: 'left' as const
        },
        {
          id: 's3_m1_card',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 60,
          y: 125,
          width: 400,
          height: 165,
          rotation: 0,
          zIndex: 3,
          fill: '#111c30',
          stroke: '#1e3a8a',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 8px 24px rgba(0,0,0,0.3)'
        },
        {
          id: 's3_m1_stat',
          type: 'textbox' as const,
          x: 85,
          y: 140,
          width: 350,
          height: 55,
          rotation: 0,
          zIndex: 4,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: '< 15ms',
          fontSize: 46,
          fontFamily: 'Aptos Display, Segoe UI, sans-serif',
          fontColor: '#38bdf8',
          fontWeight: '800',
          textAlign: 'left' as const
        },
        {
          id: 's3_m1_label',
          type: 'textbox' as const,
          x: 85,
          y: 200,
          width: 350,
          height: 75,
          rotation: 0,
          zIndex: 5,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Average Canvas Render Latency\nSmooth 60 FPS interactions across 100+ objects simultaneously.',
          fontSize: 13,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#94a3b8',
          fontWeight: '400',
          textAlign: 'left' as const
        },
        {
          id: 's3_m2_card',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 500,
          y: 125,
          width: 400,
          height: 165,
          rotation: 0,
          zIndex: 3,
          fill: '#0f231d',
          stroke: '#065f46',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 8px 24px rgba(0,0,0,0.3)'
        },
        {
          id: 's3_m2_stat',
          type: 'textbox' as const,
          x: 525,
          y: 140,
          width: 350,
          height: 55,
          rotation: 0,
          zIndex: 4,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: '100%',
          fontSize: 46,
          fontFamily: 'Aptos Display, Segoe UI, sans-serif',
          fontColor: '#34d399',
          fontWeight: '800',
          textAlign: 'left' as const
        },
        {
          id: 's3_m2_label',
          type: 'textbox' as const,
          x: 525,
          y: 200,
          width: 350,
          height: 75,
          rotation: 0,
          zIndex: 5,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'OpenXML PPTX Roundtrip Fidelity\nZero distortion across shapes, texts, notes, and layouts.',
          fontSize: 13,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#94a3b8',
          fontWeight: '400',
          textAlign: 'left' as const
        },
        {
          id: 's3_m3_card',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 60,
          y: 310,
          width: 400,
          height: 165,
          rotation: 0,
          zIndex: 3,
          fill: '#241712',
          stroke: '#9a3412',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 8px 24px rgba(0,0,0,0.3)'
        },
        {
          id: 's3_m3_stat',
          type: 'textbox' as const,
          x: 85,
          y: 325,
          width: 350,
          height: 55,
          rotation: 0,
          zIndex: 4,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: '0.00%',
          fontSize: 46,
          fontFamily: 'Aptos Display, Segoe UI, sans-serif',
          fontColor: '#fb923c',
          fontWeight: '800',
          textAlign: 'left' as const
        },
        {
          id: 's3_m3_label',
          type: 'textbox' as const,
          x: 85,
          y: 385,
          width: 350,
          height: 75,
          rotation: 0,
          zIndex: 5,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Data Loss Incident Rate\nWrite-ahead debouncing with multi-snapshot history tracking.',
          fontSize: 13,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#94a3b8',
          fontWeight: '400',
          textAlign: 'left' as const
        },
        {
          id: 's3_m4_card',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 500,
          y: 310,
          width: 400,
          height: 165,
          rotation: 0,
          zIndex: 3,
          fill: '#1e1428',
          stroke: '#6b21a8',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 8px 24px rgba(0,0,0,0.3)'
        },
        {
          id: 's3_m4_stat',
          type: 'textbox' as const,
          x: 525,
          y: 325,
          width: 350,
          height: 55,
          rotation: 0,
          zIndex: 4,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: '10x',
          fontSize: 46,
          fontFamily: 'Aptos Display, Segoe UI, sans-serif',
          fontColor: '#c084fc',
          fontWeight: '800',
          textAlign: 'left' as const
        },
        {
          id: 's3_m4_label',
          type: 'textbox' as const,
          x: 525,
          y: 385,
          width: 350,
          height: 75,
          rotation: 0,
          zIndex: 5,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Authoring Velocity & Efficiency\nFluent 2 contextual tools with instantaneous slide switching.',
          fontSize: 13,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#94a3b8',
          fontWeight: '400',
          textAlign: 'left' as const
        }
      ]
    },

    // Slide 4: Roadmap
    {
      id: 'slide_4',
      layout: 'title-content' as const,
      background: {
        type: 'gradient' as const,
        value: 'linear-gradient(135deg, #090d16 0%, #161e2e 100%)'
      },
      notes: 'Finally, Slide 4 outlines our 2026 roadmap moving from core suite foundation to autonomous AI authoring and global enterprise scale.',
      transition: 'slide-left' as const,
      objects: [
        {
          id: 's4_title',
          type: 'textbox' as const,
          x: 60,
          y: 30,
          width: 840,
          height: 44,
          rotation: 0,
          zIndex: 1,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Product Vision & Roadmap 2026',
          fontSize: 32,
          fontFamily: 'Aptos Display, Segoe UI, sans-serif',
          fontColor: '#f8fafc',
          fontWeight: '700',
          textAlign: 'left' as const
        },
        {
          id: 's4_sub',
          type: 'textbox' as const,
          x: 60,
          y: 75,
          width: 840,
          height: 28,
          rotation: 0,
          zIndex: 2,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Accelerating autonomous document generation from executive pitch to enterprise deployment.',
          fontSize: 14,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#94a3b8',
          fontWeight: '400',
          textAlign: 'left' as const
        },
        {
          id: 's4_card1',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 60,
          y: 120,
          width: 195,
          height: 380,
          rotation: 0,
          zIndex: 3,
          fill: '#131d31',
          stroke: '#2563eb',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)'
        },
        {
          id: 's4_t1',
          type: 'textbox' as const,
          x: 75,
          y: 140,
          width: 165,
          height: 340,
          rotation: 0,
          zIndex: 4,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Q1: Core Suite\n\n• Fluent 2 Ribbon\n• OpenXML Parser\n• Vector Inking\n• Multi-page Word\n• Real-Time Ruler\n• Autosave Engine',
          fontSize: 14,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#93c5fd',
          fontWeight: '500',
          textAlign: 'left' as const
        },
        {
          id: 's4_card2',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 275,
          y: 120,
          width: 195,
          height: 380,
          rotation: 0,
          zIndex: 3,
          fill: '#0f241d',
          stroke: '#059669',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)'
        },
        {
          id: 's4_t2',
          type: 'textbox' as const,
          x: 290,
          y: 140,
          width: 165,
          height: 340,
          rotation: 0,
          zIndex: 4,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Q2: Presentation\n\n• Slide Master View\n• Custom Transitions\n• Stock Icons Library\n• Speaker Notes Sync\n• 4K Video Export\n• Snap Gridlines',
          fontSize: 14,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#6ee7b7',
          fontWeight: '500',
          textAlign: 'left' as const
        },
        {
          id: 's4_card3',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 490,
          y: 120,
          width: 195,
          height: 380,
          rotation: 0,
          zIndex: 3,
          fill: '#241a10',
          stroke: '#d97706',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)'
        },
        {
          id: 's4_t3',
          type: 'textbox' as const,
          x: 505,
          y: 140,
          width: 165,
          height: 340,
          rotation: 0,
          zIndex: 4,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Q3: Autonomous\n\n• Live Pitch Generation\n• Semantic Layouts\n• Real-Time Co-author\n• Cloud Backup Sync\n• Design Intelligence\n• Smart Color Palettes',
          fontSize: 14,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#fcd34d',
          fontWeight: '500',
          textAlign: 'left' as const
        },
        {
          id: 's4_card4',
          type: 'shape' as const,
          shapeType: 'rounded-rectangle' as const,
          x: 705,
          y: 120,
          width: 195,
          height: 380,
          rotation: 0,
          zIndex: 3,
          fill: '#201229',
          stroke: '#9333ea',
          strokeWidth: 1.5,
          opacity: 1,
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)'
        },
        {
          id: 's4_t4',
          type: 'textbox' as const,
          x: 720,
          y: 140,
          width: 165,
          height: 340,
          rotation: 0,
          zIndex: 4,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Q4: Global Scale\n\n• Native Desktop Apps\n• Cross-Suite Linking\n• Enterprise Security\n• Multi-Language OCR\n• Offline PWA Bundle\n• Single Sign-On',
          fontSize: 14,
          fontFamily: 'Aptos, Segoe UI, sans-serif',
          fontColor: '#d8b4fe',
          fontWeight: '500',
          textAlign: 'left' as const
        }
      ]
    }
  ];

  return {
    meta: {
      id: 'ppt_' + now + '_' + Math.random().toString(36).substr(2, 6),
      title: title || 'Next-Gen AI Office Platform',
      type: 'powerpoint',
      createdAt: now,
      updatedAt: now,
      slideCount: slides.length,
      isDraft: true,
      draftStatus: 'draft',
      lastAutosavedAt: now
    },
    content: {
      aspectRatio: '16:9',
      theme,
      slides
    }
  };
}

export async function seedInitialDocumentsIfEmpty(): Promise<void> {
  const existing = await getAllDocuments();
  if (existing.length === 0) {
    const pptDoc = createDefaultPresentation('Presentation 1', 'blank');
    await saveDocument(pptDoc);
    await saveDraftRevision(pptDoc, 'Initial blank draft', false);
  }
}

