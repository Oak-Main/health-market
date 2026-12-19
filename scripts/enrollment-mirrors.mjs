import assert from 'node:assert/strict';

export async function verifyMirrors(get, asset, config) {
  async function check(path, bytes, headers = {}) {
    const res = await get(path, { redirect: 'manual', headers });
    assert.equal(res.status, 200, path);
    assert.match(res.headers.get('content-type') ?? '', /^text\/markdown(?:\s*;|$)/i, path);
    assert.match(res.headers.get('x-robots-tag') ?? '', /\bnoindex\b/i, path);
    const body = Buffer.from(await res.arrayBuffer());
    assert.ok(body.equals(bytes), 'Published mirror bytes differ at ' + path);
    return body;
  }

  const index = await check('/llms.txt', asset('llms.txt'));
  const links = [...index.toString('utf8').matchAll(/\]\(<([^>]+)>\)/g)].map(m => m[1]);
  assert.ok(config.pages.length > 0);
  assert.deepEqual(links, config.pages.map(p => config.origin + '/aeo/' + p.id + '.md'));
  for (const link of links) {
    const path = new URL(link).pathname;
    const bytes = asset(path.slice(1));
    await check(path, bytes);
    await check(path.slice('/aeo'.length), bytes);
  }
  await check('/open-enrollment', asset('aeo/marketplace-enrollment-2027.md'), { Accept: 'text/markdown' });
}
