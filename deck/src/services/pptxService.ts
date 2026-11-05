import pptxgen from 'pptxgenjs';
import JSZip from 'jszip';
import { PresentationDocument, Slide, SlideObject, ShapeType } from '../types/document';

// Map logical pixels (standard 960x540) to PPTX inches (10 x 5.625 standard 16:9 widescreen)
const PIXELS_PER_INCH_X = 960 / 10; // 96 px/in
const PIXELS_PER_INCH_Y = 540 / 5.625; // 96 px/in

function toPptxHex(color?: string): string | undefined {
  if (!color || color === 'transparent') return undefined;
  if (color.startsWith('#')) {
    const clean = color.replace('#', '');
    if (clean.length === 3) {
      return clean.split('').map(c => c + c).join('');
    }
    return clean.slice(0, 6);
  }
  const rgbMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1], 10).toString(16).padStart(2, '0');
    const g = parseInt(rgbMatch[2], 10).toString(16).padStart(2, '0');
    const b = parseInt(rgbMatch[3], 10).toString(16).padStart(2, '0');
    return `${r}${g}${b}`;
  }
  return undefined;
}

export async function exportPresentationToPptx(doc: PresentationDocument): Promise<Blob> {
  const pres = new pptxgen();

  // Configure layout
  if (doc.content.aspectRatio === '4:3') {
    pres.layout = 'LAYOUT_4x3';
  } else {
    pres.layout = 'LAYOUT_16x9';
  }

  pres.title = doc.meta.title;

  doc.content.slides.forEach((slideData: Slide) => {
    const pptSlide = pres.addSlide();

    // Background
    if (slideData.background && slideData.background.value) {
      const bgVal = slideData.background.value;
      let hex = toPptxHex(bgVal);
      if (!hex && bgVal.includes('linear-gradient')) {
        const hexMatch = bgVal.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})/);
        if (hexMatch) {
          hex = toPptxHex('#' + hexMatch[1]);
        }
      }
      if (hex) {
        pptSlide.background = { color: hex };
      }
    }

    // Notes
    if (slideData.notes) {
      pptSlide.addNotes(slideData.notes);
    }

    // Sort objects by zIndex
    const sortedObjects = [...slideData.objects].sort((a, b) => a.zIndex - b.zIndex);

    sortedObjects.forEach((obj: SlideObject) => {
      const x = obj.x / PIXELS_PER_INCH_X;
      const y = obj.y / PIXELS_PER_INCH_Y;
      const w = obj.width / PIXELS_PER_INCH_X;
      const h = obj.height / PIXELS_PER_INCH_Y;

      if (obj.type === 'textbox') {
        const colorHex = toPptxHex(obj.fontColor) || 'ffffff';
        const fontFace = (obj.fontFamily || 'Segoe UI').split(',')[0].trim().replace(/["']/g, '') || 'Segoe UI';
        pptSlide.addText(obj.text || '', {
          x,
          y,
          w,
          h,
          fontSize: obj.fontSize ? Math.round(obj.fontSize * 0.75) : 16,
          fontFace,
          color: colorHex,
          bold: obj.fontWeight === '700' || obj.fontWeight === 'bold' || obj.fontWeight === '800',
          italic: obj.fontStyle === 'italic',
          align: (obj.textAlign as any) || 'left',
          valign: 'top',
          margin: 0,
          rotate: obj.rotation || 0
        });
      } else if (obj.type === 'shape') {
        const fillHex = toPptxHex(obj.fill);
        const lineHex = toPptxHex(obj.stroke);
        
        if (obj.iconId) {
          const iconColorHex = toPptxHex(obj.iconColor || obj.fill) || '38bdf8';
          let iconSymbol = '★';
          if (obj.iconId.includes('trend')) iconSymbol = '📈';
          else if (obj.iconId.includes('target')) iconSymbol = '🎯';
          else if (obj.iconId.includes('pie') || obj.iconId.includes('chart')) iconSymbol = '📊';
          else if (obj.iconId.includes('bar')) iconSymbol = '📊';

          pptSlide.addText(iconSymbol, {
            x,
            y,
            w,
            h,
            fontSize: 24,
            align: 'center',
            valign: 'middle',
            color: iconColorHex
          });
        } else {
          let shapeName = pres.ShapeType.rect;
          if (obj.shapeType === 'circle') shapeName = pres.ShapeType.ellipse;
          else if (obj.shapeType === 'rounded-rectangle') shapeName = pres.ShapeType.roundRect;
          else if (obj.shapeType === 'triangle') shapeName = pres.ShapeType.triangle;
          else if (obj.shapeType === 'star') shapeName = pres.ShapeType.star5;
          else if (obj.shapeType === 'right-arrow') shapeName = pres.ShapeType.rightArrow;
          else if (obj.shapeType === 'diamond') shapeName = pres.ShapeType.diamond;

          pptSlide.addShape(shapeName, {
            x,
            y,
            w,
            h,
            fill: fillHex ? { color: fillHex } : undefined,
            line: lineHex ? { color: lineHex, width: obj.strokeWidth || 1 } : undefined,
            rotate: obj.rotation || 0
          });

          // If shape has embedded text
          if (obj.text) {
            const textColor = toPptxHex(obj.fontColor) || 'ffffff';
            pptSlide.addText(obj.text, {
              x,
              y,
              w,
              h,
              fontSize: obj.fontSize ? Math.round(obj.fontSize * 0.75) : 14,
              color: textColor,
              align: (obj.textAlign as any) || 'center',
              valign: 'middle',
              bold: obj.fontWeight === '700' || obj.fontWeight === 'bold',
              rotate: obj.rotation || 0
            });
          }
        }
      } else if (obj.type === 'image' && obj.src) {
        pptSlide.addImage({
          data: obj.src,
          x,
          y,
          w,
          h,
          rotate: obj.rotation || 0
        });
      } else if (obj.type === 'table' && obj.tableData) {
        const rows = obj.tableData.map((row) =>
          row.map((cellText) => ({
            text: cellText,
            options: { fontSize: 12, border: { pt: 1, color: 'CCCCCC' } }
          }))
        );
        pptSlide.addTable(rows, { x, y, w, h });
      }
    });
  });

  const blob = await pres.write({ outputType: 'blob' });
  return blob as Blob;
}

function xmlChildrenByName(parent: Element, name: string): Element[] {
  return Array.from(parent.children).filter(child => child.localName === name || child.tagName === name || child.tagName.endsWith(`:${name}`));
}

function xmlDescendant(parent: Element, name: string): Element | null {
  return Array.from(parent.getElementsByTagNameNS('*', name))[0] || parent.querySelector(name) || parent.querySelector(`a\\:${name}`);
}

function xmlAttr(element: Element | null, name: string): string {
  if (!element) return '';
  return element.getAttribute(name) ||
    element.getAttribute(`a:${name}`) ||
    element.getAttribute(`p:${name}`) ||
    element.getAttribute(`r:${name}`) ||
    element.getAttribute(`c:${name}`) ||
    '';
}

function normalizeZipPath(baseFile: string, target: string): string {
  const base = baseFile.split('/').slice(0, -1);
  const parts = [...base, ...target.split('/')];
  const result: string[] = [];
  parts.forEach(part => {
    if (!part || part === '.') return;
    if (part === '..') result.pop();
    else result.push(part);
  });
  return result.join('/');
}

function parseRelationships(xml: string, baseFile: string): Map<string, string> {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const map = new Map<string, string>();
  Array.from(doc.getElementsByTagName('*')).forEach((el) => {
    if (!el.tagName.endsWith('Relationship')) return;
    const id = el.getAttribute('Id');
    const target = el.getAttribute('Target');
    if (id && target) map.set(id, normalizeZipPath(baseFile, target));
  });
  return map;
}

function pptxColor(parent: Element | null, fallback = 'transparent'): string {
  const color = parent ? xmlDescendant(parent, 'srgbClr') : null;
  if (color) return `#${xmlAttr(color, 'val')}`;
  const scheme = parent ? xmlDescendant(parent, 'schemeClr') : null;
  const schemeName = scheme ? xmlAttr(scheme, 'val') : '';
  const schemeColors: Record<string, string> = {
    dk1: '#000000', lt1: '#ffffff', dk2: '#1f1f1f', lt2: '#f2f2f2',
    tx1: '#000000', bg1: '#ffffff', accent1: '#4472c4', accent2: '#ed7d31',
    accent3: '#a5a5a5', accent4: '#ffc000', accent5: '#5b9bd5', accent6: '#70ad47'
  };
  return schemeColors[schemeName] || fallback;
}

function parsePptxText(shape: Element): { text: string; fontSize: number; color: string; fontFamily: string; bold: boolean; italic: boolean } {
  const textBody = xmlDescendant(shape, 'txBody');
  if (!textBody) return { text: '', fontSize: 18, color: '#1e293b', fontFamily: 'Aptos, Calibri, sans-serif', bold: false, italic: false };
  const paragraphs = Array.from(textBody.getElementsByTagNameNS('*', 'p'));
  const lines = paragraphs.map((paragraph) => {
    const runs = Array.from(paragraph.getElementsByTagNameNS('*', 'r'));
    const directTexts = runs.length > 0
      ? runs.map(run => xmlDescendant(run, 't')?.textContent || '').join('')
      : Array.from(paragraph.getElementsByTagNameNS('*', 't')).map(node => node.textContent || '').join('');
    return directTexts;
  });
  const firstRun = Array.from(textBody.getElementsByTagNameNS('*', 'r'))[0] || textBody;
  const runProps = xmlDescendant(firstRun, 'rPr') || xmlDescendant(firstRun, 'defRPr');
  const sizeHundredths = Number(xmlAttr(runProps, 'sz')) || 1800;
  const color = pptxColor(runProps ? xmlDescendant(runProps, 'solidFill') : null, '#1e293b');
  const latin = runProps ? xmlDescendant(runProps, 'latin') : null;
  const typeface = xmlAttr(latin, 'typeface') || 'Aptos';
  return {
    text: lines.join('\n').replace(/\u000b/g, '\n'),
    fontSize: Math.max(8, Math.min(96, Math.round((sizeHundredths / 100) * 96 / 72))),
    color,
    // Keep a browser-safe fallback. Imported presentations may name a font
    // that is not installed on the host, and a bare unknown family falls back
    // to the browser's serif default, visibly changing slide alignment.
    fontFamily: `${typeface}, Arial, sans-serif`,
    bold: xmlAttr(runProps, 'b') === '1' || xmlAttr(runProps, 'b') === 'true',
    italic: xmlAttr(runProps, 'i') === '1' || xmlAttr(runProps, 'i') === 'true'
  };
}

function parsePptxGeometry(shape: Element, sourceW: number, sourceH: number, canvasH: number) {
  const xfrm = xmlDescendant(shape, 'xfrm');
  const off = xfrm ? xmlDescendant(xfrm, 'off') : null;
  const ext = xfrm ? xmlDescendant(xfrm, 'ext') : null;
  const sx = 960 / sourceW;
  const sy = canvasH / sourceH;
  const x = Number(xmlAttr(off, 'x')) || 0;
  const y = Number(xmlAttr(off, 'y')) || 0;
  const cx = Number(xmlAttr(ext, 'cx')) || sourceW * 0.25;
  const cy = Number(xmlAttr(ext, 'cy')) || sourceH * 0.25;
  const rotation = Number(xmlAttr(xfrm, 'rot')) / 60000 || 0;
  return { x: x * sx, y: y * sy, width: cx * sx, height: cy * sy, rotation };
}

function parseShapeType(shape: Element): SlideObject['shapeType'] {
  const geometry = xmlDescendant(shape, 'prstGeom');
  const preset = geometry ? xmlAttr(geometry, 'prst') : '';
  const map: Record<string, SlideObject['shapeType']> = {
    rect: 'rectangle', roundRect: 'rounded-rectangle', ellipse: 'circle', triangle: 'triangle',
    star5: 'star', rightArrow: 'right-arrow', diamond: 'diamond', wedgeRoundRectCallout: 'speech-bubble'
  };
  return map[preset] || 'rectangle';
}

async function zipImageAsDataUri(zip: JSZip, path: string): Promise<string | undefined> {
  const entry = zip.files[path];
  if (!entry) return undefined;
  const bytes = await entry.async('uint8array');
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  const base64 = typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');
  const mime = /\.jpe?g$/i.test(path) ? 'image/jpeg' : /\.gif$/i.test(path) ? 'image/gif' : 'image/png';
  return `data:${mime};base64,${base64}`;
}

export async function importPresentationFile(file: File): Promise<{ slides: Slide[]; title: string; aspectRatio: '16:9' | '4:3' }> {
  const fileNameWithoutExt = file.name.replace(/\.[^/.]+$/, '');
  const zip = await new JSZip().loadAsync(file);
  const parser = new DOMParser();
  const presentationXml = await zip.files['ppt/presentation.xml']?.async('text');
  const presentationRels = await zip.files['ppt/_rels/presentation.xml.rels']?.async('text');
  const presentationDoc = presentationXml ? parser.parseFromString(presentationXml, 'application/xml') : null;
  const sizeElement = presentationDoc ? xmlDescendant(presentationDoc.documentElement, 'sldSz') : null;
  const sourceW = Number(xmlAttr(sizeElement, 'cx')) || 12192000;
  const sourceH = Number(xmlAttr(sizeElement, 'cy')) || 6858000;
  const aspectRatio: '16:9' | '4:3' = sourceW / sourceH > 1.5 ? '16:9' : '4:3';
  const canvasH = aspectRatio === '16:9' ? 540 : 720;

  const relMap = presentationRels ? parseRelationships(presentationRels, 'ppt/presentation.xml') : new Map<string, string>();
  const orderedSlides: string[] = [];
  const slideIds = presentationDoc ? Array.from(presentationDoc.getElementsByTagNameNS('*', 'sldId')) : [];
  slideIds.forEach((slideId) => {
    const target = relMap.get(xmlAttr(slideId, 'id'));
    if (target) orderedSlides.push(target);
  });
  if (orderedSlides.length === 0) {
    orderedSlides.push(...Object.keys(zip.files).filter(name => /^ppt\/slides\/slide\d+\.xml$/i.test(name)).sort((a, b) => Number(a.match(/(\d+)\.xml$/)?.[1]) - Number(b.match(/(\d+)\.xml$/)?.[1])));
  }

  const parsedSlides: Slide[] = [];
  for (let slideIndex = 0; slideIndex < orderedSlides.length; slideIndex++) {
    const slidePath = orderedSlides[slideIndex];
    const slideXml = await zip.files[slidePath]?.async('text');
    if (!slideXml) continue;
    const slideDoc = parser.parseFromString(slideXml, 'application/xml');
    // Preserve an explicit slide background.  Without this, every imported
    // slide was reconstructed with a white canvas, which made dark title,
    // section, and closing slides lose their design and rendered text become
    // effectively invisible after a round trip.
    const slideBgPr = xmlDescendant(slideDoc.documentElement, 'bgPr');
    const importedBackground = slideBgPr
      ? pptxColor(xmlDescendant(slideBgPr, 'solidFill'), '#ffffff')
      : '#ffffff';
    const slideRelsPath = slidePath.replace(/\/([^/]+)$/, '/_rels/$1.rels');
    const slideRelsXml = await zip.files[slideRelsPath]?.async('text');
    const slideRels = slideRelsXml ? parseRelationships(slideRelsXml, slidePath) : new Map<string, string>();
    const objects: SlideObject[] = [];
    const spTree = xmlDescendant(slideDoc.documentElement, 'spTree');
    const children = spTree ? Array.from(spTree.children) : [];

    for (const child of children) {
      const kind = child.localName || child.tagName.split(':').pop();
      if (kind === 'sp') {
        const text = parsePptxText(child);
        // Only inspect the shape properties. Searching the whole `<p:sp>`
        // subtree also finds text-run fills and makes ordinary text boxes
        // look like large colored rectangles in the editor.
        const spPr = xmlDescendant(child, 'spPr');
        const geometry = spPr ? xmlDescendant(spPr, 'prstGeom') : null;
        const solidFill = spPr ? xmlDescendant(spPr, 'solidFill') : null;
        const line = spPr ? xmlDescendant(spPr, 'ln') : null;
        const lineFill = line ? xmlDescendant(line, 'solidFill') : null;
        const bounds = parsePptxGeometry(child, sourceW, sourceH, canvasH);
        const isTextBox = !solidFill && !lineFill;
        objects.push({
          id: `obj_import_${slideIndex}_${objects.length}`,
          type: isTextBox ? 'textbox' : 'shape',
          shapeType: isTextBox ? undefined : parseShapeType(child),
          ...bounds,
          zIndex: objects.length + 1,
          fill: solidFill ? pptxColor(solidFill, '#ffffff') : 'transparent',
          stroke: lineFill ? pptxColor(lineFill, '#000000') : 'transparent',
          strokeWidth: lineFill ? Math.max(0.5, (Number(xmlAttr(line, 'w')) || 12700) / 12700) : 0,
          opacity: 1,
          text: text.text,
          fontSize: text.fontSize,
          fontFamily: text.fontFamily,
          fontColor: text.color,
          fontWeight: text.bold ? '700' : '400',
          fontStyle: text.italic ? 'italic' : 'normal',
          textAlign: 'left'
        });
      } else if (kind === 'pic') {
        const bounds = parsePptxGeometry(child, sourceW, sourceH, canvasH);
        const blip = xmlDescendant(child, 'blip');
        const target = blip ? slideRels.get(xmlAttr(blip, 'embed')) : undefined;
        const src = target ? await zipImageAsDataUri(zip, target) : undefined;
        if (src) {
          objects.push({ id: `obj_import_${slideIndex}_${objects.length}`, type: 'image', ...bounds, zIndex: objects.length + 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 1, src });
        }
      } else if (kind === 'graphicFrame') {
        const bounds = parsePptxGeometry(child, sourceW, sourceH, canvasH);
        const table = xmlDescendant(child, 'tbl');
        if (table) {
          const rows = Array.from(table.getElementsByTagNameNS('*', 'tr')).map(row =>
            Array.from(row.getElementsByTagNameNS('*', 'tc')).map(cell =>
              Array.from(cell.getElementsByTagNameNS('*', 't')).map(t => t.textContent || '').join('')
            )
          );
          objects.push({ id: `obj_import_${slideIndex}_${objects.length}`, type: 'table', ...bounds, zIndex: objects.length + 1, fill: '#ffffff', stroke: '#cbd5e1', strokeWidth: 1, opacity: 1, tableData: rows });
        } else {
          const text = parsePptxText(child);
          if (text.text) objects.push({ id: `obj_import_${slideIndex}_${objects.length}`, type: 'textbox', ...bounds, zIndex: objects.length + 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 1, text: text.text, fontSize: text.fontSize, fontFamily: text.fontFamily, fontColor: text.color, fontWeight: '400', textAlign: 'left' });
        }
      }
    }

    const notesTarget = Array.from(slideRels.entries()).find(([, target]) => target.includes('notesSlides/'))?.[1];
    let notes = '';
    if (notesTarget && zip.files[notesTarget]) {
      const notesDoc = parser.parseFromString(await zip.files[notesTarget].async('text'), 'application/xml');
      notes = Array.from(notesDoc.getElementsByTagNameNS('*', 't')).map(t => t.textContent || '').filter(Boolean).join('\n');
    }
    if (objects.length === 0) objects.push({ id: `obj_import_${slideIndex}_empty`, type: 'textbox', x: 80, y: 180, width: 800, height: 120, rotation: 0, zIndex: 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 1, text: `Slide ${slideIndex + 1}`, fontSize: 32, fontColor: '#64748b', fontWeight: '600', textAlign: 'center' });
    parsedSlides.push({ id: `slide_imported_${slideIndex + 1}`, layout: slideIndex === 0 ? 'title' : 'title-content', background: { type: 'color', value: importedBackground }, objects, notes, transition: 'fade' });
  }

  if (parsedSlides.length === 0) {
    parsedSlides.push({ id: 'slide_imported_1', layout: 'title', background: { type: 'color', value: '#ffffff' }, objects: [{ id: 'obj_import_0', type: 'textbox', x: 80, y: 200, width: 800, height: 100, rotation: 0, zIndex: 1, fill: 'transparent', stroke: 'transparent', strokeWidth: 0, opacity: 1, text: fileNameWithoutExt, fontSize: 40, fontWeight: '700', fontColor: '#0f6cbd', textAlign: 'center' }], notes: '', transition: 'fade' });
  }
  return { slides: parsedSlides, title: fileNameWithoutExt, aspectRatio };
}
