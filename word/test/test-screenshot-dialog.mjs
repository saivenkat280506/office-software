import puppeteer from 'puppeteer-core';
import path from 'path';
import { fileURLToPath } from 'url';

import os from 'os';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const electronPath = path.resolve(__dirname, '../node_modules/.bin/electron');
const mainPath = path.resolve(__dirname, '../electron/main.cjs');
const ARTIFACT_DIR = process.env.ARTIFACT_DIR || path.join(os.tmpdir(), 'office_test_artifacts');
if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

console.log('Testing and capturing screenshot of PdfConversionDialog...');

const browser = await puppeteer.launch({
  executablePath: electronPath,
  args: [mainPath],
  defaultViewport: { width: 1440, height: 960 }
});

try {
  const pages = await browser.pages();
  const page = pages.find((p) => p.url().includes('index.html')) || pages[0];

  await page.waitForSelector('.office-word-page', { timeout: 20000 });
  await new Promise(r => setTimeout(r, 1000));

  // Open Backstage File Menu
  await page.evaluate(() => {
    const fileBtn = document.querySelector('[title="File Menu"]') || document.querySelector('.ribbon-tab-btn');
    if (fileBtn) fileBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // Click Convert PDF to Word button
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button, div'));
    const convertBtn = btns.find(b => (b.textContent || '').includes('Convert PDF to Word'));
    if (convertBtn) convertBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Capture screenshot of Word App with the conversion dialog open
  const shotPath = path.join(ARTIFACT_DIR, 'pdf_conversion_dialog.png');
  await page.screenshot({ path: shotPath });
  console.log('Saved dialog screenshot to:', shotPath);
} finally {
  await browser.close();
}
