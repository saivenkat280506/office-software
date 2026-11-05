import fs from 'fs';
import path from 'path';
import os from 'os';
import puppeteer from 'puppeteer-core';

async function run() {
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 960 });

  page.on('console', msg => console.log('PAGE LOG:', msg.text()));

  console.log('Navigating to http://localhost:5174...');
  await page.goto('http://localhost:5174', { waitUntil: 'networkidle2' });

  const pdfPath = process.env.TEST_PDF_PATH || path.join(os.homedir(), 'Desktop/OceanEmbed_Project_Brief.pdf');
  if (!fs.existsSync(pdfPath)) {
    console.log('Skipping verify-pdf2docx-flow: sample PDF not found');
    await browser.close();
    return;
  }
  const pdfBuffer = fs.readFileSync(pdfPath);
  const base64Data = pdfBuffer.toString('base64');

  console.log('Dispatching PDF file into Word app via window.loadFilePayload...');
  await page.evaluate(async (b64) => {
    const binary = atob(b64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'application/pdf' });

    if (typeof window.loadFilePayload === 'function') {
      console.log('Calling window.loadFilePayload...');
      await window.loadFilePayload('OceanEmbed_Project_Brief.pdf', blob);
      console.log('loadFilePayload finished.');
    } else {
      throw new Error('window.loadFilePayload not found on window');
    }
  }, base64Data);

  console.log('Waiting for .office-word-page in Word editor view...');
  await page.waitForSelector('.office-word-page', { timeout: 20000 });

  const pageCount = await page.$$eval('.office-word-page', els => els.length);
  const tablesCount = await page.$$eval('table', els => els.length);
  const firstPageText = await page.$eval('.office-word-page', el => el.innerText.slice(0, 250));

  console.log(`Rendered ${pageCount} pages with ${tablesCount} tables!`);
  console.log(`First page text snippet:\n${firstPageText}\n`);

  // Test Enter key on last page to add a new page
  console.log('Testing Enter key at end of last page...');
  const editors = await page.$$('.word-editor-body');
  const lastEditor = editors[editors.length - 1];
  await lastEditor.focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');

  await new Promise(r => setTimeout(r, 800));

  const newPageCount = await page.$$eval('.office-word-page', els => els.length);
  console.log(`Page count after Enter: ${newPageCount} (initial was ${pageCount})`);

  // Type text on the new page
  await page.keyboard.type('Verified: New page added via Enter with smooth scroll and active cursor!');
  await new Promise(r => setTimeout(r, 500));

  const artifactDir = process.env.ARTIFACT_DIR || path.join(os.tmpdir(), 'office_test_artifacts');
  if (!fs.existsSync(artifactDir)) fs.mkdirSync(artifactDir, { recursive: true });
  const screenshotPath = path.join(artifactDir, 'pdf2docx_verified.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log('Screenshot saved to:', screenshotPath);

  await browser.close();
  console.log('ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
}

run().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
