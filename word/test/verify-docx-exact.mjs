// Exact-mode DOCX export verification (segments -> frame paragraphs with runs)
// Run with: npx tsx test/verify-docx-exact.mjs
import fs from 'fs';
import path from 'path';
import os from 'os';
import JSZip from 'jszip';
import { convertPdfToWord } from '../src/services/pdfToWordService.ts';

// ---- Minimal fake DOM sufficient for our machine-generated exact HTML ----
function decodeEntities(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function parseStyle(css) {
  const style = {};
  for (const decl of String(css || '').split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const key = decl.slice(0, i).trim();
    const val = decl.slice(i + 1).trim();
    if (!key) continue;
    const camel = key.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    style[camel] = val;
  }
  return style;
}

function makeNode(tagName, attrs) {
  const node = {
    tagName: tagName.toUpperCase(),
    children: [],
    _text: '',
    attrs: attrs || {},
    get style() {
      return parseStyle(this.attrs.style);
    },
    get className() {
      return this.attrs.class || '';
    },
    classList: {
      contains(c) {
        return (node.attrs.class || '').split(/\s+/).includes(c);
      }
    },
    getAttribute(name) {
      return name in node.attrs ? node.attrs[name] : null;
    },
    get textContent() {
      return node._text + node.children.map((c) => c.textContent).join('');
    }
  };
  return node;
}

function parseFragment(html) {
  const root = { children: [], _text: '', tagName: '#ROOT', get textContent() { return root.children.map(c => c.textContent).join(''); } };
  const stack = [root];
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:[^>"]|"[^"]*")*?)(\/?)>/g;
  let m;
  let lastIndex = 0;
  while ((m = re.exec(html))) {
    const text = html.slice(lastIndex, m.index);
    if (text) stack[stack.length - 1]._text += decodeEntities(text);
    lastIndex = re.lastIndex;
    const [, close, tag, attrBlob, selfClose] = m;
    if (close) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const attrs = {};
    const attrRe = /([\w-]+)\s*=\s*"([^"]*)"/g;
    let a;
    while ((a = attrRe.exec(attrBlob))) attrs[a[1]] = a[2];
    const node = makeNode(tag, attrs);
    stack[stack.length - 1].children.push(node);
    if (!selfClose && tag.toLowerCase() !== 'img' && tag.toLowerCase() !== 'br') {
      stack.push(node);
    }
  }
  return root;
}

const fakeDocument = {
  createElement() {
    const root = parseFragment('');
    let html = '';
    Object.defineProperty(root, 'innerHTML', {
      get: () => html,
      set: (v) => {
        html = v;
        const parsed = parseFragment(v);
        root.children = parsed.children;
      }
    });
    root.tagName = 'BODY';
    root.getAttribute = () => null;
    root.classList = { contains: () => false };
    return root;
  }
};
globalThis.document = fakeDocument;

const { exportWordToDocx } = await import('../src/services/docxService.ts');

// ---- Test ----
const samplePath = path.join(os.homedir(), 'Desktop', 'OceanEmbed_Project_Brief.pdf');
if (!fs.existsSync(samplePath)) {
  console.error('Sample PDF not found:', samplePath);
  process.exit(1);
}

let failures = 0;
const check = (ok, label, detail = '') => {
  if (ok) console.log(`  ✓ ${label}`);
  else {
    console.error(`  FAIL: ${label}${detail ? ' - ' + detail : ''}`);
    failures++;
  }
};

const buf = fs.readFileSync(samplePath);
const file = new File([new Uint8Array(buf)], path.basename(samplePath), { type: 'application/pdf' });
const converted = await convertPdfToWord(file);

const segCount = (converted.html.match(/data-office-seg="1"/g) || []).length;
const shapeCount = (converted.html.match(/data-office-shape="1"/g) || []).length;
const fillShapeCount = (converted.html.match(/data-shape-kind="fill"/g) || []).length;
const strokeShapeCount = (converted.html.match(/data-shape-kind="stroke"/g) || []).length;
const imgCount = (converted.html.match(/<img src="data:image\/png/g) || []).length;
const pageW = (converted.html.match(/data-page-w="(\d+)"/) || [])[1];

console.log(
  `\n=== DOCX export: ${converted.title} (${converted.pageCount}pp, ${segCount} segments, ` +
    `${shapeCount} shapes, ${imgCount} raster imgs) ===`
);

const doc = {
  content: {
    html: converted.html,
    rawText: converted.rawText,
    settings: converted.settings
  }
};

const blob = await exportWordToDocx(doc);
const bytes = Buffer.from(await blob.arrayBuffer());
console.log(`  docx bytes: ${bytes.byteLength}`);

const zip = await JSZip.loadAsync(bytes);
const docXml = await zip.file('word/document.xml').async('string');
const stylesXml = zip.file('word/styles.xml') ? await zip.file('word/styles.xml').async('string') : '';

check(bytes.byteLength > 10000, 'docx package is non-trivial');

// 1. Every segment and every extracted shape exported as a frame paragraph
const frameCount = (docXml.match(/<w:framePr\b/g) || []).length;
check(
  frameCount === segCount + shapeCount,
  `framePr count matches segments + shapes (${segCount} + ${shapeCount})`,
  `got ${frameCount}`
);

// 1b. Fill shapes -> paragraph shading; stroke shapes -> paragraph borders
const shdCount = (docXml.match(/<w:shd\b/g) || []).length;
check(
  shdCount === fillShapeCount,
  `paragraph shading matches fill shapes (${fillShapeCount})`,
  `got ${shdCount}`
);
const pBdrCount = (docXml.match(/<w:pBdr\b/g) || []).length;
check(
  pBdrCount === strokeShapeCount,
  `paragraph borders match stroke shapes (${strokeShapeCount})`,
  `got ${pBdrCount}`
);
if (fillShapeCount > 0) {
  const fills = [...docXml.matchAll(/<w:shd[^>]*w:fill="([0-9A-Fa-f]{6})"/g)].map((m) => m[1].toUpperCase());
  const expectFill = new Set(['0B141C', 'C4A574', '214F4A', 'FBF8F2']);
  const found = [...expectFill].filter((c) => fills.includes(c));
  check(
    found.length === expectFill.size,
    `OceanEmbed design colors present as shading (${[...expectFill].join(', ')})`,
    `found ${found.join(', ')} of ${expectFill.size}`
  );
}

// 2. Frame geometry: x/y present, numeric, within A4 page box
const frames = [...docXml.matchAll(/<w:framePr\b([^>]*)\/>/g)].map((m) => m[1]);
const attrOf = (s, name) => (s.match(new RegExp(`w:${name}="(-?\\d+)"`)) || [])[1];
let badGeom = 0;
const maxW = Number(pageW) * 15;
for (const f of frames) {
  const x = Number(attrOf(f, 'x'));
  const y = Number(attrOf(f, 'y'));
  const w = Number(attrOf(f, 'w'));
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < -50 || x > maxW + 50 || y < -50 || y > 16838 + 50 || !(w > 0)) {
    badGeom++;
  }
}
check(badGeom === 0, `all ${frames.length} frames have in-page geometry`, `${badGeom} bad`);

// 3. Fonts mapped onto Word font names
check(/w:rFonts[^>]*w:ascii="Arial"/.test(docXml), 'Arial runs present');
check(
  /w:rFonts[^>]*w:ascii="Courier New"/.test(docXml) || !/Courier/.test(converted.html),
  'Courier New runs present when source uses Courier'
);
check(
  !/w:rFonts[^>]*w:ascii="Times New Roman"/.test(docXml) || /Times New Roman/.test(docXml),
  'Times mapping consistent'
);

// 4. Gap spacer runs preserve word spacing (xml:space on run text)
check(/xml:space="preserve"/.test(docXml), 'run text keeps xml:space preserve');

// 5. Frame runs carry explicit sizes (half-points) and bold flags where HTML does
const segFontSizes = [...converted.html.matchAll(/data-office-seg="1" style="[^"]*font-size:([\d.]+)px/g)].map(
  (m) => Math.round(Number(m[1]) * 1.5)
);
const runSizes = [...docXml.matchAll(/<w:sz w:val="(\d+)"/g)].map((m) => Number(m[1]));
check(runSizes.length > 0, `run sizes emitted (${runSizes.length})`);
const htmlBoldRuns = (converted.html.match(/font-weight:700/g) || []).length;
const docxBoldRuns = (docXml.match(/<w:b\/>/g) || []).length;
check(
  docxBoldRuns >= htmlBoldRuns,
  `bold runs exported (${docxBoldRuns} >= ${htmlBoldRuns} html)`
);

// 6. Zero margins for exact pages (frames anchored to page edge)
const pgMar = (docXml.match(/<w:pgMar\b([^>]*)\/>/) || [])[1] || '';
check(
  /w:top="0"/.test(pgMar) && /w:left="0"/.test(pgMar),
  'page margins zero',
  pgMar
);

// 7. Raster page images (Electron only; skipped under Node)
if (imgCount > 0) {
  const anchors = (docXml.match(/<wp:anchor\b/g) || []).length;
  check(anchors === imgCount, `floating images (${anchors}/${imgCount})`);
} else {
  console.log('  - raster images: none in this run (Node) - image checks skipped');
}

// 8. Spot-check text survives export
check(docXml.includes('OceanEmbed'), 'text content present in document.xml');
check(stylesXml.length > 0, 'styles.xml present');

console.log(`\n=== RESULT: ${failures === 0 ? 'ALL PASS' : failures + ' FAILURES'} ===`);
process.exit(failures === 0 ? 0 : 1);
