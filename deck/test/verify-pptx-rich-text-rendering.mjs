import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import JSZip from 'jszip';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DOMParser as XmlDOMParser } from '@xmldom/xmldom';
import { build } from 'vite';

class DOMParser extends XmlDOMParser {
  parseFromString(...args) {
    const doc = super.parseFromString(...args);
    const visit = node => {
      if (!node || node.nodeType !== 1) return;
      const proto = Object.getPrototypeOf(node);
      if (!Object.hasOwn(proto, 'children')) Object.defineProperty(proto, 'children', { configurable: true, get() { return Array.from(this.childNodes || []).filter(child => child.nodeType === 1); } });
      if (!proto.querySelector) proto.querySelector = function (selector) { const name = selector.replace(/^.*:/, ''); return this.getElementsByTagNameNS('*', name)[0] || null; };
      Array.from(node.childNodes || []).forEach(visit);
    };
    visit(doc.documentElement);
    return doc;
  }
}
globalThis.DOMParser = DOMParser;

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, '.pptx-rich-render-build');
await build({ configFile: path.join(root, 'vite.config.ts'), build: { ssr: path.join(root, 'src/services/pptxService.ts'), outDir, emptyOutDir: true, rollupOptions: { output: { format: 'es' } } } });
await build({ configFile: path.join(root, 'vite.config.ts'), build: { ssr: path.join(root, 'src/components/ObjectRenderer.tsx'), outDir, emptyOutDir: false, rollupOptions: { output: { format: 'es' } } } });
const service = await import(pathToFileURL(path.join(outDir, 'pptxService.js')).href);
const { ObjectRenderer } = await import(pathToFileURL(path.join(outDir, 'ObjectRenderer.js')).href);

const runs = [
  [{ text: 'Lead', bold: true, color: '#ffffff' }, { text: '', break: true }, { text: 'continued' }],
  [{ text: 'Second paragraph' }]
];
const bullets = [{ char: '➢' }, { char: '➢' }];
for (const type of ['textbox', 'shape']) {
  const markup = renderToStaticMarkup(React.createElement(ObjectRenderer, {
    object: { id: type, type, x: 0, y: 0, width: 300, height: 120, rotation: 0, zIndex: 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0, text: 'Lead\ncontinued\nSecond paragraph', textRuns: runs, paragraphBullets: bullets, fontColor: '#ffffff', fontSize: 18, shapeType: 'rectangle' },
    isSelected: false,
    onSelect: () => {}
  }));
  assert.equal((markup.match(/data-text-paragraph="true"/g) || []).length, 2, `${type}: one block per paragraph`);
  assert.match(markup, /font-weight:700/, `${type}: bold run is retained`);
  assert.equal((markup.match(/data-bullet-marker="true"/g) || []).length, 2, `${type}: bullet markers are retained`);
  assert.match(markup, /<br\/>/, `${type}: explicit line break is retained`);
}

const blankParagraphMarkup = renderToStaticMarkup(React.createElement(ObjectRenderer, {
  object: {
    id: 'blank-paragraphs', type: 'textbox', x: 0, y: 0, width: 300, height: 120,
    rotation: 0, zIndex: 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0,
    text: 'First\n\nThird', textRuns: [[{ text: 'First' }], [], [{ text: 'Third' }]],
    paragraphBullets: [{ char: '•' }, { char: '•' }, { numbering: 'arabicPeriod' }],
    paragraphStyles: [{ align: 'left', marginLeft: 24, indent: -24 }, {}, { align: 'right' }], flipV: true,
    fontSize: 18, fontColor: '#000000'
  },
  isSelected: false,
  onSelect: () => {}
}));
assert.equal((blankParagraphMarkup.match(/data-text-paragraph="true"/g) || []).length, 3, 'empty paragraphs keep their own layout row');
assert.equal((blankParagraphMarkup.match(/data-bullet-marker="true"/g) || []).length, 2, 'empty paragraphs do not draw bullets');
assert.match(blankParagraphMarkup, /min-height:23\.4[0-9]*px/, 'empty paragraphs retain line height');
assert.match(blankParagraphMarkup, /margin-left:24px;text-indent:-24px/, 'hanging indents are rendered');
assert.match(blankParagraphMarkup, /text-align:right/, 'paragraph alignment is rendered independently');
assert.doesNotMatch(blankParagraphMarkup, /scaleY\(-1\)/, 'flipV does not mirror text');

const zip = new JSZip();
zip.file('ppt/presentation.xml', `<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:sldSz cx="9144000" cy="5143500"/><p:sldIdLst><p:sldId id="1" r:id="rId1"/></p:sldIdLst></p:presentation>`);
zip.file('ppt/_rels/presentation.xml.rels', `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/></Relationships>`);
zip.file('ppt/slides/slide1.xml', `<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr/><p:grpSpPr/><p:sp><p:nvSpPr><p:cNvPr id="2" name="Outlined textbox"/><p:cNvSpPr txBox="1"/><p:nvPr><p:ph type="body"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="3000000" cy="1000000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln w="12700"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:buChar char="Ø"/><a:buFont typeface="Wingdings"/></a:pPr><a:r><a:rPr b="1"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:rPr><a:t>Lead</a:t></a:r><a:br/><a:r><a:rPr/><a:t>continued</a:t></a:r></a:p></p:txBody></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Empty placeholder"/><p:cNvSpPr txBox="1"/><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="0" y="1200000"/><a:ext cx="3000000" cy="500000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr/></a:p></p:txBody></p:sp><p:sp><p:nvSpPr><p:cNvPr id="4" name="Flipped"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm rot="10800000" flipV="1"><a:off x="0" y="1800000"/><a:ext cx="3000000" cy="500000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:pPr marL="342900" indent="-342900"/><a:r><a:t>Upright</a:t></a:r></a:p></p:txBody></p:sp><p:graphicFrame><p:xfrm><a:off x="0" y="2400000"/><a:ext cx="3000000" cy="500000"/></p:xfrm><a:graphic><a:graphicData><a:tbl><a:tblGrid><a:gridCol w="3000000"/></a:tblGrid><a:tr h="500000"><a:tc><a:txBody><a:bodyPr/><a:p><a:r><a:t>One</a:t></a:r></a:p><a:p><a:r><a:t>Two</a:t></a:r></a:p></a:txBody><a:tcPr><a:lnL><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:lnL><a:solidFill><a:srgbClr val="B83C68"/></a:solidFill></a:tcPr></a:tc></a:tr></a:tbl></a:graphicData></a:graphic></p:graphicFrame></p:spTree></p:cSld></p:sld>`);
const bytes = await zip.generateAsync({ type: 'nodebuffer' });
const file = new File([bytes], 'synthetic.pptx', { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
const imported = await service.importPresentationFile(file);
const box = imported.slides[0].objects[0];
assert.equal(box.fill, 'transparent', 'a:noFill suppresses shape fill even when a white line is present');
assert.equal(box.stroke.toLowerCase(), '#ffffff', 'direct a:ln fill remains the outline');
assert.equal(box.text, 'Lead\ncontinued', 'a:br becomes a newline in text');
assert.equal(box.textRuns[0][1].break, true, 'a:br is retained in the rich run model');
assert.equal(box.paragraphBullets[0].char, '➢', 'Wingdings bullet char maps to Unicode');
assert.equal(imported.slides[0].objects[1].suppressPlaceholderPrompt, true, 'an empty placeholder prompt is suppressed');
const emptyMarkup = renderToStaticMarkup(React.createElement(ObjectRenderer, { object: imported.slides[0].objects[1], isSelected: false, onSelect: () => {} }));
assert.match(emptyMarkup, /data-placeholder=""/, 'renderer suppresses the empty placeholder prompt');
const flipped = imported.slides[0].objects[2];
assert.equal(flipped.rotation % 360, 0, 'a vertical flip on a rectangle leaves its text upright');
assert.equal(flipped.paragraphStyles[0].marginLeft, 36, 'paragraph indents use the slide scale');
const table = imported.slides[0].objects[3];
assert.equal(table.tableCellStyles[0][0].fill.toUpperCase(), '#B83C68', 'a border colour is not mistaken for the cell fill');
assert.equal(table.tableData[0][0], 'One\nTwo', 'cell paragraphs stay on separate lines');
console.log('PASS: renderer textbox/shape rich paragraphs, bold runs and bullets; importer noFill, a:br, Wingdings and empty placeholder');
await import('node:fs/promises').then(fs => fs.rm(outDir, { recursive: true, force: true }));
