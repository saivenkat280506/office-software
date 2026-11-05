import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';
import os from 'os';

const RAW_PASTE_DATA = `p.p1 {margin: 0.0px 0.0px 0.0px 0.0px; font: 13.0px 'Helvetica Neue'} p.p2 {margin: 0.0px 0.0px 0.0px 0.0px; font: 12.0px Helvetica; min-height: 14.0px} p.p3 {margin: 0.0px 0.0px 0.0px 0.0px; font: 13.0px 'Helvetica Neue'; min-height: 15.0px} span.Apple-tab-span {white-space:pre} table.t1 {border-collapse: collapse} td.td1 {border-style: solid; border-width: 1.0px 1.0px 1.0px 1.0px; border-color: #9a9a9a #9a9a9a #9a9a9a #9a9a9a; padding: 1.0px 5.0px 1.0px 5.0px} Problem Statement ID
26066
Problem Statement Title
OceanEmbed - Satellite Embedding-Based Deep Learning Framework for Reconstruction of Subsurface Ocean Temperature from Surface Satellite Observations.
Description
Background
Subsurface ocean temperature is a fundamental variable for understanding ocean circulation, upper-ocean heat content, stratification, climate variability, air-sea interaction and marine ecosystems. Accurate representation of the vertical ocean temperature is essential for applications such as marine heatwave monitoring, fisheries, and data assimilation, etc.
However, direct measurements of subsurface temperature remain sparse because they rely primarily on in-situ observing systems such as ARGO profiling floats, moored buoys, gliders, and ship observations. While these observations provide valuable vertical information, their spatial and temporal coverage is insufficient for generating continuous, basin-scale subsurface fields.
In contrast, satellite remote sensing provides high-resolution, continuous, and wide-swath observations of the ocean surface. Satellite-derived variables such as:
1. Sea Surface Temperature (SST)
2. Sea Surface Salinity (SSS)
3. Sea Surface Height (SSH) / Absolute Dynamic Topography (ADT)
4. Sea Surface Wind
capture surface signatures associated with subsurface dynamic and thermodynamic processes.
For example, surface height variations reflect integrated water-column density changes, SST indicates mixed-layer thermodynamics, and surface wind stress drives upper-ocean mixing and circulation.
(Insert table here)
Variable\tProduct & Resolution\tDetails
SST\tOSTIA: 0.05° , daily\thttps://doi.org/10.48670/moi-00168
SSS\tSMAP, SMOS: 0.125° , daily\thttps://doi.org/10.48670/moi-00051
SSH\tDUACS: 0.25° , daily\thttps://doi.org/10.48670/moi-00145
Currents\t0.25° , daily\thttps://podaac.jpl.nasa.gov/dataset/OSCAR_L4_OC_FINAL_V2.0
Winds\t0.25° , daily\thttps://podaac.jpl.nasa.gov/dataset/ASCATC-L2-Coastal
https://podaac.jpl.nasa.gov/dataset/CCMP_WINDS_10M6HR_L4_V3.1
Expected Output
A modular deep learning framework consisting of:
1. Spatial-temporal embedding generation for satellite data.
2. Reconstruction model predicting temperature profiles from surface observations.
3. Validation framework benchmarking against ARGO and Copernicus marine reanalysis.`;

async function runInteractiveTests() {
  console.log('=== STARTING HUMAN INTERACTIVE EDITOR SUITE ===');

  const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1440,900']
  });

  const artifactDir = process.env.ARTIFACT_DIR || path.join(os.tmpdir(), 'office_test_artifacts');
  if (!fs.existsSync(artifactDir)) {
    fs.mkdirSync(artifactDir, { recursive: true });
  }

  try {
    // ==========================================
    // 1. WORD INTERACTIVE TEST
    // ==========================================
    console.log('\n--- [TEST 1] Testing Word: Typing on Blank Page + Pasting Content ---');
    const wordPage = await browser.newPage();
    await wordPage.setViewport({ width: 1440, height: 900 });
    await wordPage.goto('http://localhost:5174/', { waitUntil: 'networkidle0' });

    // Click on blank editor body
    await wordPage.waitForSelector('.word-editor-body');
    await wordPage.click('.word-editor-body');

    // Type human header
    await wordPage.keyboard.type('Human Author Notes: Smart India Hackathon 2026');
    await wordPage.keyboard.press('Enter');

    // Paste the OceanEmbed text
    await wordPage.evaluate((text) => {
      const activeEl = document.activeElement || document.querySelector('.word-editor-body');
      const dt = new DataTransfer();
      dt.setData('text/plain', text);
      const pasteEv = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dt
      });
      activeEl.dispatchEvent(pasteEv);
    }, RAW_PASTE_DATA);

    await new Promise(r => setTimeout(r, 600));

    // Verify DOM structure in Word
    const wordStatus = await wordPage.evaluate(() => {
      const body = document.querySelector('.word-editor-body');
      const text = body ? body.innerText : '';
      const hasAuthorNotes = text.includes('Human Author Notes: Smart India Hackathon 2026');
      const hasPill = Boolean(document.querySelector('.word-editor-body [style*="border-radius"]'));
      const hasH1 = Boolean(document.querySelector('.word-editor-body h1'));
      const hasTable = Boolean(document.querySelector('.word-editor-body table'));
      const hasLinks = Boolean(document.querySelector('.word-editor-body a[href*="doi.org"]'));
      const pages = document.querySelectorAll('.office-word-page');
      const pageHeights = Array.from(pages).map(p => p.clientHeight);
      const statusText = document.querySelector('.office-statusbar')?.innerText || '';

      return {
        hasAuthorNotes,
        hasPill,
        hasH1,
        hasTable,
        hasLinks,
        pageCount: pages.length,
        pageHeights,
        statusText
      };
    });

    console.log('  ✓ Human author note preserved at top:', wordStatus.hasAuthorNotes);
    console.log('  ✓ Semantic badge pill created:', wordStatus.hasPill);
    console.log('  ✓ Semantic H1 created:', wordStatus.hasH1);
    console.log('  ✓ Dataset table created:', wordStatus.hasTable);
    console.log('  ✓ Active dataset links:', wordStatus.hasLinks);
    console.log('  ✓ Multi-page pagination count:', wordStatus.pageCount, 'pages');
    console.log('  ✓ Page heights (Letter bound: 1056px):', wordStatus.pageHeights);
    console.log('  ✓ Statusbar info:', wordStatus.statusText.replace(/\s+/g, ' '));

    await wordPage.screenshot({ path: path.join(artifactDir, 'interactive_word_1_pasted.png') });

    // Open real file into Word: Desktop PDF
    console.log('\n--- [TEST 2] Testing Word: Opening Desktop PDF File ---');
    const pdfPath = process.env.TEST_PDF_PATH || path.join(os.homedir(), 'Desktop/OceanEmbed_Project_Brief.pdf');
    if (fs.existsSync(pdfPath)) {
      const pdfBuffer = fs.readFileSync(pdfPath);
      const pdfBase64 = pdfBuffer.toString('base64');
      const pdfLoadResult = await wordPage.evaluate(async (b64, filename) => {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const file = new File([bytes], filename, { type: 'application/pdf' });
        if (window.__wordLoadFile) {
          await window.__wordLoadFile(file);
          return true;
        }
        return false;
      }, pdfBase64, 'OceanEmbed_Project_Brief.pdf');

      await new Promise(r => setTimeout(r, 1200));

      const pdfStats = await wordPage.evaluate(() => {
        const pages = document.querySelectorAll('.office-word-page');
        const statusText = document.querySelector('.office-statusbar')?.innerText || '';
        const titleInput = document.querySelector('.doc-title-input')?.value || '';
        return {
          pagesCount: pages.length,
          statusText: statusText.replace(/\s+/g, ' '),
          titleInput
        };
      });

      console.log('  ✓ PDF opened successfully:', pdfLoadResult);
      console.log('  ✓ Document title:', pdfStats.titleInput);
      console.log('  ✓ Converted page count:', pdfStats.pagesCount);
      console.log('  ✓ Statusbar:', pdfStats.statusText);

      await wordPage.screenshot({ path: path.join(artifactDir, 'interactive_word_2_pdf.png') });
    }

    // ==========================================
    // 2. DECK INTERACTIVE TEST
    // ==========================================
    console.log('\n--- [TEST 3] Testing Deck: Click-to-Edit Placeholder & New Slide ---');
    const deckPage = await browser.newPage();
    await deckPage.setViewport({ width: 1440, height: 900 });
    await deckPage.goto('http://localhost:5175/', { waitUntil: 'networkidle0' });

    await deckPage.waitForSelector('.ppt-slide-canvas');

    // Click on title box
    const titleObjSelector = '.slide-obj [contenteditable]';
    await deckPage.waitForSelector(titleObjSelector);
    
    // Focus title box and type
    await deckPage.evaluate(() => {
      const editors = document.querySelectorAll('.slide-obj [contenteditable]');
      if (editors[0]) {
        editors[0].focus();
      }
    });

    await deckPage.keyboard.type('OceanEmbed Satellite AI');

    // Focus subtitle box and type
    await deckPage.evaluate(() => {
      const editors = document.querySelectorAll('.slide-obj [contenteditable]');
      if (editors[1]) {
        editors[1].focus();
      }
    });

    await deckPage.keyboard.type('Subsurface Ocean Temperature Reconstruction');

    const typedTitleStats = await deckPage.evaluate(() => {
      const editors = document.querySelectorAll('.slide-obj [contenteditable]');
      return {
        titleText: editors[0]?.innerText || '',
        subtitleText: editors[1]?.innerText || ''
      };
    });

    console.log('  ✓ Slide 1 Title text:', JSON.stringify(typedTitleStats.titleText));
    console.log('  ✓ Slide 1 Subtitle text:', JSON.stringify(typedTitleStats.subtitleText));
    console.log('  ✓ Clean replacement without placeholder residue:', !typedTitleStats.titleText.includes('Click to add title'));

    await deckPage.screenshot({ path: path.join(artifactDir, 'interactive_deck_1_typed.png') });

    // Add New Slide (Slide 2)
    console.log('\n--- [TEST 4] Testing Deck: Adding New Slide & Smart Pasting ---');
    await deckPage.evaluate(() => {
      // Click New Slide button
      const newSlideBtn = document.querySelector('button[title*="New Slide"]') || document.querySelector('.ppt-split-button');
      if (newSlideBtn) {
        newSlideBtn.click();
      }
    });

    await new Promise(r => setTimeout(r, 500));

    // Paste content onto Slide 2
    await deckPage.evaluate((text) => {
      const dt = new DataTransfer();
      dt.setData('text/plain', text);
      const pasteEv = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dt
      });
      window.dispatchEvent(pasteEv);
    }, RAW_PASTE_DATA);

    await new Promise(r => setTimeout(r, 600));

    const slide2Stats = await deckPage.evaluate(() => {
      const canvas = document.querySelector('.ppt-slide-canvas');
      const objects = canvas ? Array.from(canvas.querySelectorAll('.slide-obj')) : [];
      const hasClash = objects.some(o => {
        const top = parseInt(o.style.top || '0');
        const left = parseInt(o.style.left || '0');
        return top === 80 && left === 80;
      });
      const texts = objects.map(o => o.innerText).filter(Boolean);
      const toast = document.querySelector('.ppt-toast-banner')?.textContent || '';

      return {
        objectCount: objects.length,
        hasClash,
        textsSnippet: texts.map(t => t.slice(0, 40)),
        toast
      };
    });

    console.log('  ✓ Slide 2 total objects:', slide2Stats.objectCount);
    console.log('  ✓ Avoided (80, 80) collision clash:', !slide2Stats.hasClash);
    console.log('  ✓ Toast feedback:', slide2Stats.toast);
    console.log('  ✓ Slide object texts:', slide2Stats.textsSnippet);

    await deckPage.screenshot({ path: path.join(artifactDir, 'interactive_deck_2_pasted.png') });

    // Open real PPTX sample
    console.log('\n--- [TEST 5] Testing Deck: Opening Sample PPTX File ---');
    const pptxPath = path.resolve('deck/samples/Eating Healthy - Vegetarian Lifestyle.pptx');
    if (fs.existsSync(pptxPath)) {
      const pptxBuffer = fs.readFileSync(pptxPath);
      const pptxBase64 = pptxBuffer.toString('base64');

      const openedPptx = await deckPage.evaluate(async (b64, filename) => {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const file = new File([bytes], filename, { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
        if (window.__deckLoadFile) {
          await window.__deckLoadFile(file);
          return true;
        }
        return false;
      }, pptxBase64, 'Eating Healthy - Vegetarian Lifestyle.pptx');

      await new Promise(r => setTimeout(r, 800));

      const sampleStats = await deckPage.evaluate(() => {
        const thumbnails = document.querySelectorAll('.ppt-thumbnail-item');
        const title = document.querySelector('.doc-title-input')?.value || '';
        const status = document.querySelector('.office-statusbar')?.textContent || '';
        return {
          slideCount: thumbnails.length,
          title,
          status: status.replace(/\s+/g, ' ')
        };
      });

      console.log('  ✓ PPTX opened successfully:', openedPptx);
      console.log('  ✓ Presentation title:', sampleStats.title);
      console.log('  ✓ Total slides loaded:', sampleStats.slideCount);
      console.log('  ✓ Statusbar:', sampleStats.status);

      await deckPage.screenshot({ path: path.join(artifactDir, 'interactive_deck_3_pptx.png') });
    }

    console.log('\n=== ALL HUMAN INTERACTIVE TESTS COMPLETED SUCCESSFULLY! ===');
  } finally {
    await browser.close();
  }
}

runInteractiveTests().catch(err => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
