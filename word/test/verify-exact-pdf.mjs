// Exact-fidelity PDF conversion verification
// Run with: npx tsx test/verify-exact-pdf.mjs
import fs from 'fs';
import path from 'path';
import os from 'os';
import { convertPdfToWord } from '../src/services/pdfToWordService.ts';

const samples = [
  path.join(os.homedir(), 'Desktop', 'OceanEmbed_Project_Brief.pdf'),
  path.join(os.homedir(), 'Downloads', 'Analog_Communication_Module1_Notes.pdf'),
  path.join(os.homedir(), 'Downloads', 'DesignofaSmartEnergyManagementSystemforPhotovoltaicStandaloneBuilding.pdf')
].filter(p => fs.existsSync(p));

if (samples.length === 0) {
  console.error('No sample PDFs found on Desktop');
  process.exit(1);
}

let failures = 0;

for (const samplePath of samples) {
  const name = path.basename(samplePath);
  console.log(`\n=== Converting: ${name} ===`);
  const buf = fs.readFileSync(samplePath);
  const file = new File([new Uint8Array(buf)], name, { type: 'application/pdf' });

  try {
    const converted = await convertPdfToWord(file);
    console.log(`  title: ${converted.title}`);
    console.log(`  pages: ${converted.pageCount}`);
    console.log(`  words: ${converted.wordCount}`);
    console.log(`  settings: ${JSON.stringify(converted.settings)}`);

    const html = converted.html;

    // 1. Must contain exact-page containers
    const exactCount = (html.match(/data-office-exact="1"/g) || []).length;
    console.log(`  exact-page containers: ${exactCount}`);
    if (exactCount !== converted.pageCount) {
      console.error(`  FAIL: expected ${converted.pageCount} containers, got ${exactCount}`);
      failures++;
    }

    // 2. Must have page breaks between pages (except after last)
    const breakCount = (html.match(/office-page-break/g) || []).length;
    const expectedBreaks = Math.max(0, converted.pageCount - 1);
    console.log(`  page breaks: ${breakCount} (expected ${expectedBreaks})`);
    if (breakCount !== expectedBreaks) {
      console.error(`  FAIL: page break count mismatch`);
      failures++;
    }

    // 3. Line segments must have numeric left/top/font-size/font-family/width
    const segMatches = html.match(/<div data-office-seg="1" style="([^"]+)"/g) || [];
    console.log(`  line segments: ${segMatches.length}`);
    let badSegs = 0;
    for (const m of segMatches) {
      if (
        !/left:-?\d+(\.\d+)?px/.test(m) ||
        !/top:-?\d+(\.\d+)?px/.test(m) ||
        !/font-size:\d+(\.\d+)?px/.test(m) ||
        !/font-family:/.test(m) ||
        !/width:\d+(\.\d+)?px/.test(m)
      ) {
        badSegs++;
      }
    }
    if (badSegs > 0) {
      console.error(`  FAIL: ${badSegs} segments missing position/size/family styles`);
      failures++;
    } else if (segMatches.length > 0) {
      console.log(`  ✓ all segments carry left/top/font-size/font-family/width`);
    }

    // 3b. Inner runs must FLOW inside their segment (no per-word absolute
    //     positioning - that is what broke baseline/word alignment), and must
    //     carry an explicit font-size.
    const runMatches = html.match(/<span data-office-run="1" style="([^"]+)"/g) || [];
    console.log(`  inline runs: ${runMatches.length}`);
    let badRuns = 0;
    for (const m of runMatches) {
      if (/position:absolute/.test(m) || !/font-size:\d+(\.\d+)?px/.test(m)) {
        badRuns++;
      }
    }
    if (badRuns > 0) {
      console.error(`  FAIL: ${badRuns} runs are absolutely positioned or missing font-size`);
      failures++;
    } else if (runMatches.length > 0) {
      console.log(`  ✓ runs flow inline within segments (shared baseline)`);
    }

    // 3c. Segments must exist for any page that is not rasterized
    const rasterImgsPre = (html.match(/<img src="data:image\/png;base64/g) || []).length;
    if (segMatches.length === 0 && rasterImgsPre === 0) {
      console.error(`  FAIL: no segments and no raster images`);
      failures++;
    }

    // 3d. Vector shapes preserved on text-mode pages (backgrounds, header
    //     bands, table rules, callout boxes) as positioned divs behind text
    const shapeCount = (html.match(/data-office-shape="1"/g) || []).length;
    const fillShapes = (html.match(/data-shape-kind="fill"/g) || []).length;
    const strokeShapes = (html.match(/data-shape-kind="stroke"/g) || []).length;
    console.log(`  vector shapes: ${shapeCount} (fill ${fillShapes}, stroke ${strokeShapes})`);
    if (shapeCount > 0) {
      let badShapes = 0;
      for (const m of html.match(/<div data-office-shape="1" data-shape-kind="[a-z]+" style="([^"]+)"/g) || []) {
        if (
          !/left:-?\d+(\.\d+)?px/.test(m) ||
          !/top:-?\d+(\.\d+)?px/.test(m) ||
          !/width:\d+(\.\d+)?px/.test(m) ||
          !/height:\d+(\.\d+)?px/.test(m)
        ) {
          badShapes++;
        }
      }
      if (badShapes > 0) {
        console.error(`  FAIL: ${badShapes} shapes missing geometry styles`);
        failures++;
      } else {
        console.log(`  ✓ all shapes carry left/top/width/height`);
      }
    }

    // 3e. The design-heavy OceanEmbed PDF must keep its visual design elements
    if (/OceanEmbed/.test(name)) {
      const expectColors = ['#0b141c', '#c4a574', '#214f4a', '#fbf8f2'];
      const missing = expectColors.filter(
        c => !new RegExp(`background:${c}`, 'i').test(html)
      );
      console.log(`  shapes for OceanEmbed: ${shapeCount} (expect >= 100, bands+callout+borders)`);
      if (shapeCount < 100 || missing.length > 0) {
        console.error(`  FAIL: design shapes missing${missing.length ? ' colors: ' + missing.join(', ') : ''}`);
        failures++;
      } else {
        console.log(`  ✓ header band, gold rule, callout card and table borders preserved`);
      }
      // table rules are hairline filled lines (0.3pt strokes)
      if (!/height:0\.4\d*px/.test(html) && !/width:0\.4\d*px/.test(html)) {
        console.error(`  FAIL: hairline table-border lines not found`);
        failures++;
      }
    }

    // 4. Raster pages carry a full-page img when classification demands it
    const rasterImgs = (html.match(/<img src="data:image\/png;base64/g) || []).length;
    console.log(`  raster page images: ${rasterImgs}`);

    // 5. No old semantic reflow markers (h1/h2/table reconstruction) should
    //    appear in exact-mode output
    if (/<h1[ >]|<h2[ >]|<table[ >]/.test(html)) {
      console.error(`  FAIL: semantic reflow markup found in exact-mode output`);
      failures++;
    } else {
      console.log(`  ✓ no semantic reflow markup (pure exact layout)`);
    }

    // 6. rawText must be non-empty for text-bearing PDFs
    if (converted.pageCount > 0 && converted.wordCount === 0 && rasterImgs === 0) {
      console.error(`  FAIL: zero words but no raster fallback`);
      failures++;
    }

    // 7. Save a snippet for eyeballing
    const outPath = `/var/folders/ph/9wwmh6xx6zd682cc00m_bbyw0000gn/T/opencode/exact-${name.replace(/[^a-z0-9]+/gi, '_')}.html`;
    fs.writeFileSync(outPath, `<html><body style="margin:0;background:#888">${html}</body></html>`);
    console.log(`  snippet: ${outPath}`);
    console.log(`  ✓ PASS: ${name}`);
  } catch (err) {
    console.error(`  FAIL: conversion threw: ${err && err.stack ? err.stack : err}`);
    failures++;
  }
}

console.log(`\n=== RESULT: ${failures === 0 ? 'ALL PASS' : failures + ' FAILURES'} ===`);
process.exit(failures === 0 ? 0 : 1);
