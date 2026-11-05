import assert from 'assert';

// Mock localStorage for node environment
const storageMap = new Map();
globalThis.localStorage = {
  getItem: (k) => storageMap.get(k) || null,
  setItem: (k, v) => storageMap.set(k, String(v)),
  removeItem: (k) => storageMap.delete(k),
  clear: () => storageMap.clear()
};

// Mock indexedDB minimally for test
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

console.log('=== VERIFYING DRAFT REVISION AND SELECTIVE DELETION ===');

// Test Word Storage Services
const {
  saveDraftRevision: saveWordDraft,
  getDraftRevisions: getWordRevisions,
  deleteDraftRevision: deleteWordRevision,
  deleteDraftRevisions: deleteWordRevisions,
  clearDraftRevisions: clearWordRevisions,
  deleteDocument: deleteWordDoc
} = await import('../src/services/storage.ts');

const mockDoc1 = {
  meta: { id: 'test_doc_1', title: 'Test Document 1', type: 'word', createdAt: Date.now(), updatedAt: Date.now() },
  content: { html: '<p>Hello 1</p>', rawText: 'Hello 1' }
};

const mockDoc2 = {
  meta: { id: 'test_doc_2', title: 'Test Document 2', type: 'word', createdAt: Date.now(), updatedAt: Date.now() },
  content: { html: '<p>Hello 2</p>', rawText: 'Hello 2' }
};

// 1. Create revisions for doc 1
const rev1 = await saveWordDraft(mockDoc1, 'Revision 1', true);
const rev2 = await saveWordDraft(mockDoc1, 'Revision 2', true);
const rev3 = await saveWordDraft(mockDoc1, 'Revision 3', true);

let revs = await getWordRevisions(mockDoc1.meta.id);
assert.strictEqual(revs.length, 3, 'Expected 3 revisions created');
console.log('  ✓ Created 3 draft revisions');

// 2. Delete single revision
await deleteWordRevision(mockDoc1.meta.id, rev1.id);
revs = await getWordRevisions(mockDoc1.meta.id);
assert.strictEqual(revs.length, 2, 'Expected 2 revisions remaining after single deletion');
console.log('  ✓ Single draft revision deletion verified');

// 3. Batch delete selective revisions
await deleteWordRevisions(mockDoc1.meta.id, [rev2.id, rev3.id]);
revs = await getWordRevisions(mockDoc1.meta.id);
assert.strictEqual(revs.length, 0, 'Expected 0 revisions remaining after batch deletion');
console.log('  ✓ Batch multi-select revision deletion verified');

// 4. Test Deck Storage Services
const {
  saveDraftRevision: saveDeckDraft,
  getDraftRevisions: getDeckRevisions,
  deleteDraftRevision: deleteDeckRevision,
  deleteDraftRevisions: deleteDeckRevisions,
  clearDraftRevisions: clearDeckRevisions,
  deleteDocument: deleteDeckDoc
} = await import('../../deck/src/services/storage.ts');

const mockDeck1 = {
  meta: { id: 'test_deck_1', title: 'Test Deck 1', type: 'powerpoint', createdAt: Date.now(), updatedAt: Date.now(), slideCount: 3 },
  content: { aspectRatio: '16:9', slides: [{ id: 's1', objects: [] }, { id: 's2', objects: [] }, { id: 's3', objects: [] }] }
};

const dRev1 = await saveDeckDraft(mockDeck1, 'Deck Rev 1', true);
const dRev2 = await saveDeckDraft(mockDeck1, 'Deck Rev 2', true);
const dRev3 = await saveDeckDraft(mockDeck1, 'Deck Rev 3', true);

let deckRevs = await getDeckRevisions(mockDeck1.meta.id);
assert.strictEqual(deckRevs.length, 3, 'Expected 3 deck revisions created');
console.log('  ✓ Created 3 deck revisions');

await deleteDeckRevisions(mockDeck1.meta.id, [dRev1.id, dRev2.id]);
deckRevs = await getDeckRevisions(mockDeck1.meta.id);
assert.strictEqual(deckRevs.length, 1, 'Expected 1 deck revision remaining after batch deletion');
console.log('  ✓ Deck batch multi-select revision deletion verified');

await clearDeckRevisions(mockDeck1.meta.id);
deckRevs = await getDeckRevisions(mockDeck1.meta.id);
assert.strictEqual(deckRevs.length, 0, 'Expected 0 deck revisions after clear');
console.log('  ✓ Clear all revisions verified');

// 5. Test localStorage cleanup on document delete
await saveDeckDraft(mockDeck1, 'Deck Rev Before Delete', true);
assert(localStorage.getItem(`office_draft_rev_${mockDeck1.meta.id}`) !== null, 'Revisions should exist in localStorage');
await deleteDeckDoc(mockDeck1.meta.id);
assert.strictEqual(localStorage.getItem(`office_draft_rev_${mockDeck1.meta.id}`), null, 'Draft revisions should be deleted when doc is deleted');
console.log('  ✓ Automatic draft revisions cleanup upon document deletion verified');

console.log('=== ALL SELECTIVE DELETION & DRAFT TESTS PASSED SUCCESSFULLY! ===');
