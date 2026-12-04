/**
 * End-to-end verification for the Word half of the suite:
 *
 *   1. Opening a real .docx inside Word  -> the document has to land in the
 *      editor with its text, headings and table intact.
 *   2. Exporting that document to PDF    -> a real PDF file on disk, one page
 *      per rendered page, with actual content on every page.
 *
 * The app runs for real (Electron renderer, production bundle), the import goes
 * through the same code path the UI uses, and the PDF is produced by clicking
 * the real Backstage export button.  Everything is checked by computation.
 *
 * Run with:  npx electron test/verify-docx-open-and-pdf.mjs
 */
import { app, BrowserWindow, ipcMain, session } from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import {
  Document,
  Packer,
  Paragraph,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  TextRun,
  Header,
  Footer,
  PageBreak
} from 'docx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORD_ROOT = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const { registerSaveFileHandler } = require('../electron/save-file.cjs');
const DIST_INDEX = path.join(WORD_ROOT, 'dist', 'index.html');
const OUT_PDF = process.env.WORD_PDF_OUT || '/tmp/word-export.pdf';

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`  ${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
function section(title) {
  console.log(`\n${title}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, { timeout = 30000, interval = 200, label = 'condition' } = {}) {
  const deadline = Date.now() + timeout;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const value = await fn();
      if (value) return value;
    } catch (err) {
      lastError = err;
    }
    await sleep(interval);
  }
  throw new Error(`Timed out waiting for ${label}${lastError ? `: ${lastError.message}` : ''}`);
}

const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();

/** A .docx written by an independent OpenXML writer, not by this app. */
async function buildDocxFixture() {
  const doc = new Document({
    sections: [
      {
        properties: {},
        headers: { default: new Header({ children: [new Paragraph('Synthetic report header')] }) },
        footers: { default: new Footer({ children: [new Paragraph('Synthetic report footer')] }) },
        children: [
          new Paragraph({ text: 'Quarterly Engineering Review', heading: HeadingLevel.TITLE }),
          new Paragraph({ text: 'Prepared for the Office Studio engineering group', heading: HeadingLevel.HEADING_2 }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Formatted synthetic run', font: 'Aptos', size: 24, color: '123456', underline: {}, highlight: 'yellow' }),
              new TextRun('\tTabbed column. The release train shipped the document and presentation editors on schedule.')
            ]
          }),
          new Paragraph({ children: [new PageBreak(), new TextRun('After explicit page break')] }),
          new Paragraph({ text: 'Highlights', heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: 'Roundtrip OpenXML import and export', bullet: { level: 0 } }),
          new Paragraph({ text: 'Vector PDF export for every page', bullet: { level: 0 } }),
          new Paragraph({ text: 'Autosave with restorable revisions', bullet: { level: 0 } }),
          new Paragraph({
            children: [
              new TextRun('Water formula H'),
              new TextRun({ text: '2', subScript: true }),
              new TextRun(' and exponent x'),
              new TextRun({ text: '2', superScript: true })
            ]
          }),
          new Table({
            rows: [
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph('Milestone')] }),
                  new TableCell({ children: [new Paragraph('Owner')] }),
                  new TableCell({ children: [new Paragraph('Status')] })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph('Editor rewrite')] }),
                  new TableCell({ children: [new Paragraph('Core team')] }),
                  new TableCell({ children: [new Paragraph('Shipped')] })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph('Deck import')] }),
                  new TableCell({ children: [new Paragraph('Import team')] }),
                  new TableCell({ children: [new Paragraph('In review')] })
                ]
              })
            ]
          }),
          new Paragraph({
            text: 'Next quarter focuses on collaboration and real-time co-editing foundations.'
          })
        ]
      }
    ]
  });
  return Packer.toBuffer(doc);
}

app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu');

// Every run gets a throwaway profile so a previous run's IndexedDB can never
// satisfy a lookup, and a throwaway download folder so the verification never
// writes into the user's Downloads.
const DOWNLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'word-downloads-'));
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'word-verify-')));
app.setPath('downloads', DOWNLOAD_DIR);
// The export writes through the desktop app's own save handler. The handler
// skips the native dialog when this variable is set.
process.env.OFFICE_STUDIO_EXPORT_DIR = DOWNLOAD_DIR;

app.whenReady().then(async () => {
  const consoleErrors = [];
  const allLogs = [];
  registerSaveFileHandler(ipcMain, () => win);
  // The app talks to the main process while it starts up. The harness owns
  // that process, so the channels the preload exposes are answered here.
  ipcMain.handle('get-opened-file', () => null);
  ipcMain.handle('window-is-maximized', () => false);

  const win = new BrowserWindow({
    width: 1440,
    height: 960,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(WORD_ROOT, 'electron', 'preload.cjs')
    }
  });

  win.webContents.on('console-message', (_e, level, message) => {
    allLogs.push(`[${level}] ${message}`);
    if (level >= 3 && !message.includes('Electron Security Warning') && !message.includes('DevTools')) {
      consoleErrors.push(message);
    }
  });

  // The app has no download handler: the export must work with the plain
  // browser download path, exactly like a user clicking the button.
  session.defaultSession.on('will-download', (event) => {
    console.log('  · download started:', event.getFilename());
  });

  try {
    if (!fs.existsSync(DIST_INDEX)) {
      throw new Error(`Word build missing at ${DIST_INDEX}. Run "npm run build" in word/ first.`);
    }

    section('BOOT');
    console.log('  · loading', DIST_INDEX);
    await win.loadFile(DIST_INDEX, { timeout: 30000 }).catch((err) => {
      throw new Error(`loadFile failed: ${err.message}`);
    });
    console.log('  · page loaded, waiting for the app mount');
    await waitFor(
      () => win.webContents.executeJavaScript('typeof window.__wordLoadFile === "function"'),
      { label: 'Word app mount', timeout: 30000 }
    );
    check('Word app boots into the renderer', true);

    // A rejected export promise is otherwise invisible in the console.
    await win.webContents.executeJavaScript(
      `window.addEventListener('unhandledrejection', (e) => {
         const r = e.reason;
         console.error('UNHANDLED REJECTION: ' + (r && r.stack ? r.stack : String(r)));
       });`
    );

    // The desktop app offers a native "Save as" dialog for exports. The
    // harness has nobody to click it, so the plain download path is used -
    // the same path the browser build takes.
    await win.webContents.executeJavaScript('window.__SKIP_FILE_PICKER__ = true');

    section('OPEN THE .docx');
    const fixtureBuffer = await buildDocxFixture();
    const fixtureName = `Engineering Review ${Date.now()}.docx`;
    await win.webContents.executeJavaScript(
      `window.__wordLoadFile(${JSON.stringify(fixtureName)}, ${JSON.stringify(fixtureBuffer.toString('base64'))})`
    );

    const pageCount = await waitFor(
      () =>
        win.webContents.executeJavaScript(
          `(() => { const n = document.querySelectorAll('.office-word-page').length; return n > 0 ? n : 0; })()`
        ),
      { label: 'editor view with pages', timeout: 60000 }
    );
    check('Opening the .docx lands in the editor', pageCount > 0, `${pageCount} rendered page(s)`);

    const importedMarkup = await win.webContents.executeJavaScript(`(() => {
      const text = document.body.innerText || '';
      const runs = [...document.querySelectorAll('.office-word-page span[style]')];
      return { text, styles: runs.map(n => n.getAttribute('style') || '').join(';') };
    })()`);
    check('OOXML run font, size and colour survive import', /font-family:\s*["']?Aptos/i.test(importedMarkup.styles) && /font-size:\s*12pt/i.test(importedMarkup.styles) && /#123456/i.test(importedMarkup.styles), importedMarkup.styles.slice(0, 240));
    check('OOXML tab and explicit page break survive import', importedMarkup.text.includes('Tabbed column') && importedMarkup.text.includes('After explicit page break'));
    check('OOXML header and footer text survive import', importedMarkup.text.includes('Synthetic report header') && importedMarkup.text.includes('Synthetic report footer'));

    const docJson = await win.webContents.executeJavaScript(
      `(async () => {
        const db = await new Promise((res, rej) => {
          const r = indexedDB.open('WordStudioDB', 2);
          r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
        });
        const docs = await new Promise((res, rej) => {
          const tx = db.transaction('documents', 'readonly');
          const q = tx.objectStore('documents').getAll();
          q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
        });
        // The app remembers which document is on screen - that is the one that
        // was just opened.
        const activeId = localStorage.getItem('word_last_active_doc_id');
        const doc = docs.find(d => d.meta && d.meta.id === activeId) ||
          docs.filter(d => d.meta && d.meta.type === 'word')
            .sort((a, b) => b.meta.updatedAt - a.meta.updatedAt)[0];
        return JSON.stringify(doc);
      })()`
    );
    const model = JSON.parse(docJson);
    const modelHtml = model.content.html || '';

    check(
      'The document on screen is the file that was opened',
      model.meta.title === fixtureName.replace(/\.docx$/, ''),
      `"${model.meta.title}"`
    );

    section('IMPORT FIDELITY');
    const expectedPhrases = [
      'Quarterly Engineering Review',
      'Prepared for the Office Studio engineering group',
      'The release train shipped the document and presentation editors on schedule.',
      'Highlights',
      'Roundtrip OpenXML import and export',
      'Vector PDF export for every page',
      'Autosave with restorable revisions',
      'Milestone',
      'Editor rewrite',
      'Deck import',
      'In review',
      'Next quarter focuses on collaboration'
    ];
    const flatHtml = norm(modelHtml);
    const missing = expectedPhrases.filter((p) => !flatHtml.includes(norm(p)));
    check(
      'All source content survives the .docx import',
      missing.length === 0,
      missing.length === 0 ? `${expectedPhrases.length} phrases matched` : `missing: ${missing.join(' | ')}`
    );

    check(
      'Headings are imported as headings',
      /<h1\b/i.test(modelHtml) || /<h2\b/i.test(modelHtml),
      (modelHtml.match(/<h[12]\b/gi) || []).length + ' heading elements'
    );
    check(
      'The table is imported as a table',
      /<table\b/i.test(modelHtml) && /<td\b/i.test(modelHtml),
      (modelHtml.match(/<table\b/gi) || []).length + ' table(s)'
    );
    check(
      'Bulleted list items are imported as list items',
      /<li\b/i.test(modelHtml),
      (modelHtml.match(/<li\b/gi) || []).length + ' list items'
    );
    check(
      'Bullet numbering format is retained as a bulleted list',
      /<ul\b/i.test(modelHtml) && !/<ol\b/i.test(modelHtml),
      'numbering.xml bullet levels render as unordered lists'
    );
    check(
      'Superscript and subscript formatting survives import',
      modelHtml.includes('vertical-align:super') && modelHtml.includes('vertical-align:sub'),
      'both vertical alignments represented in imported runs'
    );

    const domText = await win.webContents.executeJavaScript(
      `(() => {
        const pages = Array.from(document.querySelectorAll('.word-editor-body'));
        const fallback = Array.from(document.querySelectorAll('.office-word-page'));
        return (pages.length ? pages : fallback).map(el => el.innerText || '').join(' ');
      })()`
    );
    const domMissing = expectedPhrases.filter((p) => !norm(domText).includes(norm(p)));
    check(
      'The editor shows the imported content',
      domMissing.length === 0,
      domMissing.length === 0 ? 'all phrases visible on the canvas' : `missing: ${domMissing.join(' | ')}`
    );

    section('PDF EXPORT');
    const exportDiagnostics = await win.webContents.executeJavaScript(
      `(async () => {
        const byText = (sel, txt) => Array.from(document.querySelectorAll(sel)).find(e => (e.textContent || '').includes(txt));
        const fileBtn = document.querySelector('.file-tab-btn') || byText('button', 'File');
        if (!fileBtn) throw new Error('File tab not found');
        fileBtn.click();
        await new Promise(r => setTimeout(r, 600));
        const exportNav = byText('button', 'Export');
        if (!exportNav) throw new Error('Export nav not found');
        exportNav.click();
        await new Promise(r => setTimeout(r, 600));
        const pdfCard = byText('h3', 'PDF Document');
        if (!pdfCard) throw new Error('PDF export card not found');
        const pages = document.querySelectorAll('.office-word-page').length;
        pdfCard.click();
        return { pages };
      })()`
    );
    console.log(`  · clicked the PDF export card (${exportDiagnostics.pages} page(s) on the canvas)`);

    const exportOutcome = await waitFor(
      async () => {
        const files = fs.readdirSync(DOWNLOAD_DIR).filter((f) => f.endsWith('.pdf'));
        if (files.length > 0 && fs.statSync(path.join(DOWNLOAD_DIR, files[0])).size > 1000) return files[0];
        const state = await win.webContents.executeJavaScript(
          `(async () => {
            const db = await new Promise((res, rej) => {
              const r = indexedDB.open('WordStudioDB', 2);
              r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
            });
            const docs = await new Promise((res, rej) => {
              const tx = db.transaction('documents', 'readonly');
              const q = tx.objectStore('documents').getAll();
              q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
            });
            const activeId = localStorage.getItem('word_last_active_doc_id');
            const doc = docs.find(d => d.meta && d.meta.id === activeId);
            return doc ? doc.meta.draftStatus : '';
          })()`
        );
        return state === 'exported' ? 'exported' : null;
      },
      { label: 'exported PDF file', timeout: 90000 }
    ).catch((err) => {
      console.log('  · export did not complete:', err.message);
      return null;
    });

    if (!exportOutcome) {
      console.log('  · renderer console during export:');
      consoleErrors.slice(0, 10).forEach((e) => console.log('    !', e));
      allLogs.filter((l) => !l.includes('Electron Security Warning')).forEach((l) => console.log('    ·', l));
      const recent = await win.webContents.executeJavaScript(
        `(() => {
          const el = document.querySelector('.word-editor-body') || document.body;
          return (el.innerText || '').slice(0, 300);
        })()`
      );
      console.log('  · page state:', recent);
      console.log('  · download folder:', fs.readdirSync(DOWNLOAD_DIR));
      throw new Error('The PDF export produced no file');
    }

    const exportedName = exportOutcome;
    const exportedPath = path.join(DOWNLOAD_DIR, exportedName);
    check(
      'The exported file keeps the document name',
      exportedName === `${fixtureName.replace(/\.docx$/, '')}.pdf`,
      `"${exportedName}"`
    );

    // The download may still be flushing; wait until the size settles.
    let lastSize = -1;
    for (let i = 0; i < 40; i++) {
      const size = fs.statSync(exportedPath).size;
      if (size === lastSize) break;
      lastSize = size;
      await sleep(250);
    }

    const pdfBytes = fs.readFileSync(exportedPath);
    fs.copyFileSync(exportedPath, OUT_PDF);
    check('Backstage PDF export writes a file', pdfBytes.length > 1000, `${(pdfBytes.length / 1024).toFixed(0)} kB -> ${OUT_PDF}`);
    check(
      'The exported file is a complete PDF',
      pdfBytes.subarray(0, 5).toString() === '%PDF-' && pdfBytes.subarray(-1024).includes('%%EOF'),
      pdfBytes.subarray(0, 8).toString()
    );

    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const pdf = await pdfjs.getDocument({
      data: new Uint8Array(pdfBytes),
      useSystemFonts: true,
      isEvalSupported: false
    }).promise;

    check(
      'PDF has one page per rendered document page',
      pdf.numPages === pageCount,
      `${pdf.numPages} pages for ${pageCount} rendered pages`
    );

    const pageSizes = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const vp = page.getViewport({ scale: 1 });
      pageSizes.push({ w: Math.round(vp.width), h: Math.round(vp.height) });
    }
    const a4 = pageSizes.every((s) => Math.abs(s.w - 595) <= 2 && Math.abs(s.h - 842) <= 2);
    const letter = pageSizes.every((s) => Math.abs(s.w - 612) <= 2 && Math.abs(s.h - 792) <= 2);
    check(
      'Every PDF page is a standard paper size',
      a4 || letter,
      `${pageSizes[0].w}x${pageSizes[0].h}pt (${a4 ? 'A4' : letter ? 'Letter' : 'unexpected'})`
    );

    // Ink analysis: the export is a raster, so the content is checked on pixels.
    const inkReport = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const opList = await page.getOperatorList();
      let imageObjId = null;
      for (let i = 0; i < opList.fnArray.length; i++) {
        if (opList.fnArray[i] === pdfjs.OPS.paintImageXObject) {
          imageObjId = opList.argsArray[i][0];
          break;
        }
      }
      if (imageObjId === null) {
        inkReport.push({ page: p, error: 'no image on page' });
        continue;
      }
      const img = page.objs.get(imageObjId);
      if (!img) {
        inkReport.push({ page: p, error: 'image data missing' });
        continue;
      }
      const { width, height, kind, data } = img;
      const channels = kind === 3 ? 4 : kind === 2 ? 3 : 1;
      let ink = 0;
      let samples = 0;
      for (let y = 0; y < height; y += 3) {
        for (let x = 0; x < width; x += 3) {
          const idx = (y * width + x) * channels;
          const r = data[idx];
          const g = kind === 1 ? data[idx] : data[idx + 1];
          const b = kind === 1 ? data[idx] : data[idx + 2];
          samples++;
          if (r < 235 || g < 235 || b < 235) ink++;
        }
      }
      inkReport.push({ page: p, width, height, ratio: ink / Math.max(1, samples) });
    }

    const blank = inkReport.filter((r) => r.error || r.ratio < 0.002);
    check(
      'Every exported page carries real content',
      blank.length === 0,
      blank.length === 0
        ? inkReport.map((r) => `p${r.page} ${(r.ratio * 100).toFixed(1)}% ink`).join(', ')
        : blank.map((r) => `page ${r.page}: ${r.error || `${(r.ratio * 100).toFixed(3)}% ink`}`).join(' | ')
    );

    section('REAL-WORLD .docx FIXTURES');

    // These fixtures are written by python-docx, an independent OpenXML writer.
    // They contain the structures a generated test package usually lacks:
    // numbered lists, header/footer PAGE fields, shaded cells and a picture.
    let fixturePython = path.resolve(WORD_ROOT, '..', 'conversion_service', '.venv', 'bin', 'python3');
    if (!fs.existsSync(fixturePython)) fixturePython = 'python3';
    const fixtureDir = fs.mkdtempSync(path.join(os.tmpdir(), 'word-docx-fixtures-'));
    execFileSync(
      fixturePython,
      [path.join(WORD_ROOT, 'test', 'make-docx-fixtures.py'), fixtureDir],
      { stdio: 'pipe' }
    );

    const readActiveDoc = async () => JSON.parse(await win.webContents.executeJavaScript(
      `(async () => {
        const db = await new Promise((res, rej) => {
          const r = indexedDB.open('WordStudioDB', 2);
          r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
        });
        const docs = await new Promise((res, rej) => {
          const tx = db.transaction('documents', 'readonly');
          const q = tx.objectStore('documents').getAll();
          q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
        });
        const activeId = localStorage.getItem('word_last_active_doc_id');
        const doc = docs.find(d => d.meta && d.meta.id === activeId);
        return JSON.stringify(doc);
      })()`
    ));

    const loadFixture = async (fileName) => {
      const buffer = fs.readFileSync(path.join(fixtureDir, fileName));
      await win.webContents.executeJavaScript(
        `window.__wordLoadFile(${JSON.stringify(fileName)}, ${JSON.stringify(buffer.toString('base64'))})`
      );
      await waitFor(
        () => win.webContents.executeJavaScript(
          `document.querySelectorAll('.office-word-page').length > 0`
        ),
        { label: `pages for ${fileName}` }
      );
      await sleep(400);
      return readActiveDoc();
    };

    const richDoc = await loadFixture('rich-report.docx');
    const richHtml = richDoc.content.html || '';
    check(
      'Rich fixture: header text is imported',
      richDoc.content.header?.enabled === true && /Acme Confidential/i.test(richDoc.content.header?.text || ''),
      JSON.stringify(richDoc.content.header)
    );
    check(
      'Rich fixture: footer PAGE field becomes a live page number',
      richDoc.content.footer?.showPageNumber === true,
      JSON.stringify(richDoc.content.footer)
    );
    check(
      'Rich fixture: numbered list is imported as an ordered list',
      /<ol\b/i.test(richHtml) && (richHtml.match(/<li\b/gi) || []).length >= 5,
      `${(richHtml.match(/<ol\b/gi) || []).length} ordered list(s), ${(richHtml.match(/<li\b/gi) || []).length} items`
    );
    check(
      "Rich fixture: the document's own typeface and size survive",
      /Georgia/i.test(richHtml) && /13pt/i.test(richHtml),
      /font-family[^;]*Georgia/i.exec(richHtml)?.[0] || 'Georgia not found'
    );
    check(
      'Rich fixture: shaded table cells survive',
      /background-color:\s*#D9EAF7/i.test(richHtml),
      /background-color:\s*#[0-9A-Fa-f]{6}/i.exec(richHtml)?.[0] || 'no cell fill'
    );
    check(
      'Rich fixture: embedded picture is imported',
      /<img\b/i.test(richHtml),
      `${(richHtml.match(/<img\b/gi) || []).length} image(s)`
    );
    check(
      'Rich fixture: A4 page size is detected',
      richDoc.content.settings?.size === 'A4',
      JSON.stringify({ size: richDoc.content.settings?.size, orientation: richDoc.content.settings?.orientation })
    );

    const richCanvasText = await win.webContents.executeJavaScript(
      `Array.from(document.querySelectorAll('.office-word-page')).map(p => p.innerText).join('\\n')`
    );
    check(
      'Rich fixture: header and page number are visible on the canvas',
      /Acme Confidential/i.test(richCanvasText) && /Page\s+1\s+of\s+\d+/i.test(richCanvasText),
      /Page[^\n]*/i.exec(richCanvasText)?.[0] || 'header/footer text missing'
    );

    const landscapeDoc = await loadFixture('landscape-brief.docx');
    check(
      'Landscape fixture: orientation survives the import',
      landscapeDoc.content.settings?.orientation === 'landscape',
      JSON.stringify(landscapeDoc.content.settings)
    );
    check(
      'Landscape fixture: right-aligned footer keeps its page field',
      landscapeDoc.content.footer?.showPageNumber === true && landscapeDoc.content.footer?.align === 'right',
      JSON.stringify(landscapeDoc.content.footer)
    );

    const plainDoc = await loadFixture('plain.docx');
    check(
      'Plain fixture: no header or footer is invented',
      !plainDoc.content.header && !plainDoc.content.footer,
      JSON.stringify({ header: plainDoc.content.header, footer: plainDoc.content.footer })
    );
    check(
      'Plain fixture: its single paragraph is imported',
      norm(plainDoc.content.html || '').includes('A plain document with one paragraph'),
      norm(plainDoc.content.html || '').slice(0, 80)
    );
    check(
      'Plain fixture: theme body font is resolved (minorHAnsi -> theme minor)',
      /font-family:\s*'Cambria'/i.test(plainDoc.content.html || ''),
      /font-family:[^;]*/i.exec(plainDoc.content.html || '')?.[0] || 'no font-family'
    );

    section('DOCX SAVE ROUNDTRIP');
    await loadFixture('rich-report.docx');
    const docxBefore = new Set(fs.readdirSync(DOWNLOAD_DIR).filter((f) => f.endsWith('.docx')));
    await win.webContents.executeJavaScript(
      `(async () => {
        const byText = (sel, txt) => Array.from(document.querySelectorAll(sel)).find(e => (e.textContent || '').includes(txt));
        const fileBtn = document.querySelector('.file-tab-btn') || byText('button', 'File');
        if (!fileBtn) throw new Error('File tab not found');
        fileBtn.click();
        await new Promise(r => setTimeout(r, 500));
        const exportNav = byText('button', 'Export');
        if (!exportNav) throw new Error('Export nav not found');
        exportNav.click();
        await new Promise(r => setTimeout(r, 500));
        const docxCard = document.querySelector('[data-testid="export-docx-card"]') || byText('h3', 'Word Document');
        if (!docxCard) throw new Error('DOCX export card not found');
        docxCard.click();
      })()`
    );

    const savedDocxName = await waitFor(
      () => {
        const files = fs.readdirSync(DOWNLOAD_DIR).filter(
          (f) => f.endsWith('.docx') && !docxBefore.has(f)
        );
        const ready = files.find((f) => fs.statSync(path.join(DOWNLOAD_DIR, f)).size > 1000);
        return ready || null;
      },
      { label: 'saved .docx file', timeout: 60000 }
    );
    const savedDocxPath = path.join(DOWNLOAD_DIR, savedDocxName);
    let lastDocxSize = -1;
    for (let i = 0; i < 40; i++) {
      const size = fs.statSync(savedDocxPath).size;
      if (size === lastDocxSize) break;
      lastDocxSize = size;
      await sleep(200);
    }
    const savedZip = await JSZip.loadAsync(fs.readFileSync(savedDocxPath));
    const savedFiles = Object.keys(savedZip.files);
    const headerPart = savedFiles.find((name) => /^word\/header\d*\.xml$/i.test(name));
    const footerPart = savedFiles.find((name) => /^word\/footer\d*\.xml$/i.test(name));
    const savedDocumentXml = (await savedZip.file('word/document.xml')?.async('text')) || '';
    const savedNumberingXml = (await savedZip.file('word/numbering.xml')?.async('text')) || '';
    const savedHeaderXml = headerPart ? await savedZip.file(headerPart)?.async('text') || '' : '';
    const savedFooterXml = footerPart ? await savedZip.file(footerPart)?.async('text') || '' : '';

    check(
      'Saved .docx keeps the header and footer parts',
      Boolean(headerPart) && Boolean(footerPart),
      `${headerPart || 'no header'} / ${footerPart || 'no footer'}`
    );
    check(
      'Saved .docx keeps the header text',
      /Acme Confidential/i.test(savedHeaderXml),
      savedHeaderXml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)
    );
    check(
      'Saved .docx writes a live PAGE field in the footer',
      /PAGE/i.test(savedFooterXml) && /w:fldChar/i.test(savedFooterXml),
      savedFooterXml.includes('PAGE') ? 'PAGE field present' : 'PAGE field missing'
    );
    check(
      'Saved .docx keeps ordered-list numbering',
      /<w:numPr\b/i.test(savedDocumentXml) && /w:numFmt[^>]*w:val="decimal"/i.test(savedNumberingXml),
      savedNumberingXml ? 'numbering.xml present' : 'numbering.xml missing'
    );
    check(
      'Saved .docx keeps table cell shading',
      /w:fill="D9EAF7"/i.test(savedDocumentXml),
      /w:fill="[0-9A-Fa-f]{6}"/i.exec(savedDocumentXml)?.[0] || 'no cell fill'
    );
    check(
      'Saved .docx keeps the embedded picture',
      savedFiles.some((name) => /^word\/media\//i.test(name)),
      `${savedFiles.filter((name) => /^word\/media\//i.test(name)).length} media part(s)`
    );

    const reopened = JSON.parse(await (async () => {
      const buffer = fs.readFileSync(savedDocxPath);
      await win.webContents.executeJavaScript(
        `window.__wordLoadFile("Saved Roundtrip.docx", ${JSON.stringify(buffer.toString('base64'))})`
      );
      await waitFor(
        () => win.webContents.executeJavaScript(
          `document.querySelectorAll('.office-word-page').length > 0 && document.body.innerText.includes('Northwind Operations Review')`
        ),
        { label: 'reopened saved .docx' }
      );
      await sleep(400);
      return await win.webContents.executeJavaScript(
        `(async () => {
          const db = await new Promise((res, rej) => {
            const r = indexedDB.open('WordStudioDB', 2);
            r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
          });
          const docs = await new Promise((res, rej) => {
            const tx = db.transaction('documents', 'readonly');
            const q = tx.objectStore('documents').getAll();
            q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
          });
          const activeId = localStorage.getItem('word_last_active_doc_id');
          return JSON.stringify(docs.find(d => d.meta && d.meta.id === activeId));
        })()`
      );
    })());
    const reopenedHtml = reopened.content.html || '';
    check(
      'Re-opening the saved .docx recovers its content, header and list',
      /Northwind Operations Review/i.test(reopenedHtml)
        && /Acme Confidential/i.test(reopened.content.header?.text || '')
        && /<ol\b/i.test(reopenedHtml),
      `header "${reopened.content.header?.text || ''}", ${(reopenedHtml.match(/<li\b/gi) || []).length} list items`
    );

    section('RUNTIME');
    check(
      'No renderer errors during open/export',
      consoleErrors.length === 0,
      consoleErrors.length === 0 ? 'clean console' : consoleErrors.slice(0, 3).join(' | ')
    );

    const failed = results.filter((r) => !r.ok);
    console.log(`\n${'='.repeat(60)}`);
    if (failed.length === 0) {
      console.log(`ALL ${results.length} CHECKS PASSED`);
    } else {
      console.log(`${failed.length}/${results.length} CHECKS FAILED`);
      failed.forEach((f) => console.log(`  ✗ ${f.name} — ${f.detail || ''}`));
    }
    console.log('='.repeat(60));
    app.exit(failed.length === 0 ? 0 : 1);
  } catch (err) {
    console.error('\nHARNESS ERROR:', err?.stack || err);
    try {
      const body = await win.webContents.executeJavaScript('document.body.innerText.slice(0, 800)');
      console.error('PAGE STATE:', body);
    } catch {}
    app.exit(1);
  }
});
