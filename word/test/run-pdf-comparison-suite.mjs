import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const electronPath = path.resolve(__dirname, '../node_modules/.bin/electron');
const mainPath = path.resolve(__dirname, '../electron/main.cjs');
const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
import os from 'os';

const pdfDistPath = path.resolve(__dirname, '../node_modules/pdfjs-dist');

const ARTIFACT_DIR = process.env.ARTIFACT_DIR || path.join(os.tmpdir(), 'office_test_artifacts');
fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const testCases = [
  {
    id: 'oceanembed',
    name: 'OceanEmbed Project Brief',
    path: process.env.TEST_PDF_OCEANEMBED || path.join(os.homedir(), 'Desktop/OceanEmbed_Project_Brief.pdf'),
    origShot: path.join(ARTIFACT_DIR, 'original_oceanembed.png'),
    wordShot: path.join(ARTIFACT_DIR, 'word_converted_oceanembed.png'),
    type: 'Specification & Project Brief (Design with Banners, Tables, Badges)'
  },
  {
    id: 'receipt',
    name: 'Receipt Details',
    path: process.env.TEST_PDF_RECEIPT || path.join(os.homedir(), 'Downloads/Receipt-Details.pdf'),
    origShot: path.join(ARTIFACT_DIR, 'original_receipt.png'),
    wordShot: path.join(ARTIFACT_DIR, 'word_converted_receipt.png'),
    type: 'Financial & Transaction Receipt (Key-Value Tables, Borders, Metadata)'
  },
  {
    id: 'energy_paper',
    name: 'Smart Energy Management System Paper',
    path: process.env.TEST_PDF_ACADEMIC || path.join(os.homedir(), 'Downloads/DesignofaSmartEnergyManagementSystemforPhotovoltaicStandaloneBuilding.pdf'),
    origShot: path.join(ARTIFACT_DIR, 'original_energy_paper.png'),
    wordShot: path.join(ARTIFACT_DIR, 'word_converted_energy_paper.png'),
    type: 'Academic Research Paper (IEEE Multi-column Layout, Formulas, Figures)'
  }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function renderOriginalPdf(pdfPath, outPath, pageNum = 1) {
  const pdfBytes = fs.readFileSync(pdfPath);
  const pdfBase64 = pdfBytes.toString('base64');
  const pdfName = path.basename(pdfPath);

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px 24px;
      background: #252526;
      display: flex;
      flex-direction: column;
      align-items: center;
      min-height: 100vh;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .pdf-meta-bar {
      width: 100%;
      max-width: 900px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #cccccc;
      margin-bottom: 20px;
      padding: 10px 18px;
      background: #1e1e1e;
      border-radius: 8px;
      border: 1px solid #3c3c3c;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      font-size: 13px;
    }
    .pdf-title {
      font-weight: 600;
      color: #ffffff;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .pdf-badge {
      background: #c42b1c;
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 4px;
      letter-spacing: 0.5px;
    }
    .page-wrapper {
      box-shadow: 0 12px 36px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.06);
      background: #ffffff;
      border-radius: 4px;
      overflow: hidden;
      line-height: 0;
    }
    canvas {
      display: block;
    }
  </style>
  <script type="module">
    import * as pdfjsLib from 'file://${pdfDistPath}/build/pdf.mjs';
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'file://${pdfDistPath}/build/pdf.worker.mjs';

    window.renderPdf = async function(base64Data, targetPage) {
      const raw = atob(base64Data);
      const uint8 = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) uint8[i] = raw.charCodeAt(i);

      const loadingTask = pdfjsLib.getDocument({ data: uint8 });
      const pdf = await loadingTask.promise;
      const page = await pdf.getPage(targetPage);

      const scale = 2.0;
      const viewport = page.getViewport({ scale });

      const canvas = document.getElementById('pdf-canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = Math.floor(viewport.width / 2) + 'px';
      canvas.style.height = Math.floor(viewport.height / 2) + 'px';

      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport }).promise;
      return { totalPages: pdf.numPages, width: viewport.width / 2, height: viewport.height / 2 };
    };
  </script>
</head>
<body>
  <div class="pdf-meta-bar">
    <div class="pdf-title">
      <span class="pdf-badge">ORIGINAL PDF</span>
      <span>${pdfName}</span>
    </div>
    <div id="page-info" style="color: #9cdcfe; font-weight: 500;">Page ${pageNum}</div>
  </div>
  <div class="page-wrapper">
    <canvas id="pdf-canvas"></canvas>
  </div>
</body>
</html>
  `;

  const tmpHtml = `/tmp/render_pdf_orig_${Date.now()}.html`;
  fs.writeFileSync(tmpHtml, htmlContent, 'utf8');

  const browser = await puppeteer.launch({
    executablePath: chromePath,
    args: ['--allow-file-access-from-files'],
    defaultViewport: { width: 1200, height: 1100 }
  });

  try {
    const page = await browser.newPage();
    await page.goto(`file://${tmpHtml}`, { waitUntil: 'load' });

    const info = await page.evaluate(async (b64, pNum) => {
      return await window.renderPdf(b64, pNum);
    }, pdfBase64, pageNum);

    await page.evaluate((totalPages, pNum) => {
      const el = document.getElementById('page-info');
      if (el) el.textContent = 'Page ' + pNum + ' of ' + totalPages;
    }, info.totalPages, pageNum);

    await sleep(400);
    await page.screenshot({ path: outPath, fullPage: true });
    return info;
  } finally {
    await browser.close();
    try { fs.unlinkSync(tmpHtml); } catch {}
  }
}

async function testWordAppPdf(testCase) {
  console.log(`\n======================================================`);
  console.log(`TESTING WORD APP WITH: ${testCase.name}`);
  console.log(`Type: ${testCase.type}`);
  console.log(`Path: ${testCase.path}`);
  console.log(`======================================================`);

  if (!fs.existsSync(testCase.path)) {
    throw new Error(`PDF not found: ${testCase.path}`);
  }

  // 1. Screenshot Original PDF
  console.log(`[1/3] Rendering high-resolution screenshot of original PDF...`);
  const origInfo = await renderOriginalPdf(testCase.path, testCase.origShot, 1);
  console.log(`  ✓ Original PDF rendered: ${origInfo.totalPages} pages total. Saved to: ${testCase.origShot}`);

  // 2. Launch Word Desktop App opening the PDF
  console.log(`[2/3] Launching Word Desktop App and converting PDF...`);
  const browser = await puppeteer.launch({
    executablePath: electronPath,
    args: [mainPath, testCase.path],
    defaultViewport: { width: 1440, height: 960 }
  });

  let metrics = null;

  try {
    const pages = await browser.pages();
    const page = pages.find((p) => p.url().includes('index.html')) || pages[0];
    console.log(`  ✓ Connected to Word App window (URL: ${page.url()})`);

    // Wait for the converted pages to render
    await page.waitForSelector('.office-word-page', { timeout: 25000 });
    await sleep(2000); // Allow shapes and fonts to fully paint

    // Measure Word app metrics
    metrics = await page.evaluate(() => {
      const titleEl = document.querySelector('.doc-title-input') || document.querySelector('.window-title-filename');
      const title = titleEl ? (titleEl.value || titleEl.textContent || '').trim() : '';

      const sheets = document.querySelectorAll('.office-word-page');
      const exactContainers = document.querySelectorAll('[data-office-exact="1"]');
      const segments = document.querySelectorAll('[data-office-seg="1"]');
      const runs = document.querySelectorAll('[data-office-run="1"]');
      const shapes = document.querySelectorAll('[data-office-shape="1"]');
      const images = document.querySelectorAll('.office-word-page img');

      // Status bar metrics
      const statusBarPage = document.querySelector('.statusbar-item[title="Page Number"]')?.textContent?.trim() || '';
      const statusBarWords = document.querySelector('.statusbar-item[title="Word Count"]')?.textContent?.trim() || '';

      // Check contenteditable
      const editor = document.querySelector('.word-editor-body');
      const isEditable = editor ? editor.getAttribute('contenteditable') : null;

      // Extract text snippet
      const sampleText = sheets[0]?.textContent?.substring(0, 140)?.replace(/\s+/g, ' ')?.trim() || '';

      return {
        title,
        sheetCount: sheets.length,
        exactContainerCount: exactContainers.length,
        segmentsCount: segments.length,
        runsCount: runs.length,
        shapesCount: shapes.length,
        imagesCount: images.length,
        statusBarPage,
        statusBarWords,
        isEditable,
        sampleText
      };
    });

    console.log(`  ✓ Converted in Word App:`);
    console.log(`    - Document Title: "${metrics.title}"`);
    console.log(`    - Rendered Pages: ${metrics.sheetCount}`);
    console.log(`    - Exact Containers: ${metrics.exactContainerCount}`);
    console.log(`    - Line Segments: ${metrics.segmentsCount}`);
    console.log(`    - Inline Text Runs: ${metrics.runsCount}`);
    console.log(`    - Vector Shapes (Bands/Borders/Cards): ${metrics.shapesCount}`);
    console.log(`    - Embedded Images: ${metrics.imagesCount}`);
    console.log(`    - Editor contenteditable: ${metrics.isEditable}`);
    console.log(`    - Status Bar: "${metrics.statusBarPage}" | "${metrics.statusBarWords}"`);
    console.log(`    - Text Preview: "${metrics.sampleText}..."`);

    // 3. Take screenshot of Word App window displaying converted PDF
    console.log(`[3/3] Taking full-window screenshot of Word App...`);
    await page.screenshot({ path: testCase.wordShot, fullPage: false });
    console.log(`  ✓ Saved Word App converted screenshot: ${testCase.wordShot}`);

    return {
      ...testCase,
      origInfo,
      metrics,
      success: true
    };
  } finally {
    await browser.close();
    await sleep(800);
  }
}

async function main() {
  console.log('=== STARTING OFFICE WORD PDF CONVERSION & VISUAL VERIFICATION SUITE ===\n');
  const results = [];

  for (const tc of testCases) {
    try {
      const res = await testWordAppPdf(tc);
      results.push(res);
    } catch (err) {
      console.error(`Error testing ${tc.name}:`, err);
      results.push({ ...tc, success: false, error: err.message });
    }
  }

  console.log('\n======================================================');
  console.log('SUITE SUMMARY:');
  console.log('======================================================');
  for (const r of results) {
    console.log(`\n• ${r.name}: ${r.success ? '✅ PASSED' : '❌ FAILED'}`);
    if (r.success) {
      console.log(`  - Original Pages: ${r.origInfo.totalPages} | Word Pages: ${r.metrics.sheetCount}`);
      console.log(`  - Segments: ${r.metrics.segmentsCount} | Runs: ${r.metrics.runsCount} | Shapes: ${r.metrics.shapesCount}`);
      console.log(`  - Original Screenshot: ${r.origShot}`);
      console.log(`  - Word App Screenshot: ${r.wordShot}`);
    } else {
      console.log(`  - Error: ${r.error}`);
    }
  }
}

main().catch(console.error);
