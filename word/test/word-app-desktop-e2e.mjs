import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';
import os from 'os';

const DESKTOP = path.join(os.homedir(), 'Desktop');
const DOWNLOADS = path.join(os.homedir(), 'Downloads');
const SHOT_DIR = '/tmp/word-app-screens';
fs.mkdirSync(SHOT_DIR, { recursive: true });

const results = [];
const log = (msg) => {
  results.push(msg);
  console.log(msg);
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function clickText(page, selector, text) {
  return page.evaluate(
    (sel, t) => {
      const nodes = [...document.querySelectorAll(sel)];
      const el = nodes.find((n) => (n.textContent || '').trim() === t);
      if (!el) return false;
      el.click();
      return true;
    },
    selector,
    text
  );
}

async function clickTitle(page, title) {
  const handle = await page.$(`[title="${title}"]`);
  if (!handle) return false;
  await handle.click();
  return true;
}

async function waitForEditor(page) {
  await page.waitForSelector('.word-editor-body', { timeout: 20000 });
  await sleep(400);
}

const ARTICLE_HTML = `
<h1>The Age of Intelligence: How AI and Supercomputers Are Rewriting Science</h1>
<p>Artificial intelligence and supercomputing have become twin engines of discovery. One supplies the algorithms that learn from data; the other supplies the raw computational power those algorithms now demand. Together they are changing how we forecast weather, design medicines, simulate climate, and even search for new physics.</p>
<p>This article looks at how those two worlds met, why the largest machines on Earth now exist largely to train and run AI models, and what that means for research, industry, and public life.</p>
<h2>From Calculating Machines to Thinking Machines</h2>
<p>Supercomputers began as instruments for numerical science: nuclear stockpile stewardship, aerodynamics, and climate modeling. For decades their value was measured in floating-point operations per second. The arrival of deep learning flipped that scoreboard. Training a frontier language model is no longer a side experiment on a cluster — it is the workload that fills entire data-center halls.</p>
<p>Graphics processing units, originally built for games, turned out to be unusually good at the matrix math behind neural networks. That accident of hardware history is why today’s top systems look less like a room of CPUs and more like a tightly networked fabric of accelerators, high-bandwidth memory, and liquid cooling.</p>
<h2>Why Supercomputers Matter for AI</h2>
<p>Modern AI is hungry in three directions at once:</p>
<ul>
<li><strong>Compute:</strong> training runs can consume millions of GPU-hours and weeks of wall-clock time.</li>
<li><strong>Memory bandwidth:</strong> moving weights and activations often bottlenecks more than arithmetic.</li>
<li><strong>Data movement:</strong> thousands of chips must stay in lockstep without wasting cycles on communication.</li>
</ul>
<p>A laptop can run a small model. A national laboratory machine can train a model that reads scientific literature, proposes protein folds, or downscales a climate simulation from planetary to neighborhood scale. The difference is not merely “faster” — it is whether certain questions are computationally possible at all.</p>
<h2>What the Biggest Machines Actually Do</h2>
<p>The current generation of supercomputers, including systems in the United States, Europe, Japan, and China, is increasingly judged by mixed workloads: classic simulation plus AI. Researchers use them to:</p>
<ul>
<li>Train foundation models on scientific corpora rather than only internet text.</li>
<li>Replace expensive inner loops of physics codes with learned surrogates.</li>
<li>Search enormous design spaces for materials, drugs, and fusion plasma shapes.</li>
<li>Fuse satellite, sensor, and simulation data into real-time digital twins of Earth systems.</li>
</ul>
<blockquote>“The next breakthroughs will not come from algorithms or hardware alone, but from the places where they are designed together.”</blockquote>
<h2>AI Is Changing Supercomputer Design</h2>
<p>The hardware is adapting in return. Architects now optimize for lower precision arithmetic (FP16, BF16, even FP8), because neural nets tolerate rounding that would ruin a traditional climate code. Interconnects are being rebuilt around all-reduce patterns. Storage systems are designed so that terabytes of training shards can be streamed without starving GPUs.</p>
<p>Energy is the new constraint. A machine that draws tens of megawatts is not just a scientific instrument; it is a power-grid neighbor. Efficiency — performance per watt — has become as important as peak FLOPS. Liquid cooling, waste-heat reuse, and carbon-aware scheduling are no longer optional extras.</p>
<h2>Risks, Access, and the Public Interest</h2>
<p>Concentrating this much capability in a few facilities and companies raises hard questions. Who gets time on the machine? How do we verify that models trained at this scale are safe, reproducible, and scientifically honest? Can universities and smaller nations participate, or does discovery become a private luxury?</p>
<p>There is also a dual-use problem. The same stack that designs a better battery can accelerate weapons research or large-scale surveillance. Open publication, export controls, and model-evaluation standards are all lagging behind the hardware build-out.</p>
<h2>A Practical Horizon</h2>
<p>Over the next few years, three shifts look likely. First, scientific foundation models will sit beside general chatbots as first-class users of supercomputers. Second, hybrid workflows — simulation guiding AI, AI guiding simulation — will become the default scientific method in several fields. Third, nations will treat AI-capable supercomputing the way they once treated particle accelerators: as strategic infrastructure.</p>
<p>The story is not that computers have become intelligent. It is that intelligence, in the narrow but powerful sense of statistical learning, has become a supercomputing problem — and supercomputing has become an intelligence problem. The laboratories that understand both will write the next chapter of science.</p>
<p><em>Written in Word as a feature test of editing, styles, layout, and PDF export.</em></p>
`;

(async () => {
  const browser = await puppeteer.connect({
    browserURL: 'http://127.0.0.1:9229',
    defaultViewport: null,
  });
  const pages = await browser.pages();
  const page = pages.find((p) => p.url().includes('index.html')) || pages[pages.length - 1];
  log(`connected: ${page.url()} title=${await page.title()}`);

  page.on('dialog', async (dialog) => {
    log(`dialog: ${dialog.message().replace(/\n/g, ' | ')}`);
    await dialog.accept();
  });

  const session = await page.createCDPSession();
  try {
    await session.send('Page.setDownloadBehavior', {
      behavior: 'allow',
      downloadPath: DESKTOP,
    });
    log('download path set to Desktop');
  } catch (err) {
    log(`setDownloadBehavior failed: ${err.message}`);
    try {
      await session.send('Browser.setDownloadBehavior', {
        behavior: 'allow',
        downloadPath: DESKTOP,
        eventsEnabled: true,
      });
      log('Browser.setDownloadBehavior ok');
    } catch (e2) {
      log(`Browser.setDownloadBehavior failed: ${e2.message}`);
    }
  }

  await waitForEditor(page);
  await page.screenshot({ path: path.join(SHOT_DIR, '01-launch.png') });
  log('editor visible');

  // New blank document
  await clickTitle(page, 'File Menu');
  await sleep(500);
  await clickText(page, 'button', 'New');
  await sleep(300);
  const blank = await page.evaluate(() => {
    const h = [...document.querySelectorAll('h4')].find((n) => n.textContent.includes('Blank Document'));
    if (!h) return false;
    h.closest('div[style],button,article,section')?.click() || h.parentElement?.click();
    return true;
  });
  log(`new blank click via h4: ${blank}`);
  // The card itself is clickable
  await page.evaluate(() => {
    const h = [...document.querySelectorAll('h4')].find((n) => (n.textContent || '').includes('Blank Document'));
    if (h) {
      let el = h;
      for (let i = 0; i < 5 && el; i++) {
        if (el.onclick || el.getAttribute('onclick') || el.tagName === 'BUTTON') {
          el.click();
          return;
        }
        el = el.parentElement;
      }
      h.parentElement?.click();
    }
  });
  await sleep(800);
  await waitForEditor(page);
  log('blank document ready');

  // Title
  const titled = await page.evaluate(async () => {
    let el = document.querySelector('.doc-title-input');
    if (!el) return false;
    if (el.tagName === 'SPAN') {
      el.click();
      await new Promise(r => setTimeout(r, 80));
    }
    const input = document.querySelector('input.doc-title-input');
    if (input) {
      input.value = 'AI and Supercomputers';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      input.blur();
      return true;
    }
    return false;
  });
  log(`set title: ${titled}`);
  await sleep(300);

  // Walk every ribbon tab
  const tabs = ['Home', 'Insert', 'Draw', 'Design', 'Layout', 'References', 'Mailings', 'Review', 'View', 'Help'];
  for (const tab of tabs) {
    const ok = await clickText(page, '.ribbon-tab-btn', tab);
    await sleep(250);
    await page.screenshot({ path: path.join(SHOT_DIR, `tab-${tab.toLowerCase()}.png`) });
    log(`tab ${tab}: ${ok}`);
  }

  // Design theme
  await clickText(page, '.ribbon-tab-btn', 'Design');
  await sleep(200);
  const theme = await clickTitle(page, 'Serif Editorial Style (Georgia)');
  log(`theme facet: ${theme}`);
  await sleep(200);

  // Layout margins
  await clickText(page, '.ribbon-tab-btn', 'Layout');
  await sleep(200);
  await clickTitle(page, 'Margins');
  await sleep(250);
  await page.evaluate(() => {
    const item = [...document.querySelectorAll('.office-dropdown-item')].find((n) =>
      (n.textContent || '').includes('Narrow')
    );
    item?.click();
  });
  log('layout: narrow margins');
  await sleep(200);

  // Insert header + footer + table later
  await clickText(page, '.ribbon-tab-btn', 'Insert');
  await sleep(200);
  await clickTitle(page, 'Header Options');
  await sleep(250);
  await page.evaluate(() => {
    const item = [...document.querySelectorAll('.office-dropdown-item')].find((n) =>
      (n.textContent || '').includes('Centered Header')
    );
    item?.click();
  });
  log('insert: centered header');
  await sleep(200);

  await clickTitle(page, 'Footer Options');
  await sleep(250);
  await page.evaluate(() => {
    const item = [...document.querySelectorAll('.office-dropdown-item')].find((n) =>
      (n.textContent || '').includes('Standard')
    );
    item?.click();
  });
  log('insert: footer');
  await sleep(200);

  await clickTitle(page, 'Horizontal Divider Line');
  log('insert: horizontal rule');
  await sleep(200);

  // Draw tab: select pen then back to select
  await clickText(page, '.ribbon-tab-btn', 'Draw');
  await sleep(200);
  await clickTitle(page, 'Draw with Pen');
  await sleep(150);
  await clickTitle(page, 'Blue Pen (0.5 mm)');
  await sleep(150);
  await clickTitle(page, 'Select');
  log('draw: pen then select');

  // View: nav pane, print layout, web, back to print
  await clickText(page, '.ribbon-tab-btn', 'View');
  await sleep(200);
  await page.evaluate(() => {
    const label = [...document.querySelectorAll('label')].find((n) =>
      (n.textContent || '').includes('Navigation Pane')
    );
    const input = label?.querySelector('input');
    if (input && !input.checked) input.click();
  });
  await clickTitle(page, 'Print Layout');
  log('view: nav pane + print layout');
  await sleep(200);

  // Review / find
  await clickText(page, '.ribbon-tab-btn', 'Review');
  await sleep(200);
  const editorBtn = await clickTitle(page, 'Editor');
  log(`review editor/find: ${editorBtn}`);
  await sleep(400);
  await page.keyboard.press('Escape');
  await sleep(200);

  // Home formatting + article body
  await clickText(page, '.ribbon-tab-btn', 'Home');
  await sleep(200);

  await page.evaluate((html) => {
    const editor = document.querySelector('.word-editor-body');
    if (!editor) return;
    editor.focus();
    editor.innerHTML = html;
    editor.dispatchEvent(new InputEvent('input', { bubbles: true }));
    editor.dispatchEvent(new Event('blur', { bubbles: true }));
  }, ARTICLE_HTML);
  await sleep(800);
  log('article html inserted');

  // Apply a few Home tools on a selection
  await page.evaluate(() => {
    const editor = document.querySelector('.word-editor-body');
    const p = editor?.querySelector('p');
    if (!p) return;
    const range = document.createRange();
    range.selectNodeContents(p);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  });
  await clickTitle(page, 'Bold (Ctrl+B)');
  await sleep(100);
  await clickTitle(page, 'Italic (Ctrl+I)');
  await sleep(100);
  await clickTitle(page, 'Justify (Ctrl+J)');
  await sleep(100);
  await clickTitle(page, 'Bold (Ctrl+B)'); // toggle off extra bold if doubled
  log('home: bold/italic/justify on intro');

  await clickTitle(page, 'Quote Style');
  await sleep(150);
  await clickTitle(page, 'Normal Style');
  log('home: styles quote/normal');

  // Insert a 3x3 table at end
  await page.evaluate(() => {
    const editors = document.querySelectorAll('.word-editor-body');
    const lastEd = editors[editors.length - 1];
    if (lastEd) {
      lastEd.focus();
      const range = document.createRange();
      range.selectNodeContents(lastEd);
      range.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
  });
  await sleep(100);
  await clickText(page, '.ribbon-tab-btn', 'Insert');
  await sleep(200);
  await clickTitle(page, 'Insert Table');
  await sleep(300);
  const tableOk = await page.evaluate(() => {
    const cells = [...document.querySelectorAll('div')].filter(
      (d) => d.style && d.style.width === '18px' && d.style.height === '18px'
    );
    if (cells.length < 23) return cells.length;
    cells[22].click(); // 3rd row (r=2), 3rd col (c=2) => index 2*10+2 = 22
    return cells.length;
  });
  log(`insert table cells=${tableOk}`);
  await sleep(400);

  await page.evaluate(() => {
    const table = document.querySelector('.word-editor-body table, .office-word-page table');
    if (!table) return;
    const cells = [...table.querySelectorAll('td,th')];
    const values = [
      'System class',
      'Typical use',
      'AI role',
      'Leadership HPC',
      'Climate, physics, fusion',
      'Surrogates & foundation models',
      'AI supercluster',
      'Train frontier models',
      'Primary workload',
    ];
    cells.slice(0, values.length).forEach((c, i) => {
      c.textContent = values[i];
    });
    const tableEditor = table.closest('.word-editor-body');
    tableEditor?.dispatchEvent(new InputEvent('input', { bubbles: true }));
  });
  log('table filled');

  // Save
  await clickTitle(page, 'Save (Ctrl+S)');
  await sleep(400);
  log('saved');

  await page.screenshot({ path: path.join(SHOT_DIR, '02-article.png'), fullPage: true });

  const stats = await page.evaluate(() => {
    const editors = [...document.querySelectorAll('.word-editor-body')];
    const text = editors.map((e) => e.innerText || '').join('\n');
    return {
      words: text.trim().split(/\s+/).filter(Boolean).length,
      pages: document.querySelectorAll('.office-word-page').length,
      tables: document.querySelectorAll('table').length,
      headings: document.querySelectorAll('.word-editor-body h1, .word-editor-body h2, .word-editor-body h3').length,
      title: document.querySelector('.doc-title-input')?.value || document.querySelector('.doc-title-input')?.textContent,
    };
  });
  log(`stats: ${JSON.stringify(stats)}`);

  // Export PDF via File backstage
  await clickTitle(page, 'File Menu');
  await sleep(500);
  await clickText(page, 'button', 'Export');
  await sleep(400);
  await page.screenshot({ path: path.join(SHOT_DIR, '03-export.png') });
  const exportClicked = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    const el = btns.find((b) => (b.textContent || '').trim() === 'Export PDF');
    if (!el) return false;
    el.click();
    return true;
  });
  log(`clicked Export PDF: ${exportClicked}`);

  const exportStartTime = Date.now();
  const destPdf = path.join(DESKTOP, 'AI and Supercomputers.pdf');
  if (fs.existsSync(destPdf)) fs.unlinkSync(destPdf);
  const untitledPdf = path.join(DESKTOP, 'Untitled Document.pdf');
  if (fs.existsSync(untitledPdf)) fs.unlinkSync(untitledPdf);

  const deadline = Date.now() + 45000;
  let found = null;
  while (Date.now() < deadline) {
    await sleep(1000);
    const candidates = [];
    for (const dir of [DESKTOP, DOWNLOADS]) {
      for (const f of fs.readdirSync(dir)) {
        if (!f.toLowerCase().endsWith('.pdf')) continue;
        if (f.endsWith('.crdownload') || f.endsWith('.download')) continue;
        const full = path.join(dir, f);
        try {
          const st = fs.statSync(full);
          if (st.mtimeMs >= exportStartTime - 500) candidates.push(full);
        } catch (e) {}
      }
    }
    if (candidates.length) {
      found = candidates.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
      break;
    }
  }

  if (!found) {
    log('PDF not found yet, listing recent pdfs');
    for (const dir of [DESKTOP, DOWNLOADS]) {
      const recent = fs
        .readdirSync(dir)
        .filter((f) => f.toLowerCase().endsWith('.pdf'))
        .map((f) => ({ f, m: fs.statSync(path.join(dir, f)).mtimeMs }))
        .sort((a, b) => b.m - a.m)
        .slice(0, 5);
      log(`${dir}: ${JSON.stringify(recent)}`);
    }
  } else {
    const dest = path.join(DESKTOP, 'AI and Supercomputers.pdf');
    if (path.resolve(found) !== path.resolve(dest)) {
      fs.copyFileSync(found, dest);
      log(`copied ${found} -> ${dest}`);
    } else {
      log(`pdf already on desktop: ${dest}`);
    }
    const st = fs.statSync(dest);
    log(`final pdf bytes=${st.size}`);
  }

  await page.screenshot({ path: path.join(SHOT_DIR, '04-after-export.png') });
  log('DONE');
  await browser.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
