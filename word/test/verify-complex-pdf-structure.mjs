/** Compare extracted Word content with the text in the complex PDF fixture.
 * Run after make-complex-pdf.py with:
 * node --import tsx word/test/verify-complex-pdf-structure.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { runPdfConversionPipeline } from '../src/services/pdfConversion/pipeline.ts';
import { adaptIrToWordDocument } from '../src/services/pdfConversion/nativeAdapter.ts';

const root = path.dirname(fileURLToPath(import.meta.url));
const input = path.join(root, '..', 'samples', 'complex-layout.pdf');
const bytes = new Uint8Array(fs.readFileSync(input));
if (bytes.byteLength === 0) throw new Error(`Complex fixture is missing or empty: ${input}`);
// pdf.js transfers its input buffer to the worker, so keep an independent copy
// for the converter below.
const pdf = await pdfjs.getDocument({ data: bytes.slice(), useSystemFonts: true }).promise;
let source = '';
for (let n = 1; n <= pdf.numPages; n++) {
  const page = await pdf.getPage(n);
  const text = await page.getTextContent();
  source += text.items.map(item => ('str' in item ? item.str : '')).join(' ') + ' ';
}

const converted = await runPdfConversionPipeline(bytes, 'complex-layout.pdf', { mode: 'extract-text' });
const tokens = text => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
const expected = tokens(source);
const available = new Map();
for (const token of tokens(converted.rawText)) available.set(token, (available.get(token) || 0) + 1);
const found = expected.reduce((count, token) => {
  const left = available.get(token) || 0;
  if (!left) return count;
  available.set(token, left - 1);
  return count + 1;
}, 0);
const coverage = expected.length ? found / expected.length : 1;
const html = converted.html;
const htmlText = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').toLowerCase();
const orderOk = htmlText.indexOf('left column start') < htmlText.indexOf('right column start');
const checks = [
  ['source text coverage >= 95%', coverage >= 0.95, `${Math.round(coverage * 100)}% (${found}/${expected.length} words)`],
  ['reading order places left column before right column', orderOk, 'left-to-right column sequence'],
  ['table is editable', /<table\b/i.test(html) && /<td\b/i.test(html), `${(html.match(/<table\b/gi) || []).length} table(s)`],
  ['embedded image is retained', /<img\b/i.test(html), `${(html.match(/<img\b/gi) || []).length} image(s)`],
];

// Isolate the adapter ordering case: table elements are collected first, so a
// second list must use its own y coordinate when the final element list sorts.
const paragraph = (type, y, text) => ({
  type, bbox: { x: 40, y, width: 200, height: 14 }, lines: [], text,
  align: 'left', fontSize: 10, fontWeight: 'normal', fontStyle: 'normal',
  fontFamily: 'Arial', color: '#111111', ...(type === 'li' ? { listType: 'number' } : {})
});
const ordered = adaptIrToWordDocument({
  title: 'List ordering', pages: [{
    pageNumber: 1, widthPt: 595, heightPt: 842, orientation: 'portrait',
    paragraphs: [paragraph('li', 100, '1. First task'), paragraph('p', 160, 'Between the lists'), paragraph('li', 300, '2. Final task')],
    tables: [{
      bbox: { x: 40, y: 220, width: 200, height: 40 }, colWidths: [200], hasBorders: true,
      rowCount: 1, colCount: 1,
      rows: [{ cells: [{ rowIndex: 0, colIndex: 0, rowSpan: 1, colSpan: 1,
        bbox: { x: 40, y: 220, width: 200, height: 40 }, text: 'Middle table', paragraphs: [] }] }]
    }],
    images: [], shapes: [], isScanned: false, rawText: 'First task Between the lists Middle table Final task', warnings: []
  }], totalWords: 9, totalPages: 1, warnings: [], detectedPageSize: 'A4', detectedOrientation: 'portrait',
  metadata: { hasOcr: false, ocrLanguagesUsed: [] }
}, 'extract-text');
const orderedText = ordered.html;
const firstTaskPos = orderedText.indexOf('First task');
const middleTablePos = orderedText.indexOf('Middle table');
const finalTaskPos = orderedText.indexOf('Final task');
checks.push(['separate list blocks retain their position around the table', firstTaskPos >= 0 && firstTaskPos < middleTablePos && middleTablePos < finalTaskPos, `positions ${firstTaskPos}, ${middleTablePos}, ${finalTaskPos}`]);
for (const [name, ok, detail] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
if (checks.some(([, ok]) => !ok)) process.exitCode = 1;
