import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { releaseYears } from './etl.mjs';
import { verifyMirrors } from './enrollment-mirrors.mjs';

const canonicalOrigin = 'https://subsidydropoff.com';
// The same checks can be run against a Pages preview or local Pages runtime.
const origin = new URL(process.argv[2] ?? canonicalOrigin).origin;
const local = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const asset = name => readFileSync(new URL('../public/' + name, import.meta.url));
function versioned(name) {
  const bytes = asset(name);
  return { bytes, path: '/' + name + '?v=' + createHash('sha256').update(bytes).digest('hex').slice(0, 16) };
}
const enrollment = local('public/oe-window.json');
const cases = local('src/etl/py2027/marketplace-cases.json');
const app = versioned('app.js');
const consent = versioned('ga4.js');
const stylesheet = versioned('styles.css');
const csp = asset('_headers').toString().match(/^\s*Content-Security-Policy:[ \t]*(.+)$/m)[1];
const pages = [
  ['/', 'Subsidy Dropoff — find the income where your ACA subsidy disappears', 'Find the dollar that costs you everything.'],
  ['/open-enrollment', 'Open enrollment — Subsidy Dropoff', 'Open enrollment'],
  ['/privacy', 'Privacy Policy — Subsidy Dropoff', 'Privacy Policy'],
  ['/terms', 'Terms of Use — Subsidy Dropoff', 'Terms of Use'],
  ['/contact', 'Contact — Subsidy Dropoff', 'Contact'],
];
const deadline = Date.now() + 420_000;
async function get(path, options, status = 200) {
  const remaining = deadline - Date.now();
  if (remaining <= 0) throw new Error('Publication verification timed out');
  const res = await fetch(origin + path, { cache: 'no-store', ...options, signal: AbortSignal.timeout(Math.min(20_000, remaining)) });
  assert.equal(res.status, status, path);
  return res;
}
async function post(path, input, status = 200) {
  return (await get(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) }, status)).json();
}
function quote(planYear, zip, countyFips, ages = [40], status = 200) {
  return post('/api/estimate', { planYear, zip, countyFips, ages, income: 46000, householdSize: ages.length,
    // These cases check premiums, so price everyone listed.
    medicaidDenied: true, noFreeMedicare: true }, status);
}
async function verifyPages() {
  for (const { bytes, path } of [app, consent, stylesheet, versioned('contact.js')]) {
    assert.deepEqual(Buffer.from(await (await get(path)).arrayBuffer()), bytes, `Published asset bytes differ: ${path}`);
  }
  assert.deepEqual(Buffer.from(await (await get('/meadow.webp')).arrayBuffer()), asset('meadow.webp'));
  for (const [path, title, heading] of pages) {
    const res = await get(path, { redirect: 'manual' });
    assert.equal(res.headers.get('content-security-policy'), csp, `Published CSP differs: ${path}`);
    const html = await res.text();
    assert.ok(html.includes(`<title>${title}</title>`) && html.includes(`<h1>${heading}</h1>`), `Wrong document: ${path}`);
    assert.ok(html.includes(`<link rel="canonical" href="${canonicalOrigin + path}">`), `Wrong canonical: ${path}`);
    assert.ok(html.includes(`<script src="${consent.path}" defer></script>`), `Wrong consent controller: ${path}`);
    assert.ok(html.includes(`<link rel="stylesheet" href="${stylesheet.path}">`), `Wrong stylesheet: ${path}`);
    assert.doesNotMatch(html, /<script\b[^>]*\bsrc=["']https:\/\/www\.googletagmanager\.com\/gtag\//i);
    assert.ok((html.match(/static\.cloudflareinsights\.com\/beacon/g) ?? []).length <= 1, `Duplicate Cloudflare beacon: ${path}`);
    const footer = html.match(/<nav class="footer-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    for (const link of ['/privacy', '/terms', '/contact']) assert.ok(footer?.includes(`href="${link}"`), `Missing ${link} link: ${path}`);
    assert.ok(footer?.includes('id="cookie-settings"'), `Missing Cookie settings: ${path}`);
    if (path === '/' || path === '/open-enrollment') {
      for (const text of [enrollment.datesSummary, enrollment.ruleStatus, enrollment.stateNote, enrollment.federalSep.summary]) {
        assert.ok(html.includes(text), `Published enrollment guidance differs: ${path}`);
      }
    }
    if (path === '/contact') {
      assert.ok(html.includes(`<script src="${versioned('contact.js').path}" defer></script>`), 'Wrong contact draft controller');
    }
    if (path === '/') {
      assert.ok(html.includes(`<script src="${app.path}" type="module">`), 'Published homepage references a previous calculator script');
    } else {
      assert.doesNotMatch(html, /<form\b|\/app\.js/);
    }
  }
  const sitemap = await (await get('/sitemap.xml')).text();
  for (const [path] of pages) assert.ok(sitemap.includes(`<loc>${canonicalOrigin + path}</loc>`), `Missing sitemap URL: ${path}`);
  const missing = await get('/__publication-check-missing', { redirect: 'manual' }, 404);
  assert.match(await missing.text(), /<h1>Page not found<\/h1>/);
  for (const alias of ['/calculator', '/cliff']) {
    const res = await get(alias, { redirect: 'manual' }, 301);
    assert.equal(new URL(res.headers.get('location'), origin).pathname, '/plan');
  }
  const plan = await get('/plan', { redirect: 'manual' });
  assert.ok((await plan.text()).includes(`<script src="${app.path}" type="module">`));
}

async function verify() {
  if (origin === canonicalOrigin) await verifyMirrors(get, asset, local('aeo.config.json'));
  await verifyPages();
  assert.deepEqual(await (await get('/oe-window.json')).json(), enrollment);
  for (const year of releaseYears) {
    const path = `data/${year}`;
    const manifest = local(`public/${path}/index.json`);
    assert.deepEqual(await (await get(`/${path}/index.json`)).json(), manifest, `Custom domain is serving a different ${year} release`);
    for (const prefix of year === '2027' ? ['995', '968', '750'] : [manifest.prefixes[0]]) {
      assert.deepEqual(await (await get(`/${path}/${prefix}.json`)).json(), local(`public/${path}/${prefix}.json`));
    }
  }
  // Exercise the deployed Pages Function, including every independent Marketplace case.
  for (let i = 0; i < cases.length; i += 4) {
    await Promise.all(cases.slice(i, i + 4).map(async c => {
      const d = await quote(2027, c.zip, c.countyFips, c.ages);
      assert.equal(d.result.location.countyFips, c.countyFips);
      assert.equal(d.result.benchmark.monthlySlcsp, c.monthlySlcsp);
      assert.equal(d.result.benchmark.slcspPlanId, c.planId);
    }));
  }
  const split = await quote(2027, '75034', undefined, [40], 422);
  assert.equal(split.unavailable.reason, 'ambiguous-zip');
  assert.deepEqual(split.unavailable.candidateCounties.map(c => c.fips).sort(), ['48085', '48121']);
  assert.equal((await quote(2027, '75034', '15003', [40], 422)).unavailable.reason, 'unknown-zip');
  assert.equal((await quote(2027, '92101', '06073', [40], 422)).unavailable.reason, 'state-based-exchange');
  assert.equal((await quote(2026, '99501', '02020')).result.benchmark.monthlySlcsp,
    local('public/data/2026/995.json').counties['02020'].slcspRateByAge['40']);
  const screened = (zip, countyFips, ages, income, status) =>
    post('/api/estimate', { planYear: 2027, zip, countyFips, ages, income, householdSize: ages.length }, status);
  const medicaid = await screened('85004', '04013', [40], 20000, 422);
  assert.equal(medicaid.unavailable.reason, 'other-coverage');
  assert.deepEqual(medicaid.unavailable.otherCoverage.medicaidAges, [40]);
  assert.ok((await screened('77002', '48201', [40], 20000)).result.ptc.monthlyPtc > 0);
  const medicare = (await screened('33101', '12086', [68, 63], 60000)).result.otherCoverage;
  assert.deepEqual([medicare.medicareAges, medicare.pricedAges], [[68], [63]]);
  for (const [region, ceiling, credit] of [['alaska', 79800, 32037], ['hawaii', 73440, 37454]]) {
    for (const [income, status, cents] of [[ceiling, 'within', credit], [ceiling + 0.01, 'above', 0]]) {
      const d = await post('/api/income-check', { planYear: 2027, region, householdSize: 1, income, monthlyBenchmark: 1000 });
      assert.equal(d.incomeStatus, status);
      assert.equal(d.estimatedMonthlyBenchmarkCredit, cents);
      assert.equal(d.suppliedMonthlyBenchmark, 100000);
    }
    const only = await post('/api/income-check', { planYear: 2027, region, householdSize: 1, income: ceiling });
    assert.equal(only.incomeStatus, 'within');
    assert.equal(only.estimatedMonthlyBenchmarkCredit, null);
  }
}
for (let attempt = 1; ; attempt++) {
  try { await verify(); break; }
  catch (error) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw error;
    console.log(`Waiting for verified publication (attempt ${attempt}): ${error.message.slice(0, 250)}`);
    await delay(Math.min(10_000, remaining));
  }
}
if (origin === canonicalOrigin) console.log('Verified llms.txt, all enrollment mirrors and aliases against this build');
console.log(`Verified consent assets, policy routes and CSP, the 2026 and 2027 releases, and ${cases.length} Marketplace comparisons on ${origin}`);
