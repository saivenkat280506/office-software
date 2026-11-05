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
    defaultViewport: { width: 1440, height: 960 }
  });

  const page = await browser.newPage();
  console.log('Navigating to http://localhost:5173/ ...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });

  // 1. Verify multi-page structure on initial sample document
  console.log('Checking initial multi-page document structure...');
  const pageSheetsCount = await page.evaluate(() => {
    return document.querySelectorAll('.office-word-page').length;
  });
  console.log(`Detected ${pageSheetsCount} page sheet(s) rendered.`);

  // Check page dimensions and printable height
  const page1Dimensions = await page.evaluate(() => {
    const p1 = document.querySelectorAll('.office-word-page')[0];
    if (!p1) return null;
    const rect = p1.getBoundingClientRect();
    const style = window.getComputedStyle(p1);
    const editor = p1.querySelector('.word-editor-body');
    const editorH = editor ? editor.getBoundingClientRect().height : null;
    return {
      width: rect.width,
      height: rect.height,
      paddingTop: style.paddingTop,
      paddingBottom: style.paddingBottom,
      editorHeight: editorH
    };
  });
  console.log('Page 1 sheet metrics (Letter portrait):', page1Dimensions);

  // Check running headers and footers page numbers
  const pageNumbersInfo = await page.evaluate(() => {
    const sheets = document.querySelectorAll('.office-word-page');
    const results = [];
    sheets.forEach((sheet, idx) => {
      const headerText = sheet.querySelector('.page-header-zone')?.textContent?.trim() || '';
      const footerText = sheet.querySelector('.page-footer-zone')?.textContent?.trim() || '';
      results.push({ pageIndex: idx + 1, headerText, footerText });
    });
    const statusText = document.querySelector('.statusbar-item[title="Page Number"]')?.textContent?.trim() || '';
    return { results, statusText };
  });
  console.log('Page numbering verification:', JSON.stringify(pageNumbersInfo, null, 2));

  await page.screenshot({ path: path.join(outDir, 'screenshot_multipage_overview.png') });
  console.log('Saved screenshot_multipage_overview.png');

  // 2. Click Insert tab -> Blank Page
  console.log('Switching to Insert tab...');
  await page.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('.ribbon-tab-btn'));
    const insTab = tabs.find(t => t.textContent.includes('Insert'));
    if (insTab) insTab.click();
  });
  await new Promise(r => setTimeout(r, 400));

  console.log('Clicking "Blank Page" button to add next page...');
  await page.evaluate(() => {
    const blankBtn = document.querySelector('button[title*="Blank Page"]');
    if (blankBtn) blankBtn.click();
  });
  await new Promise(r => setTimeout(r, 500));

  const afterAddBlank = await page.evaluate(() => {
    const sheets = document.querySelectorAll('.office-word-page');
    const statusText = document.querySelector('.statusbar-item[title="Page Number"]')?.textContent?.trim() || '';
    const lastSheet = sheets[sheets.length - 1];
    const footerText = lastSheet?.querySelector('.page-footer-zone')?.textContent?.trim() || '';
    return {
      sheetCount: sheets.length,
      statusText,
      lastSheetFooter: footerText
    };
  });
  console.log('After clicking Blank Page:', afterAddBlank);

  await page.screenshot({ path: path.join(outDir, 'screenshot_blank_page_added.png') });
  console.log('Saved screenshot_blank_page_added.png');

  // 3. Test typing in the newly added page and pressing Ctrl+Enter
  console.log('Typing in newly added page and testing Ctrl+Enter shortcut...');
  await page.evaluate(() => {
    const editors = document.querySelectorAll('.word-editor-body');
    const lastEd = editors[editors.length - 1];
    if (lastEd) {
      lastEd.focus();
      document.execCommand('insertHTML', false, '<h2>Appendix A: Implementation Guidelines</h2><p>This section was added dynamically on the newly created page.</p>');
    }
  });
  await new Promise(r => setTimeout(r, 300));

  // Press Ctrl+Enter
  await page.keyboard.down('Control');
  await page.keyboard.press('Enter');
  await page.keyboard.up('Control');
  await new Promise(r => setTimeout(r, 500));

  const afterCtrlEnter = await page.evaluate(() => {
    const sheets = document.querySelectorAll('.office-word-page');
    const statusText = document.querySelector('.statusbar-item[title="Page Number"]')?.textContent?.trim() || '';
    return {
      sheetCount: sheets.length,
      statusText
    };
  });
  console.log('After pressing Ctrl+Enter:', afterCtrlEnter);

  await page.screenshot({ path: path.join(outDir, 'screenshot_page_length_and_separator.png') });
  console.log('Saved screenshot_page_length_and_separator.png');

  await browser.close();
  console.log('=== MULTI-PAGE AUTOMATED BROWSER SUITE COMPLETE ===');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
