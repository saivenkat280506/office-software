// .gdoc content is untrusted: it must not inject markup or script URLs.
import assert from 'node:assert/strict';
import { buildGdocReference } from '../src/services/gdocReference.ts';

const evil = JSON.stringify({ doc_id: '<img src=x onerror=alert(1)>', url: 'javascript:alert(1)' });
const a = buildGdocReference(evil, 'file');
assert.ok(!a.html.includes('<img'), a.html);
assert.ok(!a.html.includes('javascript:'), a.html);

const quoteUrl = JSON.stringify({ url: 'https://docs.google.com/d/x"><script>alert(1)</script>' });
const b = buildGdocReference(quoteUrl, 'file');
assert.ok(!b.html.includes('<script'), b.html);
assert.ok(!/href="[^"]*"[^ >]/.test(b.html), b.html);

const good = buildGdocReference(JSON.stringify({ doc_id: 'Plan', url: 'https://docs.google.com/document/d/abc' }), 'file');
assert.equal(good.title, 'Plan');
assert.ok(good.html.includes('href="https://docs.google.com/document/d/abc"'));
assert.equal(buildGdocReference('not json', 'Notes').title, 'Notes');
console.log('gdoc reference escaping OK');
