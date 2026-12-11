// DrawingML lumMod/lumOff adjust HSL lightness, matching PowerPoint's theme tints.
import assert from 'node:assert/strict';
import { applyColorMods } from '../src/services/pptxService.ts';

const close = (actual, expected) => {
  const a = actual.replace('#', '').match(/../g).map(v => parseInt(v, 16));
  const e = expected.match(/../g).map(v => parseInt(v, 16));
  a.forEach((v, i) => assert.ok(Math.abs(v - e[i]) <= 1, `${actual} != #${expected}`));
};
// "Text 1, Lighter 50%" on black.
close(applyColorMods('000000', { lumMod: 0.5, lumOff: 0.5 }), '808080');
// "Accent 1, Lighter 60%" and "Darker 25%" on Office blue.
close(applyColorMods('4472C4', { lumMod: 0.4, lumOff: 0.6 }), 'B4C7E7');
close(applyColorMods('4472C4', { lumMod: 0.75 }), '2F5597');
// No modifiers: unchanged.
assert.equal(applyColorMods('4472C4', {}), '#4472C4');
console.log('pptx colour modifiers OK');
