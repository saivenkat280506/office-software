// saveBlobToFile must surface a native save failure instead of opening a
// second save prompt (showSaveFilePicker / download fallback).
import assert from 'node:assert/strict';
import { saveBlobToFile } from '../src/services/fileOps.ts';

const alerts = [];
let pickerCalls = 0;
globalThis.window = {
  alert: (m) => alerts.push(m),
  showSaveFilePicker: async () => { pickerCalls++; throw new Error('should not be called'); },
  electronAPI: { saveFile: async () => ({ saved: false, error: 'EACCES: permission denied' }) }
};
const blob = new Blob(['x']);

await assert.rejects(() => saveBlobToFile(blob, 'a.docx'), /EACCES/);
assert.equal(pickerCalls, 0, 'no second save prompt after a native failure');
assert.equal(alerts.length, 1);

window.electronAPI.saveFile = async () => ({ saved: false, canceled: true });
await saveBlobToFile(blob, 'a.docx');
assert.equal(pickerCalls, 0, 'cancel must not prompt again');

window.electronAPI.saveFile = async () => ({ saved: true, path: '/x/a.docx' });
await saveBlobToFile(blob, 'a.docx');
console.log('save-error handling OK');
