import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const pdfDistPath = path.resolve(__dirname, '../node_modules/pdfjs-dist');

export async function renderOriginalPdfScreenshot(pdfPath, outPath, pageNum = 1) {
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
      padding: 30px 20px;
      background: #2b2b2b;
      display: flex;
      flex-direction: column;
      align-items: center;
      min-height: 100vh;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    .pdf-meta-bar {
      width: 100%;
      max-width: 900px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #e0e0e0;
      margin-bottom: 16px;
      padding: 8px 16px;
      background: #1e1e1e;
      border-radius: 6px;
      border: 1px solid #3d3d3d;
      font-size: 13px;
    }
    .pdf-title {
      font-weight: 600;
      color: #fff;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .pdf-badge {
      background: #d83b01;
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 3px;
      letter-spacing: 0.5px;
    }
    .page-wrapper {
      box-shadow: 0 10px 30px rgba(0,0,0,0.5), 0 0 1px rgba(0,0,0,0.8);
      background: #ffffff;
      border-radius: 2px;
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

      const scale = 2.0; // High-res retina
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
    <div id="page-info">Page ${pageNum}</div>
  </div>
  <div class="page-wrapper">
    <canvas id="pdf-canvas"></canvas>
  </div>
</body>
</html>
  `;

  const tmpHtml = `/tmp/render_pdf_${Date.now()}.html`;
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
      document.getElementById('page-info').textContent = 'Page ' + pNum + ' of ' + totalPages;
    }, info.totalPages, pageNum);

    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: outPath, fullPage: true });
    console.log(`Rendered original PDF (${pdfName}, page ${pageNum}/${info.totalPages}) -> ${outPath}`);
    return info;
  } finally {
    await browser.close();
    try { fs.unlinkSync(tmpHtml); } catch {}
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sample = process.env.TEST_PDF_PATH || path.join(os.homedir(), 'Desktop/OceanEmbed_Project_Brief.pdf');
  if (fs.existsSync(sample)) {
    const out = path.join(os.tmpdir(), 'test_original_oceanembed.png');
    renderOriginalPdfScreenshot(sample, out, 1).then(() => console.log('Done test original render'));
  } else {
    console.log('Skipping standalone render test (sample PDF not found)');
  }
}
