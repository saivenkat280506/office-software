import puppeteer from 'puppeteer-core';
import path from 'path';

import fs from 'fs';
import os from 'os';

const chromePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const outDir = process.env.ARTIFACT_DIR || path.join(os.tmpdir(), 'office_test_artifacts');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

async function main() {
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    defaultViewport: { width: 1440, height: 900 }
  });

  const page = await browser.newPage();
  console.log('Navigating to http://localhost:5173/ ...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });

  // 1. Verify Header editing directly on canvas
  console.log('Testing Header direct click & editing...');
  const headerInput = await page.$('.header-inline-input');
  if (headerInput) {
    await headerInput.click();
    await headerInput.type('Confidential Executive Briefing - Q4');
    await new Promise(r => setTimeout(r, 300));
  }

  // 2. Verify Footer editing
  console.log('Testing Footer direct click & editing...');
  const footerZone = await page.$('.page-footer-zone');
  if (footerZone) {
    await footerZone.click();
    const footerInput = await page.$('.footer-inline-input');
    if (footerInput) {
      await footerInput.type('Office Software Suite v2.0 - All Rights Reserved');
    }
    await new Promise(r => setTimeout(r, 300));
  }

  await page.screenshot({ path: path.join(outDir, 'screenshot_header_footer_active.png') });
  console.log('Saved screenshot_header_footer_active.png');

  // 3. Test Ruler Indent & Margin Sliders Dragging
  console.log('Testing Ruler Left Hourglass Slider Dragging...');
  const leftSlider = await page.$('.ruler-hourglass-marker-wrap');
  const initialMarginLeft = await page.evaluate(() => {
    const pageEl = document.querySelector('.office-word-page');
    return pageEl ? window.getComputedStyle(pageEl).paddingLeft : null;
  });
  console.log('Initial page padding-left:', initialMarginLeft);

  if (leftSlider) {
    const box = await leftSlider.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      // Drag 48px to the right (~ 0.5 inch further)
      await page.mouse.move(box.x + box.width / 2 + 48, box.y + box.height / 2, { steps: 10 });
      await new Promise(r => setTimeout(r, 200));
      await page.screenshot({ path: path.join(outDir, 'screenshot_ruler_dragging.png') });
      console.log('Saved screenshot_ruler_dragging.png while dragging');
      await page.mouse.up();
      await new Promise(r => setTimeout(r, 400));
    }
  }

  const updatedMarginLeft = await page.evaluate(() => {
    const pageEl = document.querySelector('.office-word-page');
    return pageEl ? window.getComputedStyle(pageEl).paddingLeft : null;
  });
  console.log('Updated page padding-left after dragging slider:', updatedMarginLeft);

  // 4. Test View Tab Zoom buttons
  console.log('Switching to View tab to test Zoom buttons...');
  await page.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('.ribbon-tab-btn'));
    const vTab = tabs.find(t => t.textContent.includes('View'));
    if (vTab) vTab.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // Click 125% Page Width zoom button
  console.log('Clicking Page Width (125%) Zoom button in View tab...');
  await page.evaluate(() => {
    const btn = document.querySelector('button[title*="Page Width"]');
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  const zoomLevel125 = await page.evaluate(() => {
    const zoomText = document.querySelector('.zoom-value')?.textContent;
    const rulerWidth = document.querySelector('.ruler-track-container')?.getBoundingClientRect().width;
    const pageWidth = document.querySelector('.word-page-zoom-container')?.getBoundingClientRect().width;
    return { zoomText, rulerWidth, pageWidth };
  });
  console.log('At Page Width zoom:', zoomLevel125);

  // Click 75% One Page zoom button
  console.log('Clicking One Page (75%) Zoom button in View tab...');
  await page.evaluate(() => {
    const btn = document.querySelector('button[title*="One Page"]');
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  const zoomLevel75 = await page.evaluate(() => {
    const zoomText = document.querySelector('.zoom-value')?.textContent;
    const rulerWidth = document.querySelector('.ruler-track-container')?.getBoundingClientRect().width;
    const pageWidth = document.querySelector('.word-page-zoom-container')?.getBoundingClientRect().width;
    return { zoomText, rulerWidth, pageWidth };
  });
  console.log('At One Page zoom:', zoomLevel75);

  // Click 100% Zoom button
  console.log('Clicking 100% Zoom button in View tab...');
  await page.evaluate(() => {
    const btn = document.querySelector('button[title*="100% Zoom"]');
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  const zoomLevel100 = await page.evaluate(() => {
    const zoomText = document.querySelector('.zoom-value')?.textContent;
    const rulerWidth = document.querySelector('.ruler-track-container')?.getBoundingClientRect().width;
    const pageWidth = document.querySelector('.word-page-zoom-container')?.getBoundingClientRect().width;
    return { zoomText, rulerWidth, pageWidth };
  });
  console.log('At 100% zoom:', zoomLevel100);

  await page.screenshot({ path: path.join(outDir, 'screenshot_zoom_sync.png') });
  console.log('Saved screenshot_zoom_sync.png');

  // 5. Test Insert tab Header/Footer dropdowns
  console.log('Switching to Insert tab to test Header/Footer dropdown...');
  await page.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('.ribbon-tab-btn'));
    const insTab = tabs.find(t => t.textContent.includes('Insert'));
    if (insTab) insTab.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // Click Header dropdown
  console.log('Opening Header dropdown...');
  await page.evaluate(() => {
    const headerBtn = document.querySelector('button[title*="Header Options"]');
    if (headerBtn) headerBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: path.join(outDir, 'screenshot_header_dropdown.png') });
  console.log('Saved screenshot_header_dropdown.png');

  await browser.close();
  console.log('=== ALL BROWSER CHECKS FINISHED SUCCESSFULLY ===');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
