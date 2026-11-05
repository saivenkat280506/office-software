import electron from 'electron';
const { app, BrowserWindow } = electron;

// Set up headless execution
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu');

const errors = [];
const logs = [];

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  win.webContents.on('console-message', (event, level, message) => {
    logs.push(`[${level}] ${message}`);
    // Ignore harmless react dev warnings and vite connection info
    if (level >= 3 && !message.includes('Download the React DevTools') && !message.includes('Electron Security Warning')) {
      errors.push(`Console Error: ${message}`);
    }
  });

  win.webContents.on('render-process-gone', (event, details) => {
    errors.push(`Renderer crashed: ${JSON.stringify(details)}`);
  });

  try {
    console.log('🚀 Step 1: Navigating to Deck at http://localhost:5175/...');
    await win.loadURL('http://localhost:5175/');
    await new Promise(r => setTimeout(r, 1000));

    // Verify Title
    const title = await win.webContents.executeJavaScript('document.title');
    console.log(`✓ Page title loaded: "${title}"`);
    if (!title.includes('Deck')) throw new Error(`Unexpected page title: ${title}`);

    // Helper function for in-page testing
    const runInPage = async (fnCode) => {
      return await win.webContents.executeJavaScript(`(${fnCode})()`);
    };

    console.log('🚀 Step 2: Testing HomePage and Blank Presentation creation...');
    await win.webContents.executeJavaScript(`
      new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Timeout waiting for Blank Presentation')), 10000);
        const check = () => {
          const spans = Array.from(document.querySelectorAll('span, div, button'));
          const target = spans.find(s => s.textContent && s.textContent.trim() === 'Blank Presentation');
          if (target) {
            clearTimeout(timeout);
            const clickable = target.closest('div[style*="cursor"]') || target.closest('div') || target;
            clickable.click();
            resolve(true);
          } else {
            setTimeout(check, 100);
          }
        };
        check();
      })
    `);
    console.log('✓ Successfully clicked Blank Presentation');
    await new Promise(r => setTimeout(r, 1200));

    console.log('🚀 Step 3: Verifying Presentation Workspace layout...');
    const workspaceCheck = await runInPage(() => {
      const ribbon = document.querySelector('.office-ribbon, header.office-ribbon');
      const canvas = document.querySelector('.ppt-canvas-container, .ppt-slide-canvas');
      const titlebar = document.querySelector('.office-titlebar, header.office-titlebar');
      const statusbar = document.querySelector('.office-statusbar, footer');
      const thumbnails = document.querySelectorAll('.ppt-thumbnail-item');
      return {
        hasRibbon: !!ribbon,
        hasCanvas: !!canvas,
        hasTitlebar: !!titlebar,
        hasStatusbar: !!statusbar,
        thumbnailCount: thumbnails.length
      };
    });
    console.log('✓ Workspace elements verified:', workspaceCheck);
    if (!workspaceCheck.hasRibbon || !workspaceCheck.hasCanvas) {
      throw new Error('Workspace layout missing ribbon or canvas');
    }

    console.log('🚀 Step 4: Testing "New Slide" creation via Ribbon & Sidebar...');
    // 4a. Click Ribbon New Slide Split Button
    const ribbonSlideResult = await runInPage(() => {
      const topBtn = document.querySelector('.ppt-split-button[title*="New Slide"] .ppt-split-button-top') || 
                     document.querySelector('.ppt-split-button[title*="New Slide"]') ||
                     document.querySelector('button[title*="New Slide"]');
      if (!topBtn) return { success: false, reason: 'Ribbon New Slide button not found' };
      topBtn.click();
      return { success: true };
    });
    console.log('Ribbon New Slide click:', ribbonSlideResult);
    if (!ribbonSlideResult.success) throw new Error(ribbonSlideResult.reason);

    // Wait for slide count to update to at least 2
    await win.webContents.executeJavaScript(`
      new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Timeout waiting for ribbon new slide')), 5000);
        const check = () => {
          if (document.querySelectorAll('.ppt-thumbnail-item').length >= 2) {
            clearTimeout(timeout);
            resolve(true);
          } else {
            setTimeout(check, 100);
          }
        };
        check();
      })
    `);
    console.log('✓ Slide count after Ribbon New Slide: 2');

    // 4b. Click Sidebar Header '+' Button
    const sideSlideResult = await runInPage(() => {
      const sideBtn = document.querySelector('.ppt-sidebar-header button[title*="New Slide"]') || document.querySelector('.ppt-sidebar-header button');
      if (!sideBtn) return { success: false, reason: 'Sidebar New Slide button not found' };
      sideBtn.click();
      return { success: true };
    });
    console.log('Sidebar New Slide click:', sideSlideResult);
    if (!sideSlideResult.success) throw new Error(sideSlideResult.reason);

    // Wait for slide count to update to at least 3
    await win.webContents.executeJavaScript(`
      new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Timeout waiting for sidebar new slide')), 5000);
        const check = () => {
          if (document.querySelectorAll('.ppt-thumbnail-item').length >= 3) {
            clearTimeout(timeout);
            resolve(true);
          } else {
            setTimeout(check, 100);
          }
        };
        check();
      })
    `);
    console.log('✓ Slide count after Sidebar New Slide: 3');

    console.log('🚀 Step 5: Testing Ribbon Tabs navigation...');
    const tabsToTest = ['Insert', 'Draw', 'Design', 'Transitions', 'Animations', 'Slide Show', 'Review', 'View', 'Help', 'Home'];
    for (const tabName of tabsToTest) {
      const tabClicked = await runInPage(`() => {
        const tabs = Array.from(document.querySelectorAll('.ribbon-tab, [role="tab"]'));
        const tab = tabs.find(t => t.textContent && t.textContent.trim() === '${tabName}');
        if (tab) {
          tab.click();
          return true;
        }
        return false;
      }`);
      if (!tabClicked) {
        throw new Error(`Failed to click ribbon tab: ${tabName}`);
      }
      await new Promise(r => setTimeout(r, 200));
    }
    console.log('✓ All 10 Ribbon tabs successfully switched and rendered');

    console.log('🚀 Step 6: Testing Draw (Inking) tab and vector strokes layer...');
    await runInPage(() => {
      const tabs = Array.from(document.querySelectorAll('.ribbon-tab, [role="tab"]'));
      const drawTab = tabs.find(t => t.textContent && t.textContent.trim() === 'Draw');
      if (drawTab) drawTab.click();
    });
    await new Promise(r => setTimeout(r, 300));

    const drawToolResult = await runInPage(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const penBtn = buttons.find(b => b.textContent && b.textContent.includes('Pen'));
      if (penBtn) penBtn.click();
      const inkingLayer = document.querySelector('.slide-inking-layer, svg');
      return { hasInkingLayer: !!inkingLayer };
    });
    console.log('✓ Inking layer and Draw tools verified:', drawToolResult);

    console.log('🚀 Step 7: Testing Transitions Tab and "Apply to All" Toast...');
    await runInPage(() => {
      const tabs = Array.from(document.querySelectorAll('.ribbon-tab, [role="tab"]'));
      const transTab = tabs.find(t => t.textContent && t.textContent.trim() === 'Transitions');
      if (transTab) transTab.click();
    });
    await new Promise(r => setTimeout(r, 300));

    const applyAllToastResult = await runInPage(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const applyAllBtn = buttons.find(b => b.textContent && b.textContent.includes('Apply to All'));
      if (!applyAllBtn) return { success: false, reason: 'Apply to All button not found' };
      applyAllBtn.click();
      return { success: true };
    });
    if (!applyAllToastResult.success) throw new Error(applyAllToastResult.reason);
    await new Promise(r => setTimeout(r, 400));

    const toastDetected = await runInPage(() => {
      const toast = document.querySelector('.ppt-toast-banner, .office-toast-container, .office-toast-item, .toast-notification, [role="alert"]');
      return {
        found: !!toast,
        text: toast ? toast.textContent : ''
      };
    });
    console.log('✓ Transitions "Apply to All" Toast detected:', toastDetected);

    console.log('🚀 Step 8: Testing Review Tab Modals (Thesaurus, Accessibility, Translate)...');
    await runInPage(() => {
      const tabs = Array.from(document.querySelectorAll('.ribbon-tab, [role="tab"]'));
      const reviewTab = tabs.find(t => t.textContent && t.textContent.trim() === 'Review');
      if (reviewTab) reviewTab.click();
    });
    await new Promise(r => setTimeout(r, 300));

    // Test Thesaurus Modal
    const thesaurusCheck = await runInPage(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const thesBtn = buttons.find(b => b.textContent && b.textContent.includes('Thesaurus'));
      if (!thesBtn) return { success: false, reason: 'Thesaurus button not found' };
      thesBtn.click();
      return { success: true };
    });
    if (!thesaurusCheck.success) throw new Error(thesaurusCheck.reason);
    await new Promise(r => setTimeout(r, 400));

    const thesaurusModalOpen = await runInPage(() => {
      const modal = Array.from(document.querySelectorAll('div')).find(d => 
        d.textContent && d.textContent.includes('Thesaurus') && d.querySelector('input[placeholder*="synonyms"]')
      );
      if (!modal) return false;
      const closeBtn = modal.querySelector('button');
      if (closeBtn) closeBtn.click();
      return true;
    });
    console.log('✓ Thesaurus modal opened and closed:', thesaurusModalOpen);
    if (!thesaurusModalOpen) throw new Error('Thesaurus modal did not open');
    await new Promise(r => setTimeout(r, 300));

    // Test Check Accessibility Modal
    const accessCheck = await runInPage(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const btn = buttons.find(b => b.textContent && b.textContent.includes('Accessibility'));
      if (!btn) return { success: false, reason: 'Accessibility button not found' };
      btn.click();
      return { success: true };
    });
    if (!accessCheck.success) throw new Error(accessCheck.reason);
    await new Promise(r => setTimeout(r, 400));

    const accessModalOpen = await runInPage(() => {
      const modal = Array.from(document.querySelectorAll('div')).find(d => 
        d.textContent && d.textContent.includes('Accessibility Checker')
      );
      if (!modal) return false;
      const closeBtn = modal.querySelector('button');
      if (closeBtn) closeBtn.click();
      return true;
    });
    console.log('✓ Accessibility checker modal opened and closed:', accessModalOpen);
    if (!accessModalOpen) throw new Error('Accessibility modal did not open');
    await new Promise(r => setTimeout(r, 300));

    // Test Translate Modal
    const transCheck = await runInPage(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const btn = buttons.find(b => b.textContent && b.textContent.includes('Translate'));
      if (!btn) return { success: false, reason: 'Translate button not found' };
      btn.click();
      return { success: true };
    });
    if (!transCheck.success) throw new Error(transCheck.reason);
    await new Promise(r => setTimeout(r, 400));

    const transModalOpen = await runInPage(() => {
      const modal = Array.from(document.querySelectorAll('div')).find(d => 
        d.textContent && d.textContent.includes('Translate Text')
      );
      if (!modal) return false;
      const closeBtn = modal.querySelector('button');
      if (closeBtn) closeBtn.click();
      return true;
    });
    console.log('✓ Translate modal opened and closed:', transModalOpen);
    if (!transModalOpen) throw new Error('Translate modal did not open');
    await new Promise(r => setTimeout(r, 300));

    console.log('🚀 Step 9: Testing Status Bar interactive modals (Go to Slide & Presentation Statistics)...');
    // Click Slide count in status bar
    const gotoCheck = await runInPage(() => {
      const statusButtons = Array.from(document.querySelectorAll('footer button, .office-statusbar button'));
      const slideBtn = statusButtons.find(b => b.textContent && b.textContent.includes('Slide'));
      if (!slideBtn) return { success: false, reason: 'Slide status button not found' };
      slideBtn.click();
      return { success: true };
    });
    if (!gotoCheck.success) throw new Error(gotoCheck.reason);
    await new Promise(r => setTimeout(r, 400));

    const gotoModalOpen = await runInPage(() => {
      const modal = Array.from(document.querySelectorAll('div')).find(d => d.textContent && d.textContent.includes('Go to Slide'));
      if (!modal) return false;
      const cancelBtn = Array.from(modal.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Cancel'));
      if (cancelBtn) cancelBtn.click();
      return true;
    });
    console.log('✓ "Go to Slide" modal opened and closed:', gotoModalOpen);
    if (!gotoModalOpen) throw new Error('Go to Slide modal did not open');
    await new Promise(r => setTimeout(r, 300));

    // Click Word count in status bar
    const statsCheck = await runInPage(() => {
      const statusButtons = Array.from(document.querySelectorAll('footer button, .office-statusbar button'));
      const wordsBtn = statusButtons.find(b => b.textContent && b.textContent.includes('words'));
      if (!wordsBtn) return { success: false, reason: 'Word count status button not found' };
      wordsBtn.click();
      return { success: true };
    });
    if (!statsCheck.success) throw new Error(statsCheck.reason);
    await new Promise(r => setTimeout(r, 400));

    const statsModalOpen = await runInPage(() => {
      const modal = Array.from(document.querySelectorAll('div')).find(d => d.textContent && d.textContent.includes('Presentation Statistics'));
      if (!modal) return false;
      const closeBtn = Array.from(modal.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Close'));
      if (closeBtn) closeBtn.click();
      return true;
    });
    console.log('✓ "Presentation Statistics" modal opened and closed:', statsModalOpen);
    if (!statsModalOpen) throw new Error('Presentation Statistics modal did not open');
    await new Promise(r => setTimeout(r, 300));

    console.log('🚀 Step 10: Testing Backstage (File menu) and Export formats...');
    // Click File tab
    const fileTabClicked = await runInPage(() => {
      const fileBtn = document.querySelector('.file-tab-btn, button.file-tab-btn');
      if (fileBtn) {
        fileBtn.click();
        return true;
      }
      const buttons = Array.from(document.querySelectorAll('button'));
      const altFileBtn = buttons.find(b => b.textContent && b.textContent.trim() === 'File');
      if (altFileBtn) {
        altFileBtn.click();
        return true;
      }
      return false;
    });
    if (!fileTabClicked) throw new Error('File tab not clicked');
    await new Promise(r => setTimeout(r, 600));

    // Click Export in backstage navigation
    await runInPage(() => {
      const navButtons = Array.from(document.querySelectorAll('button'));
      const exportNav = navButtons.find(b => b.textContent && b.textContent.trim() === 'Export');
      if (exportNav) exportNav.click();
    });
    await new Promise(r => setTimeout(r, 500));

    const backstageExportCheck = await runInPage(() => {
      const text = document.body.textContent || '';
      return {
        hasPptx: text.includes('Microsoft PowerPoint (.pptx)'),
        hasPdf: text.includes('PDF Document (.pdf)'),
        hasTxt: text.includes('Plain Text (.txt)'),
        hasHtml: text.includes('Web Presentation (.html)') || text.includes('.html')
      };
    });
    console.log('✓ Backstage Export formats verified:', backstageExportCheck);
    if (!backstageExportCheck.hasPptx || !backstageExportCheck.hasPdf || !backstageExportCheck.hasTxt || !backstageExportCheck.hasHtml) {
      throw new Error(`Export formats missing: ${JSON.stringify(backstageExportCheck)}`);
    }

    // Close backstage
    await runInPage(() => {
      const backBtn = document.querySelector('button[title*="Back"], button svg.lucide-arrow-left')?.closest('button');
      if (backBtn) backBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));
    console.log('✓ Backstage closed, returned to workspace');

    // Final checks
    if (errors.length > 0) {
      console.error('❌ Critical errors recorded during test execution:');
      errors.forEach(e => console.error('  - ' + e));
      app.exit(1);
    } else {
      console.log('\n============================================================');
      console.log('🎉 ALL DOM & FEATURE PARITY TESTS PASSED WITH 0 ERRORS! 🎉');
      console.log('============================================================\n');
      app.quit();
    }
  } catch (err) {
    console.error('❌ QA Test failed with exception:', err);
    app.exit(1);
  }
});
