// Relationship targets must resolve the same way PowerPoint resolves them.
import assert from 'node:assert/strict';
import { normalizeZipPath } from '../src/services/pptxService.ts';

assert.equal(normalizeZipPath('ppt/presentation.xml', 'slides/slide1.xml'), 'ppt/slides/slide1.xml');
assert.equal(normalizeZipPath('ppt/slides/slide1.xml', '../media/image1.png'), 'ppt/media/image1.png');
assert.equal(normalizeZipPath('ppt/slides/slide1.xml', '../slideLayouts/slideLayout2.xml'), 'ppt/slideLayouts/slideLayout2.xml');
// Absolute targets (written by Google Slides and others) ignore the base part.
assert.equal(normalizeZipPath('ppt/presentation.xml', '/ppt/slides/slide1.xml'), 'ppt/slides/slide1.xml');
assert.equal(normalizeZipPath('ppt/slides/slide1.xml', '/ppt/media/image1.png'), 'ppt/media/image1.png');
console.log('pptx relationship path resolution OK');
