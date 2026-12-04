import puppeteer from 'puppeteer-core';
import { spawn } from 'child_process';

const appBin = '/Applications/Word.app/Contents/MacOS/Word';
const debugPort = 9333;
const pdfPath = process.env.TEST_PDF_PATH;

const child = spawn(appBin, [`--remote-debugging-port=${debugPort}`], { detached: true, stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect() {
  for (let i = 0; i < 40; i++) {
    try {
      return await puppeteer.connect({ browserURL: `http://127.0.0.1:${debugPort}`, defaultViewport: null });
    } catch {
      await sleep(500);
    }
  }
  throw new Error('Could not connect to installed Word.app');
}

const logs = [];
const errors = [];
let browser;

try {
  browser = await connect();
  const pages = await browser.pages();
  const page = pages.find((p) => p.url().includes('index.html')) || pages[0];
  page.on('console', (msg) => logs.push(`${msg.type()}: ${msg.text()}`));
  page.on('pageerror', (err) => errors.push(String(err)));

  console.log('Connected to', page.url());
  await page.waitForFunction(
    () => document.body.innerText.includes('Convert PDF to Word') || document.querySelector('.office-word-page'),
    { timeout: 20000 }
  );

  if (!(await page.evaluate(() => [...document.querySelectorAll('button')].some((b) => /Convert PDF to Word/.test(b.textContent))))) {
    console.log('Not on home; reloading to home...');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => [...document.querySelectorAll('button')].some((b) => /Convert PDF to Word/.test(b.textContent)),
      { timeout: 20000 }
    );
  }

  console.log('Triggering Home > Convert PDF to Word...');
  const [chooser] = await Promise.all([
    page.waitForFileChooser({ timeout: 15000 }),
    page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => /Convert PDF to Word/.test(x.textContent));
      b.click();
    })
  ]);
  await chooser.accept([pdfPath]);

  const outcome = await Promise.race([
    page.waitForSelector('.office-word-page', { timeout: 120000 }).then(() => 'editor'),
    page.waitForFunction(() => document.body.innerText.includes('successfully converted'), { timeout: 120000 }).then(() => 'dialog-success'),
    sleep(120000).then(() => 'timeout')
  ]);
  await sleep(2500);

  const state = await page.evaluate(() => ({
    outcomeText: document.body.innerText.slice(0, 400).replace(/\n/g, ' | '),
    pages: document.querySelectorAll('.office-word-page').length,
    words: [...document.querySelectorAll('button')].map((b) => b.textContent.trim()).find((t) => /words?$/.test(t)) || null,
    editorText: (document.querySelector('.word-editor-body')?.innerText || '').slice(0, 200),
    dialogOpen: !![...document.querySelectorAll('[role=dialog]')].find((d) => /Convert PDF/.test(d.innerText)),
    dialogText: ([...document.querySelectorAll('[role=dialog]')].find((d) => /Convert PDF/.test(d.innerText))?.innerText || '').slice(0, 500)
  }));
  console.log('OUTCOME', outcome);
  console.log('STATE', JSON.stringify(state, null, 2));
  await page.screenshot({ path: '/tmp/installed_app_pdf.png' });
  console.log('Screenshot: /tmp/installed_app_pdf.png');
} catch (err) {
  console.error('TEST ERROR:', err?.stack || err);
} finally {
  console.log('CONSOLE LOGS');
  console.log(logs.slice(-40).join('\n') || '(none)');
  if (errors.length) {
    console.log('PAGE ERRORS');
    console.log(errors.join('\n'));
  }
  if (browser) await browser.disconnect().catch(() => {});
  try { process.kill(-child.pid, 'SIGTERM'); } catch { try { child.kill(); } catch {} }
  await sleep(800);
}
