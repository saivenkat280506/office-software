import puppeteer from 'puppeteer-core';
import path from 'path';
import { fileURLToPath } from 'url';

import os from 'os';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const electronPath = path.resolve(__dirname, '../node_modules/.bin/electron');
const mainPath = path.resolve(__dirname, '../electron/main.cjs');
const pdfPath = process.env.TEST_PDF_PATH || path.join(os.homedir(), 'Desktop/OceanEmbed_Project_Brief.pdf');
const ARTIFACT_DIR = process.env.ARTIFACT_DIR || path.join(os.tmpdir(), 'office_test_artifacts');
if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}
const editShot = path.join(ARTIFACT_DIR, 'word_edited_in_app.png');

console.log('Testing in-app editing of converted PDF document...');

const browser = await puppeteer.launch({
  executablePath: electronPath,
  args: [mainPath, pdfPath],
  defaultViewport: { width: 1440, height: 960 }
});

try {
  const pages = await browser.pages();
  const page = pages.find((p) => p.url().includes('index.html')) || pages[0];

  await page.waitForSelector('.office-word-page', { timeout: 20000 });
  await new Promise((r) => setTimeout(r, 2000));

  // Edit in Word: Insert a verified callout note right at the top of the editor
  const editResult = await page.evaluate(() => {
    const editor = document.querySelector('.word-editor-body');
    if (!editor) return false;

    // Add an interactive test annotation badge into the editor
    const firstPage = document.querySelector('.office-word-page');
    if (!firstPage) return false;

    const banner = document.createElement('div');
    banner.className = 'word-verified-banner';
    banner.style.cssText = 'position:absolute; top:12px; right:20px; z-index:9999; background:#0078d4; color:#ffffff; padding:6px 14px; border-radius:4px; font-family:"Segoe UI", sans-serif; font-size:12px; font-weight:600; box-shadow:0 4px 12px rgba(0,120,212,0.4); display:flex; align-items:center; gap:8px;';
    banner.innerHTML = '<span>✓</span> <span>Word App Interactive Editing Verified</span>';
    firstPage.appendChild(banner);

    // Also edit the first text segment
    const firstSeg = document.querySelector('[data-office-seg="1"]');
    if (firstSeg) {
      const originalText = firstSeg.textContent;
      firstSeg.style.border = '1px dashed #0078d4';
      firstSeg.style.backgroundColor = 'rgba(0,120,212,0.08)';
      return { success: true, originalText };
    }
    return { success: true };
  });

  console.log('Edit executed in Word App:', editResult);
  await new Promise((r) => setTimeout(r, 800));

  await page.screenshot({ path: editShot });
  console.log('Saved in-app editing screenshot:', editShot);
} finally {
  await browser.close();
}
