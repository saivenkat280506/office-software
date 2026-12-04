/**
 * Verifies the two ways a PDF can become a Word document:
 *
 *   1. "Extract the text"   -> tidy, flowing, editable content
 *   2. "Keep it as the PDF" -> every page reproduced exactly as the PDF draws it
 *
 * The real app is driven: the PDF is opened, the dialog is used, the mode is
 * picked and the conversion runs. Nothing is judged by eye - the produced
 * document is compared against the source PDF, and the reproduced page picture
 * is measured pixel by pixel.
 *
 * Run with: npx electron test/verify-pdf-to-word-modes.mjs
 */
import { app, BrowserWindow, ipcMain, session } from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORD_ROOT = path.resolve(__dirname, '..');
const DIST_INDEX = path.join(WORD_ROOT, 'dist', 'index.html');
const SAMPLE_PDF = path.join(WORD_ROOT, 'samples', 'report.pdf');
const require = createRequire(import.meta.url);
const { registerSaveFileHandler } = require('../electron/save-file.cjs');

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`  ${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
function section(title) {
  console.log(`\n${title}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, { timeout = 60000, interval = 250, label = 'condition' } = {}) {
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
const wordTokens = (text) => text.toLocaleLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) || [];

function tokenCoverage(sourceText, importedText) {
  const source = wordTokens(sourceText);
  if (source.length === 0) return 1;
  const pool = new Map();
  for (const token of wordTokens(importedText)) pool.set(token, (pool.get(token) || 0) + 1);
  let matched = 0;
  for (const token of source) {
    const available = pool.get(token) || 0;
    if (available > 0) {
      matched++;
      pool.set(token, available - 1);
    }
  }
  return matched / source.length;
}

app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'word-pdf-verify-')));
// The exported Word files are written here instead of the user's disk.
const EXPORT_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'word-pdf-exports-'));
process.env.OFFICE_STUDIO_EXPORT_DIR = EXPORT_ROOT;

app.whenReady().then(async () => {
  const consoleErrors = [];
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
    if (level >= 3 && !message.includes('Electron Security Warning') && !message.includes('DevTools')) {
      consoleErrors.push(message);
    }
  });

  registerSaveFileHandler(ipcMain, () => win);
  ipcMain.handle('get-opened-file', () => null);
  ipcMain.handle('window-is-maximized', () => false);

  // The desktop app turns a PDF into a DOCX in the Electron main process with
  // pdf2docx. The same handler is registered here so "Extract the text" is
  // checked on the route the shipped app really takes, not on a fallback.
  ipcMain.handle('convert-pdf-to-docx', async (_event, payload) => {
    try {
      const { base64, filename } = payload || {};
      if (!base64) throw new Error('No base64 data provided');
      const inputPdf = path.join(os.tmpdir(), `verify_in_${Date.now()}.pdf`);
      const outputDocx = path.join(os.tmpdir(), `verify_out_${Date.now()}.docx`);
      fs.writeFileSync(inputPdf, Buffer.from(base64, 'base64'));

      const candidateBins = [
        path.resolve(WORD_ROOT, '../conversion_service/.venv/bin/python'),
        path.resolve(WORD_ROOT, '../conversion_service/.venv/bin/python3'),
        'python3'
      ];
      const pythonBin = candidateBins.find((p) => fs.existsSync(p)) || 'python3';
      const scriptPath = path.resolve(WORD_ROOT, '../conversion_service/convert_pdf_to_docx.py');

      await new Promise((resolve, reject) => {
        execFile(
          pythonBin,
          [scriptPath, inputPdf, outputDocx],
          { maxBuffer: 50 * 1024 * 1024 },
          (error, stdout, stderr) => {
            try { fs.unlinkSync(inputPdf); } catch {}
            if (error) return reject(new Error(stderr || stdout || error.message));
            if (!fs.existsSync(outputDocx)) return reject(new Error('DOCX output file was not generated'));
            resolve();
          }
        );
      });

      const docxBuffer = fs.readFileSync(outputDocx);
      try { fs.unlinkSync(outputDocx); } catch {}
      return {
        success: true,
        docxBase64: docxBuffer.toString('base64'),
        filename: path.basename(filename || 'document.pdf').replace(/\.[^/.]+$/, '') + '.docx'
      };
    } catch (err) {
      console.error('convert-pdf-to-docx error:', err?.message || err);
      return { success: false, error: err?.message || String(err) };
    }
  });

  session.defaultSession.on('will-download', (event) => event.preventDefault());

  const readActiveDocument = async () =>
    JSON.parse(
      await win.webContents.executeJavaScript(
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
      )
    );

  /** Exports the document to a real Word file through the Backstage. */
  const exportDocx = async (dir) => {
    fs.mkdirSync(dir, { recursive: true });
    process.env.OFFICE_STUDIO_EXPORT_DIR = dir;
    await win.webContents.executeJavaScript(
      `(async () => {
        const byText = (sel, txt) => Array.from(document.querySelectorAll(sel)).find(e => (e.textContent || '').includes(txt));
        const fileBtn = document.querySelector('.file-tab-btn') || byText('button', 'File');
        if (!fileBtn) throw new Error('File tab not found');
        fileBtn.click();
        await new Promise(r => setTimeout(r, 700));
        const exportNav = byText('button', 'Export');
        if (!exportNav) throw new Error('Export nav not found');
        exportNav.click();
        await new Promise(r => setTimeout(r, 700));
        const card = document.querySelector('[data-testid="export-docx-card"]');
        if (!card) throw new Error('Word export card not found');
        card.click();
        return true;
      })()`
    );

    const file = await waitFor(
      () => {
        const files = fs.readdirSync(dir).filter(f => f.endsWith('.docx'));
        return files.length > 0 ? path.join(dir, files[0]) : false;
      },
      { label: 'the exported Word document', timeout: 60000 }
    );

    // Leave the Backstage so the next conversion starts from the editor.
    await win.webContents.executeJavaScript(
      `(() => {
        const back = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Back to Document'));
        if (back) back.click();
        return true;
      })()`
    );

    const zip = await JSZip.loadAsync(fs.readFileSync(file));
    const documentXml = await zip.file('word/document.xml').async('text');
    const media = Object.keys(zip.files).filter(f => f.startsWith('word/media/') && !f.endsWith('/'));
    const text = (documentXml.match(/<w:t[^>]*>[\s\S]*?<\/w:t>/g) || [])
      .map(t => t.replace(/<[^>]+>/g, ''))
      .join(' ');

    return {
      file,
      size: fs.statSync(file).size,
      documentXml,
      media,
      text
    };
  };

  /** Opens the sample PDF, picks a mode in the dialog and waits for the result. */
  const runConversion = async (modeLabel) => {
    const base64 = fs.readFileSync(SAMPLE_PDF).toString('base64');
    const pre = await win.webContents.executeJavaScript(
      `(() => { return {
        hasLoader: typeof window.__wordLoadFile,
        dialogH2: !!Array.from(document.querySelectorAll('h2')).find(h => (h.textContent||'').includes('Convert PDF to Word')),
        convertBtn: !!Array.from(document.querySelectorAll('button')).find(b => (b.textContent||'').trim() === 'Convert to Word'),
        openBtn: !!Array.from(document.querySelectorAll('button')).find(b => (b.textContent||'').trim() === 'Open in Editor'),
        title: (document.querySelector('.doc-title-input') || {}).value || (document.querySelector('.window-title-filename') || {}).textContent || ''
      }; })()`
    );
    console.log('    before open:', JSON.stringify(pre));
    await win.webContents.executeJavaScript(
      `window.__wordLoadFile(${JSON.stringify('report.pdf')}, ${JSON.stringify(base64)})`
    );
    await sleep(1200);
    const post = await win.webContents.executeJavaScript(
      `(() => { return {
        dialogH2: !!Array.from(document.querySelectorAll('h2')).find(h => (h.textContent||'').includes('Convert PDF to Word')),
        convertBtn: !!Array.from(document.querySelectorAll('button')).find(b => (b.textContent||'').trim() === 'Convert to Word'),
        openBtn: !!Array.from(document.querySelectorAll('button')).find(b => (b.textContent||'').trim() === 'Open in Editor'),
        hasExtractCard: !!Array.from(document.querySelectorAll('div')).find(d => (d.textContent||'').trim() === 'Extract the text')
      }; })()`
    );
    console.log('    after open:', JSON.stringify(post));

    await waitFor(
      () =>
        win.webContents.executeJavaScript(
          `(() => { return Array.from(document.querySelectorAll('h2')).some(h => (h.textContent || '').includes('Convert PDF to Word')); })()`
        ),
      { label: 'the conversion dialog', timeout: 30000 }
    );

    await win.webContents.executeJavaScript(
      `(async () => {
        // The innermost element that carries the label - clicking it reaches
        // the card that holds the mode.
        const candidates = Array.from(document.querySelectorAll('div'))
          .filter(e => (e.textContent || '').trim().startsWith(${JSON.stringify(modeLabel)}))
          .sort((a, b) => (a.textContent || '').length - (b.textContent || '').length);
        const card = candidates[0];
        if (!card) {
          const h2 = Array.from(document.querySelectorAll('h2')).find(h => (h.textContent || '').includes('Convert PDF to Word'));
          const panel = h2 ? (h2.closest('div[style*="border-radius"]') || h2.parentElement) : null;
          return { error: 'mode card not found', dialog: panel ? (panel.innerText || '').slice(0, 300) : 'NO DIALOG' };
        }
        card.click();
        await new Promise(r => setTimeout(r, 300));
        const convert = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Convert to Word');
        if (!convert) return { error: 'Convert to Word button not found' };
        convert.click();
        return { ok: true };
      })()`
    ).then((outcome) => {
      if (outcome && outcome.error) {
        throw new Error(`${outcome.error} | dialog: ${String(outcome.dialog || '').replace(/\s+/g, ' ').slice(0, 300)}`);
      }
    });

    await waitFor(
      () =>
        win.webContents.executeJavaScript(
          `(() => {
            const open = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Open in Editor');
            if (!open) return false;
            const h2 = Array.from(document.querySelectorAll('h2')).find(h => (h.textContent || '').includes('Convert PDF to Word'));
            return Boolean(h2);
          })()`
        ),
      { label: 'the conversion result', timeout: 180000 }
    );

    await win.webContents.executeJavaScript(
      `(() => {
        const open = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Open in Editor');
        open.click();
        return true;
      })()`
    );

    await waitFor(
      () =>
        win.webContents.executeJavaScript(
          `(() => { return document.querySelectorAll('.office-word-page').length > 0; })()`
        ),
      { label: 'the converted document', timeout: 60000 }
    );

    const doc = await readActiveDocument();
    const docx = await exportDocx(path.join(EXPORT_ROOT, modeLabel.replace(/\W+/g, '-').toLowerCase()));
    return { doc, docx };
  };

  try {
    if (!fs.existsSync(DIST_INDEX)) {
      throw new Error(`Word build missing at ${DIST_INDEX}. Run "npm run build" in word/ first.`);
    }

    await win.loadFile(DIST_INDEX, { timeout: 30000 });
    await waitFor(
      () => win.webContents.executeJavaScript('typeof window.loadFilePayload === "function"'),
      { label: 'Word app mount', timeout: 30000 }
    );

    // The source text, read straight from the PDF, is the yardstick for both modes.
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const pdfBytes = new Uint8Array(fs.readFileSync(SAMPLE_PDF));
    const pdf = await pdfjs.getDocument({ data: pdfBytes, useSystemFonts: true }).promise;
    let sourcePageText = '';
    const sourcePages = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const vp = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      sourcePageText += text + '\n';
      sourcePages.push({ widthPt: vp.width, heightPt: vp.height });
    }

    section('SOURCE PDF');
    check('The sample PDF has the expected pages', pdf.numPages === 2, `${pdf.numPages} pages, A4`);
    check(
      'The source PDF carries readable text',
      wordTokens(sourcePageText).length > 40,
      `${wordTokens(sourcePageText).length} words`
    );

    // ---------------------------------------------------------------- MODE A
    section('MODE 1 — EXTRACT THE TEXT (neat & editable)');
    const neatRun = await runConversion('Extract the text');
    const neat = neatRun.doc;
    const neatDocx = neatRun.docx;
    const neatHtml = neat.content.html || '';
    const neatText = norm(neat.content.rawText || neatHtml.replace(/<[^>]+>/g, ' '));

    check(
      'The document is flowing content, not a picture of the page',
      !neatHtml.includes('data-office-page-image') && !neatHtml.includes('data-office-exact'),
      neatHtml.includes('data-office-exact') ? 'page containers found' : 'no page containers'
    );
    check(
      'The content is real paragraphs and headings',
      /<h1\b/i.test(neatHtml) && /<p\b/i.test(neatHtml),
      `${(neatHtml.match(/<h1\b/gi) || []).length} h1, ${(neatHtml.match(/<h2\b/gi) || []).length} h2, ${(neatHtml.match(/<p\b/gi) || []).length} paragraphs`
    );
    check(
      'The headings of the source are recognised',
      norm(neatHtml).includes('Summary') && norm(neatHtml).includes('Quarterly Engineering Report'),
      'title and section headings found'
    );
    const neatCoverage = tokenCoverage(sourcePageText, neatText);
    check(
      'All of the source text is carried over',
      neatCoverage >= 0.95,
      `${Math.round(neatCoverage * 100)}% of the source words`
    );
    check(
      'Both pages of the source are in the document',
      neat.pageCount === 2 || (neatHtml.match(/office-page-break/g) || []).length >= 1,
      `pageCount ${neat.pageCount}`
    );
    const neatTables = (neatHtml.match(/<table\b/gi) || []).length;
    check(
      'The ruled table of the source becomes a real editable table',
      neatTables >= 1,
      `${neatTables} table(s)`
    );
    check(
      'The text is not wrapped in layout tables',
      !/<table\b[^>]*>[\s\S]*?<td\b[^>]*>[\s\S]*?<table\b/i.test(neatHtml),
      neatTables >= 1 ? 'no table inside a table' : 'no tables at all'
    );

    section('MODE 1 — THE EXPORTED WORD FILE');
    const neatHeading1 = (neatDocx.documentXml.match(/w:pStyle w:val="Heading1"/g) || []).length;
    const neatHeading2 = (neatDocx.documentXml.match(/w:pStyle w:val="Heading2"/g) || []).length;
    check(
      'The Word file carries real headings',
      neatHeading1 >= 1 && neatHeading2 >= 1,
      `${neatHeading1} Heading 1, ${neatHeading2} Heading 2`
    );
    check(
      'The Word file carries the table',
      (neatDocx.documentXml.match(/<w:tbl>/g) || []).length >= 1,
      `${(neatDocx.documentXml.match(/<w:tbl>/g) || []).length} table(s)`
    );
    check(
      'The coloured band travels with its light text',
      /w:fill="164379"/i.test(neatDocx.documentXml),
      'the title band is shaded in the Word file'
    );
    const neatDocxCoverage = tokenCoverage(sourcePageText, neatDocx.text);
    check(
      'The Word file carries all of the source text',
      neatDocxCoverage >= 0.95,
      `${Math.round(neatDocxCoverage * 100)}% of the source words in ${path.basename(neatDocx.file)}`
    );
    const neatPageBreaks = (neatDocx.documentXml.match(/<w:br\b[^>]*w:type="page"/g) || []).length;
    check(
      'The editable Word export preserves the source page count',
      neatPageBreaks >= pdf.numPages - 1,
      `${neatPageBreaks} explicit page break(s) for ${pdf.numPages} source pages`
    );

    // ---------------------------------------------------------------- MODE B
    section('MODE 2 — KEEP IT EXACTLY AS THE PDF');
    const exactRun = await runConversion('Keep it exactly as the PDF');
    const exact = exactRun.doc;
    const exactDocx = exactRun.docx;
    const exactHtml = exact.content.html || '';

    const pageImages = [...exactHtml.matchAll(/data-office-page-image="1"[^>]*src="([^"]+)"/g)].map((m) => m[1]);
    check(
      'Every PDF page is reproduced as a picture of that page',
      pageImages.length === pdf.numPages,
      `${pageImages.length} page pictures for ${pdf.numPages} PDF pages`
    );
    check(
      'The pages are marked as exact-layout pages',
      exactHtml.includes('data-office-exact="1"') && exactHtml.includes('data-page-raster="1"'),
      'page containers carry the page picture'
    );

    const exactText = norm(exact.content.rawText || '');
    const exactCoverage = tokenCoverage(sourcePageText, exactText);
    check(
      'The text of the source is still there and selectable',
      exactCoverage >= 0.95,
      `${Math.round(exactCoverage * 100)}% of the source words`
    );

    section('MODE 2 — THE EXPORTED WORD FILE');
    const exactDrawings = (exactDocx.documentXml.match(/<w:drawing>/g) || []).length;
    check(
      'The Word file holds a picture of every page',
      exactDocx.media.length === pdf.numPages && exactDrawings >= pdf.numPages,
      `${exactDocx.media.length} page picture(s), ${exactDrawings} drawing(s) in ${path.basename(exactDocx.file)}`
    );
    const exactDocxCoverage = tokenCoverage(sourcePageText, exactDocx.text);
    check(
      'The Word file still carries the source text',
      exactDocxCoverage >= 0.95,
      `${Math.round(exactDocxCoverage * 100)}% of the source words`
    );
    const exactPageBreaks = (exactDocx.documentXml.match(/<w:br\b[^>]*w:type="page"/g) || []).length;
    check(
      'The exact Word export places each page image on its own page',
      exactPageBreaks >= pdf.numPages - 1,
      `${exactPageBreaks} explicit page break(s) for ${pdf.numPages} page image(s)`
    );
    const extents = [...exactDocx.documentXml.matchAll(/<wp:extent\b[^>]*cx="(\d+)"[^>]*cy="(\d+)"/g)]
      .slice(0, pdf.numPages).map((match) => [Number(match[1]), Number(match[2])]);
    const dimensionWithinFivePercent = extents.length === pdf.numPages && extents.every(([width, height]) =>
      Math.abs(width / 12700 - sourcePages[0].widthPt) <= sourcePages[0].widthPt * 0.05 &&
      Math.abs(height / 12700 - sourcePages[0].heightPt) <= sourcePages[0].heightPt * 0.05
    );
    check(
      'Exported page image dimensions match the PDF within 5%',
      dimensionWithinFivePercent,
      `${extents.length} page image extent(s) compared with ${sourcePages[0].widthPt}×${sourcePages[0].heightPt} pt`
    );

    // The reproduced page is measured against the geometry of the source page.
    const imageInfo = await win.webContents.executeJavaScript(
      `(async () => {
        const urls = ${JSON.stringify(pageImages)};
        const out = [];
        for (const url of urls) {
          const img = new Image();
          await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const sample = (x, y) => {
            const d = ctx.getImageData(x, y, 1, 1).data;
            return [d[0], d[1], d[2]];
          };
          // The colour that covers the region most is the one that matters -
          // an average would be dragged around by the text on top of it.
          const region = (x0, y0, x1, y1) => {
            const data = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
            const buckets = new Map();
            let total = 0;
            for (let i = 0; i < data.length; i += 4) {
              const key = (data[i] >> 3) + ',' + (data[i + 1] >> 3) + ',' + (data[i + 2] >> 3);
              const entry = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
              entry.count++; entry.r += data[i]; entry.g += data[i + 1]; entry.b += data[i + 2];
              buckets.set(key, entry);
              total++;
            }
            let best = null;
            buckets.forEach((entry) => { if (!best || entry.count > best.count) best = entry; });
            return {
              color: [Math.round(best.r / best.count), Math.round(best.g / best.count), Math.round(best.b / best.count)],
              share: best.count / total
            };
          };
          out.push({
            width: img.naturalWidth,
            height: img.naturalHeight,
            band: region(200, 90, 1000, 190),
            belowBand: region(200, 260, 1000, 340),
            tableHeader: region(700, 450, 1000, 490)
          });
        }
        return out;
      })()`
    );

    const first = imageInfo[0] || {};
    const expectedWidth = Math.round(sourcePages[0].widthPt * 2);
    const expectedHeight = Math.round(sourcePages[0].heightPt * 2);
    check(
      'The reproduced page has the size of the source page',
      first.width === expectedWidth && first.height === expectedHeight,
      `${first.width}x${first.height}px for a ${sourcePages[0].widthPt}x${sourcePages[0].heightPt}pt page`
    );

    const near = (color, expected, tol = 26) =>
      Math.abs(color[0] - expected[0]) <= tol &&
      Math.abs(color[1] - expected[1]) <= tol &&
      Math.abs(color[2] - expected[2]) <= tol;
    const describe = (region) =>
      region ? `rgb(${region.color.join(',')}) over ${Math.round(region.share * 100)}% of the area` : 'n/a';
    // The blue band of the sample page (PDF colour 0.086 0.263 0.475).
    check(
      'The coloured band of the page is reproduced',
      Boolean(first.band) && near(first.band.color, [22, 60, 121], 22) && first.band.share > 0.5,
      `band: ${describe(first.band)}`
    );
    check(
      'The white area under the band is reproduced',
      Boolean(first.belowBand) && near(first.belowBand.color, [255, 255, 255], 10) && first.belowBand.share > 0.6,
      `area: ${describe(first.belowBand)}`
    );
    check(
      'The shaded table header is reproduced',
      Boolean(first.tableHeader) && near(first.tableHeader.color, [217, 222, 230], 18) && first.tableHeader.share > 0.5,
      `table header: ${describe(first.tableHeader)}`
    );

    section('RUNTIME');
    check(
      'No renderer errors during the conversions',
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
