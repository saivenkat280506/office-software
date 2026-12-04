import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import { runPdfConversionPipeline } from '../src/services/pdfConversion/pipeline.ts';
import { importDocxFile } from '../src/services/docxService.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-fidelity-'));
const pdf = path.join(temp, 'synthetic.pdf');
const python = path.resolve(root, '../conversion_service/.venv/bin/python3');
const converter = path.resolve(root, '../conversion_service/convert_pdf_to_docx.py');

function tokens(text) {
  return (text.toLocaleLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) || []);
}

function sequenceRatio(a, b) {
  const left = tokens(a), right = tokens(b);
  let previous = new Uint32Array(right.length + 1);
  for (const token of left) {
    const current = new Uint32Array(right.length + 1);
    for (let j = 1; j <= right.length; j++) {
      current[j] = token === right[j - 1]
        ? previous[j - 1] + 1
        : Math.max(previous[j], current[j - 1]);
    }
    previous = current;
  }
  return (2 * previous[right.length]) / Math.max(1, left.length + right.length);
}

function assert(ok, message) {
  if (!ok) throw new Error(message);
  console.log(`✓ ${message}`);
}

try {
  const openXmlFixture = await Packer.toBuffer(new Document({ sections: [{ children: [
    new Paragraph({ text: 'Bullet item', bullet: { level: 0 } }),
    new Paragraph({ children: [new TextRun('CO'), new TextRun({ text: '2', subScript: true }),
      new TextRun(' plus x'), new TextRun({ text: '2', superScript: true })] })
  ] }] }));
  const importedFixture = await importDocxFile(new File([openXmlFixture], 'formatting.docx'));
  assert(/<ul\b/i.test(importedFixture.html) && !/<ol\b/i.test(importedFixture.html),
    'DOCX numbering.xml bullet format imports as a bulleted list');
  assert(importedFixture.html.includes('vertical-align:sub') && importedFixture.html.includes('vertical-align:super'),
    'DOCX superscript and subscript runs retain vertical alignment');

  execFileSync(python, [path.join(here, 'make-pdf-fidelity-fixture.py'), pdf], { stdio: 'inherit' });
  const source = fs.readFileSync(path.join(temp, 'synthetic.txt'), 'utf8');
  assert(/\btechniques\b/i.test(source), 'fixture source contains a positioned no-space word');
  const pythonDocx = path.join(temp, 'python.docx');
  execFileSync(python, [converter, pdf, pythonDocx], { stdio: 'inherit' });
  const pythonBytes = fs.readFileSync(pythonDocx);
  const importedPython = await importDocxFile(new File([pythonBytes], 'synthetic.docx'));
  const pythonRatio = sequenceRatio(source, importedPython.rawText);
  assert(pythonRatio >= 0.97, `Python DOCX sequence fidelity ${pythonRatio.toFixed(3)} >= 0.970`);
  assert(/\btechniques\b/i.test(importedPython.rawText) && !/\btech\s+niques\b/i.test(importedPython.rawText),
    'Python DOCX joins individually positioned word fragments');
  assert(!/\blow\s+-\s*cost\b/i.test(importedPython.rawText), 'Python DOCX keeps hyphenated words joined');
  const pythonBreaks = (importedPython.html.match(/office-explicit-page-break/g) || []).length;
  assert(pythonBreaks >= 2, `Python DOCX import preserves three pages (${pythonBreaks} page breaks)`);
  const logoTag = importedPython.html.match(/<img\b[^>]*>/i)?.[0] || '';
  const logoWidth = Number(logoTag.match(/\bwidth="([\d.]+)"/)?.[1] || 0);
  assert(logoWidth > 0 && Math.abs(logoWidth * 0.75 - 24) <= 24 * 0.05,
    'Python DOCX import keeps the synthetic logo within 5% of its PDF width');

  const tjPdf = path.join(temp, 'synthetic-tj.pdf');
  const tjSource = fs.readFileSync(path.join(temp, 'synthetic-tj.txt'), 'utf8');
  assert(tjSource.trim().split(/\s+/).length === 11,
    'TJ fixture uses PyMuPDF-synthesized spaces between words in one text object');
  const tjDocx = path.join(temp, 'synthetic-tj.docx');
  execFileSync(python, [converter, tjPdf, tjDocx], { stdio: 'inherit' });
  const importedTj = await importDocxFile(new File([fs.readFileSync(tjDocx)], 'synthetic-tj.docx'));
  assert(sequenceRatio(tjSource, importedTj.rawText) >= 0.97 &&
    importedTj.rawText.toLocaleLowerCase().includes('the quick brown fox'),
  'Python pdf2docx path restores TJ-array word spaces in source order');

  const jsResult = await runPdfConversionPipeline(new Uint8Array(fs.readFileSync(pdf)), 'synthetic.pdf', { mode: 'extract-text' });
  const jsRatio = sequenceRatio(source, jsResult.rawText);
  assert(jsRatio >= 0.97, `JS pipeline sequence fidelity ${jsRatio.toFixed(3)} >= 0.970`);
  assert(/\btechniques\b/i.test(jsResult.rawText) && !/\btech\s+niques\b/i.test(jsResult.rawText),
    'JS pipeline joins individually positioned word fragments');
  assert(!/\blow\s+-\s*cost\b/i.test(jsResult.rawText), 'JS pipeline keeps hyphenated words joined');
  assert(jsResult.pageCount === 3, 'JS editable conversion retains all three PDF pages');
  assert((jsResult.html.match(/office-page-break/g) || []).length === 2,
    'JS editable conversion emits a page break between source pages');
  assert(/<img\b[^>]*style="[^"]*width:24(?:\.00)?pt/i.test(jsResult.html),
    'JS editable conversion keeps the synthetic logo at its source width');

  const exact = await runPdfConversionPipeline(new Uint8Array(fs.readFileSync(pdf)), 'synthetic.pdf', { mode: 'exact-fidelity' });
  assert(exact.pageCount === 3 && (exact.html.match(/data-office-exact="1"/g) || []).length === 3,
    'exact mode creates one page container per source page');
  console.log('PDF fidelity regression checks passed.');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
