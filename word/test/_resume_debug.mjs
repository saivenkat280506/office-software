import fs from 'fs';
import { importDocxFile } from '../src/services/docxService.ts';
import { shouldUseNativePdfLayout, auditPdfDocxText, calculatePdfTextCoverage } from '../src/services/pdfToWordService.ts';

const docxPath = process.env.DOCX_PATH;
const pdfPath = process.env.PDF_PATH;

const buf = fs.readFileSync(docxPath);
const file = new File([buf], 'saivenkat_resume.docx', {
  type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
});

const imported = await importDocxFile(file);
console.log(JSON.stringify({
  title: imported.title,
  wordCount: imported.wordCount,
  rawTextLen: imported.rawText?.length,
  htmlLen: imported.html?.length,
  htmlStart: imported.html?.slice(0, 300),
  rawStart: imported.rawText?.slice(0, 200),
  nativeLayout: shouldUseNativePdfLayout(imported.html),
  tableCount: (imported.html.match(/<table\b/gi) || []).length
}, null, 2));

const pdfBuf = new Uint8Array(fs.readFileSync(pdfPath));
const quality = await auditPdfDocxText(pdfBuf, imported.rawText);
console.log(JSON.stringify({ quality, coverage: calculatePdfTextCoverage(imported.rawText, imported.rawText) }, null, 2));
