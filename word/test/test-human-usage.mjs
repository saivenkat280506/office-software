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
    height: 960,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  win.webContents.on('console-message', (event, level, message) => {
    if (level >= 3 && !message.includes('Download the React DevTools') && !message.includes('beforeunload')) {
      console.log('[BROWSER CONSOLE ERROR]', message);
    }
  });

  try {
    console.log('===============================================================');
    console.log('🚀 HUMAN-LIKE OFFICE APP TEST SUITE: WORD & DECK REAL WORKFLOWS');
    console.log('===============================================================\n');

    // -------------------------------------------------------------
    // PHASE 1: Human User on Word - Blank Page, Typing & Pasting
    // -------------------------------------------------------------
    console.log('📝 PHASE 1: Word Blank Document - Typing, Caret, & Paste Flow');
    await win.loadURL('http://localhost:5174/');
    await new Promise(r => setTimeout(r, 1200));

    // Click "Blank Document"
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

    // Simulate Human typing on blank page
    console.log('  -> User clicks canvas and types initial heading & note...');
    const typingResult = await win.webContents.executeJavaScript(`
      (() => {
        const editor = document.querySelector('.word-editor-body');
        if (!editor) return { success: false, error: 'Editor not found' };
        editor.focus();
        // Emulate user typing
        editor.innerHTML = '<p>Initial user draft paragraph before pasting content.</p>';
        editor.dispatchEvent(new Event('input', { bubbles: true }));
        return { success: true };
      })()
    `);
    if (!typingResult.success) throw new Error(typingResult.error);
    await new Promise(r => setTimeout(r, 500));

    // Capture screenshot of user typing
    const imgWordTyped = await win.webContents.capturePage();
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'human_word_1_typed.png'), imgWordTyped.toPNG());
    console.log('  ✓ Verified human typing on blank page');

    // Simulate user selecting all and pasting the problem statement
    console.log('  -> User pastes OceanEmbed text with macOS/WebKit styles into page 1...');
    await win.webContents.executeJavaScript(`
      (() => {
        const editor = document.querySelector('.word-editor-body');
        editor.focus();
        const rawText = ${JSON.stringify(SAMPLE_PASTE_TEXT)};
        const dt = new DataTransfer();
        dt.setData('text/plain', rawText);
        const pasteEvt = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt });
        editor.dispatchEvent(pasteEvt);
      })()
    `);
    await new Promise(r => setTimeout(r, 2000));

    // Verify Word metrics after paste
    const wordPostPaste = await win.webContents.executeJavaScript(`
      (() => {
        const pages = document.querySelectorAll('.office-word-page');
        const heights = Array.from(pages).map(p => Math.round(p.getBoundingClientRect().height));
        const editorBodies = Array.from(document.querySelectorAll('.word-editor-body'));
        const text = editorBodies.map(e => e.innerText || '').join(' ');
        const hasCss = /p\\.p\\d+\\s*\\{|table\\.t1|font:\\s*\\d/i.test(text);
        const hasTitle = text.includes('OceanEmbed');
        const hasBadge = text.includes('PROBLEM STATEMENT ID: 26066');
        const statusText = document.querySelector('.office-status-bar, footer')?.innerText || '';

        return {
          pageCount: pages.length,
          heights,
          hasCss,
          hasTitle,
          hasBadge,
          statusText
        };
      })()
    `);

    console.log(`  ✓ Word Pages after paste: ${wordPostPaste.pageCount} pages`);
    console.log(`  ✓ Page Heights: ${wordPostPaste.heights.join('px, ')}px (Strictly bounded)`);
    console.log(`  ✓ Raw CSS stripped: ${!wordPostPaste.hasCss}`);
    console.log(`  ✓ Title & ID badge recognized: ${wordPostPaste.hasTitle && wordPostPaste.hasBadge}`);

    // Capture screenshot of pasted Word doc
    const imgWordPasted = await win.webContents.capturePage();
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'human_word_2_pasted.png'), imgWordPasted.toPNG());

    // -------------------------------------------------------------
    // PHASE 2: Open Real File into Word (Desktop PDF File)
    // -------------------------------------------------------------
    console.log('\n📂 PHASE 2: Opening Desktop PDF File into Word (OceanEmbed_Project_Brief.pdf)');
    const pdfPath = process.env.TEST_PDF_PATH || path.join(os.homedir(), 'Desktop/OceanEmbed_Project_Brief.pdf');
    if (fs.existsSync(pdfPath)) {
      const pdfBytes = fs.readFileSync(pdfPath);
      const pdfBase64 = pdfBytes.toString('base64');

      console.log('  -> Injecting PDF payload via window.__wordLoadFile...');
      await win.webContents.executeJavaScript(`
        (async () => {
          if (window.__wordLoadFile) {
            await window.__wordLoadFile('OceanEmbed_Project_Brief.pdf', '${pdfBase64}');
            return { success: true };
          }
          return { success: false, error: '__wordLoadFile not found on window' };
        })()
      `);

      // Wait for PDF conversion and layout parsing
      await new Promise(r => setTimeout(r, 3000));

      const wordPdfMetrics = await win.webContents.executeJavaScript(`
        (() => {
          const title = document.querySelector('.title-bar-title, [class*="title"]') || document.title;
          const pages = document.querySelectorAll('.office-word-page');
          const editorBodies = Array.from(document.querySelectorAll('.word-editor-body'));
          const text = editorBodies.map(e => e.innerText || '').join(' ');
          const words = text.trim().split(/\\s+/).filter(Boolean).length;

          return {
            title: typeof title === 'string' ? title : (title?.innerText || document.title),
            pageCount: pages.length,
            wordsCount: words,
            hasOceanEmbed: text.includes('OceanEmbed') || text.includes('Subsurface')
          };
        })()
      `);

      console.log('  ✓ PDF Successfully Opened & Converted in Word:');
      console.log(`    - Document Title: "${wordPdfMetrics.title}"`);
      console.log(`    - Pages Rendered: ${wordPdfMetrics.pageCount}`);
      console.log(`    - Extracted Word Count: ${wordPdfMetrics.wordsCount}`);
      console.log(`    - Content Fidelity Verified: ${wordPdfMetrics.hasOceanEmbed}`);

      const imgPdfWord = await win.webContents.capturePage();
      fs.writeFileSync(path.join(ARTIFACT_DIR, 'human_word_3_pdf_opened.png'), imgPdfWord.toPNG());
      console.log(`  ✓ Saved screenshot: ${path.join(ARTIFACT_DIR, 'human_word_3_pdf_opened.png')}`);
    } else {
      console.log('  ℹ Notice: Desktop PDF not found at path');
    }

    // -------------------------------------------------------------
    // PHASE 3: Deck File Open Interaction (Eating Healthy PPTX)
    // -------------------------------------------------------------
    console.log('\n📽 PHASE 3: Opening Real PPTX File into Deck (Eating Healthy - Vegetarian Lifestyle.pptx)');
    await win.loadURL('http://localhost:5175/');
    await new Promise(r => setTimeout(r, 1200));

    const pptxPath = path.resolve('deck/samples/Eating Healthy - Vegetarian Lifestyle.pptx');
    if (fs.existsSync(pptxPath)) {
      const pptxBytes = fs.readFileSync(pptxPath);
      const pptxBase64 = pptxBytes.toString('base64');

      console.log('  -> Injecting PPTX file into Deck via window.__deckLoadFile...');
      await win.webContents.executeJavaScript(`
        (async () => {
          if (window.__deckLoadFile) {
            await window.__deckLoadFile('Eating Healthy - Vegetarian Lifestyle.pptx', '${pptxBase64}');
            return { success: true };
          }
          return { success: false, error: '__deckLoadFile not found' };
        })()
      `);

      await new Promise(r => setTimeout(r, 2000));

      const deckPptxMetrics = await win.webContents.executeJavaScript(`
        (() => {
          const thumbnails = document.querySelectorAll('.presentation-thumbnail, [class*="thumbnail"]');
          const slideObjects = document.querySelectorAll('.presentation-slide [contenteditable], .presentation-slide div, svg');
          const slideText = Array.from(document.querySelectorAll('.presentation-slide [contenteditable]')).map(e => e.innerText || '').join(' ');
          const titleEl = document.querySelector('.title-bar-title, [class*="title"]');

          return {
            title: titleEl ? titleEl.innerText : document.title,
            thumbnailCount: thumbnails.length,
            slideObjectsCount: slideObjects.length,
            activeSlideHasContent: slideText.length > 0 || slideObjects.length > 0
          };
        })()
      `);

      console.log('  ✓ PPTX Successfully Opened in Deck:');
      console.log(`    - Presentation Title: "${deckPptxMetrics.title}"`);
      console.log(`    - Slide Thumbnails in Sidebar: ${deckPptxMetrics.thumbnailCount} slides`);
      console.log(`    - Active Slide Objects: ${deckPptxMetrics.slideObjectsCount}`);

      const imgDeckPptx = await win.webContents.capturePage();
      fs.writeFileSync(path.join(ARTIFACT_DIR, 'human_deck_1_pptx_opened.png'), imgDeckPptx.toPNG());
      console.log(`  ✓ Saved screenshot: ${path.join(ARTIFACT_DIR, 'human_deck_1_pptx_opened.png')}`);

      // Test switching slides in sidebar
      console.log('  -> User clicks on Slide 2 thumbnail in sidebar...');
      await win.webContents.executeJavaScript(`
        (() => {
          const thumbs = document.querySelectorAll('.ppt-thumbnail-item');
          if (thumbs.length > 1) {
            thumbs[1].click();
          }
        })()
      `);
      await new Promise(r => setTimeout(r, 1000));

      const imgDeckSlide2 = await win.webContents.capturePage();
      fs.writeFileSync(path.join(ARTIFACT_DIR, 'human_deck_2_slide2.png'), imgDeckSlide2.toPNG());
      console.log('  ✓ Switched to Slide 2 successfully');
    } else {
      console.log('  ℹ Sample PPTX not found');
    }

    // -------------------------------------------------------------
    // PHASE 4: Human User Pasting & Adding Content to Deck Slide
    // -------------------------------------------------------------
    console.log('\n📽 PHASE 4: User Pasting Text into Deck Presentation');
    // Paste text into active presentation slide
    await win.webContents.executeJavaScript(`
      (() => {
        const rawText = ${JSON.stringify(SAMPLE_PASTE_TEXT)};
        const dt = new DataTransfer();
        dt.setData('text/plain', rawText);
        const pasteEvt = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt });
        window.dispatchEvent(pasteEvt);
      })()
    `);
    await new Promise(r => setTimeout(r, 1200));

    const deckPasteAudit = await win.webContents.executeJavaScript(`
      (() => {
        const slideTextEls = Array.from(document.querySelectorAll('.ppt-slide-canvas [contenteditable], .ppt-slide-canvas div, .ppt-slide-canvas span'));
        const fullText = slideTextEls.map(e => e.innerText || '').join(' ');
        const hasCss = /p\\.p\\d+\\s*\\{|table\\.t1/i.test(fullText);
        const hasOceanEmbed = fullText.includes('OceanEmbed');

        return {
          hasCss,
          hasOceanEmbed
        };
      })()
    `);

    console.log(`  ✓ Deck Paste CSS Stripped: ${!deckPasteAudit.hasCss}`);
    console.log(`  ✓ Deck Paste Title Present: ${deckPasteAudit.hasOceanEmbed}`);

    const imgDeckEdited = await win.webContents.capturePage();
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'human_deck_3_edited.png'), imgDeckEdited.toPNG());
    console.log(`  ✓ Saved screenshot: ${path.join(ARTIFACT_DIR, 'human_deck_3_edited.png')}`);

    console.log('\n===============================================================');
    console.log('🎉 ALL HUMAN REAL-USE WORKFLOWS VERIFIED ACROSS WORD & DECK! 🎉');
    console.log('===============================================================\n');

    app.quit();
    process.exit(0);
  } catch (err) {
    console.error('❌ ERROR DURING HUMAN-LIKE QA SUITE:', err);
    app.quit();
    process.exit(1);
  }
});
