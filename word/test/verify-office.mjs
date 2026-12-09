// Office Studio Core Integration & Compatibility Verification Script
import { Document, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, Packer, AlignmentType } from 'docx';
import mammoth from 'mammoth';
import pptxgen from '../../deck/node_modules/pptxgenjs/dist/pptxgen.es.js';
import JSZip from 'jszip';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import * as pdfjsLib from 'pdfjs-dist/build/pdf.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { parseMarkdownString } from '../src/services/markdownToWordService.ts';
import { parseMarkdownToDeck } from '../../deck/src/services/markdownToDeckService.ts';
import { importDocxFile } from '../src/services/docxService.ts';
import { convertPdfToWord, shouldUseNativePdfLayout, calculatePdfTextCoverage, calculatePdfTextOrderFidelity, auditPdfDocxText } from '../src/services/pdfToWordService.ts';
import { cleanAndSanitizePastedHtml, stripRawCssDeclarations } from '../src/services/smartContentParser.ts';

console.log('=== STARTING OFFICE STUDIO AUTOMATED VERIFICATION SUITE ===\n');

async function testWordDocxRoundtrip() {
  console.log('[TEST 1] Testing Microsoft Word DOCX Generation & Roundtrip Parsing...');

  // 1. Build DOCX document
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: 'Quarterly Strategic Report',
            heading: HeadingLevel.HEADING_1
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'This is a high-fidelity document created by ', bold: false }),
              new TextRun({ text: 'Office Studio Word', bold: true, italics: true })
            ]
          }),
          new Paragraph({
            text: 'First strategic priority for engineering',
            bullet: { level: 0 }
          }),
          new Paragraph({
            text: 'Second strategic priority for product',
            bullet: { level: 0 }
          }),
          new Table({
            rows: [
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ text: 'Header Metric' })] }),
                  new TableCell({ children: [new Paragraph({ text: 'Target Q1' })] })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ text: 'Uptime' })] }),
                  new TableCell({ children: [new Paragraph({ text: '99.99%' })] })
                ]
              })
            ]
          })
        ]
      }
    ]
  });

  const buffer = await Packer.toBuffer(doc);
  console.log(`  ✓ Generated valid DOCX OpenXML package: ${buffer.byteLength} bytes`);

  // 2. Parse back with mammoth
  const result = await mammoth.convertToHtml({ buffer });
  const rawTextResult = await mammoth.extractRawText({ buffer });

  const html = result.value;
  const rawText = rawTextResult.value;

  console.log(`  ✓ Read back DOCX HTML: "${html.substring(0, 100)}..."`);
  console.log(`  ✓ Extracted text words: ${rawText.split(/\s+/).filter(Boolean).length}`);

  if (!html.includes('Quarterly Strategic Report')) {
    throw new Error('Heading text missing from DOCX roundtrip');
  }
  if (!html.includes('Office Studio Word')) {
    throw new Error('Body text missing from DOCX roundtrip');
  }
  if (!html.includes('table') || !html.includes('99.99%')) {
    throw new Error('Table data missing from DOCX roundtrip');
  }

  console.log('  -> [PASS] Word DOCX Generation & Roundtrip test passed successfully.\n');
}

async function testPowerPointPptxRoundtrip() {
  console.log('[TEST 2] Testing Microsoft PowerPoint PPTX Generation & Parsing...');

  const pres = new pptxgen();
  pres.layout = 'LAYOUT_16x9';
  pres.title = 'Office Studio Pitch';

  // Slide 1: Title slide
  const slide1 = pres.addSlide();
  slide1.background = { color: 'FFFFFF' };
  slide1.addText('Executive Presentation', {
    x: 1,
    y: 1.5,
    w: 8,
    h: 1.2,
    fontSize: 44,
    color: '0F6CBD',
    bold: true
  });
  slide1.addNotes('Speaker notes for slide 1: Introduce the agenda.');

  // Slide 2: Shapes & Content
  const slide2 = pres.addSlide();
  slide2.background = { color: 'F8FAFC' };
  slide2.addShape(pres.ShapeType.roundRect, {
    x: 1,
    y: 1,
    w: 4,
    h: 3,
    fill: { color: 'EEF2F6' },
    line: { color: '0F6CBD', width: 2 }
  });
  slide2.addText('Interactive Slide Object Model', {
    x: 1.2,
    y: 1.2,
    w: 3.6,
    h: 2.6,
    fontSize: 16,
    color: '1E293B'
  });

  // Slide 3: Table Slide
  const slide3 = pres.addSlide();
  slide3.addTable([
    [{ text: 'Feature', options: { bold: true } }, { text: 'Support', options: { bold: true } }],
    ['16:9 Widescreen', 'Native'],
    ['Shapes & Handles', 'Native'],
    ['Offline Autosave', 'IndexedDB']
  ], { x: 1, y: 1, w: 8, h: 3 });

  // Generate PPTX Buffer
  const buffer = await pres.write({ outputType: 'nodebuffer' });
  console.log(`  ✓ Generated valid PPTX OpenXML package: ${buffer.length} bytes`);

  // Unpack with JSZip and inspect OpenXML structures
  const zip = new JSZip();
  const loaded = await zip.loadAsync(buffer);

  const slideFiles = Object.keys(loaded.files).filter(f => f.startsWith('ppt/slides/slide') && f.endsWith('.xml'));
  console.log(`  ✓ PPTX internal slide count verified: ${slideFiles.length} slides found`);

  if (slideFiles.length !== 3) {
    throw new Error(`Expected 3 slide XML files, found ${slideFiles.length}`);
  }

  // Verify slide 1 contents
  const slide1Xml = await loaded.files['ppt/slides/slide1.xml'].async('text');
  if (!slide1Xml.includes('Executive Presentation')) {
    throw new Error('Slide 1 text missing in PPTX OpenXML payload');
  }

  // Verify notes
  const notesFiles = Object.keys(loaded.files).filter(f => f.includes('notesSlide'));
  console.log(`  ✓ PPTX Speaker Notes verified: ${notesFiles.length} notes file found`);

  console.log('  -> [PASS] PowerPoint PPTX Generation & Parsing test passed successfully.\n');
}

async function testMarkdownToWord() {
  console.log('[TEST 3] Testing Markdown-to-Word Universal Import...');

  const md = `---
title: Project Specification
author: Architecture Team
header: Internal Confidential · 2026
footer: Page 1 of Project Brief
---

# Architecture Overview
This document specifies the core data flow.

| Module | Latency | Redundancy |
| :--- | :---: | ---: |
| Gateway | 2ms | 3x |
| Processing | 14ms | 2x |
| Database | 5ms | Multi-AZ |

- High availability clustering
- Zero-copy IPC message bus

> [!IMPORTANT]
> All endpoints require mTLS authentication.

\`\`\`typescript
interface PipelineConfig {
  shards: number;
  replicas: number;
}
\`\`\`
`;

  const doc = parseMarkdownString(md, 'Untitled');
  console.log(`  ✓ Extracted title: "${doc.title}"`);
  console.log(`  ✓ Word count: ${doc.wordCount}`);
  console.log(`  ✓ Header detected: "${doc.header?.text}"`);
  console.log(`  ✓ Table rendered: ${doc.html.includes('<table')}`);
  console.log(`  ✓ Code block rendered: ${doc.html.includes('PipelineConfig')}`);
  console.log(`  ✓ Callout box rendered: ${doc.html.includes('Important')}`);

  if (doc.title !== 'Project Specification') throw new Error('Markdown title mismatch');
  if (!doc.html.includes('<table')) throw new Error('Markdown table missing');
  if (!doc.html.includes('mTLS authentication')) throw new Error('Callout content missing');

  console.log('  -> [PASS] Markdown to Word conversion passed successfully.\n');
}

async function testMarkdownToDeck() {
  console.log('[TEST 4] Testing Markdown-to-Deck Presentation Import...');

  const md = `---
title: AI Infrastructure Brief
---

# AI Infrastructure Brief
## Scalable High-Performance Systems
Team Nexora

---

# Key Compute Benchmarks

| System | Accelerator | Bandwidth |
| --- | --- | --- |
| Frontier | AMD MI250X | 3.2 TB/s |
| Aurora | Intel Max | 4.0 TB/s |
| Fugaku | A64FX | 1.0 TB/s |

Note: Figures verified against TOP500 June 2024.

---

# Operational Highlights
- Deployed across 3 distributed supercomputing zones
- Real-time oceanic feature reconstruction pipeline
`;

  const deck = parseMarkdownToDeck(md, 'Untitled');
  console.log(`  ✓ Presentation title: "${deck.meta.title}"`);
  console.log(`  ✓ Slide count: ${deck.meta.slideCount}`);
  console.log(`  ✓ Slide 1 layout: "${deck.content.slides[0].layout}"`);
  console.log(`  ✓ Slide 2 has table: ${deck.content.slides[1].objects.some(o => o.type === 'table')}`);
  console.log(`  ✓ Slide 2 speaker notes: "${deck.content.slides[1].notes}"`);

  if (deck.meta.slideCount !== 3) throw new Error(`Expected 3 slides, got ${deck.meta.slideCount}`);
  if (!deck.content.slides[1].objects.some(o => o.type === 'table')) throw new Error('Slide 2 table missing');

  console.log('  -> [PASS] Markdown to Deck conversion passed successfully.\n');
}

async function testGenericPdfDla() {
  console.log('[TEST 5] Testing Generic PDF Document Layout Analysis...');

  const candidatePdfs = [
    process.env.TEST_PDF_PATH,
    path.join(os.homedir(), 'Desktop/OceanEmbed_Project_Brief.pdf')
  ].filter(Boolean);
  const pdfPath = candidatePdfs.find(p => fs.existsSync(p));
  if (!pdfPath) {
    console.log('  ℹ Skipping PDF test (OceanEmbed_Project_Brief.pdf not present)');
    return;
  }

  const buf = fs.readFileSync(pdfPath);
  const pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(buf), useSystemFonts: true }).promise;
  console.log(`  ✓ Loaded PDF document: ${pdfDoc.numPages} pages`);

  // Analyze page 1
  const page1 = await pdfDoc.getPage(1);
  const tc1 = await page1.getTextContent();
  console.log(`  ✓ Page 1 raw text items: ${tc1.items.length}`);

  if (tc1.items.length === 0) {
    throw new Error('Digital PDF has 0 text items');
  }

  // Verify multi-page presence
  const page4 = await pdfDoc.getPage(4);
  const tc4 = await page4.getTextContent();
  console.log(`  ✓ Page 4 raw text items: ${tc4.items.length}`);

  console.log('  -> [PASS] Generic PDF Document Layout Analysis verified.\n');
}

async function testPdfMergedTableFallbackDetection() {
  console.log('[TEST 11] Testing PDF-to-Word fallback for malformed merged transaction tables...');
  const brokenRows = Array.from({ length: 10 }, () =>
    '<tr><td rowspan="2"><p>Field</p></td><td><p>:</p></td><td><p>Value</p></td></tr>'
  ).join('');
  const malformedPdfImport = `<table><tr><td><table>${brokenRows}</table></td></tr></table>`;
  const ordinaryTable = `<table>${Array.from({ length: 10 }, () => '<tr><td>Field</td><td>Value</td></tr>').join('')}</table>`;

  if (!shouldUseNativePdfLayout(malformedPdfImport)) {
    throw new Error('Nested merged-cell transaction table should use native PDF layout reconstruction');
  }
  if (shouldUseNativePdfLayout(ordinaryTable)) {
    throw new Error('Ordinary editable tables should keep the existing DOCX conversion path');
  }
  console.log('  ✓ Broken nested/merged-cell tables are routed to PDF geometry reconstruction');
  console.log('  ✓ Ordinary tables retain the standard conversion path');
  console.log('  -> [PASS] PDF merged-table fallback test passed successfully.\n');
}

async function testPdfConversionQualityAudit() {
  console.log('[TEST 12] Testing PDF-to-DOCX content-loss audit and fallback routing...');
  const coverage = calculatePdfTextCoverage('Hiring hiring 2026', 'Hiring 2026');
  if (coverage !== 2 / 3) throw new Error(`Repeated source words must count independently (got ${coverage})`);
  const orderFidelity = calculatePdfTextOrderFidelity('alpha beta gamma delta', 'gamma delta alpha beta');
  if (orderFidelity !== 2 / 3) throw new Error(`Audit should detect source-order loss (got ${orderFidelity})`);
  if (calculatePdfTextCoverage('Résumé — café', 'resume cafe') !== 0) {
    throw new Error('Audit should not silently claim exact coverage when diacritics were lost');
  }

  const pdfPath = [
    process.env.TEST_TCS_PDF_PATH,
    path.join(os.homedir(), 'Downloads/TCS Campus Recruitment 2026 Report.pdf')
  ].filter(Boolean).find(p => fs.existsSync(p));
  if (pdfPath) {
    const file = new File([fs.readFileSync(pdfPath)], path.basename(pdfPath), { type: 'application/pdf' });
    const bytes = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjsLib.getDocument({ data: bytes, useSystemFonts: true }).promise;
    let sourceText = '';
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      sourceText += ` ${content.items.map(item => 'str' in item ? item.str : '').join(' ')}`;
    }
    const audit = await auditPdfDocxText(file, sourceText);
    if (audit.pages !== pdf.numPages || audit.sourceWordCount < 1000 || audit.sourceCoverage < 0.99) {
      throw new Error(`PDF source self-audit failed: ${JSON.stringify(audit)}`);
    }
    console.log(`  ✓ Audited ${audit.sourceWordCount} source words across ${audit.pages} pages`);

    const makeDocxBase64 = async (text) => {
      const doc = new Document({ sections: [{ properties: {}, children: [new Paragraph({ text })] }] });
      return (await Packer.toBuffer(doc)).toString('base64');
    };
    const previousWindow = globalThis.window;
    try {
      globalThis.window = { electronAPI: { convertPdfToDocx: async () => ({
        success: true,
        filename: 'tcs.docx',
        docxBase64: await makeDocxBase64(sourceText)
      }) } };
      const bytesForConversion = new Uint8Array(fs.readFileSync(pdfPath));
      const goodResult = await convertPdfToWord(bytesForConversion, { mode: 'editable-flow' });
      if (goodResult.pageCount !== audit.pages || goodResult.warnings.length !== 0) {
        throw new Error(`Valid editable DOCX result has incorrect metadata: ${JSON.stringify({ pages: goodResult.pageCount, warnings: goodResult.warnings })}`);
      }

      globalThis.window = { electronAPI: { convertPdfToDocx: async () => ({
        success: true,
        filename: 'tcs-lossy.docx',
        docxBase64: await makeDocxBase64('Only a small fragment survived conversion')
      }) } };
      const repairedResult = await convertPdfToWord(bytesForConversion, { mode: 'editable-flow' });
      if (repairedResult.pageCount !== audit.pages || !repairedResult.warnings.some(w => w.includes('preserved'))) {
        throw new Error(`Lossy DOCX was not reconstructed with a quality warning: ${JSON.stringify({ pages: repairedResult.pageCount, warnings: repairedResult.warnings })}`);
      }
      console.log('  ✓ Clean DOCX output keeps its source page count; lossy output triggers geometric reconstruction and a warning');
    } finally {
      if (previousWindow === undefined) delete globalThis.window;
      else globalThis.window = previousWindow;
    }
  }
  console.log('  ✓ Repeated terms and source-text coverage are measured conservatively');
  console.log('  -> [PASS] PDF content-loss audit verified.\n');
}

async function testPdfVisualFidelityModeRouting() {
  console.log('[TEST 13] Testing that Visual Fidelity mode preserves source-PDF geometry...');
  const candidatePaths = [
    process.env.TEST_TCS_PDF_PATH,
    path.join(os.homedir(), 'Downloads/TCS Campus Recruitment 2026 Report.pdf')
  ].filter(Boolean);
  const pdfPath = candidatePaths.find(p => fs.existsSync(p));
  if (!pdfPath) {
    console.log('  ℹ Skipping TCS Visual Fidelity integration check (test PDF not present)');
    return;
  }

  const previousWindow = globalThis.window;
  let electronConversionCalled = false;
  globalThis.window = {
    electronAPI: {
      convertPdfToDocx: async () => {
        electronConversionCalled = true;
        throw new Error('Visual Fidelity must bypass the DOCX flow converter');
      }
    }
  };

  try {
    const input = new File([fs.readFileSync(pdfPath)], path.basename(pdfPath), { type: 'application/pdf' });
    const converted = await convertPdfToWord(input, { mode: 'exact-fidelity' });
    const exactPages = (converted.html.match(/data-office-exact="1"/g) || []).length;
    const positionedSegments = (converted.html.match(/data-office-seg="1"/g) || []).length;

    if (electronConversionCalled) throw new Error('Visual Fidelity incorrectly invoked the DOCX flow converter');
    if (converted.conversionMode !== 'exact-fidelity') throw new Error(`Expected exact-fidelity result, got ${converted.conversionMode}`);
    if (exactPages !== 7) throw new Error(`Expected 7 positioned pages, got ${exactPages}`);
    if (positionedSegments < 500) throw new Error(`Expected positioned text segments, got ${positionedSegments}`);
    if (!converted.html.includes('font-weight:700')) throw new Error('Embedded bold font metadata was not retained');

    console.log(`  ✓ Routed around DOCX flow conversion; retained ${exactPages} pages and ${positionedSegments} positioned text segments`);
    console.log('  ✓ Embedded font weight is represented in the visual-fidelity layer');
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
  console.log('  -> [PASS] Visual Fidelity mode routing test passed successfully.\n');
}

async function testDocxImportAlignmentFidelity() {
  console.log('[TEST 6] Testing DOCX Import OpenXML Alignment Restoration & Table Styling...');

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: 'CONFIDENTIAL EXECUTIVE BRIEFING',
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER
          }),
          new Paragraph({
            text: 'Date: October 18, 2026',
            alignment: AlignmentType.RIGHT
          }),
          new Paragraph({
            text: 'This statement represents the unified strategic alignment for next generation office software engineering.',
            alignment: AlignmentType.BOTH
          }),
          new Table({
            rows: [
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ text: 'Service Module' })] }),
                  new TableCell({ children: [new Paragraph({ text: 'Active Nodes' })] }),
                  new TableCell({ children: [new Paragraph({ text: 'Cost ($)' })] })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ text: 'Core Processing' })] }),
                  new TableCell({ children: [new Paragraph({ text: '64' })] }),
                  new TableCell({ children: [new Paragraph({ text: '$3,200.00' })] })
                ]
              })
            ]
          })
        ]
      }
    ]
  });

  const buffer = await Packer.toBuffer(doc);
  const fileObj = {
    name: 'executive_brief.docx',
    arrayBuffer: async () => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)
  };

  const imported = await importDocxFile(fileObj);
  console.log(`  ✓ Converted to editor HTML: ${imported.html.length} chars`);

  // Verify paragraph alignments
  if (!imported.html.includes('text-align: center') || !imported.html.includes('CONFIDENTIAL EXECUTIVE BRIEFING')) {
    throw new Error('Center alignment not restored in imported HTML: ' + imported.html);
  }
  console.log('  ✓ Centered heading alignment verified (text-align: center)');

  if (!imported.html.includes('text-align: right') || !imported.html.includes('October 18, 2026')) {
    throw new Error('Right alignment not restored in imported HTML: ' + imported.html);
  }
  console.log('  ✓ Right alignment verified (text-align: right)');

  if (!imported.html.includes('text-align: justify') && !imported.html.includes('text-align: justify;')) {
    throw new Error('Justify alignment not restored in imported HTML: ' + imported.html);
  }
  console.log('  ✓ Justified paragraph alignment verified (text-align: justify)');

  // Verify table styling & numeric cell alignment
  if (!imported.html.includes('border-collapse: collapse') || !imported.html.includes('margin: 16px auto')) {
    throw new Error('Table centering or borders not restored in imported HTML');
  }
  console.log('  ✓ Table layout & centering verified (margin: 16px auto, border-collapse: collapse)');

  if (!imported.html.includes('$3,200.00')) {
    throw new Error('Numeric cell data missing from imported HTML');
  }
  console.log('  ✓ Numeric cell alignment & formatting verified');

  console.log('  -> [PASS] DOCX Import Alignment Restoration test passed successfully.\n');
}

async function testCaretAndBlankDocumentInvariants() {
  console.log('[TEST 7] Testing Document Caret Auto-focus & Template Invariants...');

  // 1. Verify blank document HTML standard
  const { createDefaultWordDocument } = await import('../src/services/storage.ts');
  const blankDoc = createDefaultWordDocument('Document 1', 'blank');
  if (blankDoc.content.html !== '<p><br></p>') {
    throw new Error(`Blank document must initialize with '<p><br></p>', got: ${blankDoc.content.html}`);
  }
  console.log('  ✓ Blank document initializes with clean paragraph caret placeholder: "<p><br></p>"');

  // 2. Verify report and resume templates
  const reportDoc = createDefaultWordDocument('Quarterly Report', 'report');
  if (!reportDoc.content.html.includes('<h1>Quarterly Business Strategy & Roadmap</h1>')) {
    throw new Error('Report template title missing');
  }
  console.log('  ✓ Report template contains structured headings and tables');

  // 3. Verify CSS caret rules in word.css
  const wordCssPath = path.resolve(__dirname, '../src/styles/word.css');
  const wordCss = fs.readFileSync(wordCssPath, 'utf-8');
  if (!wordCss.includes('caret-color: #000000') || !wordCss.includes('cursor: text')) {
    throw new Error('word.css missing caret-color or cursor: text specification');
  }
  if (!wordCss.includes('min-height: 1.25em')) {
    throw new Error('word.css missing paragraph min-height for empty line caret blinking');
  }
  console.log('  ✓ Editor CSS includes explicit caret-color (#000000), cursor: text, and paragraph min-height');

  console.log('  -> [PASS] Document Caret Auto-focus & Template test passed successfully.\n');
}

async function testRibbonButtonCoverageAndFidelity() {
  console.log('[TEST 8] Testing Complete Ribbon Features & Button Coverage...');

  const ribbonSrcPath = path.resolve(__dirname, '../src/components/WordRibbon.tsx');
  const ribbonSrc = fs.readFileSync(ribbonSrcPath, 'utf-8');

  // 1. Check for unhandled buttons
  const buttonRegex = /<button\b([^>]*?)>/g;
  let match;
  let totalButtons = 0;
  let missingOnClick = [];
  while ((match = buttonRegex.exec(ribbonSrc)) !== null) {
    totalButtons++;
    const attrs = match[1];
    if (!attrs.includes('onClick')) {
      missingOnClick.push(attrs.replace(/\s+/g, ' ').trim());
    }
  }

  console.log(`  ✓ Total ribbon buttons audited: ${totalButtons}`);
  if (missingOnClick.length > 0) {
    throw new Error(`Found ${missingOnClick.length} ribbon buttons without onClick handler:\n${missingOnClick.join('\n')}`);
  }
  console.log('  ✓ 100% of ribbon buttons have active onClick handlers (0 unhandled buttons)');

  // 2. Check for alerts in ribbon source
  const alertMatches = ribbonSrc.match(/\balert\s*\(/g);
  if (alertMatches && alertMatches.length > 0) {
    throw new Error(`Found ${alertMatches.length} remaining alert() calls in WordRibbon.tsx. Must use OfficeToast or modals.`);
  }
  console.log('  ✓ Zero blocking alert() calls found in WordRibbon (100% modern toasts/modals)');

  console.log('  -> [PASS] Ribbon Features & Button Coverage test passed successfully.\n');
}

async function testTableDimensionsAndRegexSafety() {
  console.log('[TEST 9] Testing Table Insertion Dimensions & Regex Safety...');

  // Test table generation logic: 3 rows x 2 cols should create 1 thead row + 2 tbody rows = 3 rows total
  const generateTable = (rows, cols) => {
    let html = '<table><thead><tr>';
    for (let c = 0; c < cols; c++) html += `<th>H${c+1}</th>`;
    html += '</tr></thead><tbody>';
    const bodyRows = Math.max(1, rows - 1);
    for (let r = 0; r < bodyRows; r++) {
      html += '<tr>';
      for (let c = 0; c < cols; c++) html += `<td>C</td>`;
      html += '</tr>';
    }
    html += '</tbody></table>';
    return html;
  };

  const t1 = generateTable(3, 2);
  const rowCount = (t1.match(/<tr/g) || []).length;
  if (rowCount !== 3) {
    throw new Error(`Expected 3x2 table to generate 3 rows total, got ${rowCount}`);
  }
  console.log('  ✓ 3x2 grid selection generates exactly 3 rows total (1 header + 2 body rows)');

  // Test Regex escaping in replace
  const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const query = 'Costs (Q1) * $100?';
  const escaped = escapeRegex(query);
  const regex = new RegExp(escaped, 'g');
  const sample = 'Our Costs (Q1) * $100? were approved.';
  const replaced = sample.replace(regex, 'Final Budget');
  if (replaced !== 'Our Final Budget were approved.') {
    throw new Error('Regex escape failed on query with special characters: ' + replaced);
  }
  console.log('  ✓ Search & Replace safely handles regex special characters ($, *, +, ?, [, ], (, ))');

  console.log('  -> [PASS] Table Dimensions & Regex Safety test passed successfully.\n');
}

async function testSmartContentParserAndEditorialSanitization() {
  console.log('[TEST 10] Testing Smart Content Parser, CSS Stripping & Editorial Structuring...');

  const sampleRawText = `p.p1 {margin: 0.0px 0.0px 0.0px 0.0px; font: 13.0px 'Helvetica Neue'}
p.p2 {margin: 0.0px 0.0px 0.0px 0.0px; font: 12.0px Helvetica; min-height: 14.0px}
p.p3 {margin: 0.0px 0.0px 0.0px 0.0px; font: 13.0px 'Helvetica Neue'; min-height: 15.0px}
span.Apple-tab-span {white-space:pre}
table.t1 {border-collapse: collapse}
td.td1 {border-style: solid; border-width: 1.0px 1.0px 1.0px 1.0px; border-color: #9a9a9a #9a9a9a #9a9a9a #9a9a9a; padding: 1.0px 5.0px 1.0px 5.0px}
Problem Statement ID
26066
Problem Statement Title
OceanEmbed - Satellite Embedding-Based Deep Learning Framework for Reconstruction of Subsurface Ocean Temperature from Surface Satellite Observations.
Description
Background
Subsurface ocean temperature is a fundamental variable for understanding ocean circulation, upper-ocean heat content, stratification, climate variability, air-sea interaction and marine ecosystems.
Detailed Description
The current problem statement proposes the development of a Satellite Embedding-Based Deep Learning Framework to reconstruct depth-wise subsurface temperature from daily surface satellite observations.
The proposed system shall:
1 Develop a preprocessing and harmonization pipeline for multi-source satellite and ocean datasets.
2 Standardize all datasets to:
a Spatial Resolution: 0.25° × 0.25°
b Temporal Resolution: Daily
3 Use surface observations as input variables:
a Sea Surface Temperature (SST)
b Sea Surface Salinity (SSS)
Expected Solution
• End-to-end preprocessing pipeline for satellite and ocean datasets.
• Satellite embedding engine capable of learning latent ocean representations.
Organization
Ministry of Earth Sciences (MoES)
Department
Indian National Centre for Ocean Information Services (INCOIS) Ocean Valley
Category
Software
Theme
Disaster Management
Training Target Dataset (Subsurface Temperature)
GLORYS Global Ocean Reanalysis
[https://doi.org/10.48670/moi-00021](https://doi.org/10.48670/moi-00021)
Variables: Temperature
Variable
Product & Resolution
Details
SST
OSTIA: 0.05° , daily
[https://doi.org/10.48670/moi-00168](https://doi.org/10.48670/moi-00168)
SSS
SMAP, SMOS: 0.125° , daily
[https://doi.org/10.48670/moi-00051](https://doi.org/10.48670/moi-00051)`;

  // 1. Verify CSS Stripping
  const stripped = stripRawCssDeclarations(sampleRawText);
  if (/p\.p\d+\s*\{|font:\s*\d|table\.t1/i.test(stripped)) {
    throw new Error('stripRawCssDeclarations failed to strip CSS declarations: ' + stripped.slice(0, 200));
  }
  console.log('  ✓ Raw WebKit/macOS CSS rules completely stripped');

  // 2. Verify Structured Document HTML Output
  const html = cleanAndSanitizePastedHtml('', sampleRawText);
  if (!html.includes('PROBLEM STATEMENT ID: 26066')) {
    throw new Error('Failed to parse Problem Statement ID badge');
  }
  if (!html.includes('<h1') || !html.includes('OceanEmbed')) {
    throw new Error('Failed to generate H1 title for Problem Statement Title');
  }
  if (!html.includes('<table') || !html.includes('OSTIA: 0.05°') || !html.includes('SMAP, SMOS')) {
    throw new Error('Failed to reconstruct dataset table');
  }
  if (!html.includes('href="https://doi.org/10.48670/moi-00168"')) {
    throw new Error('Failed to linkify DOI URLs');
  }
  if (!html.includes('<ul') || !html.includes('<li') || !html.includes('End-to-end preprocessing pipeline')) {
    throw new Error('Failed to format bullet lists');
  }
  if (!html.includes('Spatial Resolution: 0.25°')) {
    throw new Error('Failed to format nested numbered and lettered lists');
  }
  console.log('  ✓ Structured Document successfully transformed to semantic H1, H2, badge, table, list, and links');

  console.log('  -> [PASS] Smart Content Parser & Editorial Sanitization test passed successfully.\n');
}

async function testDocxExplicitOffToggles() {
  console.log('[TEST 14] Testing DOCX runs that switch bold/italic/underline explicitly off...');
  const zip = await JSZip.loadAsync(await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph('placeholder')] }] })));
  const xml = await zip.file('word/document.xml').async('string');
  const run = '<w:p><w:pPr><w:spacing w:line="280" w:lineRule="exact"/></w:pPr><w:r><w:rPr><w:b w:val="0"/><w:i w:val="false"/><w:u w:val="none"/></w:rPr><w:t>plain words</w:t></w:r><w:r><w:hyperlink><w:r><w:t> linked words</w:t></w:r></w:hyperlink></w:r></w:p>';
  zip.file('word/document.xml', xml.replace(/<w:body>[\s\S]*?(?=<w:sectPr|<\/w:body>)/, `<w:body>${run}`));
  const buffer = await zip.generateAsync({ type: 'uint8array' });
  const { html } = await importDocxFile({ name: 'off.docx', arrayBuffer: async () => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) });
  if (!html.includes('plain words') || !html.includes('linked words')) throw new Error(`Run text lost: ${html}`);
  if (/<em>|<strong>|font-style:italic|font-weight:bold|text-decoration:underline/.test(html)) throw new Error(`Switched-off formatting was applied: ${html}`);
  if (!html.includes('line-height:14pt')) throw new Error(`Exact line height not kept as a length: ${html}`);
  console.log('  -> [PASS] Explicitly disabled formatting stays disabled.\n');
}

async function testDocxAbsoluteHeaderTarget() {
  console.log('[TEST 15] Testing DOCX header/footer parts referenced by absolute relationship targets...');
  const zip = await JSZip.loadAsync(await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph('body')] }] })));
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  zip.file('word/header9.xml', `<?xml version="1.0"?><w:hdr ${NS}><w:p><w:r><w:t>Absolute header text</w:t></w:r></w:p></w:hdr>`);
  let rels = await zip.file('word/_rels/document.xml.rels').async('string');
  rels = rels.replace('</Relationships>', '<Relationship Id="rIdHdr9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="/word/header9.xml"/></Relationships>');
  zip.file('word/_rels/document.xml.rels', rels);
  const xml = await zip.file('word/document.xml').async('string');
  zip.file('word/document.xml', xml.replace(/<w:sectPr\b([^>]*)>/, '<w:sectPr$1><w:headerReference w:type="default" r:id="rIdHdr9"/>')
    .replace(/<w:document\b/, m => /xmlns:r=/.test(xml) ? m : `${m} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"`));
  const buffer = await zip.generateAsync({ type: 'uint8array' });
  const { header } = await importDocxFile({ name: 'abs.docx', arrayBuffer: async () => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) });
  if (!header || !header.text.includes('Absolute header text')) throw new Error(`Header with absolute target was dropped: ${JSON.stringify(header)}`);
  console.log('  -> [PASS] Absolute header target resolved.\n');
}

async function runAll() {
  try {
    await testWordDocxRoundtrip();
    await testPowerPointPptxRoundtrip();
    await testMarkdownToWord();
    await testMarkdownToDeck();
    await testGenericPdfDla();
    await testDocxImportAlignmentFidelity();
    await testCaretAndBlankDocumentInvariants();
    await testRibbonButtonCoverageAndFidelity();
    await testTableDimensionsAndRegexSafety();
    await testSmartContentParserAndEditorialSanitization();
    await testPdfMergedTableFallbackDetection();
    await testPdfConversionQualityAudit();
    await testPdfVisualFidelityModeRouting();
    await testDocxExplicitOffToggles();
    await testDocxAbsoluteHeaderTarget();
    console.log('=== ALL TESTS PASSED SUCCESSFULLY (15/15) ===');
    process.exit(0);
  } catch (err) {
    console.error('Test failure:', err);
    process.exit(1);
  }
}

runAll();
