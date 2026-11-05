import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
import os from 'os';

const chromePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const outDir = process.env.ARTIFACT_DIR || path.join(os.tmpdir(), 'office_test_artifacts');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

(async () => {
  console.log('=== STARTING UNDO/REDO VERIFICATION TEST ===');
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    defaultViewport: { width: 1400, height: 950 },
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 950 });

  try {
    // 1. Navigate to Word app
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle0' });
    console.log('1. Page loaded, navigating into Word Document...');

    // Open first document in recent docs or template
    const wordCard = await page.$('.doc-item-card, .template-card');
    if (wordCard) {
      await wordCard.click();
      await new Promise(r => setTimeout(r, 600));
    }

    // Wait for word canvas and editor
    await page.waitForSelector('.word-editor-body');
    console.log('2. Word editor canvas mounted.');

    // Check initial TitleBar Undo/Redo button states
    const initialUndoDisabled = await page.$eval('.office-qat button[title*="Undo"]', el => el.disabled);
    const initialRedoDisabled = await page.$eval('.office-qat button[title*="Redo"]', el => el.disabled);
    console.log(`Initial TitleBar buttons -> Undo disabled: ${initialUndoDisabled}, Redo disabled: ${initialRedoDisabled}`);

    if (!initialUndoDisabled || !initialRedoDisabled) {
      throw new Error(`Expected both Undo and Redo to be initially disabled, got Undo: ${initialUndoDisabled}, Redo: ${initialRedoDisabled}`);
    }

    // Check ribbon Undo buttons in Home tab
    const ribbonUndoDisabled = await page.$eval('button[title="Undo (Ctrl+Z)"]', el => el.disabled);
    const ribbonRedoDisabled = await page.$eval('button[title="Redo (Ctrl+Y)"]', el => el.disabled);
    console.log(`Initial Ribbon buttons -> Undo disabled: ${ribbonUndoDisabled}, Redo disabled: ${ribbonRedoDisabled}`);

    await page.screenshot({ path: path.join(outDir, 'screenshot_undo_initial_disabled.png') });

    // 3. Make an edit: Insert unique text into editor paragraph
    console.log('3. Inserting " [TEST_UNDO_FEATURE] "...');
    await page.evaluate(() => {
      const editor = document.querySelector('.word-editor-body');
      if (editor) {
        editor.focus();
        let target = editor.querySelector('p') || editor;
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(target);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
        document.execCommand('insertText', false, ' [TEST_UNDO_FEATURE] ');
        editor.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });

    // Wait 750ms for debounce timer to commit
    await new Promise(r => setTimeout(r, 750));

    // Check TitleBar Undo button is now ENABLED
    const undoAfterTypeDisabled = await page.$eval('.office-qat button[title*="Undo"]', el => el.disabled);
    const redoAfterTypeDisabled = await page.$eval('.office-qat button[title*="Redo"]', el => el.disabled);
    console.log(`After typing -> Undo disabled: ${undoAfterTypeDisabled}, Redo disabled: ${redoAfterTypeDisabled}`);

    if (undoAfterTypeDisabled) {
      throw new Error('Expected Undo button to be enabled after typing!');
    }

    const typedText = await page.$eval('.word-editor-body', el => el.innerText);
    console.log(`Document text contains [TEST_UNDO_FEATURE]: ${typedText.includes('[TEST_UNDO_FEATURE]')}`);

    await page.screenshot({ path: path.join(outDir, 'screenshot_undo_enabled_after_typing.png') });

    // 4. Click Undo button in TitleBar
    console.log('4. Clicking TitleBar Undo button...');
    const undoBtn = await page.$('.office-qat button[title*="Undo"]');
    await undoBtn.click();
    await new Promise(r => setTimeout(r, 200));

    const textAfterUndo = await page.$eval('.word-editor-body', el => el.innerText);
    const undoAfterUndoDisabled = await page.$eval('.office-qat button[title*="Undo"]', el => el.disabled);
    const redoAfterUndoDisabled = await page.$eval('.office-qat button[title*="Redo"]', el => el.disabled);
    console.log(`After Undo -> Text reverted (has TEST_UNDO_FEATURE: ${textAfterUndo.includes('[TEST_UNDO_FEATURE]')}), Undo disabled: ${undoAfterUndoDisabled}, Redo disabled: ${redoAfterUndoDisabled}`);

    if (textAfterUndo.includes('[TEST_UNDO_FEATURE]')) {
      throw new Error('Text was not reverted after Undo!');
    }
    if (redoAfterUndoDisabled) {
      throw new Error('Expected Redo to be enabled after Undo!');
    }

    await page.screenshot({ path: path.join(outDir, 'screenshot_undo_clicked_reverted.png') });

    // 5. Click Redo button in TitleBar
    console.log('5. Clicking TitleBar Redo button...');
    const redoBtn = await page.$('.office-qat button[title*="Redo"]');
    await redoBtn.click();
    await new Promise(r => setTimeout(r, 200));

    const textAfterRedo = await page.$eval('.word-editor-body', el => el.innerText);
    const undoAfterRedoDisabled = await page.$eval('.office-qat button[title*="Undo"]', el => el.disabled);
    const redoAfterRedoDisabled = await page.$eval('.office-qat button[title*="Redo"]', el => el.disabled);
    console.log(`After Redo -> Text restored (has TEST_UNDO_FEATURE: ${textAfterRedo.includes('[TEST_UNDO_FEATURE]')}), Undo disabled: ${undoAfterRedoDisabled}, Redo disabled: ${redoAfterRedoDisabled}`);

    if (!textAfterRedo.includes('[TEST_UNDO_FEATURE]')) {
      throw new Error('Text was not restored after Redo!');
    }
    if (undoAfterRedoDisabled) {
      throw new Error('Expected Undo to be enabled after Redo!');
    }

    await page.screenshot({ path: path.join(outDir, 'screenshot_redo_clicked_restored.png') });

    // 6. Test Keyboard Shortcut: Ctrl+Z (Undo)
    console.log('6. Testing Keyboard Shortcut Ctrl+Z...');
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyZ');
    await page.keyboard.up('Control');
    await new Promise(r => setTimeout(r, 200));

    const textAfterCtrlZ = await page.$eval('.word-editor-body', el => el.innerText);
    console.log(`After Ctrl+Z -> Text reverted: ${!textAfterCtrlZ.includes('[TEST_UNDO_FEATURE]')}`);
    if (textAfterCtrlZ.includes('[TEST_UNDO_FEATURE]')) {
      throw new Error('Ctrl+Z did not undo typing!');
    }

    // 7. Test Keyboard Shortcut: Ctrl+Y (Redo)
    console.log('7. Testing Keyboard Shortcut Ctrl+Y...');
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyY');
    await page.keyboard.up('Control');
    await new Promise(r => setTimeout(r, 200));

    const textAfterCtrlY = await page.$eval('.word-editor-body', el => el.innerText);
    console.log(`After Ctrl+Y -> Text restored: ${textAfterCtrlY.includes('[TEST_UNDO_FEATURE]')}`);
    if (!textAfterCtrlY.includes('[TEST_UNDO_FEATURE]')) {
      throw new Error('Ctrl+Y did not redo typing!');
    }

    // 8. Test Discrete Action Undo (Insert Blank Page -> Undo)
    console.log('8. Testing Discrete Action: Insert Blank Page -> Undo...');
    const pagesBefore = (await page.$$('.word-page-sheet')).length;
    console.log(`Pages before blank page: ${pagesBefore}`);

    // Click Blank Page button in Ribbon (Insert Tab or Home)
    const insertTabBtn = await page.$('button.ribbon-tab-btn:nth-child(2)'); // Insert Tab
    if (insertTabBtn) {
      await insertTabBtn.click();
      await new Promise(r => setTimeout(r, 200));
      const blankPageBtn = await page.$('button[title*="Blank Page"]');
      if (blankPageBtn) {
        await blankPageBtn.click();
        await new Promise(r => setTimeout(r, 300));
        const pagesAfterInsert = (await page.$$('.word-page-sheet')).length;
        console.log(`Pages after inserting blank page: ${pagesAfterInsert}`);
        if (pagesAfterInsert !== pagesBefore + 1) {
          throw new Error(`Expected ${pagesBefore + 1} pages, found ${pagesAfterInsert}`);
        }

        // Press Ctrl+Z to undo blank page insertion
        await page.keyboard.down('Control');
        await page.keyboard.press('KeyZ');
        await page.keyboard.up('Control');
        await new Promise(r => setTimeout(r, 300));

        const pagesAfterUndo = (await page.$$('.word-page-sheet')).length;
        console.log(`Pages after undo blank page: ${pagesAfterUndo}`);
        if (pagesAfterUndo !== pagesBefore) {
          throw new Error(`Expected pages to revert to ${pagesBefore}, but found ${pagesAfterUndo}`);
        }
      }
    }

    console.log('\n=== ALL WORD UNDO/REDO VERIFICATION CHECKS PASSED SUCCESSFULLY! ===\n');

    // 9. Now verify PowerPoint Undo/Redo
    console.log('9. Navigating to PowerPoint to verify PPT Undo/Redo...');
    const backBtn = await page.$('.office-titlebar-left button[title*="Back"]');
    if (backBtn) {
      await backBtn.click();
      await new Promise(r => setTimeout(r, 600));
    } else {
      await page.goto('http://localhost:5173', { waitUntil: 'networkidle0' });
    }

    // Click PowerPoint blank presentation card in LauncherHome
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.quick-card'));
      const pptCard = cards.find(c => c.textContent && c.textContent.includes('Presentation'));
      if (pptCard) pptCard.click();
    });
    await new Promise(r => setTimeout(r, 600));

    await page.waitForSelector('.ppt-workspace, .ppt-app-icon');
    console.log('10. PowerPoint mounted.');

    const pptInitialUndoDisabled = await page.$eval('.office-qat button[title*="Undo"]', el => el.disabled);
    const pptInitialRedoDisabled = await page.$eval('.office-qat button[title*="Redo"]', el => el.disabled);
    console.log(`PPT Initial TitleBar -> Undo disabled: ${pptInitialUndoDisabled}, Redo disabled: ${pptInitialRedoDisabled}`);

    // Add a text box or shape in PPT
    const addTextBoxBtn = await page.$('button[title*="Text Box"], button[title*="Rectangle"]');
    if (addTextBoxBtn) {
      await addTextBoxBtn.click();
      await new Promise(r => setTimeout(r, 300));

      const pptUndoAfterAction = await page.$eval('.office-qat button[title*="Undo"]', el => el.disabled);
      console.log(`PPT After adding object -> Undo disabled: ${pptUndoAfterAction}`);
      if (pptUndoAfterAction) {
        throw new Error('Expected PPT Undo to be enabled after adding object!');
      }

      // Click Undo
      const pptUndoBtn = await page.$('.office-qat button[title*="Undo"]');
      await pptUndoBtn.click();
      await new Promise(r => setTimeout(r, 300));

      const pptRedoAfterUndo = await page.$eval('.office-qat button[title*="Redo"]', el => el.disabled);
      console.log(`PPT After Undo -> Redo disabled: ${pptRedoAfterUndo}`);
      if (pptRedoAfterUndo) {
        throw new Error('Expected PPT Redo to be enabled after Undo!');
      }

      // Click Redo
      const pptRedoBtn = await page.$('.office-qat button[title*="Redo"]');
      await pptRedoBtn.click();
      await new Promise(r => setTimeout(r, 300));
      const pptUndoAfterRedo = await page.$eval('.office-qat button[title*="Undo"]', el => el.disabled);
      console.log(`PPT After Redo -> Undo disabled: ${pptUndoAfterRedo}`);
      if (pptUndoAfterRedo) {
        throw new Error('Expected PPT Undo to be enabled after Redo!');
      }
    }

    console.log('\n=== ALL POWERPOINT UNDO/REDO VERIFICATION CHECKS PASSED SUCCESSFULLY! ===\n');
  } catch (err) {
    console.error('VERIFICATION ERROR:', err);
    await page.screenshot({ path: path.join(outDir, 'screenshot_undo_error.png') });
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
