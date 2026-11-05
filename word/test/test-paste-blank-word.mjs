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
In contrast, satellite observations provide continuous, large-scale monitoring of surface ocean conditions at relatively high spatial and temporal resolution. Surface variables such as Sea Surface Temperature (SST), Sea Surface Salinity (SSS), Sea Surface Height (SSH) / Sea Level Anomaly (SLA), surface currents, and surface winds capture surface signatures associated with subsurface dynamic and thermodynamic processes.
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
Variable Product & Resolution Details
SST OSTIA: 0.05° , daily https://doi.org/10.48670/moi-00168
SSS SMAP, SMOS: 0.125° , daily https://doi.org/10.48670/moi-00051
SSH DUACS: 0.25° , daily https://doi.org/10.48670/moi-00145
Currents 0.25° , daily https://podaac.jpl.nasa.gov/dataset/OSCAR_L4_OC_FINAL_V2.0
Winds 0.25° , daily https://podaac.jpl.nasa.gov/dataset/ASCATC-L2-Coastal
https://podaac.jpl.nasa.gov/dataset/CCMP_WINDS_10M6HR_L4_V3.1
Training Target Dataset (Subsurface Temperature)
GLORYS Global Ocean Reanalysis
https://doi.org/10.48670/moi-00021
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
Contact info`;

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

  try {
    console.log('=== TESTING PASTE CONTENT IN BLANK WORD APP ===');

    // 1. Navigate to Word app
    await win.loadURL('http://localhost:5174/');
    await new Promise(r => setTimeout(r, 1200));

    // 2. Open fresh Blank Document
    console.log('  -> Opening fresh blank document...');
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
    await new Promise(r => setTimeout(r, 800));

    // Capture screenshot of blank document before paste
    const imgBlank = await win.webContents.capturePage();
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'word_blank_before_paste.png'), imgBlank.toPNG());
    console.log('  ✓ Captured: word_blank_before_paste.png');

    // 3. User clicks on blank editor and pastes content
    console.log('  -> Focusing editor and pasting content into blank document...');
    const pasteResult = await win.webContents.executeJavaScript(`
      (() => {
        const editor = document.querySelector('.word-editor-body');
        if (!editor) return { success: false, error: 'Editor not found' };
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
        return { success: true };
      })()
    `);

    if (!pasteResult.success) {
      throw new Error(pasteResult.error);
    }

    // Wait for sanitization & pagination
    await new Promise(r => setTimeout(r, 1000));

    // 4. Capture screenshot of Page 1 after paste
    const imgPage1 = await win.webContents.capturePage();
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'word_pasted_page1.png'), imgPage1.toPNG());
    console.log('  ✓ Captured: word_pasted_page1.png');

    // 5. Scroll to dataset table & organization cards
    console.log('  -> Scrolling to dataset table...');
    await win.webContents.executeJavaScript(`
      (() => {
        const table = document.querySelector('.word-editor-body table');
        if (table) {
          table.scrollIntoView({ behavior: 'instant', block: 'center' });
        }
      })()
    `);
    await new Promise(r => setTimeout(r, 500));

    const imgTable = await win.webContents.capturePage();
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'word_pasted_table.png'), imgTable.toPNG());
    console.log('  ✓ Captured: word_pasted_table.png');

    // 6. Comprehensive DOM metrics
    const metrics = await win.webContents.executeJavaScript(`
      (() => {
        const pages = document.querySelectorAll('.office-word-page');
        const heights = Array.from(pages).map(p => p.clientHeight);
        const editorBodies = document.querySelectorAll('.word-editor-body');
        const fullText = Array.from(editorBodies).map(e => e.innerText).join(' ');

        const hasRawCss = /p\\.p\\d+\\s*\\{|table\\.t1/i.test(fullText);
        const hasIdPill = Boolean(document.querySelector('.word-editor-body [style*="border-radius"]'));
        const hasH1 = Boolean(document.querySelector('.word-editor-body h1'));
        const hasTable = Boolean(document.querySelector('.word-editor-body table'));
        const links = Array.from(document.querySelectorAll('.word-editor-body a')).map(a => a.href);
        const statusText = document.querySelector('.office-statusbar')?.innerText || '';

        return {
          pageCount: pages.length,
          heights,
          hasRawCss,
          hasIdPill,
          hasH1,
          hasTable,
          linksCount: links.length,
          linksSample: links.slice(0, 3),
          statusText: statusText.replace(/\\s+/g, ' ')
        };
      })()
    `);

    console.log('\n--- AUDIT RESULTS AFTER PASTE IN BLANK WORD ---');
    console.log('  ✓ Total Pages Generated:', metrics.pageCount);
    console.log('  ✓ Sheet Heights:', metrics.heights.join(', '));
    console.log('  ✓ Raw CSS Stripped:', !metrics.hasRawCss);
    console.log('  ✓ Problem ID Badge Pill Rendered:', metrics.hasIdPill);
    console.log('  ✓ H1 Title Rendered:', metrics.hasH1);
    console.log('  ✓ Dataset Specification Table Rendered:', metrics.hasTable);
    console.log('  ✓ Clickable Dataset Links Count:', metrics.linksCount);
    console.log('  ✓ Statusbar:', metrics.statusText);

    app.quit();
    process.exit(0);
  } catch (err) {
    console.error('Error during paste test:', err);
    app.quit();
    process.exit(1);
  }
});
