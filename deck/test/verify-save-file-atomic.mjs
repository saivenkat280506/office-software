// A failed export write must leave the existing file on disk untouched.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'save-atomic-'));
process.env.OFFICE_STUDIO_EXPORT_DIR = dir;
const target = path.join(dir, 'deck.pptx');
fs.writeFileSync(target, 'ORIGINAL');

const { registerSaveFileHandler } = require('../electron/save-file.cjs');
let handler;
registerSaveFileHandler({ handle: (_n, fn) => { handler = fn; } });

// Simulate a disk-full error: the write truncates/partially writes, then throws.
const realWrite = fs.writeFileSync;
fs.writeFileSync = (p, data) => { realWrite(p, ''); const e = new Error('ENOSPC: no space left on device'); e.code = 'ENOSPC'; throw e; };
const failed = await handler(null, { name: 'deck.pptx', data: new Uint8Array([1, 2, 3]) });
fs.writeFileSync = realWrite;
assert.equal(failed.saved, false);
assert.equal(fs.readFileSync(target, 'utf8'), 'ORIGINAL', 'existing file must survive a failed write');
assert.deepEqual(fs.readdirSync(dir), ['deck.pptx'], 'no temp file left behind');

const ok = await handler(null, { name: 'deck.pptx', data: new Uint8Array([65, 66]) });
assert.equal(ok.saved, true);
assert.equal(fs.readFileSync(target, 'utf8'), 'AB');
fs.rmSync(dir, { recursive: true, force: true });
console.log('atomic save OK');
