import puppeteer from 'puppeteer-core';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const electronPath = path.resolve(__dirname, '../node_modules/.bin/electron');
const mainPath = path.resolve(__dirname, '../electron/main.cjs');
const pdfPath = process.env.TEST_PDF_PATH;

const logs = [];
const errors = [];

const browser = await puppeteer.launch({
  executablePath: electronPath,
  args: [mainPath],
  defaultViewport: { width: 1440, height: 960 }
});

try {
  const pages = await browser.pages();
  const page = pages.find((p) => p.url().includes('index.html')) || pages[0];
  page.on('console', (msg) => logs.push(`${msg.type()}: ${msg.text()}`));
  page.on('pageerror', (err) => errors.push(String(err)));

  await page.waitForFunction(
    () => [...document.querySelectorAll('button')].some((b) => /Convert PDF to Word/.test(b.textContent)),
    { timeout: 15000 }
  );

  console.log('On home page. Triggering Convert PDF to Word...');
  const [chooser] = await Promise.all([
    page.waitForFileChooser({ timeout: 15000 }),
    page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => /Convert PDF to Word/.test(x.textContent));
      b.click();
    })
  ]);
  await chooser.accept([pdfPath]);
  console.log('File chosen:', pdfPath);

  await page.waitForSelector('.office-word-page', { timeout: 120000 });
  await new Promise((r) => setTimeout(r, 2500));

  const state = await page.evaluate(() => ({
    title: document.querySelector('.doc-title-input')?.value || document.querySelector('.window-title-filename')?.textContent || '',
    pages: document.querySelectorAll('.office-word-page').length,
    words: [...document.querySelectorAll('button')].map((b) => b.textContent.trim()).find((t) => /words?$/.test(t)) || null,
    textStart: document.querySelector('.word-editor-body')?.innerText.slice(0, 200) || '',
    homeStillVisible: !!document.querySelector('.template-card'),
    dialogOpen: !![...document.querySelectorAll('[role=dialog]')].find((d) => /Convert PDF/.test(d.innerText))
  }));
  console.log('STATE', JSON.stringify(state, null, 2));
  await page.screenshot({ path: '/tmp/prod_gui_pdf.png' });
  console.log('Screenshot: /tmp/prod_gui_pdf.png');
} catch (err) {
  console.error('TEST ERROR:', err?.stack || err);
  try {
    const pages = await browser.pages();
    const page = pages.find((p) => p.url().includes('index.html')) || pages[0];
    console.log('URL', page.url());
    console.log('BODY', (await page.evaluate(() => document.body.innerText.slice(0, 600))).replace(/\n/g, ' | '));
  } catch {}
} finally {
  console.log('CONSOLE LOGS');
  console.log(logs.slice(-30).join('\n'));
  if (errors.length) {
    console.log('PAGE ERRORS');
    console.log(errors.join('\n'));
  }
  await browser.close();
}
