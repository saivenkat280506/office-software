import electron from 'electron';
const { app, BrowserWindow } = electron;
import fs from 'fs';
import path from 'path';
import os from 'os';

app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu');

const ARTIFACT_DIR = process.env.ARTIFACT_DIR || path.join(os.tmpdir(), 'office_test_artifacts');
if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

const SAMPLE_PASTE_TEXT = `p.p1 {margin: 0.0px 0.0px 0.0px 0.0px; font: 13.0px 'Helvetica Neue'} p.p2 {margin: 0.0px 0.0px 0.0px 0.0px; font: 12.0px Helvetica; min-height: 14.0px} p.p3 {margin: 0.0px 0.0px 0.0px 0.0px; font: 13.0px 'Helvetica Neue'; min-height: 15.0px} span.Apple-tab-span {white-space:pre} table.t1 {border-collapse: collapse} td.td1 {border-style: solid; border-width: 1.0px 1.0px 1.0px 1.0px; border-color: #9a9a9a #9a9a9a #9a9a9a #9a9a9a; padding: 1.0px 5.0px 1.0px 5.0px} Problem Statement ID
26066
Problem Statement Title
OceanEmbed - Satellite Embedding-Based Deep Learning Framework for Reconstruction of Subsurface Ocean Temperature from Surface Satellite Observations.
Description
Background
Subsurface ocean temperature is a fundamental variable for understanding ocean circulation, upper-ocean heat content, stratification, climate variability, air-sea interaction and marine ecosystems. Accurate representation of the vertical ocean temperature is essential for applications such as marine heatwave monitoring, fisheries, and data assimilation, etc.
However, direct measurements of subsurface temperature remain sparse because they rely primarily on in-situ observing systems such as ARGO profiling floats, moored buoys, gliders, and ship observations. While these observations provide valuable vertical information, their spatial and temporal coverage is insufficient for generating continuous, basin-scale subsurface fields.
In contrast, satellite observations provide continuous, large-scale monitoring of surface ocean conditions at relatively high spatial and temporal resolution. Surface variables such as Sea Surface Temperature (SST), Sea Surface Salinity (SSS), Sea Surface Height (SSH) / Sea Level Anomaly (SLA), surface currents, and surface winds contain indirect signatures of subsurface ocean processes through physical mechanisms including thermocline displacement, mesoscale eddies, vertical mixing, transport, and ocean-atmosphere coupling.
Recent advances in Artificial Intelligence (AI), Deep Learning (DL), and representation learning enable the generation of satellite embeddings, where multidimensional surface observations are transformed into compact latent representations that capture hidden ocean dynamics. Such embeddings offer the potential to learn nonlinear relationships between surface observations and subsurface ocean structure more effectively than conventional machine learning approaches.
Detailed Description
The current problem statement proposes the development of a Satellite Embedding-Based Deep Learning Framework to reconstruct depth-wise subsurface temperature from daily surface satellite observations at 0.25° spatial resolution for North Indian Ocean (5°N to 30°N and 45°E to 105°E). The objective is to estimate the three-dimensional ocean temperature using only surface satellite observations.
The proposed system shall:
1 Develop a preprocessing and harmonization pipeline for multi-source satellite and ocean datasets.
2 Standardize all datasets to:
a Spatial Resolution: 0.25° × 0.25°
b Temporal Resolution: Daily
3 Use surface observations as input variables:
a Sea Surface Temperature (SST)
b Sea Surface Salinity (SSS)
c Sea Surface Height (SSH) / Sea Level Anomaly (SLA)
d Surface ocean currents (U, V)
e Surface Winds (U, V)
4 Generate compact satellite embeddings using DL architectures such as:
a Convolutional Neural Networks (CNN)
b Vision Transformers (ViT)
c Autoencoders
d Graph Neural Networks (GNN)
e Attention-based hybrid architectures
5 Train reconstruction models that learn the relationship between surface ocean state to temperature profiles.
6 Reconstruct:
a Temperature at standard depth levels.
Standard depths in meters: (0, 5, 10, 20, 30, 50, 75, 100, 125, 150, 200, 300, 500, 700, 1000)
7 Evaluate the reconstruction using independent observations and standard skill metrics like correlation, RMSE, Bias, etc.
If a dataset is not available at required resolution, the team may select the openly available product and perform appropriate spatial and temporal interpolation/regridding.
Training Input Datasets
The following datasets are recommended for building the training and evaluation pipeline.
(Insert table here)
Training Target Dataset (Subsurface Temperature)
GLORYS Global Ocean Reanalysis
[https://doi.org/10.48670/moi-00021](https://doi.org/10.48670/moi-00021)
Variables: Temperature
In-situ Observations Dataset
• Gridded ARGO
• INCOIS Live Access Server (LAS) – Gridded ARGO
Expected Solution
• End-to-end preprocessing pipeline for satellite and ocean datasets.
• Satellite embedding engine capable of learning latent ocean representations from surface observations.
• Deep learning reconstruction model for estimating subsurface temperature.
• Standardized output at daily temporal resolution and 0.25° spatial resolution.
• Validation framework using independent ARGO observations.
• Demonstration of a working Proof-of-Concept (PoC) over the Bay of Bengal / Arabian Sea.
Organization
Ministry of Earth Sciences (MoES)
Department
Indian National Centre for Ocean Information Services (INCOIS) Ocean Valley
Category
Software
Theme
Disaster Management
Youtube Link
Dataset Link
Additional Information regarding PS https://drive.google.com/file/d/1TrME3MMW-aYaf7KNmDXpwl2CcvLYjp-T/view?usp=drive_link
Contact info
Variable
Product & Resolution
Details
SST
OSTIA: 0.05° , daily
[https://doi.org/10.48670/moi-00168](https://doi.org/10.48670/moi-00168)
SSS
SMAP, SMOS: 0.125° , daily
[https://doi.org/10.48670/moi-00051](https://doi.org/10.48670/moi-00051)
SSH
DUACS: 0.25° , daily
[https://doi.org/10.48670/moi-00145](https://doi.org/10.48670/moi-00145)
Currents
0.25° , daily
[https://podaac.jpl.nasa.gov/dataset/OSCAR_L4_OC_FINAL_V2.0](https://podaac.jpl.nasa.gov/dataset/OSCAR_L4_OC_FINAL_V2.0)
Winds
0.25° , daily
[https://podaac.jpl.nasa.gov/dataset/ASCATC-L2-Coastal](https://podaac.jpl.nasa.gov/dataset/ASCATC-L2-Coastal)
[https://podaac.jpl.nasa.gov/dataset/CCMP_WINDS_10M6HR_L4_V3.1](https://podaac.jpl.nasa.gov/dataset/CCMP_WINDS_10M6HR_L4_V3.1)`;

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1440,
    height: 1000,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  win.webContents.on('console-message', (event, level, message) => {
    if (level >= 3) console.log('[RENDERER ERROR]', message);
  });

  try {
    console.log('=== RUNNING COMPLETE E2E EDITORIAL & PASTE QA SUITE ===\n');

    // ---------------------------------------------------------
    // TEST 1: Word Application Paste, Formatting, & Repagination
    // ---------------------------------------------------------
    console.log('📌 [WORD E2E] Loading Word at http://localhost:5174/...');
    await win.loadURL('http://localhost:5174/');
    await new Promise(r => setTimeout(r, 1200));

    // If on Home page, click "Blank Document"
    await win.webContents.executeJavaScript(`
      (() => {
        const spans = Array.from(document.querySelectorAll('span, div, button'));
        const blankBtn = spans.find(s => s.textContent && s.textContent.trim() === 'Blank Document');
        if (blankBtn) {
          const clickable = blankBtn.closest('div[style*="cursor"]') || blankBtn.closest('div') || blankBtn;
          clickable.click();
        }
      })()
    `);
    await new Promise(r => setTimeout(r, 1000));

    // Verify Word canvas is loaded
    const initialPages = await win.webContents.executeJavaScript(`
      document.querySelectorAll('.office-word-page').length
    `);
    console.log(`✓ Word workspace initialized with ${initialPages} blank page(s)`);

    // Focus editor and dispatch paste event with the user's raw text
    console.log('📌 [WORD E2E] Pasting raw text with WebKit CSS rules into Word Canvas...');
    const pasteResult = await win.webContents.executeJavaScript(`
      new Promise((resolve) => {
        const editor = document.querySelector('.word-editor-body');
        if (!editor) {
          resolve({ success: false, error: 'Editor body not found' });
          return;
        }

        editor.focus();

        const rawText = ${JSON.stringify(SAMPLE_PASTE_TEXT)};

        const dt = new DataTransfer();
        dt.setData('text/plain', rawText);

        const pasteEvt = new ClipboardEvent('paste', {
          bubbles: true,
          cancelable: true,
          clipboardData: dt
        });

        editor.dispatchEvent(pasteEvt);
        resolve({ success: true });
      })
    `);

    if (!pasteResult.success) {
      throw new Error(`Paste dispatch failed: ${pasteResult.error}`);
    }

    // Wait for async repagination and DOM reflow
    await new Promise(r => setTimeout(r, 2000));

    // Audit DOM state after paste
    const domMetrics = await win.webContents.executeJavaScript(`
      (() => {
        const pages = Array.from(document.querySelectorAll('.office-word-page'));
        const pageHeights = pages.map(p => Math.round(p.getBoundingClientRect().height));
        const editorBodies = Array.from(document.querySelectorAll('.word-editor-body'));
        const fullText = editorBodies.map(e => e.innerText || '').join('\\n');
        const fullHtml = editorBodies.map(e => e.innerHTML || '').join('\\n');

        const hasRawCss = /p\\.p\\d+\\s*\\{|font:\\s*\\d|td\\.td\\d+\\s*\\{|table\\.t1|Apple-tab-span/i.test(fullText);
        const hasBadge = fullText.includes('PROBLEM STATEMENT ID: 26066') || fullHtml.includes('PROBLEM STATEMENT ID: 26066');
        const h1 = document.querySelector('h1');
        const h1Text = h1 ? h1.innerText.trim() : '';
        const tables = document.querySelectorAll('.word-editor-body table');
        const tableRows = document.querySelectorAll('.word-editor-body table tr');
        const links = Array.from(document.querySelectorAll('.word-editor-body a')).map(a => a.href);
        const uls = document.querySelectorAll('.word-editor-body ul');
        const lis = document.querySelectorAll('.word-editor-body li');

        return {
          pageCount: pages.length,
          pageHeights,
          hasRawCss,
          hasBadge,
          h1Found: !!h1,
          h1Text,
          tableCount: tables.length,
          tableRowCount: tableRows.length,
          linkCount: links.length,
          ulCount: uls.length,
          liCount: lis.length,
          first3Links: links.slice(0, 3),
          pageSnippets: pages.map((p, idx) => ({
            page: idx + 1,
            snippet: (p.innerText || '').trim().slice(0, 80).split('\\n').join(' '),
            len: (p.innerText || '').trim().length
          }))
        };
      })()
    `);

    console.log('✓ Word DOM Analysis:');
    console.log(`  - Page Count: ${domMetrics.pageCount} pages (Cleanly paginated, no single ballooned page)`);
    console.log(`  - Page Snippets:`, JSON.stringify(domMetrics.pageSnippets, null, 2));
    console.log(`  - Page Heights: ${domMetrics.pageHeights.join('px, ')}px (Max allowed: 1056px)`);
    console.log(`  - Raw CSS Rules Present: ${domMetrics.hasRawCss} (Must be false)`);
    console.log(`  - Problem Statement ID Badge: ${domMetrics.hasBadge}`);
    console.log(`  - H1 Document Title: "${domMetrics.h1Text.slice(0, 60)}..."`);
    console.log(`  - Tables: ${domMetrics.tableCount} table(s), ${domMetrics.tableRowCount} total rows`);
    console.log(`  - Hyperlinks: ${domMetrics.linkCount} clickable links`);
    console.log(`  - Lists: ${domMetrics.ulCount} lists with ${domMetrics.liCount} bullet items`);

    if (domMetrics.hasRawCss) {
      throw new Error('FAILED: Raw CSS declarations found inside Word document text!');
    }
    if (domMetrics.pageCount < 2) {
      throw new Error(`FAILED: Document did not paginate! Expected >= 2 pages, got ${domMetrics.pageCount}`);
    }
    for (const h of domMetrics.pageHeights) {
      if (h > 1060) {
        throw new Error(`FAILED: Page height exceeded standard bounds: ${h}px`);
      }
    }
    if (!domMetrics.hasBadge || !domMetrics.h1Found) {
      throw new Error('FAILED: Structured elements (Badge, H1) were not created');
    }
    if (domMetrics.tableRowCount < 4) {
      throw new Error(`FAILED: Dataset table not created properly, only ${domMetrics.tableRowCount} rows`);
    }

    // Capture screenshot of Page 1 & 2
    const imgPage1 = await win.webContents.capturePage();
    const page1Path = path.join(ARTIFACT_DIR, 'e2e_word_page1.png');
    fs.writeFileSync(page1Path, imgPage1.toPNG());
    console.log(`  ✓ Saved screenshot: ${page1Path}`);

    // Scroll to page 6 (table page) and take screenshot
    await win.webContents.executeJavaScript(`
      const pages = document.querySelectorAll('.office-word-page');
      if (pages.length > 0) {
        pages[pages.length - 1].scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    `);
    await new Promise(r => setTimeout(r, 1000));

    const imgTable = await win.webContents.capturePage();
    const tablePath = path.join(ARTIFACT_DIR, 'e2e_word_table.png');
    fs.writeFileSync(tablePath, imgTable.toPNG());
    console.log(`  ✓ Saved table screenshot: ${tablePath}`);

    console.log('\n-> [PASS] Word Application Editorial & Multi-page Paste Test PASSED!\n');

    // ---------------------------------------------------------
    // TEST 2: Deck Presentation Paste Sanitization
    // ---------------------------------------------------------
    console.log('📌 [DECK E2E] Loading Deck at http://localhost:5175/...');
    await win.loadURL('http://localhost:5175/');
    await new Promise(r => setTimeout(r, 1200));

    // Click "Blank Presentation"
    await win.webContents.executeJavaScript(`
      (() => {
        const spans = Array.from(document.querySelectorAll('span, div, button'));
        const blankBtn = spans.find(s => s.textContent && s.textContent.trim() === 'Blank Presentation');
        if (blankBtn) {
          const clickable = blankBtn.closest('div[style*="cursor"]') || blankBtn.closest('div') || blankBtn;
          clickable.click();
        }
      })()
    `);
    await new Promise(r => setTimeout(r, 1000));

    // Paste text into Deck workspace
    console.log('📌 [DECK E2E] Pasting raw text into Deck slide...');
    const deckPasteResult = await win.webContents.executeJavaScript(`
      (() => {
        const rawText = ${JSON.stringify(SAMPLE_PASTE_TEXT)};
        const dt = new DataTransfer();
        dt.setData('text/plain', rawText);

        const pasteEvt = new ClipboardEvent('paste', {
          bubbles: true,
          cancelable: true,
          clipboardData: dt
        });

        window.dispatchEvent(pasteEvt);
        return { success: true };
      })()
    `);

    await new Promise(r => setTimeout(r, 1200));

    // Check Deck slide objects
    const deckMetrics = await win.webContents.executeJavaScript(`
      (() => {
        const textElements = Array.from(document.querySelectorAll('[contenteditable="true"], .presentation-slide div, svg text'));
        const fullSlideText = textElements.map(el => el.innerText || el.textContent || '').join(' ');
        const hasRawCssInDeck = /p\\.p\\d+\\s*\\{|td\\.td\\d+\\s*\\{|table\\.t1/i.test(fullSlideText);
        const hasTitle = fullSlideText.includes('OceanEmbed');

        return {
          hasRawCssInDeck,
          hasTitle,
          textLength: fullSlideText.length
        };
      })()
    `);

    console.log('✓ Deck DOM Analysis:');
    console.log(`  - Raw CSS Rules Present in Slide: ${deckMetrics.hasRawCssInDeck} (Must be false)`);
    console.log(`  - Contains Sanitized Title: ${deckMetrics.hasTitle}`);

    if (deckMetrics.hasRawCssInDeck) {
      throw new Error('FAILED: Raw CSS declarations found inside Deck slide!');
    }
    if (!deckMetrics.hasTitle) {
      throw new Error('FAILED: Sanitized text object was not added to Deck slide!');
    }

    const imgDeck = await win.webContents.capturePage();
    const deckPath = path.join(ARTIFACT_DIR, 'e2e_deck_pasted.png');
    fs.writeFileSync(deckPath, imgDeck.toPNG());
    console.log(`  ✓ Saved Deck screenshot: ${deckPath}`);

    console.log('\n-> [PASS] Deck Presentation Paste Sanitization Test PASSED!\n');

    console.log('====================================================');
    console.log('🎉 ALL EDITORIAL, MULTI-PAGE & CROSS-APP TESTS PASSED! 🎉');
    console.log('====================================================\n');

    app.quit();
    process.exit(0);
  } catch (err) {
    console.error('❌ E2E QA TEST ERROR:', err);
    app.quit();
    process.exit(1);
  }
});
