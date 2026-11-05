import assert from 'assert';

// Mock localStorage for Node environment
const storageMap = new Map();
globalThis.localStorage = {
  getItem: (k) => storageMap.get(k) || null,
  setItem: (k, v) => storageMap.set(k, String(v)),
  removeItem: (k) => storageMap.delete(k),
  clear: () => storageMap.clear()
};

// Mock indexedDB for Node environment
const idbMap = new Map();
globalThis.indexedDB = {
  open: () => ({
    result: {
      objectStoreNames: { contains: () => true },
      transaction: () => ({
        objectStore: () => ({
          delete: (id) => {
            idbMap.delete(id);
            const req = { onsuccess: null, onerror: null };
            setTimeout(() => req.onsuccess && req.onsuccess({}), 5);
            return req;
          },
          put: (val) => {
            idbMap.set(val.meta.id, val);
            const req = { onsuccess: null, onerror: null };
            setTimeout(() => req.onsuccess && req.onsuccess({}), 5);
            return req;
          },
          get: (id) => {
            const req = { result: idbMap.get(id), onsuccess: null, onerror: null };
            setTimeout(() => req.onsuccess && req.onsuccess({}), 5);
            return req;
          },
          getAll: () => {
            const req = { result: Array.from(idbMap.values()), onsuccess: null, onerror: null };
            setTimeout(() => req.onsuccess && req.onsuccess({}), 5);
            return req;
          }
        })
      })
    },
    set onsuccess(cb) {
      setTimeout(() => cb({ target: this }), 5);
    }
  })
};

console.log('=== STARTING DECK DRAFTS & HOME VERIFICATION SUITE ===');

const {
  createDefaultPresentation,
  getAllDrafts,
  markDraftExported,
  updateDocumentTitle,
  saveDocument,
  getDocument,
  saveDraftRevision,
  getDraftRevisions,
  deleteDraftRevision,
  deleteDraftRevisions,
  clearDraftRevisions,
  deleteDocument
} = await import('../src/services/storage.ts');

// [TEST 1] Testing template generation and draft metadata initialization
console.log('\n[TEST 1] Testing Presentation Templates & Draft Metadata...');
const templates = ['blank', 'executive', 'tech', 'academic', 'portfolio'];
for (const tmpl of templates) {
  const doc = createDefaultPresentation(`Test ${tmpl}`, tmpl);
  assert(doc.meta.id.startsWith('ppt_'), `Expected valid ppt_ ID for ${tmpl}`);
  assert.strictEqual(doc.meta.type, 'powerpoint');
  assert.strictEqual(doc.meta.isDraft, true, `Expected isDraft: true for ${tmpl}`);
  assert.strictEqual(doc.meta.draftStatus, 'draft', `Expected draftStatus: 'draft' for ${tmpl}`);
  assert(doc.meta.lastAutosavedAt > 0, `Expected lastAutosavedAt for ${tmpl}`);
  assert(doc.content.slides.length >= 1, `Expected slides for ${tmpl}`);
}
console.log('  ✓ All 5 presentation templates generate with valid draft metadata');

// [TEST 2] Testing 1-slide deletion discard safety logic
console.log('\n[TEST 2] Testing 1-Slide Presentation Discard Safety Protection...');

// Helper matching PptApp.tsx isNewBlankDocRef logic
const checkIsNewBlank = (doc) => {
  return Boolean(
    doc.meta.createdAt &&
    Math.abs(doc.meta.createdAt - doc.meta.updatedAt) < 2000 &&
    (doc.meta.title?.toLowerCase().startsWith('presentation ') || doc.meta.title?.toLowerCase().startsWith('untitled')) &&
    (!doc.content.slides || doc.content.slides.length === 0 || (
      doc.content.slides.length === 1 &&
      doc.content.slides[0].objects.every(o => !o.text || o.text === 'Click to add title' || o.text === 'Click to add subtitle')
    ))
  );
};

// Case A: Freshly created blank untitled presentation with placeholders untouched
const freshlyCreated = createDefaultPresentation('Presentation 1', 'blank');
assert.strictEqual(checkIsNewBlank(freshlyCreated), true, 'Freshly created blank presentation should be recognized as new blank');
console.log('  ✓ Fresh blank presentation recognized correctly for session cleanup');

// Case B: Existing 1-slide presentation created yesterday with real content
const genuineOneSlideDeck = {
  meta: {
    id: 'ppt_genuine_1',
    title: 'Investor Executive Summary',
    type: 'powerpoint',
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 3600000,
    slideCount: 1,
    isDraft: true,
    draftStatus: 'draft'
  },
  content: {
    aspectRatio: '16:9',
    slides: [
      {
        id: 's1',
        layout: 'title',
        objects: [
          { id: 'o1', type: 'textbox', text: 'Q3 Financial Review & Projections' }
        ]
      }
    ]
  }
};
assert.strictEqual(checkIsNewBlank(genuineOneSlideDeck), false, 'Genuine 1-slide presentation MUST NOT be recognized as new blank doc');
console.log('  ✓ Genuine 1-slide presentation protected from accidental deletion on discard');

// Case C: Untitled presentation that user actually typed in
const userEditedUntitledDeck = {
  meta: {
    id: 'ppt_edited_untitled',
    title: 'Presentation 1',
    type: 'powerpoint',
    createdAt: Date.now() - 5000,
    updatedAt: Date.now(),
    slideCount: 1,
    isDraft: true,
    draftStatus: 'draft'
  },
  content: {
    aspectRatio: '16:9',
    slides: [
      {
        id: 's1',
        layout: 'title',
        objects: [
          { id: 'o1', type: 'textbox', text: 'My Startup Pitch 2026' }
        ]
      }
    ]
  }
};
assert.strictEqual(checkIsNewBlank(userEditedUntitledDeck), false, 'Edited untitled presentation MUST NOT be deleted on discard');
console.log('  ✓ Edited untitled presentation protected from accidental deletion on discard');

// [TEST 3] Testing Draft Revisions, Restore & Deletion
console.log('\n[TEST 3] Testing Draft Revisions & Storage Operations...');
const testDeck = createDefaultPresentation('Deck Revision Test', 'executive');
await saveDocument(testDeck);

const revA = await saveDraftRevision(testDeck, 'Initial Executive Draft', true);
const revB = await saveDraftRevision(testDeck, 'Updated Financial Figures', true);
const revC = await saveDraftRevision(testDeck, 'Added Appendix Slide', true);

let revs = await getDraftRevisions(testDeck.meta.id);
assert.strictEqual(revs.length, 3, 'Expected 3 revisions');
console.log('  ✓ Created 3 revisions successfully');

// Delete single revision
await deleteDraftRevision(testDeck.meta.id, revA.id);
revs = await getDraftRevisions(testDeck.meta.id);
assert.strictEqual(revs.length, 2, 'Expected 2 revisions remaining');
console.log('  ✓ Single revision deletion verified');

// Batch delete revisions
await deleteDraftRevisions(testDeck.meta.id, [revB.id]);
revs = await getDraftRevisions(testDeck.meta.id);
assert.strictEqual(revs.length, 1, 'Expected 1 revision remaining');
console.log('  ✓ Batch revision deletion verified');

// Test mark draft exported
await markDraftExported(testDeck.meta.id);
const exportedDoc = await getDocument(testDeck.meta.id);
assert.strictEqual(exportedDoc.meta.draftStatus, 'exported');
assert.strictEqual(exportedDoc.meta.isDraft, false);
assert(exportedDoc.meta.exportedAt > 0);
console.log('  ✓ Mark draft exported updates metadata correctly');

// Test update document title
await updateDocumentTitle(testDeck.meta.id, 'Renamed Deck Title');
const renamedDoc = await getDocument(testDeck.meta.id);
assert.strictEqual(renamedDoc.meta.title, 'Renamed Deck Title');
console.log('  ✓ Inline title update verified');

// Test cascading delete
await deleteDocument(testDeck.meta.id);
const deletedDoc = await getDocument(testDeck.meta.id);
assert.strictEqual(deletedDoc, null, 'Document should be deleted');
const cleanedRevs = await getDraftRevisions(testDeck.meta.id);
assert.strictEqual(cleanedRevs.length, 0, 'Revisions should be cleaned up on doc deletion');
console.log('  ✓ Cascading document and revisions deletion verified');

console.log('\n=== ALL DECK DRAFTS & HOME TESTS PASSED SUCCESSFULLY! ===\n');
