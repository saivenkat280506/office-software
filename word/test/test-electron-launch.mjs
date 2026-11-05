import puppeteer from 'puppeteer-core';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const electronPath = path.resolve(__dirname, '../node_modules/.bin/electron');
const mainPath = path.resolve(__dirname, '../electron/main.cjs');

console.log('Testing Electron launch with Puppeteer...');
console.log('Electron path:', electronPath);
console.log('Main path:', mainPath);

try {
  const browser = await puppeteer.launch({
    executablePath: electronPath,
    args: [mainPath],
    defaultViewport: { width: 1400, height: 900 }
  });

  const pages = await browser.pages();
  console.log('Pages count:', pages.length);
  const page = pages.find((p) => p.url().includes('index.html')) || pages[0];
  console.log('Connected to page:', page.url());

  // Wait 1 second
  await new Promise((r) => setTimeout(r, 1000));
  const title = await page.title();
  console.log('Page title:', title);

  await browser.close();
  console.log('Electron closed cleanly. SUCCESS!');
} catch (err) {
  console.error('Launch failed:', err);
  process.exit(1);
}
