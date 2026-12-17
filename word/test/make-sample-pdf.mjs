/**
 * Builds the PDF sample the PDF-to-Word checks work with.
 *
 * The file is written by hand (a PDF is a simple enough container) so the
 * sample is reproducible and its content is known exactly: two pages, a
 * coloured band, a ruled table and plain paragraphs.
 *
 * Run with: node test/make-sample-pdf.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, '..', 'samples', 'report.pdf');

const W = 595;
const H = 842;

function text(font, size, x, y, value) {
  const safe = value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  return `BT /${font} ${size} Tf ${x} ${y} Td (${safe}) Tj ET\n`;
}

function page1() {
  let c = '';
  // Coloured band across the top of the page.
  c += '0.086 0.263 0.475 rg\n';
  c += '56 742 483 64 re f\n';
  c += '1 1 1 rg\n';
  c += text('F2', 24, 72, 766, 'Quarterly Engineering Report');
  c += text('F1', 11, 72, 792, 'Platform team - Q3 review');
  c += '0 g\n';

  c += text('F2', 14, 72, 700, 'Summary');
  c += text('F1', 11, 72, 682, 'The release train shipped the document and presentation');
  c += text('F1', 11, 72, 668, 'editors on schedule, with no regressions in the suite.');

  // A ruled table with a tinted header row.
  const rows = [
    ['Milestone', 'Owner', 'Status'],
    ['Editor rewrite', 'Core team', 'Shipped'],
    ['Deck import', 'Import team', 'In review'],
    ['PDF export', 'Platform', 'Shipped']
  ];
  const colX = [72, 250, 400];
  const top = 620;
  const rowH = 26;

  c += '0.85 0.87 0.9 rg\n72 594 451 26 re f\n'; // header fill
  c += '0 g\n';
  for (let r = 0; r <= rows.length; r++) {
    const y = top - r * rowH;
    c += `72 ${y} m 523 ${y} l S\n`;
  }
  for (const x of [72, 250, 400, 523]) {
    c += `${x} ${top - rows.length * rowH} m ${x} ${top} l S\n`;
  }

  rows.forEach((row, r) => {
    row.forEach((cell, col) => {
      c += text(r === 0 ? 'F2' : 'F1', 10, colX[col] + 8, top - r * rowH - 17, cell);
    });
  });

  c += text('F2', 14, 72, 496, 'Next steps');
  c += text('F1', 11, 72, 478, 'Ship the collaboration foundations and the shared template gallery.');
  return c;
}

function page2() {
  let c = '';
  c += '0.086 0.263 0.475 rg\n56 742 483 64 re f\n';
  c += '1 1 1 rg\n';
  c += text('F2', 24, 72, 766, 'Appendix');
  c += '0 g\n';

  c += text('F2', 14, 72, 700, 'Measurement');
  const body = [
    'Conversion keeps the source text intact: every paragraph of the original',
    'document is carried over, including the tables and the page geometry.',
    'The second page exists so that multi-page behaviour can be checked.',
    'Each page is reproduced with the same fonts, rules and colours as the',
    'source, which is what the visual fidelity mode promises.'
  ];
  body.forEach((line, i) => {
    c += text('F1', 11, 72, 680 - i * 16, line);
  });
  return c;
}

const objects = [];
objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
objects[2] = '<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>';
objects[3] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /Font << /F1 5 0 R /F2 7 0 R >> >> /Contents 4 0 R >>';
objects[4] = null; // content stream, filled below
objects[5] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
objects[6] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /Font << /F1 5 0 R /F2 7 0 R >> >> /Contents 8 0 R >>';
objects[7] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';
objects[8] = null; // content stream, filled below

const c1 = page1();
const c2 = page2();
objects[4] = `<< /Length ${Buffer.byteLength(c1)} >>\nstream\n${c1}endstream`;
objects[8] = `<< /Length ${Buffer.byteLength(c2)} >>\nstream\n${c2}endstream`;

let pdf = '%PDF-1.4\n';
const offsets = [];
for (let i = 1; i < objects.length; i++) {
  offsets[i] = Buffer.byteLength(pdf);
  pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`;
}

const xrefOffset = Buffer.byteLength(pdf);
pdf += `xref\n0 ${objects.length}\n`;
pdf += '0000000000 65535 f \n';
for (let i = 1; i < objects.length; i++) {
  pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
}
pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, pdf, 'latin1');
console.log(`wrote ${OUT} (${fs.statSync(OUT).size} bytes)`);
