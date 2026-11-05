import { AnyOfficeDoc, WordDocument, DraftRevision } from '../types/document';
import { OCEANEMBED_DLA_HTML } from './oceanEmbedSeed';

const DB_NAME = 'WordStudioDB';
const DB_VERSION = 2;
const DOCS_STORE = 'documents';
const SETTINGS_STORE = 'settings';
const REVISIONS_STORE = 'revisions';
const DRAFTS_KEY_PREFIX = 'office_draft_rev_word_';

export async function saveDraftRevision(
  doc: AnyOfficeDoc, 
  summary?: string, 
  isAutosave: boolean = true
): Promise<DraftRevision> {
  const timestamp = Date.now();
  const words = (doc as any).meta?.wordCount || (doc as any).content?.rawText?.trim().split(/\s+/).filter(Boolean).length || 0;
  const revision: DraftRevision = {
    id: `${doc.meta.id}_${timestamp}_${Math.random().toString(36).substring(2, 7)}`,
    docId: doc.meta.id,
    title: doc.meta.title || 'Untitled',
    type: doc.meta.type,
    timestamp,
    wordCount: words,
    summary: summary || (isAutosave ? `Autosaved draft (${words} words)` : `Manual save checkpoint`),
    docSnapshot: JSON.parse(JSON.stringify(doc)),
    isAutosave,
    exported: !!doc.meta.exportedAt
  };

  // 1. Persist revision in IndexedDB (immune to 5MB localStorage quota)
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

  // 2. Persist in localStorage with quota-safe trimming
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
      // If quota exceeded, trim more aggressively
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
          // Fallback if index not yet initialized in current handle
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
    doc.meta.title = title.trim() || 'Untitled Document';
    doc.meta.updatedAt = Date.now();
    await saveDocument(doc);
  }
}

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
      wordCount,
      isDraft: true,
      draftStatus: 'draft',
      lastAutosavedAt: now
    },
    content: {
      settings: {
        size: 'Letter',
        orientation: 'portrait',
        margins: { top: 1, bottom: 1, left: 1, right: 1 }
      },
      header: (templateType === 'report' || title.includes('Report')) ? {
        enabled: true,
        text: 'Quarterly Business Strategy',
        align: 'left',
        showPageNumber: true
      } : undefined,
      footer: (templateType === 'report' || title.includes('Report')) ? {
        enabled: true,
        text: 'CONFIDENTIAL — Office Studio Corporation',
        align: 'split',
        showPageNumber: true
      } : undefined,
      html
    }
  };
}

export const AI_AND_SUPERCOMPUTERS_SEED_DOC: WordDocument = {
  meta: {
    id: 'word_ai_and_supercomputers',
    title: 'AI and Supercomputers',
    type: 'word',
    createdAt: 1792145045222,
    updatedAt: Date.now(),
    pageSize: 'Letter',
    wordCount: 742,
    draftStatus: 'draft'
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
      align: 'center'
    },
    footer: {
      enabled: true,
      text: 'CONFIDENTIAL — Office Studio Corporation',
      align: 'split',
      showPageNumber: true
    },
    html: `
<h1 style="font-size: 22pt; font-family: 'Georgia', 'Cambria', serif; font-weight: 700; color: #1e3a8a; margin: 0 0 8pt 0; line-height: 1.25;">The Age of Intelligence: How AI and Supercomputers Are Rewriting Science</h1>
<p style="font-size: 11pt; color: #475569; font-style: italic; margin: 0 0 16pt 0;">By the Word Feature-Test Desk • October 2026</p>
<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 12pt 0;">Artificial intelligence and supercomputing have become twin engines of discovery. One supplies the algorithms that learn from data; the other supplies the raw computational power those algorithms now demand. Together they are changing how we forecast weather, design medicines, simulate climate, and even search for new physics.</p>
<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 16pt 0;">This article looks at how those two worlds met, why the largest machines on Earth now exist largely to train and run AI models, and what that means for research, industry, and public life.</p>

<h2 style="font-size: 16pt; font-family: 'Georgia', 'Cambria', serif; font-weight: 700; color: #1e40af; margin: 20pt 0 8pt 0; line-height: 1.3;">From Calculating Machines to Thinking Machines</h2>
<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 12pt 0;">Supercomputers began as instruments for numerical science: nuclear stockpile stewardship, aerodynamics, and climate modeling. For decades their value was measured in <strong>floating-point operations per second</strong>. The arrival of deep learning flipped that scoreboard. Training a frontier language model is no longer a side experiment on a cluster — it is the workload that fills entire data-center halls.</p>
<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 16pt 0;">Graphics processing units, originally built for games, turned out to be unusually good at the matrix math behind neural networks. That accident of hardware history is why today’s top systems look less like a room of CPUs and more like a tightly networked fabric of accelerators, high-bandwidth memory, and liquid cooling.</p>

<h2 style="font-size: 16pt; font-family: 'Georgia', 'Cambria', serif; font-weight: 700; color: #1e40af; margin: 20pt 0 8pt 0; line-height: 1.3;">Why Supercomputers Matter for AI</h2>
<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 12pt 0;">Modern AI is hungry in three directions at once:</p>

<div class="office-page-break" style="page-break-after: always; display: none;"></div>

<ul style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 16pt 24px; padding: 0;">
  <li style="margin-bottom: 8pt;"><strong>Compute:</strong> training runs can consume millions of GPU-hours and weeks of wall-clock time.</li>
  <li style="margin-bottom: 8pt;"><strong>Memory bandwidth:</strong> moving weights and activations often bottlenecks more than arithmetic.</li>
  <li style="margin-bottom: 8pt;"><strong>Data movement:</strong> thousands of chips must stay in lockstep without wasting cycles on communication.</li>
</ul>
<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 16pt 0;">A laptop can run a small model. A national laboratory machine can train a model that reads scientific literature, proposes protein folds, or downscales a climate simulation from planetary to neighborhood scale. The difference is not merely “faster” — it is whether certain questions are computationally possible at all.</p>

<h2 style="font-size: 16pt; font-family: 'Georgia', 'Cambria', serif; font-weight: 700; color: #1e40af; margin: 20pt 0 8pt 0; line-height: 1.3;">What the Biggest Machines Actually Do</h2>
<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 12pt 0;">The current generation of supercomputers, including systems in the United States, Europe, Japan, and China, is increasingly judged by mixed workloads: classic simulation plus AI. Researchers use them to:</p>
<ul style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 16pt 24px; padding: 0;">
  <li style="margin-bottom: 6pt;">Train foundation models on scientific corpora rather than only internet text.</li>
  <li style="margin-bottom: 6pt;">Replace expensive inner loops of physics codes with learned surrogates.</li>
  <li style="margin-bottom: 6pt;">Search enormous design spaces for materials, drugs, and fusion plasma shapes.</li>
  <li style="margin-bottom: 6pt;">Fuse satellite, sensor, and simulation data into real-time digital twins of Earth systems.</li>
</ul>
<blockquote style="border-left: 4px solid #1e40af; background-color: #f8fafc; padding: 14pt 18pt; margin: 16pt 0; font-style: italic; color: #334155; font-size: 11.5pt; border-radius: 0 4px 4px 0; line-height: 1.5;">“The next breakthroughs will not come from algorithms or hardware alone, but from the places where they are designed together.”</blockquote>

<h2 style="font-size: 16pt; font-family: 'Georgia', 'Cambria', serif; font-weight: 700; color: #1e40af; margin: 20pt 0 8pt 0; line-height: 1.3;">AI Is Changing Supercomputer Design</h2>

<div class="office-page-break" style="page-break-after: always; display: none;"></div>

<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 12pt 0;">The hardware is adapting in return. Architects now optimize for lower precision arithmetic (FP16, BF16, even FP8), because neural nets tolerate rounding that would ruin a traditional climate code. Interconnects are being rebuilt around all-reduce patterns. Storage systems are designed so that terabytes of training shards can be streamed without starving GPUs.</p>
<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 16pt 0;"><strong>Energy is the new constraint.</strong> A machine that draws tens of megawatts is not just a scientific instrument; it is a power-grid neighbor. Efficiency — performance per watt — has become as important as peak FLOPS. Liquid cooling, waste-heat reuse, and carbon-aware scheduling are no longer optional extras.</p>

<h2 style="font-size: 16pt; font-family: 'Georgia', 'Cambria', serif; font-weight: 700; color: #1e40af; margin: 20pt 0 8pt 0; line-height: 1.3;">Risks, Access, and the Public Interest</h2>
<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 12pt 0;">Concentrating this much capability in a few facilities and companies raises hard questions. Who gets time on the machine? How do we verify that models trained at this scale are safe, reproducible, and scientifically honest? Can universities and smaller nations participate, or does discovery become a private luxury?</p>
<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 16pt 0;">There is also a dual-use problem. The same stack that designs a better battery can accelerate weapons research or large-scale surveillance. Open publication, export controls, and model-evaluation standards are all lagging behind the hardware build-out.</p>

<h2 style="font-size: 16pt; font-family: 'Georgia', 'Cambria', serif; font-weight: 700; color: #1e40af; margin: 20pt 0 8pt 0; line-height: 1.3;">A Practical Horizon</h2>
<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 12pt 0;">Over the next few years, three shifts look likely. First, scientific foundation models will sit beside general chatbots as first-class users of supercomputers. Second, hybrid workflows — simulation guiding AI, AI guiding simulation — will become the default scientific method in several fields. Third, nations will treat AI-capable supercomputing the way they once treated particle accelerators: as strategic infrastructure.</p>

<div class="office-page-break" style="page-break-after: always; display: none;"></div>

<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 12pt 0;">The story is not that computers have become intelligent. It is that intelligence, in the narrow but powerful sense of statistical learning, has become a supercomputing problem — and supercomputing has become an intelligence problem. The laboratories that understand both will write the next chapter of science.</p>
<p style="font-family: 'Georgia', 'Cambria', serif; font-size: 11pt; color: #475569; font-style: italic; margin: 0 0 16pt 0;">Written in Word as a feature test of editing, styles, layout, and PDF export.</p>

<table style="width: 100%; border-collapse: collapse; margin: 16pt 0; font-size: 11pt; border: 1px solid #cbd5e1; border-radius: 4px; overflow: hidden; font-family: 'Georgia', 'Cambria', serif;">
  <thead style="background-color: #f1f5f9; border-bottom: 2px solid #cbd5e1;">
    <tr>
      <th style="padding: 10pt 14pt; text-align: left; font-weight: 700; color: #1e293b; border-right: 1px solid #e2e8f0;">System class</th>
      <th style="padding: 10pt 14pt; text-align: left; font-weight: 700; color: #1e293b; border-right: 1px solid #e2e8f0;">Typical use</th>
      <th style="padding: 10pt 14pt; text-align: left; font-weight: 700; color: #1e293b;">AI role</th>
    </tr>
  </thead>
  <tbody>
    <tr style="border-bottom: 1px solid #e2e8f0;">
      <td style="padding: 9pt 14pt; border-right: 1px solid #e2e8f0; color: #334155;">Leadership HPC</td>
      <td style="padding: 9pt 14pt; border-right: 1px solid #e2e8f0; color: #334155;">Climate, physics, fusion</td>
      <td style="padding: 9pt 14pt; color: #334155;">Surrogates &amp; foundation models</td>
    </tr>
    <tr style="border-bottom: 1px solid #e2e8f0;">
      <td style="padding: 9pt 14pt; border-right: 1px solid #e2e8f0; color: #334155;">AI supercluster</td>
      <td style="padding: 9pt 14pt; border-right: 1px solid #e2e8f0; color: #334155;">Train frontier models</td>
      <td style="padding: 9pt 14pt; color: #334155;">Primary workload</td>
    </tr>
    <tr>
      <td style="padding: 9pt 14pt; border-right: 1px solid #e2e8f0; color: #334155;">Cell 3,1</td>
      <td style="padding: 9pt 14pt; border-right: 1px solid #e2e8f0; color: #334155;">Cell 3,2</td>
      <td style="padding: 9pt 14pt; color: #334155;">Cell 3,3</td>
    </tr>
  </tbody>
</table>
`
  }
};

export const OCEANEMBED_SEED_DOC: WordDocument = {
  meta: {
    id: 'word_oceanembed_project_brief',
    title: 'OceanEmbed_Project_Brief',
    type: 'word',
    createdAt: 1726100701000,
    updatedAt: Date.now(),
    pageSize: 'A4',
    wordCount: 1584,
    draftStatus: 'draft'
  },
  content: {
    settings: {
      size: 'A4',
      orientation: 'portrait',
      margins: { top: 0.75, bottom: 0.75, left: 0.75, right: 0.75 }
    },
    header: {
      enabled: true,
      text: 'OceanEmbed · SIH26066 · MoES / INCOIS           Team Nexora · Disaster Management',
      align: 'split'
    },
    footer: {
      enabled: true,
      text: 'Internal project brief · not a claim of operational skill',
      align: 'split',
      showPageNumber: true
    },
    html: OCEANEMBED_DLA_HTML,
    rawText: OCEANEMBED_DLA_HTML.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  }
};

export async function seedInitialDocumentsIfEmpty(): Promise<void> {
  try {
    const existing = await getAllDocuments();
    const existingIds = new Set(existing.map(d => d.meta.id));

    // 1. Sync any drafts stored in localStorage into IndexedDB
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('office_draft_rev_word_')) {
        try {
          const raw = localStorage.getItem(key);
          if (raw) {
            const revs = JSON.parse(raw);
            const doc = revs[0]?.docSnapshot;
            if (doc && doc.meta && !existingIds.has(doc.meta.id)) {
              await saveDocument(doc);
              existingIds.add(doc.meta.id);
            }
          }
        } catch {}
      }
    }

    // 2. Ensure AI and Supercomputers is always seeded with full formatting
    const hasAiDoc = existing.some(d => d.meta.title?.toLowerCase().includes('ai and supercomputer'));
    if (!hasAiDoc) {
      await saveDocument(AI_AND_SUPERCOMPUTERS_SEED_DOC);
      await saveDraftRevision(AI_AND_SUPERCOMPUTERS_SEED_DOC, 'Original publication milestone', false);
    }

    // 3. Ensure OceanEmbed_Project_Brief is seeded with full formatting (4 pages)
    const existingOcean = existing.find(d => d.meta.type === 'word' && d.meta.title?.toLowerCase().includes('oceanembed')) as WordDocument | undefined;
    if (!existingOcean || !existingOcean.content?.html?.includes('SMART INDIA HACKATHON') || (existingOcean.content?.html?.length || 0) < 10000) {
      await saveDocument(OCEANEMBED_SEED_DOC);
      await saveDraftRevision(OCEANEMBED_SEED_DOC, 'Full Project Brief (4 pages)', false);
    }
  } catch (err) {
    console.error('Error in seedInitialDocumentsIfEmpty', err);
  }

  const existingAfter = await getAllDocuments();
  if (existingAfter.length === 0) {
    const wordDoc = createDefaultWordDocument('Document 1', 'blank');
    await saveDocument(wordDoc);
  }
}

