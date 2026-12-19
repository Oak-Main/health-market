import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { verifyMirrors } from './enrollment-mirrors.mjs';

const config = JSON.parse(readFileSync('aeo.config.json'));
const oe = JSON.parse(readFileSync('public/oe-window.json'));
const asset = name => readFileSync('public/' + name);

test('each section uses its own verification date and excludes superseded claims', () => {
  for (const page of config.pages) {
    const federal = page.section === 'federal-enrollment-dates';
    const expected = federal ? oe.asOf : oe.stateNoteAsOf;
    const body = asset('aeo/' + page.id + '.md').toString();
    assert.ok(body.includes(federal ? oe.datesSummary : oe.stateNote));
    for (const id of page.fact_ids) {
      assert.equal(config.canonical_facts.find(f => f.id === id).verified_on, expected);
    }
    if (federal) {
      assert.doesNotMatch(body, /\b(?:dec(?:ember)?|jan(?:uary)?)\.?\s+15\b/i);
      for (const phrase of ['through january 15', 'december 15, 2026 for january 1']) {
        assert.ok(page.stale_blacklist.includes(phrase));
      }
    }
  }
});

test('published checks reject stale, missing or mislabeled mirrors and unexpected index links', async () => {
  const run = (change = () => ({}), read = asset) => verifyMirrors(async path => {
    const file = path === '/open-enrollment' ? 'aeo/marketplace-enrollment-2027.md'
      : path.endsWith('.md') && !path.startsWith('/aeo/') ? 'aeo' + path : path.slice(1);
    const { body = asset(file), status = 200, type = 'text/markdown' } = change(path);
    return new Response(body, { status, headers: { 'Content-Type': type, 'X-Robots-Tag': 'noindex' } });
  }, read, config);
  await run();
  await assert.rejects(run(p => p === '/aeo/state-enrollment-2027.md' ? { body: 'stale' } : {}), /bytes differ/);
  await assert.rejects(run(p => p === '/llms.txt' ? { type: 'text/html' } : {}), /llms\.txt/);
  await assert.rejects(run(p => p === '/marketplace-enrollment-2027.md' ? { status: 404 } : {}), /marketplace-enrollment/);
  const extra = Buffer.from(asset('llms.txt') + '\n- [Extra](<https://example.org/aeo/extra.md>)');
  await assert.rejects(run(p => p === '/llms.txt' ? { body: extra } : {}, n => n === 'llms.txt' ? extra : asset(n)), /extra\.md/);
});
