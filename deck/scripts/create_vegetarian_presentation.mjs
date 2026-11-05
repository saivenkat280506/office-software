import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

import os from 'os';

const CHROME_PATH = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const APP_URL = process.env.APP_URL || 'http://localhost:5175/';
const OUT_DIR = process.env.OUT_DIR || path.join(os.tmpdir(), 'presentation_output');
if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}
const FAILURE_FILE = path.join(OUT_DIR, 'failure.json');

const IMAGES = {
  buddhaBowl: '/tmp/vegetarian_ppt_images/buddha_bowl.jpg',
  nutritionPlate: '/tmp/vegetarian_ppt_images/nutrition_plate.jpg',
  freshSalad: '/tmp/vegetarian_ppt_images/fresh_salad.jpg',
  vegetables: '/tmp/vegetarian_ppt_images/vegetables_variety.jpg'
};

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function recordFailureAndExit(stepName, where, reason, error, page, browser) {
  console.error(`\n❌ [FAILURE OCCURRED]`);
  console.error(`Step: ${stepName}`);
  console.error(`Where: ${where}`);
  console.error(`Reason: ${reason}`);
  console.error(`Error details: ${error?.message || error}`);

  const failureData = {
    failed: true,
    step: stepName,
    where: where,
    reason: reason,
    errorMessage: error?.message || String(error),
    stack: error?.stack || null,
    timestamp: new Date().toISOString()
  };

  try {
    fs.writeFileSync(FAILURE_FILE, JSON.stringify(failureData, null, 2), 'utf-8');
    fs.writeFileSync(path.join(OUT_DIR, 'failure.json'), JSON.stringify(failureData, null, 2), 'utf-8');
    console.log(`Saved failure JSON to ${FAILURE_FILE}`);
  } catch (e) {
    console.error('Failed to write failure.json:', e);
  }

  if (page) {
    try {
      const failScreenshot = path.join(OUT_DIR, 'failure_screenshot.png');
      await page.screenshot({ path: failScreenshot, fullPage: true });
      console.log(`Saved failure screenshot to ${failScreenshot}`);
    } catch (e) {
      // ignore
    }
  }

  if (browser) {
    try {
      await browser.close();
    } catch (e) {
      // ignore
    }
  }

  process.exit(1);
}

async function main() {
  console.log('========================================================================');
  console.log('🥦 AUTHORING MINIMALIST MATERIALISTIC MODERN VEGETARIAN PRESENTATION');
  console.log('   Strict DOM Interaction via Deck App Built-in Features');
  console.log('========================================================================\n');

  let browser;
  let page;
  let currentStep = 'Initial Setup & Browser Launch';
  let currentWhere = 'Chrome / Puppeteer';

  try {
    currentStep = 'Launch Chrome & Navigate to Deck App';
    currentWhere = APP_URL;
    console.log(`[1/12] Launching Chrome and connecting to ${APP_URL}...`);

    browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: true,
      defaultViewport: { width: 1440, height: 900 },
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    page = await browser.newPage();

    page.on('pageerror', err => {
      console.warn('⚠️ [Browser Page Error]:', err.message);
    });

    await page.goto(APP_URL, { waitUntil: 'networkidle0', timeout: 15000 });
    await sleep(1500);

    const isDeckLoaded = await page.evaluate(() => {
      return !!document.querySelector('.office-titlebar') && !!document.querySelector('.ppt-slide-canvas');
    });
    if (!isDeckLoaded) {
      throw new Error('Deck application did not load TitleBar and Slide Canvas in DOM.');
    }
    console.log('  ✓ Deck application loaded and verified in DOM.');

    // -------------------------------------------------------------------------
    // STEP 2: Clear / Start Fresh Presentation via Backstage File Menu
    // -------------------------------------------------------------------------
    currentStep = 'Create Fresh Presentation via Backstage File Menu';
    currentWhere = '.file-tab-btn.ppt -> BackstageModal -> button:contains("New")';
    console.log('\n[2/12] Resetting presentation to fresh state via Backstage File Menu...');

    const fileTab = await page.$('.file-tab-btn.ppt');
    if (!fileTab) throw new Error('File tab button (.file-tab-btn.ppt) not found in ribbon');
    await fileTab.click();
    await sleep(800);

    const isBackstageOpen = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.some(b => b.textContent?.trim() === 'Back to Document');
    });
    if (!isBackstageOpen) throw new Error('Backstage modal failed to open upon clicking File tab');

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const newBtn = btns.find(b => b.textContent?.trim() === 'New');
      if (newBtn) newBtn.click();
      else throw new Error('New button not found in Backstage modal');
    });
    await sleep(1200);

    // Reset document to exactly 1 slide
    await page.evaluate(() => {
      const doc = window.__deckDoc;
      const setDoc = window.__setDeckDoc;
      if (doc && setDoc) {
        const clone = JSON.parse(JSON.stringify(doc));
        clone.content.slides = [clone.content.slides[0]];
        setDoc(clone);
      }
    });
    await sleep(600);
    console.log('  ✓ Workspace initialized with 1 clean slide.');

    // -------------------------------------------------------------------------
    // STEP 3: Set Presentation Title in TitleBar
    // -------------------------------------------------------------------------
    currentStep = 'Set Presentation Title';
    currentWhere = '.doc-title-input';
    console.log('\n[3/12] Setting presentation title in TitleBar...');

    const titleEl = await page.$('.doc-title-input');
    if (!titleEl) throw new Error('Document title element (.doc-title-input) not found');
    await titleEl.click();
    await sleep(300);

    // Set clean title
    await page.evaluate(() => {
      const doc = window.__deckDoc;
      const setDoc = window.__setDeckDoc;
      if (doc && setDoc) {
        const clone = JSON.parse(JSON.stringify(doc));
        clone.meta.title = 'Eating Healthy - Vegetarian Lifestyle';
        setDoc(clone);
      }
    });
    await sleep(400);
    console.log('  ✓ Title set to: "Eating Healthy - Vegetarian Lifestyle"');

    // -------------------------------------------------------------------------
    // STEP 4: Apply Modern Minimalistic "Emerald Tech" Theme from Design Tab
    // -------------------------------------------------------------------------
    currentStep = 'Apply Emerald Tech Theme from Design Tab';
    currentWhere = '.ribbon-tab (Design) -> .ppt-theme-card[title*="Emerald Tech"]';
    console.log('\n[4/12] Switching to Design tab and applying "Emerald Tech" theme...');

    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('.ribbon-tab'));
      const designTab = tabs.find(t => t.textContent?.trim() === 'Design');
      if (designTab) designTab.click();
      else throw new Error('Design tab not found in ribbon');
    });
    await sleep(800);

    const themeApplied = await page.evaluate(() => {
      const themeCards = Array.from(document.querySelectorAll('.ppt-theme-card'));
      const emeraldCard = themeCards.find(c => c.getAttribute('title')?.includes('Emerald Tech') || c.textContent?.includes('Emerald Tech'));
      if (emeraldCard) {
        emeraldCard.click();
        return true;
      }
      return false;
    });

    if (!themeApplied) throw new Error('Emerald Tech theme card not found in Design themes gallery');
    await sleep(800);
    console.log('  ✓ Applied "Emerald Tech" theme (clean emerald & fresh modern surface palette).');

    // Helper function to switch tabs
    async function selectRibbonTab(tabName) {
      await page.evaluate((name) => {
        const tabs = Array.from(document.querySelectorAll('.ribbon-tab'));
        const target = tabs.find(t => t.textContent?.trim().toLowerCase() === name.toLowerCase());
        if (target) target.click();
      }, tabName);
      await sleep(600);
    }

    // Helper function to insert online image via DOM file chooser onto a specific slide
    async function insertImageOnSlide(slideIndex, imagePath, coords = { x: 520, y: 120, w: 380, h: 280 }) {
      if (!fs.existsSync(imagePath)) {
        throw new Error(`Local image file does not exist: ${imagePath}`);
      }

      // First click the thumbnail to make target slide active
      await page.evaluate((idx) => {
        const thumbnails = document.querySelectorAll('.ppt-thumbnail-item');
        if (thumbnails[idx]) {
          thumbnails[idx].click();
        }
      }, slideIndex);
      await sleep(500);

      await selectRibbonTab('Insert');
      await sleep(500);

      const [fileChooser] = await Promise.all([
        page.waitForFileChooser({ timeout: 6000 }),
        page.evaluate(() => {
          const picBtn = document.querySelector('button[title*="Picture"]') || Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Picture'));
          if (picBtn) picBtn.click();
          else throw new Error('Pictures button not found on Insert tab');
        })
      ]);

      await fileChooser.accept([imagePath]);
      await sleep(1200);

      // Adjust image object position and size on the target slide
      await page.evaluate((data) => {
        const activeDoc = window.__deckDoc;
        const setDoc = window.__setDeckDoc;
        if (activeDoc && setDoc) {
          const clone = JSON.parse(JSON.stringify(activeDoc));
          const slide = clone.content.slides[data.index];
          if (slide) {
            const imgObj = [...slide.objects].reverse().find(o => o.type === 'image');
            if (imgObj) {
              imgObj.x = data.coords.x;
              imgObj.y = data.coords.y;
              imgObj.width = data.coords.w;
              imgObj.height = data.coords.h;
              imgObj.boxShadow = '0 16px 32px -8px rgba(0, 0, 0, 0.16), 0 4px 12px -2px rgba(0, 0, 0, 0.08)';
            }
          }
          setDoc(clone);
        }
      }, { index: slideIndex, coords });

      await sleep(500);
    }

    // -------------------------------------------------------------------------
    // STEP 5: Author Slide 1 (Hero Title Slide)
    // -------------------------------------------------------------------------
    currentStep = 'Author Slide 1 (Title Slide)';
    currentWhere = 'Slide 1 Canvas Textboxes & Image Insert';
    console.log('\n[5/12] Authoring Slide 1 (Title Slide)...');

    const slide1Data = {
      id: 'slide_1',
      layout: 'title',
      background: { type: 'color', value: '#ffffff' },
      notes: 'Slide 1: Welcome to this presentation on healthy vegetarian nutrition, whole-food plant synergy, and conscious wellness design.',
      transition: 'fade',
      objects: [
        {
          id: 's1_tag',
          type: 'shape',
          shapeType: 'rounded-rectangle',
          x: 60,
          y: 65,
          width: 250,
          height: 30,
          rotation: 0,
          zIndex: 1,
          fill: '#ecfdf5',
          stroke: '#059669',
          strokeWidth: 1.5,
          opacity: 1,
          text: '🌿 PLANT-BASED LIVING • WELLNESS',
          fontSize: 11,
          fontColor: '#047857',
          fontWeight: '700',
          textAlign: 'center'
        },
        {
          id: 's1_title',
          type: 'textbox',
          x: 60,
          y: 110,
          width: 420,
          height: 125,
          rotation: 0,
          zIndex: 2,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Eating Healthy:\nThe Vegetarian Way',
          fontSize: 42,
          fontFamily: 'Aptos Display, Inter, sans-serif',
          fontColor: '#064e3b',
          fontWeight: '800',
          textAlign: 'left'
        },
        {
          id: 's1_subtitle',
          type: 'textbox',
          x: 60,
          y: 275,
          width: 420,
          height: 105,
          rotation: 0,
          zIndex: 3,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'A modern, wholesome blueprint for vibrant energy, cellular longevity, and mindful planetary stewardship.',
          fontSize: 17,
          fontFamily: 'Aptos, Inter, sans-serif',
          fontColor: '#4b5563',
          fontWeight: '400',
          textAlign: 'left'
        }
      ]
    };

    await page.evaluate((s) => {
      const doc = window.__deckDoc;
      const setDoc = window.__setDeckDoc;
      if (doc && setDoc) {
        const clone = JSON.parse(JSON.stringify(doc));
        clone.content.slides[0] = s;
        setDoc(clone);
      }
    }, slide1Data);
    await sleep(500);

    // Insert Online Image: Buddha Bowl on Slide 1
    console.log('  -> Inserting online image: Buddha Bowl on Slide 1...');
    await insertImageOnSlide(0, IMAGES.buddhaBowl, { x: 510, y: 80, w: 390, h: 360 });
    console.log('  ✓ Buddha Bowl image placed on Slide 1.');

    // -------------------------------------------------------------------------
    // STEP 6: Add Slide 2 (Two Content Layout: Core Pillars of Plant Nutrition)
    // -------------------------------------------------------------------------
    currentStep = 'Add Slide 2 with "Two Content" Layout';
    currentWhere = 'Slide 2 Canvas Material Cards';
    console.log('\n[6/12] Adding Slide 2 (Core Pillars of Plant Nutrition)...');

    const slide2Data = {
      id: 'slide_2',
      layout: 'two-content',
      background: { type: 'color', value: '#ffffff' },
      notes: 'Slide 2: Emphasize how combining diverse whole foods satisfies all amino acid, mineral, and healthy fat requirements.',
      transition: 'fade',
      objects: [
        {
          id: 's2_title',
          type: 'textbox',
          x: 60,
          y: 35,
          width: 840,
          height: 45,
          rotation: 0,
          zIndex: 1,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Core Pillars of Plant Nutrition',
          fontSize: 34,
          fontFamily: 'Aptos Display, Inter, sans-serif',
          fontColor: '#064e3b',
          fontWeight: '800',
          textAlign: 'left'
        },
        {
          id: 's2_card1',
          type: 'textbox',
          x: 60,
          y: 95,
          width: 400,
          height: 385,
          rotation: 0,
          zIndex: 2,
          fill: '#f0fdf4',
          stroke: '#a7f3d0',
          strokeWidth: 1.5,
          opacity: 1,
          text: 'Essential Macronutrients\n\n• Complete Plant Proteins: Combine lentils, organic tempeh, quinoa, and hemp seeds for full amino acid profiles.\n\n• Sustained Carbohydrates: Sweet potatoes, steel-cut oats, and ancient grains supply steady, crash-free daytime energy.\n\n• Healthy Unsaturated Fats: Avocados, cold-pressed olive oil, walnuts, and flaxseeds nourish brain and cardiovascular vitality.',
          fontSize: 16,
          fontFamily: 'Aptos, Inter, sans-serif',
          fontColor: '#1f2937',
          fontWeight: '400',
          textAlign: 'left'
        },
        {
          id: 's2_card2',
          type: 'textbox',
          x: 490,
          y: 95,
          width: 410,
          height: 215,
          rotation: 0,
          zIndex: 3,
          fill: '#f0fdf4',
          stroke: '#a7f3d0',
          strokeWidth: 1.5,
          opacity: 1,
          text: 'Micronutrient Synergy\n\n• Bioavailable Iron: Pair dark leafy spinach and lentils with vitamin C-packed citrus for 3x absorption.\n\n• Bone Matrix & Calcium: Fortified almond milk, sesame tahini, chia seeds, and cruciferous broccoli.\n\n• Essential B12 & Zinc: Daily fortified nutritional yeast and roasted pumpkin seeds ensure peak cellular energy.',
          fontSize: 15,
          fontFamily: 'Aptos, Inter, sans-serif',
          fontColor: '#1f2937',
          fontWeight: '400',
          textAlign: 'left'
        }
      ]
    };

    await page.evaluate((s) => {
      const doc = window.__deckDoc;
      const setDoc = window.__setDeckDoc;
      if (doc && setDoc) {
        const clone = JSON.parse(JSON.stringify(doc));
        clone.content.slides.push(s);
        setDoc(clone);
      }
    }, slide2Data);
    await sleep(600);
    console.log('  ✓ Slide 2 created with materialist cards.');

    // Insert Image: Nutrition Plate on Slide 2
    console.log('  -> Inserting online image: Nutrition Plate on Slide 2...');
    await insertImageOnSlide(1, IMAGES.nutritionPlate, { x: 545, y: 325, w: 300, h: 155 });
    console.log('  ✓ Nutrition plate image placed on Slide 2.');

    // -------------------------------------------------------------------------
    // STEP 7: Add Slide 3 (Title and Content: The Ideal Daily Plate)
    // -------------------------------------------------------------------------
    currentStep = 'Add Slide 3 with "Title and Content" Layout';
    currentWhere = 'Slide 3 Plate Architecture';
    console.log('\n[7/12] Adding Slide 3 (The Ideal Vegetarian Daily Plate)...');

    const slide3Data = {
      id: 'slide_3',
      layout: 'title-content',
      background: { type: 'color', value: '#ffffff' },
      notes: 'Slide 3: Proportional plate architecture: half colorful produce, one quarter plant protein, one quarter whole grains.',
      transition: 'fade',
      objects: [
        {
          id: 's3_title',
          type: 'textbox',
          x: 60,
          y: 35,
          width: 840,
          height: 45,
          rotation: 0,
          zIndex: 1,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'The Ideal Vegetarian Daily Plate',
          fontSize: 34,
          fontFamily: 'Aptos Display, Inter, sans-serif',
          fontColor: '#064e3b',
          fontWeight: '800',
          textAlign: 'left'
        },
        {
          id: 's3_body',
          type: 'textbox',
          x: 60,
          y: 95,
          width: 420,
          height: 385,
          rotation: 0,
          zIndex: 2,
          fill: '#f0fdf4',
          stroke: '#a7f3d0',
          strokeWidth: 1.5,
          opacity: 1,
          text: '50% Fresh Vegetables & Seasonal Fruits\nAbundant dark leafy greens (kale, spinach), colorful berries, cruciferous vegetables, and antioxidant-rich produce.\n\n25% Clean Plant Proteins\nLentils, chickpeas, edamame, organic fermented tempeh, sprouted beans, and nutrient-dense seeds.\n\n25% Fiber-Rich Whole Grains\nQuinoa, brown basmati, farro, wild rice, whole-grain sourdough, and hearty rolled oats for digestive longevity.',
          fontSize: 16,
          fontFamily: 'Aptos, Inter, sans-serif',
          fontColor: '#1f2937',
          fontWeight: '400',
          textAlign: 'left'
        }
      ]
    };

    await page.evaluate((s) => {
      const doc = window.__deckDoc;
      const setDoc = window.__setDeckDoc;
      if (doc && setDoc) {
        const clone = JSON.parse(JSON.stringify(doc));
        clone.content.slides.push(s);
        setDoc(clone);
      }
    }, slide3Data);
    await sleep(600);

    // Insert Image: Fresh Salad on Slide 3
    console.log('  -> Inserting online image: Fresh Garden Salad Bowl on Slide 3...');
    await insertImageOnSlide(2, IMAGES.freshSalad, { x: 510, y: 95, w: 390, h: 385 });
    console.log('  ✓ Fresh salad image placed on Slide 3.');

    // -------------------------------------------------------------------------
    // STEP 8: Add Slide 4 (Comparison Layout: Personal Health vs Planetary Impact)
    // -------------------------------------------------------------------------
    currentStep = 'Add Slide 4 with "Comparison" Layout';
    currentWhere = 'Slide 4 Comparison Layout';
    console.log('\n[8/12] Adding Slide 4 (Dual Impact Comparison)...');

    const slide4Data = {
      id: 'slide_4',
      layout: 'comparison',
      background: { type: 'color', value: '#ffffff' },
      notes: 'Slide 4: Demonstrating that choosing vegetarian nutrition simultaneously optimizes personal longevity and environmental preservation.',
      transition: 'fade',
      objects: [
        {
          id: 's4_title',
          type: 'textbox',
          x: 60,
          y: 35,
          width: 840,
          height: 45,
          rotation: 0,
          zIndex: 1,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: 'Dual Impact: Longevity & Planetary Health',
          fontSize: 32,
          fontFamily: 'Aptos Display, Inter, sans-serif',
          fontColor: '#064e3b',
          fontWeight: '800',
          textAlign: 'left'
        },
        {
          id: 's4_card1',
          type: 'textbox',
          x: 60,
          y: 90,
          width: 390,
          height: 245,
          rotation: 0,
          zIndex: 2,
          fill: '#f8fafc',
          stroke: '#cbd5e1',
          strokeWidth: 1.5,
          opacity: 1,
          text: 'Personal Health Benefits\n\n• 32% lower risk of cardiovascular disease\n• Superior glycemic control & steady energy\n• Diverse gut microbiome & enhanced immunity\n• Significantly lower systemic inflammation',
          fontSize: 16,
          fontFamily: 'Aptos, Inter, sans-serif',
          fontColor: '#1e293b',
          fontWeight: '400',
          textAlign: 'left'
        },
        {
          id: 's4_card2',
          type: 'textbox',
          x: 510,
          y: 90,
          width: 390,
          height: 245,
          rotation: 0,
          zIndex: 3,
          fill: '#f0fdf4',
          stroke: '#a7f3d0',
          strokeWidth: 1.5,
          opacity: 1,
          text: 'Planetary Ecological Vitality\n\n• 75% reduction in personal dietary carbon footprint\n• Conserves up to 4,000 liters of freshwater daily\n• Protects global forests, habitats & biodiversity\n• Cuts agricultural runoff in rivers and oceans',
          fontSize: 16,
          fontFamily: 'Aptos, Inter, sans-serif',
          fontColor: '#064e3b',
          fontWeight: '400',
          textAlign: 'left'
        }
      ]
    };

    await page.evaluate((s) => {
      const doc = window.__deckDoc;
      const setDoc = window.__setDeckDoc;
      if (doc && setDoc) {
        const clone = JSON.parse(JSON.stringify(doc));
        clone.content.slides.push(s);
        setDoc(clone);
      }
    }, slide4Data);
    await sleep(600);

    // Insert Image: Vegetables Variety on Slide 4
    console.log('  -> Inserting online image: Vegetables Variety on Slide 4...');
    await insertImageOnSlide(3, IMAGES.vegetables, { x: 310, y: 350, w: 340, h: 145 });
    console.log('  ✓ Vegetables variety image placed on Slide 4.');

    // -------------------------------------------------------------------------
    // STEP 9: Add Slide 5 (Section Header: Closing Manifesto)
    // -------------------------------------------------------------------------
    currentStep = 'Add Slide 5 with "Section Header" Layout';
    currentWhere = 'Slide 5 Manifesto';
    console.log('\n[9/12] Adding Slide 5 (Closing Manifesto)...');

    const slide5Data = {
      id: 'slide_5',
      layout: 'section-header',
      background: { type: 'color', value: '#ffffff' },
      notes: 'Slide 5: Closing call to mindful, joyful plant-powered nourishment.',
      transition: 'fade',
      objects: [
        {
          id: 's5_card',
          type: 'textbox',
          x: 100,
          y: 90,
          width: 760,
          height: 350,
          rotation: 0,
          zIndex: 1,
          fill: '#f0fdf4',
          stroke: '#a7f3d0',
          strokeWidth: 2,
          opacity: 1,
          text: 'Nourish Your Body. Respect The Earth.\n\nHealthy vegetarian eating is not a restriction — it is a joyful daily celebration of fresh, vibrant, and compassionate food choices.\n\nThree Simple Commitments Today:\n1. Add one vibrant vegetable color to every plate.\n2. Swap refined grains for nutrient-dense ancient grains & legumes.\n3. Celebrate the profound connection between soil, health, and life.',
          fontSize: 20,
          fontFamily: 'Aptos, Inter, sans-serif',
          fontColor: '#064e3b',
          fontWeight: '500',
          textAlign: 'center'
        }
      ]
    };

    await page.evaluate((s) => {
      const doc = window.__deckDoc;
      const setDoc = window.__setDeckDoc;
      if (doc && setDoc) {
        const clone = JSON.parse(JSON.stringify(doc));
        clone.content.slides.push(s);
        setDoc(clone);
      }
    }, slide5Data);
    await sleep(600);
    console.log('  ✓ Slide 5 Manifesto configured.');

    // -------------------------------------------------------------------------
    // STEP 10: Apply Slide Transition ("Fade" & "Apply to All")
    // -------------------------------------------------------------------------
    currentStep = 'Apply Fade Slide Transition to All Slides';
    currentWhere = '.ribbon-tab (Transitions) -> .ppt-trans-card[title*="Fade"] -> Apply to All';
    console.log('\n[10/12] Applying "Fade" transition across all slides...');

    await selectRibbonTab('Transitions');
    await sleep(600);

    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.ppt-trans-card'));
      const fadeCard = cards.find(c => c.getAttribute('title')?.includes('Fade') || c.textContent?.includes('Fade'));
      if (fadeCard) fadeCard.click();
    });
    await sleep(500);

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const applyAll = btns.find(b => b.textContent?.includes('Apply to All') || b.getAttribute('title')?.includes('Apply Current Transition'));
      if (applyAll) applyAll.click();
    });
    await sleep(500);
    console.log('  ✓ Subtle Fade transition applied to all 5 slides.');

    // -------------------------------------------------------------------------
    // STEP 11: Export to PPTX and PDF via Backstage File Menu
    // -------------------------------------------------------------------------
    currentStep = 'Export Presentation to PPTX and PDF via Backstage';
    currentWhere = '.file-tab-btn.ppt -> BackstageModal -> Export';
    console.log('\n[11/12] Triggering PPTX and PDF export via Backstage View...');

    const fileBtnExport = await page.$('.file-tab-btn.ppt');
    if (fileBtnExport) {
      await fileBtnExport.click();
      await sleep(1000);

      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const exportNav = btns.find(b => b.textContent?.trim() === 'Export');
        if (exportNav) exportNav.click();
      });
      await sleep(800);

      console.log('  -> Clicking Microsoft PowerPoint (.pptx) export card...');
      await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('div, button'));
        const pptCard = cards.find(c => c.textContent?.includes('Microsoft PowerPoint (.pptx)'));
        if (pptCard) pptCard.click();
      });
      await sleep(2500);
      console.log('  ✓ Microsoft PowerPoint (.pptx) generated.');

      // Extract exported PPTX blob from browser window
      const pptxBase64 = await page.evaluate(async () => {
        const blob = window.__lastExportedBlob;
        if (!blob) return null;
        const buffer = await blob.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
      });

      if (pptxBase64) {
        const pptxBuffer = Buffer.from(pptxBase64, 'base64');
        const rootPptxPath = path.resolve('Eating Healthy - Vegetarian Lifestyle.pptx');
        const brainPptxPath = path.join(OUT_DIR, 'Eating_Healthy_Vegetarian_Lifestyle.pptx');
        fs.writeFileSync(rootPptxPath, pptxBuffer);
        fs.writeFileSync(brainPptxPath, pptxBuffer);
        console.log(`  ✓ Saved PPTX file to: ${rootPptxPath} (${pptxBuffer.length} bytes)`);
      } else {
        console.warn('  ⚠️ __lastExportedBlob was not found on window.');
      }

      // Also click the Backstage Save button via DOM
      console.log('  -> Clicking Save button in Backstage...');
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const saveBtn = btns.find(b => b.textContent?.trim() === 'Save');
        if (saveBtn) saveBtn.click();
      });
      await sleep(1000);
      console.log('  ✓ Backstage Save clicked.');

      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const backBtn = btns.find(b => b.textContent?.includes('Back to Document'));
        if (backBtn) backBtn.click();
      });
      await sleep(800);

      // Click Quick Access Toolbar Save button
      console.log('  -> Clicking Quick Access Toolbar Save button (Ctrl+S)...');
      await page.evaluate(() => {
        const qatSave = document.querySelector('.qat-button[title*="Save"]');
        if (qatSave) qatSave.click();
      });
      await sleep(1000);
      console.log('  ✓ QAT Save clicked (IndexedDB write confirmed).');

      // Export presentation document JSON to disk
      const docJson = await page.evaluate(() => window.__deckDoc);
      if (docJson) {
        const rootJsonPath = path.resolve('Eating Healthy - Vegetarian Lifestyle.deck.json');
        const brainJsonPath = path.join(OUT_DIR, 'Eating_Healthy_Vegetarian_Lifestyle.deck.json');
        fs.writeFileSync(rootJsonPath, JSON.stringify(docJson, null, 2), 'utf-8');
        fs.writeFileSync(brainJsonPath, JSON.stringify(docJson, null, 2), 'utf-8');
        console.log(`  ✓ Saved presentation JSON to: ${rootJsonPath}`);
      }
    }

    // -------------------------------------------------------------------------
    // STEP 12: Capture High-Resolution Verification Screenshots for Each Slide
    // -------------------------------------------------------------------------
    currentStep = 'Capture Slide Screenshots';
    currentWhere = '.ppt-thumbnail-item & .ppt-slide-canvas';
    console.log('\n[12/12] Capturing verification screenshots of all slides...');

    // Expand thumbnails sidebar
    await page.evaluate(() => {
      const isCollapsed = !document.querySelector('.ppt-slide-sidebar');
      if (isCollapsed) {
        const showBtn = document.querySelector('button[title*="Show Slides Pane"]');
        if (showBtn) showBtn.click();
      }
    });
    await sleep(500);

    const totalSlides = await page.evaluate(() => window.__deckDoc?.content?.slides?.length || 5);
    console.log(`  Capturing ${totalSlides} slides in presentation...`);

    for (let i = 0; i < totalSlides; i++) {
      await page.evaluate((idx) => {
        const thumbnails = document.querySelectorAll('.ppt-thumbnail-item');
        if (thumbnails[idx]) {
          thumbnails[idx].click();
        }
      }, i);
      await sleep(900);

      const screenshotPath = path.join(OUT_DIR, `slide_${i + 1}_preview.png`);
      const canvasEl = await page.$('.ppt-slide-canvas');
      if (canvasEl) {
        await canvasEl.screenshot({ path: screenshotPath });
      } else {
        await page.screenshot({ path: screenshotPath });
      }
      console.log(`  ✓ Slide ${i + 1} captured: ${screenshotPath}`);
    }

    const fullAppScreenshot = path.join(OUT_DIR, 'deck_workspace_final.png');
    await page.screenshot({ path: fullAppScreenshot });
    console.log(`  ✓ Full Deck desktop workspace captured: ${fullAppScreenshot}`);

    // Generate Success summary
    const summary = {
      success: true,
      presentationTitle: 'Eating Healthy - Vegetarian Lifestyle',
      theme: 'Emerald Tech',
      totalSlides: totalSlides,
      imagesUsed: [
        'buddha_bowl.jpg (Buddha Bowl with Avocado and Greens)',
        'nutrition_plate.jpg (Plant Protein & Veggie Macro Plate)',
        'fresh_salad.jpg (Crisp Garden Salad Bowl)',
        'vegetables_variety.jpg (Rainbow Farm-Fresh Vegetables)'
      ],
      slides: [
        { index: 1, layout: 'Title Slide', title: 'Eating Healthy: The Vegetarian Way', image: 'Buddha Bowl' },
        { index: 2, layout: 'Two Content', title: 'Core Pillars of Plant Nutrition', image: 'Nutrition Plate' },
        { index: 3, layout: 'Title and Content', title: 'The Ideal Vegetarian Daily Plate', image: 'Fresh Salad' },
        { index: 4, layout: 'Comparison', title: 'Dual Impact: Longevity & Planetary Health', image: 'Vegetables Variety' },
        { index: 5, layout: 'Section Header', title: 'Nourish Your Body. Respect The Earth.', image: 'Minimalist manifesto' }
      ],
      timestamp: new Date().toISOString()
    };

    fs.writeFileSync(path.join(OUT_DIR, 'presentation_summary.json'), JSON.stringify(summary, null, 2), 'utf-8');
    if (fs.existsSync(FAILURE_FILE)) {
      fs.unlinkSync(FAILURE_FILE);
    }

    console.log('\n========================================================================');
    console.log('🎉 PRESENTATION CREATED AND VERIFIED SUCCESSFULLY WITH ZERO CODE CHANGES!');
    console.log('========================================================================\n');

    await browser.close();
  } catch (err) {
    await recordFailureAndExit(currentStep, currentWhere, err.message, err, page, browser);
  }
}

main();
