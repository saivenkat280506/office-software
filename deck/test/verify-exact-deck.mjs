// Exact-fidelity PDF-to-Deck verification
// Run with: npx tsx test/verify-exact-deck.mjs
import fs from 'fs';
import path from 'path';
import os from 'os';
import { convertPdfToDeck } from '../src/services/pdfToDeckService.ts';

const samples = [
  path.join(os.homedir(), 'Desktop', 'OceanEmbed_Project_Brief.pdf'),
  path.join(os.homedir(), 'Downloads', 'Analog_Communication_Module1_Notes.pdf'),
  path.join(os.homedir(), 'Downloads', 'DesignofaSmartEnergyManagementSystemforPhotovoltaicStandaloneBuilding.pdf')
].filter(p => fs.existsSync(p));

if (samples.length === 0) {
  console.error('No sample PDFs found');
  process.exit(1);
}

let failures = 0;

for (const samplePath of samples) {
  const name = path.basename(samplePath);
  console.log(`\n=== Converting: ${name} ===`);
  const buf = fs.readFileSync(samplePath);
  const file = new File([new Uint8Array(buf)], name, { type: 'application/pdf' });

  try {
    const deck = await convertPdfToDeck(file);
    const slides = deck.content.slides;
    console.log(`  title: ${deck.meta.title}`);
    console.log(`  slides: ${slides.length}`);
    console.log(`  aspectRatio: ${deck.content.aspectRatio}`);

    let textboxes = 0;
    let images = 0;
    let shapes = 0;
    let outOfBounds = 0;
    let badFontSize = 0;
    let badShapeZ = 0;
    const shapeFills = new Set();

    for (const slide of slides) {
      for (const obj of slide.objects) {
        if (obj.type === 'textbox') {
          textboxes++;
          if (!obj.fontSize || obj.fontSize <= 0 || obj.fontSize > 400) badFontSize++;
          if (obj.x < -5 || obj.y < -5 || obj.x > 965 || obj.y > 545) outOfBounds++;
        } else if (obj.type === 'image') {
          images++;
        } else if (obj.type === 'shape') {
          shapes++;
          if (obj.x < -5 || obj.y < -5 || obj.x > 965 || obj.y > 545) outOfBounds++;
          if (!(obj.width >= 1) || !(obj.height >= 1)) outOfBounds++; // sub-pixel shapes are invisible
          if (obj.zIndex !== 0) badShapeZ++; // shapes must sit behind text
          if (obj.fill && obj.fill !== 'transparent') shapeFills.add(obj.fill.toLowerCase());
        }
      }
    }

    console.log(`  textboxes: ${textboxes}, shapes: ${shapes}, raster images: ${images}`);
    console.log(`  out-of-bounds positions: ${outOfBounds}, bad font sizes: ${badFontSize}`);

    if (slides.length === 0) {
      console.error(`  FAIL: no slides produced`);
      failures++;
      continue;
    }
    const emptySlides = slides.filter(s => s.objects.length === 0).length;
    if (emptySlides > 0) {
      console.error(`  FAIL: ${emptySlides} empty slides (no objects)`);
      failures++;
    }
    if (outOfBounds > 0) {
      console.error(`  FAIL: ${outOfBounds} objects outside 960x540 canvas`);
      failures++;
    }
    if (badFontSize > 0) {
      console.error(`  FAIL: ${badFontSize} textboxes with invalid fontSize`);
      failures++;
    }
    if (textboxes === 0 && images === 0 && shapes === 0) {
      console.error(`  FAIL: slide has no objects`);
      failures++;
    }
    if (badShapeZ > 0) {
      console.error(`  FAIL: ${badShapeZ} shapes not behind text (zIndex !== 0)`);
      failures++;
    }

    // The design-heavy OceanEmbed PDF must keep its visual design elements
    if (/OceanEmbed/.test(name)) {
      const expect = ['#0b141c', '#c4a574', '#214f4a', '#fbf8f2'];
      const missing = expect.filter(c => !shapeFills.has(c));
      console.log(`  shapes for OceanEmbed: ${shapes} (expect >= 100, bands+table+borders)`);
      if (shapes < 100 || missing.length > 0) {
        console.error(`  FAIL: design shapes missing${missing.length ? ' colors: ' + missing.join(', ') : ''}`);
        failures++;
      } else {
        console.log(`  ✓ header band, gold rule, table card and borders preserved`);
      }

      // PPTX export roundtrip: extracted shapes must reach the file as
      // shape geometry carrying the design colors
      try {
        const { exportPresentationToPptx } = await import('../src/services/pptxService.ts');
        const JSZip = (await import('jszip')).default;
        const blob = await exportPresentationToPptx(deck);
        const bytes = Buffer.from(await blob.arrayBuffer());
        const zip = await JSZip.loadAsync(bytes);
        const slide1Xml = (await zip.file('ppt/slides/slide1.xml').async('string')).toUpperCase();
        const designHex = ['0B141C', 'C4A574', '214F4A', 'FBF8F2'];
        const missingHex = designHex.filter(h => !slide1Xml.includes(`VAL="${h}"`));
        const spCount = (slide1Xml.match(/<P:SP>/g) || []).length;
        console.log(`  pptx slide1: ${bytes.byteLength}B package, ${spCount} shape+text shapes`);
        if (missingHex.length > 0 || spCount < 100) {
          console.error(
            `  FAIL: pptx export lost design shapes` +
              (missingHex.length ? ` (missing ${missingHex.join(', ')})` : '') +
              (spCount < 100 ? ` (sp=${spCount})` : '')
          );
          failures++;
        } else {
          console.log(`  ✓ pptx export carries all design colors as shape geometry`);
        }
      } catch (err) {
        console.error(`  FAIL: pptx export threw: ${err && err.stack ? err.stack : err}`);
        failures++;
      }
    }

    // Position sanity: font sizes should be plausible for slide scale
    const sizes = slides
      .flatMap(s => s.objects)
      .filter(o => o.type === 'textbox' && o.fontSize)
      .map(o => o.fontSize);
    if (sizes.length > 0) {
      const min = Math.min(...sizes);
      const max = Math.max(...sizes);
      console.log(`  font size range: ${min.toFixed(1)}–${max.toFixed(1)} px`);
    }

    console.log(`  ✓ PASS: ${name}`);
  } catch (err) {
    console.error(`  FAIL: conversion threw: ${err && err.stack ? err.stack : err}`);
    failures++;
  }
}

console.log(`\n=== RESULT: ${failures === 0 ? 'ALL PASS' : failures + ' FAILURES'} ===`);
process.exit(failures === 0 ? 0 : 1);
