import fs from 'fs';
import path from 'path';
import pptxgen from '../deck/node_modules/pptxgenjs/dist/pptxgen.es.js';

const docPath = path.resolve('Eating Healthy - Vegetarian Lifestyle.deck.json');
const raw = fs.readFileSync(docPath, 'utf-8');
const doc = JSON.parse(raw);

const pres = new pptxgen();
pres.layout = 'LAYOUT_16x9';
pres.title = doc.meta.title;

const toPptxHex = (color) => {
  if (!color || color === 'transparent') return undefined;
  if (color.startsWith('#')) return color.replace('#', '').toUpperCase();
  const rgb = color.match(/\d+/g);
  if (rgb && rgb.length >= 3) {
    const r = parseInt(rgb[0], 10).toString(16).padStart(2, '0');
    const g = parseInt(rgb[1], 10).toString(16).padStart(2, '0');
    const b = parseInt(rgb[2], 10).toString(16).padStart(2, '0');
    return `${r}${g}${b}`.toUpperCase();
  }
  return undefined;
};

doc.content.slides.forEach((slideData) => {
  const pptSlide = pres.addSlide();

  // Background
  if (slideData.background && slideData.background.value) {
    const bgVal = slideData.background.value;
    let hex = toPptxHex(bgVal);
    if (!hex && bgVal.includes('linear-gradient')) {
      const hexMatch = bgVal.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})/);
      if (hexMatch) hex = toPptxHex('#' + hexMatch[1]);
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
  const sorted = [...(slideData.objects || [])].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));

  sorted.forEach((obj) => {
    // 960x540 canvas to 10x5.625 inches in pptxgenjs
    const scaleX = 10 / 960;
    const scaleY = 5.625 / 540;

    const x = (obj.x || 0) * scaleX;
    const y = (obj.y || 0) * scaleY;
    const w = (obj.width || 100) * scaleX;
    const h = (obj.height || 50) * scaleY;

    if (obj.type === 'textbox') {
      pptSlide.addText(obj.text || '', {
        x,
        y,
        w,
        h,
        fontSize: Math.round((obj.fontSize || 14) * 0.75),
        color: toPptxHex(obj.fontColor || '#1f2937'),
        bold: obj.fontWeight === 'bold' || parseInt(obj.fontWeight || '400', 10) >= 600,
        italic: obj.fontStyle === 'italic',
        align: obj.textAlign || 'left',
        valign: 'top',
        fill: obj.fill && obj.fill !== 'transparent' ? { color: toPptxHex(obj.fill) } : undefined,
        line: obj.stroke && obj.stroke !== 'transparent' ? { color: toPptxHex(obj.stroke), width: obj.strokeWidth || 1 } : undefined,
        rotate: obj.rotation || 0
      });
    } else if (obj.type === 'shape') {
      const shapeType = obj.shapeType === 'rounded-rectangle' ? pres.ShapeType.roundRect : pres.ShapeType.rect;
      pptSlide.addShape(shapeType, {
        x,
        y,
        w,
        h,
        fill: obj.fill && obj.fill !== 'transparent' ? { color: toPptxHex(obj.fill) } : undefined,
        line: obj.stroke && obj.stroke !== 'transparent' ? { color: toPptxHex(obj.stroke), width: obj.strokeWidth || 1 } : undefined,
        rotate: obj.rotation || 0
      });

      if (obj.text) {
        pptSlide.addText(obj.text, {
          x,
          y,
          w,
          h,
          fontSize: Math.round((obj.fontSize || 14) * 0.75),
          color: toPptxHex(obj.fontColor || '#ffffff'),
          bold: obj.fontWeight === 'bold' || parseInt(obj.fontWeight || '400', 10) >= 600,
          align: obj.textAlign || 'center',
          valign: 'middle'
        });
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
    }
  });
});

const outPptx = path.resolve('Eating Healthy - Vegetarian Lifestyle.pptx');
const outBrainPptx = process.env.ARTIFACT_DIR ? path.join(process.env.ARTIFACT_DIR, 'Eating_Healthy_Vegetarian_Lifestyle.pptx') : null;

pres.writeFile({ fileName: outPptx }).then(() => {
  if (outBrainPptx) {
    try { fs.copyFileSync(outPptx, outBrainPptx); } catch (e) {}
  }
  const stats = fs.statSync(outPptx);
  console.log(`Successfully generated PPTX: ${outPptx} (${stats.size} bytes)`);
}).catch((err) => {
  console.error('Error generating PPTX:', err);
});
