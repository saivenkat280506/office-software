/**
 * End-to-end verification for the two paths a user actually cares about:
 *
 *   1. Opening a real .pptx inside Deck  -> the deck must land in the editor
 *      with the source text, geometry and slide count intact.
 *   2. Exporting that deck to PDF        -> a valid PDF with one page per
 *      slide, 16:9 page size, and real (non-blank) content per page.
 *
 * The app runs for real (Electron renderer, production bundle), the import goes
 * through the same code path the UI uses, and the PDF is produced by clicking
 * the real Backstage export button.  Everything is checked by computation -
 * no screenshots and no eyeballing.
 *
 * Run with:  npx electron test/verify-pptx-open-and-pdf.mjs
 */
import { app, BrowserWindow, ipcMain, session } from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DECK_ROOT = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const { registerSaveFileHandler } = require('../electron/save-file.cjs');
const DIST_INDEX = path.join(DECK_ROOT, 'dist', 'index.html');
const SAMPLE_PPTX = path.join(DECK_ROOT, 'samples', 'Eating Healthy - Vegetarian Lifestyle.pptx');
const OUT_PDF = process.env.DECK_PDF_OUT || '/tmp/deck-export.pdf';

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

const decodeEntities = (s) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&amp;/g, '&');

const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();

/**
 * Builds a deck the way PowerPoint itself writes one: the slide carries
 * placeholder shapes WITHOUT a transform, so the geometry has to be inherited
 * from the slide layout (which in turn overrides the master), and the font
 * sizes come from the master's text styles.
 *
 * This is the case that a deck produced by a generator (every shape has an
 * explicit position) never exercises.
 */
async function buildPowerPointStyleFixture() {
  const NS_A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  const NS_P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
  const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

  const placeholder = (id, name, phType, phIdx, off, ext, text, extraSpPr = '') => `
        <p:sp>
          <p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="${phType}"${phIdx ? ` idx="${phIdx}"` : ''}/></p:nvPr></p:nvSpPr>
          <p:spPr>${off ? `<a:xfrm><a:off x="${off[0]}" y="${off[1]}"/><a:ext cx="${ext[0]}" cy="${ext[1]}"/></a:xfrm>` : ''}${extraSpPr}</p:spPr>
          <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:txBody>
        </p:sp>`;

  const theme = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="${NS_A}" name="Fixture"><a:themeElements><a:clrScheme name="Fixture">
  <a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
  <a:dk2><a:srgbClr val="1F1F1F"/></a:dk2><a:lt2><a:srgbClr val="F2F2F2"/></a:lt2>
  <a:accent1><a:srgbClr val="2E74B5"/></a:accent1><a:accent2><a:srgbClr val="ED7D31"/></a:accent2>
  <a:accent3><a:srgbClr val="A5A5A5"/></a:accent3><a:accent4><a:srgbClr val="FFC000"/></a:accent4>
  <a:accent5><a:srgbClr val="5B9BD5"/></a:accent5><a:accent6><a:srgbClr val="70AD47"/></a:accent6>
  <a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink>
</a:clrScheme><a:fontScheme name="Fixture"><a:majorFont><a:latin typeface="Calibri Light"/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/></a:minorFont></a:fontScheme><a:fmtScheme name="Fixture"><a:fillStyleLst/><a:lnStyleLst/><a:effectStyleLst/><a:bgFillStyleLst/></a:fmtScheme></a:themeElements></a:theme>`;

  const master = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="${NS_A}" xmlns:r="${NS_R}" xmlns:p="${NS_P}"><p:cSld><p:spTree>
  <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
  <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
  ${placeholder(2, 'Title Placeholder 1', 'title', null, [838200, 365125], [10515600, 1325563], '')}
  ${placeholder(3, 'Content Placeholder 2', 'body', 1, [838200, 1825625], [10515600, 4351338], '')}
</p:spTree></p:cSld>
<p:txStyles>
  <p:titleStyle><a:lvl1pPr><a:defRPr sz="4400"/></a:lvl1pPr></p:titleStyle>
  <p:bodyStyle><a:lvl1pPr><a:defRPr sz="2800"/></a:lvl1pPr></p:bodyStyle>
  <p:otherStyle><a:lvl1pPr><a:defRPr sz="1800"/></a:lvl1pPr></p:otherStyle>
</p:txStyles></p:sldMaster>`;

  const layout = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="${NS_A}" xmlns:r="${NS_R}" xmlns:p="${NS_P}" type="obj" preserve="1"><p:cSld name="Title and Content"><p:spTree>
  <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
  <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
  ${placeholder(2, 'Title Placeholder 1', 'title', null, [1143000, 800100], [9906000, 1143000], '')}
  ${placeholder(3, 'Content Placeholder 2', 'body', 1, [1143000, 2159000], [9906000, 3810000], '')}
</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;

  const slide = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="${NS_A}" xmlns:r="${NS_R}" xmlns:p="${NS_P}"><p:cSld><p:spTree>
  <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
  <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
  ${placeholder(2, 'Title 1', 'title', null, null, null, 'Quarterly Business Review')}
  ${placeholder(3, 'Content Placeholder 2', 'body', 1, null, null, 'Revenue grew 24% across every region this quarter.')}
</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;

  const zip = new JSZip();
  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
</Types>`);
  zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="${REL}/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`);
  zip.file('ppt/presentation.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="${NS_A}" xmlns:r="${NS_R}" xmlns:p="${NS_P}">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`);
  zip.file('ppt/_rels/presentation.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="${REL}/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  <Relationship Id="rId2" Type="${REL}/slide" Target="slides/slide1.xml"/>
  <Relationship Id="rId3" Type="${REL}/theme" Target="theme/theme1.xml"/>
</Relationships>`);
  zip.file('ppt/slideMasters/slideMaster1.xml', master);
  zip.file('ppt/slideMasters/_rels/slideMaster1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="${REL}/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="${REL}/theme" Target="../theme/theme1.xml"/>
</Relationships>`);
  zip.file('ppt/slideLayouts/slideLayout1.xml', layout);
  zip.file('ppt/slideLayouts/_rels/slideLayout1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="${REL}/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`);
  zip.file('ppt/slides/slide1.xml', slide);
  zip.file('ppt/slides/_rels/slide1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="${REL}/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`);
  zip.file('ppt/theme/theme1.xml', theme);

  return zip.generateAsync({ type: 'nodebuffer' });
}

/** Reads the source deck straight out of the .pptx package. */
async function readSourceDeck(file) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  const slideNames = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => Number(a.match(/(\d+)\.xml$/)[1]) - Number(b.match(/(\d+)\.xml$/)[1]));

  const slides = [];
  for (const name of slideNames) {
    const xml = await zip.files[name].async('text');
    const runs = [...xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map((m) => decodeEntities(m[1]));
    const pictures = (xml.match(/<p:pic>/g) || []).length;
    const tables = (xml.match(/<a:tbl>/g) || []).length;
    slides.push({ name, runs, pictures, tables });
  }

  const presentationXml = await zip.files['ppt/presentation.xml']?.async('text');
  const size = presentationXml?.match(/<p:sldSz[^>]*cx="(\d+)"[^>]*cy="(\d+)"/);
  return {
    slides,
    mediaCount: Object.keys(zip.files).filter((n) => /^ppt\/media\//.test(n) && !n.endsWith('/')).length,
    notesCount: Object.keys(zip.files).filter((n) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n)).length,
    size: size ? { cx: Number(size[1]), cy: Number(size[2]) } : null
  };
}

app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu');

// Every run gets a throwaway profile. A shared profile would keep the IndexedDB
// of the previous run, and a stale document could then satisfy a lookup.
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'deck-verify-')));
const EXPORT_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-exports-'));
// The export writes through the desktop app's own save handler. The handler
// skips the native dialog when this variable is set.
process.env.OFFICE_STUDIO_EXPORT_DIR = EXPORT_DIR;

app.whenReady().then(async () => {
  const consoleErrors = [];
  registerSaveFileHandler(ipcMain, () => win);
  // The app talks to the main process while it starts up. The harness owns
  // that process, so the channels the preload exposes are answered here.
  ipcMain.handle('get-opened-file', () => null);
  ipcMain.handle('window-is-maximized', () => false);

  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(DECK_ROOT, 'electron', 'preload.cjs')
    }
  });

  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 3 && !message.includes('Electron Security Warning') && !message.includes('DevTools')) {
      consoleErrors.push(message);
    }
  });

  // The export writes the PDF through the app's own save handler, so no
  // download reaches the download folder. This is only a safety net.
  session.defaultSession.on('will-download', (event) => event.preventDefault());

  try {
    if (!fs.existsSync(DIST_INDEX)) {
      throw new Error(`Deck build missing at ${DIST_INDEX}. Run "npm run build" in deck/ first.`);
    }

    section('BOOT');
    await win.loadFile(DIST_INDEX);
    await waitFor(
      () => win.webContents.executeJavaScript('typeof window.__deckLoadFile === "function"'),
      { label: 'Deck app mount', timeout: 30000 }
    );
    check('Deck app boots into the renderer', true);

    section('OPEN THE .pptx');
    const source = await readSourceDeck(SAMPLE_PPTX);
    const base64 = fs.readFileSync(SAMPLE_PPTX).toString('base64');
    await win.webContents.executeJavaScript(
      `window.__deckLoadFile(${JSON.stringify(path.basename(SAMPLE_PPTX))}, ${JSON.stringify(base64)})`
    );

    const thumbnailCount = await waitFor(
      () =>
        win.webContents.executeJavaScript(
          `(() => { const n = document.querySelectorAll('.ppt-thumbnail-item').length; return n > 0 ? n : 0; })()`
        ),
      { label: 'editor view with slide thumbnails', timeout: 30000 }
    );
    check('Opening the .pptx lands in the editor', thumbnailCount > 0, `${thumbnailCount} slide thumbnails`);

    const modelJson = await win.webContents.executeJavaScript(
      `(async () => {
        const db = await new Promise((res, rej) => {
          const r = indexedDB.open('DeckStudioDB', 2);
          r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
        });
        const docs = await new Promise((res, rej) => {
          const tx = db.transaction('documents', 'readonly');
          const q = tx.objectStore('documents').getAll();
          q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
        });
        // The app remembers which deck is on screen - that is the imported one.
        const activeId = localStorage.getItem('deck_last_active_doc_id');
        const doc = docs.find(d => d.meta && d.meta.id === activeId) ||
          docs.filter(d => d.meta && String(d.meta.id).startsWith('ppt_'))
            .sort((a, b) => b.meta.updatedAt - a.meta.updatedAt)[0] ||
          docs.sort((a, b) => b.meta.updatedAt - a.meta.updatedAt)[0];
        return JSON.stringify(doc);
      })()`
    );
    const model = JSON.parse(modelJson);
    const slides = model.content.slides;

    check(
      'The document on screen is the deck that was opened',
      model.meta.title === path.basename(SAMPLE_PPTX, '.pptx'),
      `"${model.meta.title}"`
    );

    check(
      'Every source slide is imported',
      slides.length === source.slides.length,
      `source ${source.slides.length}, imported ${slides.length}`
    );

    section('IMPORT FIDELITY');
    let missingRuns = 0;
    let totalRuns = 0;
    const missingSamples = [];
    slides.forEach((slide, i) => {
      const slideText = norm(slide.objects.map((o) => o.text || '').join(' '));
      for (const run of source.slides[i]?.runs || []) {
        const needle = norm(run);
        if (!needle) continue;
        totalRuns++;
        if (!slideText.includes(needle)) {
          missingRuns++;
          if (missingSamples.length < 5) missingSamples.push(`slide ${i + 1}: "${needle.slice(0, 60)}"`);
        }
      }
    });
    check(
      'All source text runs survive the import',
      missingRuns === 0,
      missingRuns === 0
        ? `${totalRuns} text runs matched`
        : `${missingRuns}/${totalRuns} missing -> ${missingSamples.join(' | ')}`
    );

    const allObjects = slides.flatMap((s) => s.objects);
    const outOfBounds = allObjects.filter(
      (o) => o.x < -2 || o.y < -2 || o.x + o.width > 962 || o.y + o.height > 542
    );
    check(
      'Imported objects stay inside the slide canvas',
      outOfBounds.length === 0,
      outOfBounds.length === 0 ? `${allObjects.length} objects` : `${outOfBounds.length} out of bounds`
    );

    const collapsed = slides.filter((slide) => {
      const textBoxes = slide.objects.filter((o) => (o.text || '').trim());
      if (textBoxes.length < 2) return false;
      const positions = new Set(textBoxes.map((o) => `${Math.round(o.x)},${Math.round(o.y)}`));
      return positions.size <= 1;
    });
    check(
      'Text placeholders do not collapse onto one spot',
      collapsed.length === 0,
      collapsed.length === 0 ? 'all slides keep distinct text positions' : `collapsed on slides ${collapsed.map((s) => slides.indexOf(s) + 1).join(', ')}`
    );

    const zeroSized = allObjects.filter((o) => !o.width || !o.height);
    check(
      'No imported object is zero-sized',
      zeroSized.length === 0,
      zeroSized.length === 0 ? `${allObjects.length} objects` : `${zeroSized.length} without size`
    );

    const fontSizes = allObjects.filter((o) => (o.text || '').trim()).map((o) => o.fontSize || 0);
    const badFont = fontSizes.filter((s) => s <= 0 || s > 200);
    check(
      'Imported text carries a usable font size',
      badFont.length === 0,
      badFont.length === 0
        ? `range ${Math.min(...fontSizes).toFixed(0)}-${Math.max(...fontSizes).toFixed(0)}px`
        : `${badFont.length} bad sizes`
    );

    const notesWithText = slides.filter((s) => (s.notes || '').trim().length > 0).length;
    check(
      'Speaker notes are imported',
      notesWithText === source.notesCount,
      `source ${source.notesCount}, imported ${notesWithText}`
    );

    section('EDITOR RENDER');
    const domReport = await win.webContents.executeJavaScript(
      `(() => {
        const items = Array.from(document.querySelectorAll('#pdf-export-all-slides .pdf-slide-render-item'));
        return items.map((item) => {
          const base = item.getBoundingClientRect();
          const objs = Array.from(item.querySelectorAll('.slide-obj')).map((el) => {
            const r = el.getBoundingClientRect();
            return {
              left: r.left - base.left, top: r.top - base.top, width: r.width, height: r.height,
              text: (el.innerText || '').trim()
            };
          });
          return { count: objs.length, objs };
        });
      })()`
    );
    const expectedSlides = slides.map((s) => s.objects.length);
    const domCounts = domReport.map((d) => d.count);
    check(
      'Every slide renders all of its objects on the canvas',
      domCounts.length === expectedSlides.length && domCounts.every((c, i) => c === expectedSlides[i]),
      `rendered ${domCounts.join('/')} vs model ${expectedSlides.join('/')}`
    );

    let drift = 0;
    let maxDrift = 0;
    domReport.forEach((rendered, i) => {
      const modelSlide = slides[i];
      if (!modelSlide) return;
      rendered.objs.forEach((el, j) => {
        const m = modelSlide.objects[j];
        if (!m) return;
        const dx = Math.abs(el.left - m.x);
        const dy = Math.abs(el.top - m.y);
        const dw = Math.abs(el.width - m.width);
        const dh = Math.abs(el.height - m.height);
        const worst = Math.max(dx, dy, dw, dh);
        if (worst > 1) {
          drift++;
          maxDrift = Math.max(maxDrift, worst);
        }
      });
    });
    check(
      'Rendered geometry matches the imported model',
      drift === 0,
      drift === 0 ? 'no drift' : `${drift} objects off by up to ${maxDrift.toFixed(1)}px`
    );

    section('PDF EXPORT');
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
        const pdfCard = byText('h3', 'PDF Document');
        if (!pdfCard) throw new Error('PDF export card not found');
        pdfCard.click();
        return true;
      })()`
    );

    const pdfBase64 = await waitFor(
      () =>
        win.webContents.executeJavaScript(
          `(async () => {
            const blob = window.__lastExportedPdfBlob;
            if (!blob) return null;
            const bytes = new Uint8Array(await blob.arrayBuffer());
            let binary = '';
            const chunk = 0x8000;
            for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
            return btoa(binary);
          })()`
        ),
      { label: 'exported PDF blob', timeout: 60000 }
    );

    const pdfBytes = Buffer.from(pdfBase64, 'base64');
    fs.writeFileSync(OUT_PDF, pdfBytes);
    check('Backstage PDF export produces a PDF', pdfBytes.length > 1000, `${(pdfBytes.length / 1024).toFixed(0)} kB`);

    // The desktop app writes the export through its own save handler - the
    // file has to end up on disk under the name of the deck.
    const exportedFile = await waitFor(
      () => fs.readdirSync(EXPORT_DIR).find((f) => f.endsWith('.pdf')) || null,
      { label: 'exported PDF file', timeout: 30000 }
    );
    const exportedPath = path.join(EXPORT_DIR, exportedFile);
    const exportedBytes = fs.readFileSync(exportedPath);
    check(
      'The exported file keeps the deck name',
      exportedFile === `${path.basename(SAMPLE_PPTX, '.pptx')}.pdf`,
      `"${exportedFile}"`
    );
    check(
      'The exported file is a complete PDF',
      exportedBytes.subarray(0, 5).toString() === '%PDF-' && exportedBytes.subarray(-1024).includes('%%EOF'),
      `${(exportedBytes.length / 1024).toFixed(0)} kB`
    );
    check(
      'The file on disk matches the exported PDF',
      exportedBytes.length === pdfBytes.length,
      `${exportedBytes.length} vs ${pdfBytes.length} bytes`
    );

    // --- verify the PDF itself -------------------------------------------
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const pdf = await pdfjs.getDocument({
      data: new Uint8Array(pdfBytes),
      useSystemFonts: true,
      isEvalSupported: false
    }).promise;

    check(
      'PDF has one page per slide',
      pdf.numPages === slides.length,
      `${pdf.numPages} pages for ${slides.length} slides`
    );

    const sizes = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const vp = page.getViewport({ scale: 1 });
      sizes.push({ w: Math.round(vp.width), h: Math.round(vp.height) });
    }
    const wrongSize = sizes.filter((s) => Math.abs(s.w - 960) > 2 || Math.abs(s.h - 540) > 2);
    check(
      'Every PDF page is a 960x540pt (16:9) slide',
      wrongSize.length === 0,
      wrongSize.length === 0 ? `${sizes[0].w}x${sizes[0].h}pt` : `unexpected: ${JSON.stringify(wrongSize)}`
    );

    // Ink analysis: the export is a raster, so instead of reading text back we
    // look at the pixels. Every text object must have produced visible ink
    // inside its own box on the exported page.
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
      const at = (x, y) => {
        const idx = (y * width + x) * channels;
        if (kind === 3) return { r: data[idx], g: data[idx + 1], b: data[idx + 2] };
        if (kind === 2) return { r: data[idx], g: data[idx + 1], b: data[idx + 2] };
        return { r: data[idx], g: data[idx], b: data[idx] };
      };

      const slide = slides[p - 1];
      const scaleX = width / 960;
      const scaleY = height / 540;
      let checkedBoxes = 0;
      let emptyBoxes = 0;
      const emptyDetail = [];

      for (const obj of slide.objects) {
        if (!(obj.text || '').trim()) continue;
        const x0 = Math.max(0, Math.floor(obj.x * scaleX));
        const x1 = Math.min(width - 1, Math.ceil((obj.x + obj.width) * scaleX));
        const y0 = Math.max(0, Math.floor(obj.y * scaleY));
        const y1 = Math.min(height - 1, Math.ceil((obj.y + obj.height) * scaleY));
        if (x1 <= x0 || y1 <= y0) continue;
        checkedBoxes++;
        let ink = 0;
        for (let y = y0; y <= y1; y += 2) {
          for (let x = x0; x <= x1; x += 2) {
            const { r, g, b } = at(x, y);
            if (r < 235 || g < 235 || b < 235) ink++;
          }
        }
        const samples = Math.ceil((y1 - y0 + 1) / 2) * Math.ceil((x1 - x0 + 1) / 2);
        const ratio = ink / Math.max(1, samples);
        if (ratio < 0.005) {
          emptyBoxes++;
          if (emptyDetail.length < 4) {
            emptyDetail.push(`"${(obj.text || '').trim().slice(0, 40)}" (${(ratio * 100).toFixed(2)}%)`);
          }
        }
      }
      inkReport.push({ page: p, width, height, checkedBoxes, emptyBoxes, emptyDetail });
    }

    const blankPages = inkReport.filter((r) => r.error || r.emptyBoxes > 0);
    check(
      'Exported pages contain the rendered text of every slide',
      blankPages.length === 0,
      blankPages.length === 0
        ? `${inkReport.length} pages, ${inkReport.reduce((a, r) => a + r.checkedBoxes, 0)} text boxes verified`
        : blankPages
            .map((r) => `page ${r.page}: ${r.error || `${r.emptyBoxes}/${r.checkedBoxes} empty -> ${r.emptyDetail.join(', ')}`}`)
            .join(' | ')
    );

    const renderSize = inkReport[0] ? `${inkReport[0].width}x${inkReport[0].height}` : 'n/a';
    check('Exported pages are rasterised at 2x slide resolution', renderSize === '1920x1080', renderSize);

    section('POWERPOINT-STYLE PLACEHOLDER INHERITANCE');
    const fixtureTitle = `PowerPoint Placeholder Fixture ${Date.now()}`;
    const fixtureBuffer = await buildPowerPointStyleFixture();
    await win.webContents.executeJavaScript(
      `window.__deckLoadFile(${JSON.stringify(`${fixtureTitle}.pptx`)}, ${JSON.stringify(fixtureBuffer.toString('base64'))})`
    );
    await waitFor(
      () =>
        win.webContents.executeJavaScript(
          `(async () => {
            const db = await new Promise((res, rej) => {
              const r = indexedDB.open('DeckStudioDB', 2);
              r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
            });
            const docs = await new Promise((res, rej) => {
              const tx = db.transaction('documents', 'readonly');
              const q = tx.objectStore('documents').getAll();
              q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
            });
            const doc = docs.find(d => d.meta && d.meta.title === ${JSON.stringify(fixtureTitle)});
            return doc ? doc.content.slides.length : 0;
          })()`
        ),
      { label: 'placeholder fixture import', timeout: 30000 }
    );

    const fixtureJson = await win.webContents.executeJavaScript(
      `(async () => {
        const db = await new Promise((res, rej) => {
          const r = indexedDB.open('DeckStudioDB', 2);
          r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
        });
        const docs = await new Promise((res, rej) => {
          const tx = db.transaction('documents', 'readonly');
          const q = tx.objectStore('documents').getAll();
          q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
        });
        const doc = docs.find(d => d.meta && d.meta.title === ${JSON.stringify(fixtureTitle)});
        return JSON.stringify(doc);
      })()`
    );
    const fixtureSlides = JSON.parse(fixtureJson).content.slides;
    const fixtureObjects = fixtureSlides.flatMap((s) => s.objects);
    const titleObj = fixtureObjects.find((o) => (o.text || '').includes('Quarterly Business Review'));
    const bodyObj = fixtureObjects.find((o) => (o.text || '').includes('Revenue grew 24%'));

    // The layout overrides the master, so the layout geometry is what must win.
    const expectTitle = { x: 90, y: 63, w: 780, h: 90 };
    const expectBody = { x: 90, y: 170, w: 780, h: 300 };
    const near = (a, b, tol = 1.5) => Math.abs(a - b) <= tol;

    check(
      'Title placeholder inherits the layout position',
      !!titleObj && near(titleObj.x, expectTitle.x) && near(titleObj.y, expectTitle.y) &&
        near(titleObj.width, expectTitle.w) && near(titleObj.height, expectTitle.h),
      titleObj
        ? `got ${titleObj.x.toFixed(0)},${titleObj.y.toFixed(0)} ${titleObj.width.toFixed(0)}x${titleObj.height.toFixed(0)} (want ${expectTitle.x},${expectTitle.y} ${expectTitle.w}x${expectTitle.h})`
        : 'title placeholder missing'
    );
    check(
      'Body placeholder inherits the layout position',
      !!bodyObj && near(bodyObj.x, expectBody.x) && near(bodyObj.y, expectBody.y) &&
        near(bodyObj.width, expectBody.w) && near(bodyObj.height, expectBody.h),
      bodyObj
        ? `got ${bodyObj.x.toFixed(0)},${bodyObj.y.toFixed(0)} ${bodyObj.width.toFixed(0)}x${bodyObj.height.toFixed(0)} (want ${expectBody.x},${expectBody.y} ${expectBody.w}x${expectBody.h})`
        : 'body placeholder missing'
    );
    check(
      'Placeholder font size comes from the master text styles',
      !!titleObj && near(titleObj.fontSize, 44, 0.6) && !!bodyObj && near(bodyObj.fontSize, 28, 0.6),
      `title ${titleObj ? titleObj.fontSize : 'n/a'}px, body ${bodyObj ? bodyObj.fontSize : 'n/a'}px (want 44 / 28)`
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
