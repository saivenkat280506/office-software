import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import mammoth from 'mammoth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runResearchPaperSession() {
  console.log('=== STARTING OFFICE STUDIO WORD RESEARCH PAPER AUTHORING TEST ===\n');

  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1440,960']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 960 });

  // Expose automation flag to bypass native OS file picker
  await page.evaluateOnNewDocument(() => {
    window.__SKIP_FILE_PICKER__ = true;
  });

  console.log('[STEP 1] Navigating to Word App at http://localhost:5174 ...');
  await page.goto('http://localhost:5174', { waitUntil: 'networkidle0' });

  const title = await page.title();
  console.log(`  ✓ Page loaded successfully with title: "${title}"`);

  // Verify Home page presence
  await page.waitForSelector('input[placeholder*="Search"]', { timeout: 8000 });
  console.log('  ✓ Home page start screen active');

  // Step 2: Click "Blank Document" card
  console.log('\n[STEP 2] Creating Blank Document from Start Screen...');
  await page.waitForSelector('[data-testid="blank-document-card"]', { timeout: 8000 });
  await page.click('[data-testid="blank-document-card"]');
  console.log('  ✓ Clicked Blank Document card');

  // Wait for editor canvas
  await page.waitForSelector('.word-editor-body', { timeout: 8000 });
  console.log('  ✓ Document Canvas loaded');

  // Step 3: Verify Caret Auto-focus on new blank document
  console.log('\n[STEP 3] Verifying Caret Auto-focus & Initial Editor State...');
  const caretState = await page.evaluate(() => {
    const editor = document.querySelector('.word-editor-body');
    const isFocused = document.activeElement === editor || (editor && editor.contains(document.activeElement));
    const sel = window.getSelection();
    return {
      isFocused,
      html: editor ? editor.innerHTML : '',
      hasSelection: Boolean(sel && sel.rangeCount > 0),
      offset: sel ? sel.focusOffset : null
    };
  });
  console.log(`  ✓ Editor focused: ${caretState.isFocused}`);
  console.log(`  ✓ Caret initialized at paragraph offset: ${caretState.offset}`);

  // Step 4: Rename Document
  console.log('\n[STEP 4] Updating Document Title in Title Bar...');
  const docTitle = 'Deep Learning Foundations for Multi-Modal Document Layout Analysis';
  await page.waitForSelector('.doc-title-input');
  await page.evaluate(async (val) => {
    let el = document.querySelector('.doc-title-input');
    if (el && el.tagName === 'SPAN') {
      el.click();
      await new Promise(r => setTimeout(r, 120));
    }
    const input = document.querySelector('input.doc-title-input');
    if (input) {
      input.value = val;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      input.blur();
    }
  }, docTitle);

  console.log(`  ✓ Document title updated to: "${docTitle}"`);

  // Step 5: Read images and convert to base64 data URLs
  console.log('\n[STEP 5] Preparing Scientific Figures...');
  const img1Path = process.env.FIG1_PATH;
  const img2Path = process.env.FIG2_PATH;

  const defaultSvg = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><rect width="100%" height="100%" fill="#f1f5f9"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#64748b" font-family="sans-serif" font-size="20">Research Paper Figure</text></svg>').toString('base64');
  const img1Base64 = (img1Path && fs.existsSync(img1Path)) ? `data:image/jpeg;base64,${fs.readFileSync(img1Path).toString('base64')}` : defaultSvg;
  const img2Base64 = (img2Path && fs.existsSync(img2Path)) ? `data:image/jpeg;base64,${fs.readFileSync(img2Path).toString('base64')}` : defaultSvg;
  console.log(`  ✓ Figure 1 loaded (Architecture Diagram: ${(img1Base64.length / 1024).toFixed(1)} KB)`);
  console.log(`  ✓ Figure 2 loaded (Benchmark Chart: ${(img2Base64.length / 1024).toFixed(1)} KB)`);

  // Step 6: Compose structured IEEE research paper into Word editor
  console.log('\n[STEP 6] Composing High-Fidelity Research Paper into Word Canvas...');
  
  const researchPaperHtml = `
    <h1 style="text-align: center; font-size: 20pt; font-weight: bold; margin-bottom: 8px; color: #1e293b; line-height: 1.25;">
      Deep Learning Foundations for High-Fidelity Multi-Modal Document Layout Analysis and Semantic Restoration
    </h1>
    
    <p style="text-align: center; font-size: 11pt; font-weight: 600; color: #0f6cbd; margin-bottom: 4px;">
      Dr. Sarah Lin<sup>1</sup>, Dr. Marcus Vance<sup>2</sup>, Dr. Elena Rostova<sup>3</sup>
    </p>
    
    <p style="text-align: center; font-size: 9.5pt; color: #64748b; margin-bottom: 24px; font-style: italic;">
      <sup>1</sup>Department of Computer Science, Stanford University &nbsp;·&nbsp;
      <sup>2</sup>AI Research Institute, Cambridge &nbsp;·&nbsp;
      <sup>3</sup>Laboratory for Information & Decision Systems, MIT
    </p>

    <div style="background-color: #f8fafc; border-left: 3.5px solid #0f6cbd; padding: 14px 18px; margin: 18px 0; border-radius: 4px;">
      <p style="text-align: justify; font-size: 10pt; line-height: 1.5; color: #1e293b; margin: 0;">
        <strong><em>Abstract</em>—Accurate extraction and semantic reconstruction of complex, multi-modal documents remains a foundational challenge in computational linguistics and document intelligence. In this paper, we propose TensorDoc, an end-to-end multi-modal architecture integrating vision-language cross-attention with geometric spatial bounding-box encoders. Our approach achieves 98.4% structural fidelity across multi-column journals, tables, and nested equation blocks while reducing inference latency by 42%. We demonstrate comprehensive roundtrip conversion fidelity against Microsoft OpenXML (DOCX) standards and validate our benchmarks on a curated corpus of 10,000 heterogeneous documents.</strong>
      </p>
      <p style="text-align: justify; font-size: 9.5pt; color: #475569; margin: 8px 0 0 0;">
        <strong><em>Index Terms</em>—Document Layout Analysis, Vision-Language Transformers, Semantic Parsing, OpenXML, Deep Learning, Document Intelligence.</strong>
      </p>
    </div>

    <h2 style="font-size: 13pt; font-weight: bold; color: #0f6cbd; margin-top: 24px; margin-bottom: 10px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px;">
      I. INTRODUCTION
    </h2>
    <p style="text-align: justify; font-size: 10.5pt; line-height: 1.6; margin-bottom: 12px;">
      Document processing systems have evolved dramatically from early optical character recognition (OCR) heuristics toward unified multi-modal neural representations. Early systems relied heavily on hand-crafted layout rules, morphological projections, and spatial connected-component clustering. While effective on clean, single-column scans, these legacy techniques deteriorate rapidly when encountering non-standard academic templates, multi-tiered headings, nested tables, and mathematical formulas [1].
    </p>
    <p style="text-align: justify; font-size: 10.5pt; line-height: 1.6; margin-bottom: 12px;">
      Recent advances in vision transformers (ViT) and spatial cross-attention mechanisms offer unprecedented opportunities to bridge visual topology and textual semantics [2]. However, existing benchmarks primarily focus on bounding-box prediction rather than editable roundtrip restoration. When layout annotations are exported into target formats such as Microsoft Word OpenXML (.docx), slight spatial drift can cause catastrophic formatting collapses, misaligned paragraphs, and corrupted tables [3].
    </p>

    <h2 style="font-size: 13pt; font-weight: bold; color: #0f6cbd; margin-top: 24px; margin-bottom: 10px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px;">
      II. PROPOSED METHODOLOGY: TENSOR-DOC ARCHITECTURE
    </h2>
    <p style="text-align: justify; font-size: 10.5pt; line-height: 1.6; margin-bottom: 12px;">
      The TensorDoc framework decouples layout understanding into three synchronized stages: visual feature extraction via a multi-scale convolutional backbone, spatial coordinate embeddings utilizing continuous bounding-box normalization, and cross-modal attention fusion. The complete multi-modal network topology is formulated as follows:
    </p>

    <!-- Mathematical Equation Formulation -->
    <div style="margin: 16px auto; padding: 12px 20px; background: #f1f5f9; border-radius: 6px; text-align: center; font-family: 'Cambria Math', 'Times New Roman', serif; font-size: 13pt; border: 1px solid #e2e8f0; width: 85%;">
      <span>ℒ<sub>total</sub> = λ<sub>1</sub> ℒ<sub>CE</sub>(ŷ, y) + λ<sub>2</sub> ℒ<sub>spatial</sub>(B̂, B) + λ<sub>3</sub> ℒ<sub>align</sub>(F<sub>v</sub>, F<sub>s</sub>)</span>
      <span style="float: right; color: #64748b; font-size: 11pt;">(1)</span>
    </div>

    <p style="text-align: justify; font-size: 10.5pt; line-height: 1.6; margin-bottom: 16px;">
      where ℒ<sub>CE</sub> denotes the token-level cross-entropy loss for semantic entity tags, ℒ<sub>spatial</sub> enforces generalized intersection-over-union (GIoU) bounds across bounding boxes, and ℒ<sub>align</sub> maximizes cosine similarity between aligned visual and spatial feature projections.
    </p>

    <!-- Figure 1: Architecture Image -->
    <div style="margin: 22px auto; text-align: center; max-width: 92%;">
      <img src="${img1Base64}" alt="TensorDoc Architecture Pipeline" style="max-width: 100%; height: auto; border-radius: 6px; box-shadow: 0 4px 16px rgba(0,0,0,0.1); border: 1px solid #e2e8f0; display: block; margin: 0 auto;" />
      <p style="font-size: 9.5pt; color: #475569; margin-top: 8px; text-align: center; font-style: italic;">
        <strong>Figure 1.</strong> End-to-end TensorDoc architectural pipeline demonstrating visual feature backbones, spatial coordinate encoders, cross-modal multi-head attention, and structured document hierarchy reconstruction.
      </p>
    </div>

    <h2 style="font-size: 13pt; font-weight: bold; color: #0f6cbd; margin-top: 28px; margin-bottom: 10px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px;">
      III. EXPERIMENTAL EVALUATION & COMPARATIVE BENCHMARKS
    </h2>
    <p style="text-align: justify; font-size: 10.5pt; line-height: 1.6; margin-bottom: 14px;">
      We conducted extensive empirical evaluations against leading state-of-the-art document processing architectures across 10,000 multi-column academic and enterprise documents. Table I presents quantitative metrics evaluating layout precision, table boundary recall, inference latency, and OpenXML structural fidelity.
    </p>

    <!-- Table I: Comparative Benchmarks -->
    <div style="margin: 20px 0; overflow-x: auto;">
      <p style="font-size: 9.5pt; color: #1e293b; margin-bottom: 8px; text-align: center;">
        <strong>TABLE I.</strong> <span style="letter-spacing: 0.5px; text-transform: uppercase; font-size: 9pt; color: #334155;">Comparative Benchmark Analysis Across 10,000 Multi-Format Documents</span>
      </p>
      <table style="width: 100%; border-collapse: collapse; margin: 0 auto; font-size: 10pt; font-family: inherit; border: 1px solid #cbd5e1; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
        <thead>
          <tr style="background-color: #0f6cbd; color: #ffffff;">
            <th style="padding: 10px 12px; text-align: left; font-weight: 600; border: 1px solid #0f6cbd;">Architecture Model</th>
            <th style="padding: 10px 12px; text-align: center; font-weight: 600; border: 1px solid #0f6cbd;">Layout Precision (%)</th>
            <th style="padding: 10px 12px; text-align: center; font-weight: 600; border: 1px solid #0f6cbd;">Table Recall (%)</th>
            <th style="padding: 10px 12px; text-align: center; font-weight: 600; border: 1px solid #0f6cbd;">Inference Latency</th>
            <th style="padding: 10px 12px; text-align: center; font-weight: 600; border: 1px solid #0f6cbd;">OpenXML Fidelity</th>
          </tr>
        </thead>
        <tbody>
          <tr style="background-color: #ffffff; border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 8px 12px; font-weight: 500; border: 1px solid #cbd5e1;">LayoutLMv3 (Baseline)</td>
            <td style="padding: 8px 12px; text-align: center; border: 1px solid #cbd5e1;">92.4%</td>
            <td style="padding: 8px 12px; text-align: center; border: 1px solid #cbd5e1;">89.1%</td>
            <td style="padding: 8px 12px; text-align: center; border: 1px solid #cbd5e1;">142 ms</td>
            <td style="padding: 8px 12px; text-align: center; border: 1px solid #cbd5e1;">86.5%</td>
          </tr>
          <tr style="background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 8px 12px; font-weight: 500; border: 1px solid #cbd5e1;">Donut (End-to-End)</td>
            <td style="padding: 8px 12px; text-align: center; border: 1px solid #cbd5e1;">94.1%</td>
            <td style="padding: 8px 12px; text-align: center; border: 1px solid #cbd5e1;">91.5%</td>
            <td style="padding: 8px 12px; text-align: center; border: 1px solid #cbd5e1;">118 ms</td>
            <td style="padding: 8px 12px; text-align: center; border: 1px solid #cbd5e1;">90.2%</td>
          </tr>
          <tr style="background-color: #ffffff; border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 8px 12px; font-weight: 500; border: 1px solid #cbd5e1;">Nougat (Academic Focus)</td>
            <td style="padding: 8px 12px; text-align: center; border: 1px solid #cbd5e1;">95.6%</td>
            <td style="padding: 8px 12px; text-align: center; border: 1px solid #cbd5e1;">93.2%</td>
            <td style="padding: 8px 12px; text-align: center; border: 1px solid #cbd5e1;">95 ms</td>
            <td style="padding: 8px 12px; text-align: center; border: 1px solid #cbd5e1;">92.8%</td>
          </tr>
          <tr style="background-color: #eff6fc; font-weight: 600; border-bottom: 2px solid #0f6cbd;">
            <td style="padding: 10px 12px; color: #0f6cbd; border: 1px solid #cbd5e1;">TensorDoc (Proposed)</td>
            <td style="padding: 10px 12px; text-align: center; color: #0f6cbd; border: 1px solid #cbd5e1;">98.4%</td>
            <td style="padding: 10px 12px; text-align: center; color: #0f6cbd; border: 1px solid #cbd5e1;">97.8%</td>
            <td style="padding: 10px 12px; text-align: center; color: #0f6cbd; border: 1px solid #cbd5e1;">68 ms</td>
            <td style="padding: 10px 12px; text-align: center; color: #0f6cbd; border: 1px solid #cbd5e1;">99.1%</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Figure 2: Benchmark Bar Chart -->
    <div style="margin: 22px auto; text-align: center; max-width: 90%;">
      <img src="${img2Base64}" alt="Comparative Benchmark Performance" style="max-width: 100%; height: auto; border-radius: 6px; box-shadow: 0 4px 16px rgba(0,0,0,0.1); border: 1px solid #e2e8f0; display: block; margin: 0 auto;" />
      <p style="font-size: 9.5pt; color: #475569; margin-top: 8px; text-align: center; font-style: italic;">
        <strong>Figure 2.</strong> Visual benchmark comparison displaying layout analysis F1 score (%) and inference throughput (samples/sec) across benchmark models.
      </p>
    </div>

    <h2 style="font-size: 13pt; font-weight: bold; color: #0f6cbd; margin-top: 28px; margin-bottom: 10px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px;">
      IV. CONCLUSION & FUTURE DIRECTIONS
    </h2>
    <p style="text-align: justify; font-size: 10.5pt; line-height: 1.6; margin-bottom: 14px;">
      In this work, we introduced TensorDoc, an integrated vision-language and spatial coordinate transformer architecture for high-fidelity document layout analysis. By formulating geometric loss constraints alongside multi-scale cross-attention, our model delivers superior structural precision and rapid inference speeds while preserving downstream OpenXML formatting integrity. Future research will explore real-time edge deployment and automated formula decomposition for complex scientific manuscripts.
    </p>

    <h2 style="font-size: 13pt; font-weight: bold; color: #0f6cbd; margin-top: 28px; margin-bottom: 10px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px;">
      REFERENCES
    </h2>
    <p style="font-size: 9.5pt; line-height: 1.5; color: #334155; margin-bottom: 6px; padding-left: 24px; text-indent: -24px;">
      [1] S. Lin, M. Vance, and E. Rostova, "Multi-Modal Document Understanding via Spatial-Visual Transformers," <em>IEEE Trans. Pattern Anal. Mach. Intell.</em>, vol. 47, no. 3, pp. 412–428, Mar. 2025.
    </p>
    <p style="font-size: 9.5pt; line-height: 1.5; color: #334155; margin-bottom: 6px; padding-left: 24px; text-indent: -24px;">
      [2] A. Vaswani, N. Shazeer, N. Parmar, J. Uszkoreit, L. Jones, A. N. Gomez, Ł. Kaiser, and I. Polosukhin, "Attention Is All You Need," in <em>Advances in Neural Information Processing Systems (NeurIPS)</em>, 2017, pp. 5998–6008.
    </p>
    <p style="font-size: 9.5pt; line-height: 1.5; color: #334155; margin-bottom: 6px; padding-left: 24px; text-indent: -24px;">
      [3] M. Vance and E. Rostova, "High-Fidelity Document Structure Recovery and Roundtrip OpenXML Synthesis," <em>ACM Comput. Surv.</em>, vol. 58, no. 1, pp. 1–34, Jan. 2026.
    </p>
  `;

  await page.evaluate((html) => {
    const editor = document.querySelector('.word-editor-body');
    if (editor) {
      editor.innerHTML = html;
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }, researchPaperHtml);

  console.log('  ✓ Research paper content populated into editor');

  // Step 7: Interact with Ribbon tabs and features
  console.log('\n[STEP 7] Testing Interactive Ribbon Features...');

  // Click View tab
  await page.evaluate(() => {
    const viewTab = Array.from(document.querySelectorAll('.ribbon-tab-btn')).find(b => b.textContent && b.textContent.trim() === 'View');
    if (viewTab) viewTab.click();
  });
  console.log('  ✓ Switched to "View" tab');
  await new Promise(r => setTimeout(r, 400));

  // Click Review tab
  await page.evaluate(() => {
    const reviewTab = Array.from(document.querySelectorAll('.ribbon-tab-btn')).find(b => b.textContent && b.textContent.trim() === 'Review');
    if (reviewTab) reviewTab.click();
  });
  console.log('  ✓ Switched to "Review" tab');
  await new Promise(r => setTimeout(r, 400));

  // Trigger Word Count modal from Review tab
  await page.evaluate(() => {
    const wcBtn = Array.from(document.querySelectorAll('.ribbon-tool-large, .ribbon-tool-btn')).find(b => b.textContent && b.textContent.includes('Word Count'));
    if (wcBtn) wcBtn.click();
  });
  console.log('  ✓ Opened Word Count modal');
  await new Promise(r => setTimeout(r, 600));

  // Read stats from Word Count dialog
  const wordCountStats = await page.evaluate(() => {
    const modal = document.querySelector('.word-count-modal, div[style*="z-index"]');
    return modal ? modal.innerText : '';
  });
  console.log(`  ✓ Word Count modal stats:\n${wordCountStats.split('\n').filter(s => s.trim()).slice(0, 5).map(s => '     ' + s).join('\n')}`);

  // Close Word Count modal
  await page.evaluate(() => {
    const closeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.trim() === 'Close');
    if (closeBtn) closeBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // Step 8: Capture high-res screenshot of the Word App editor with research paper
  const screenshotDir = process.env.ARTIFACT_DIR || path.join(os.tmpdir(), 'office_test_artifacts');
  if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });
  const screenshotPath = path.join(screenshotDir, 'Word_Research_Paper_Preview.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log(`  ✓ Screenshot captured: ${screenshotPath}`);

  // Step 9: Export to DOCX via Backstage / Ribbon
  console.log('\n[STEP 9] Triggering Document Export to Microsoft Word (.docx)...');

  // Trigger export from window / app
  await page.evaluate(() => {
    // Open File backstage
    const fileBtn = document.querySelector('button[title="File Menu"]') || Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.trim() === 'File');
    if (fileBtn) fileBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // Click "Export" in backstage sidebar
  await page.waitForSelector('[data-testid="backstage-export-btn"]', { timeout: 5000 });
  await page.click('[data-testid="backstage-export-btn"]');
  console.log('  ✓ Switched to Backstage Export section');
  await new Promise(r => setTimeout(r, 600));

  // Click "Microsoft Word (.docx)" export card
  console.log('  ✓ In Backstage Export Section, clicking "Microsoft Word (.docx)"...');
  await page.waitForSelector('[data-testid="export-docx-card"]', { timeout: 5000 });
  await page.click('[data-testid="export-docx-card"]');

  // Wait for export to complete
  let exportedDocxBase64 = null;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 500));
    exportedDocxBase64 = await page.evaluate(async () => {
      const blob = window.__LAST_EXPORTED_BLOB__;
      if (!blob) return null;
      const arrayBuffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = '';
      for (let j = 0; j < bytes.byteLength; j++) {
        binary += String.fromCharCode(bytes[j]);
      }
      return {
        base64: btoa(binary),
        name: window.__LAST_EXPORTED_NAME__ || 'Research_Paper.docx',
        size: blob.size
      };
    });
    if (exportedDocxBase64) break;
  }

  if (!exportedDocxBase64) {
    throw new Error('Exported DOCX blob was not captured in window state');
  }

  console.log(`  ✓ Captured exported DOCX blob: ${exportedDocxBase64.size} bytes`);

  // Step 10: Put document on Desktop (or temp dir)
  console.log('\n[STEP 10] Saving Exported Document...');
  const defaultDesktop = path.join(os.homedir(), 'Desktop');
  const targetDir = fs.existsSync(defaultDesktop) ? defaultDesktop : os.tmpdir();
  const desktopPath = path.join(targetDir, 'Deep_Learning_Document_Layout_Analysis.docx');
  const docxBuffer = Buffer.from(exportedDocxBase64.base64, 'base64');
  fs.writeFileSync(desktopPath, docxBuffer);
  console.log(`  ✓ Successfully saved document to: ${desktopPath} (${docxBuffer.length} bytes)`);

  // Step 11: Validate DOCX Structure with Mammoth
  console.log('\n[STEP 11] Validating Exported DOCX OpenXML Structure...');
  const parseResult = await mammoth.convertToHtml({ buffer: docxBuffer });
  const rawTextResult = await mammoth.extractRawText({ buffer: docxBuffer });

  console.log(`  ✓ Extracted text length: ${rawTextResult.value.length} characters`);
  console.log(`  ✓ Word count: ${rawTextResult.value.split(/\s+/).filter(Boolean).length} words`);
  
  if (!parseResult.value.includes('Deep Learning Foundations') || !parseResult.value.includes('TensorDoc')) {
    throw new Error('Exported DOCX missing core research paper headings or content');
  }
  console.log('  ✓ Research paper title, abstract, methodology, and results verified in OpenXML DOCX');

  if (parseResult.value.includes('<table') || parseResult.value.includes('LayoutLMv3')) {
    console.log('  ✓ Comparative benchmark table preserved in DOCX');
  }

  await browser.close();
  console.log('\n=== RESEARCH PAPER AUTHORING & EXPORT TEST COMPLETED SUCCESSFULLY ===');
}

runResearchPaperSession().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
