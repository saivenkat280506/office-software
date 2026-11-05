import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const electronPath = path.resolve(__dirname, '../node_modules/.bin/electron');
const mainPath = path.resolve(__dirname, '../electron/main.cjs');
const samplePdf = process.env.TEST_PDF_PATH || path.join(os.homedir(), 'Desktop/OceanEmbed_Project_Brief.pdf');

console.log('Testing Electron launch with PDF argument:', samplePdf);

try {
  const browser = await puppeteer.launch({
    executablePath: electronPath,
    args: [mainPath, samplePdf],
    defaultViewport: { width: 1440, height: 960 }
  });

  const pages = await browser.pages();
  const page = pages.find((p) => p.url().includes('index.html')) || pages[0];
  console.log('Connected to page:', page.url());

  // Listen to console logs in the page
  page.on('console', (msg) => console.log('RENDERER:', msg.type(), msg.text()));

  // Wait for the editor to load the converted document
  console.log('Waiting for Word editor and converted pages...');
  await page.waitForSelector('.office-word-page', { timeout: 15000 });
  
  // Wait another second for full layout and shapes
  await new Promise((r) => setTimeout(r, 1500));

  const docTitle = await page.evaluate(() => {
    const el = document.querySelector('.doc-title-input') || document.querySelector('.window-title-filename');
    return el ? (el.value || el.textContent || '').trim() : '';
  });
  console.log('Detected Document Title in Word App:', docTitle);

  const pageCount = await page.evaluate(() => {
    return document.querySelectorAll('.office-word-page').length;
  });
  console.log('Detected Page count in Word App:', pageCount);

  const exactCount = await page.evaluate(() => {
    return document.querySelectorAll('[data-office-exact="1"]').length;
  });
  console.log('Detected exact-page containers:', exactCount);

  const shapesCount = await page.evaluate(() => {
    return document.querySelectorAll('[data-office-shape="1"]').length;
  });
  console.log('Detected vector shapes in Word App:', shapesCount);

  const segCount = await page.evaluate(() => {
    return document.querySelectorAll('[data-office-seg="1"]').length;
  });
  console.log('Detected line segments in Word App:', segCount);

  const textSample = await page.evaluate(() => {
    return document.querySelector('.office-word-page')?.textContent?.substring(0, 150) || '';
  });
  console.log('Sample text in Word App:', textSample.replace(/\s+/g, ' '));

  await page.screenshot({ path: '/tmp/test_word_oceanembed.png' });
  console.log('Saved screenshot to /tmp/test_word_oceanembed.png');

  await browser.close();
  console.log('SUCCESS!');
} catch (err) {
  console.error('Test failed:', err);
  process.exit(1);
}
