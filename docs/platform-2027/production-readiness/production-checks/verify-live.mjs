// Desktop and mobile verification of the LIVE sites (vfi.iniac.se, riga.iniac.se, and the other sites stay up),
// after each deploy of the release. Read-only: it opens public pages in a headless browser, switches language and
// clicks enquiry buttons to see where they lead. It never submits a form and sends nothing to the database.
//
//   node verify-live.mjs <stage> <out-dir> [puppeteer-core package.json]
//
// <stage>  current  smoke test of what is live now (before the release)
//          release  after #37, #38 and #39 are deployed, before the Site CMS update (D2)
//          final    after D2 (the vfi and Riga Site CMS content is saved)
// <out-dir> gets the screenshots (desktop 1280 px and mobile 390 px) and verify-live.json.
// Exit code 1 when a check for that stage fails.
// For a local rehearsal only: VERIFY_VFI and VERIFY_RIGA replace the two site addresses, and VERIFY_OTHERS=0 skips
// the other sites.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [stage, out, pkg] = process.argv.slice(2);
const STAGES = ['current', 'release', 'final'];
if (!STAGES.includes(stage) || !out) throw new Error('Usage: node verify-live.mjs <current|release|final> <out-dir> [puppeteer-core package.json]');
const at = (s) => STAGES.indexOf(stage) >= STAGES.indexOf(s); // this check applies from stage s on
const require = createRequire(pkg ?? '/Users/pramodkumar/FY27/future-innohack-preview/tools/package.json');
const puppeteer = require('puppeteer-core');
mkdirSync(out, { recursive: true });

const VFI = process.env.VERIFY_VFI ?? 'https://vfi.iniac.se';
const RIGA = process.env.VERIFY_RIGA ?? 'https://riga.iniac.se';
const DESKTOP = { width: 1280, height: 900 };
const MOBILE = { width: 390, height: 844, isMobile: true, hasTouch: true };
const LV = 'button[aria-label="Mainīt valodu uz latviešu"]';
const SV = 'button[aria-label="Byt språk till svenska"]';

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--no-first-run', '--hide-scrollbars'],
});
const checks = [];
const check = (area, what, ok, detail = '') => checks.push({ area, what, ok: ok === null ? null : !!ok, detail });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Each page in its own browser context, so a chosen language (kept in localStorage) doesn't carry over.
async function open(url, viewport = DESKTOP) {
  const context = await browser.createBrowserContext();
  const p = await context.newPage();
  p.on('close', () => context.close().catch(() => {}));
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.setViewport(viewport);
  const res = await p.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  p.status = res?.status();
  await wait(1500);
  return p;
}
const reveal = (p) =>
  p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    window.scrollTo(0, 0);
  });
const textOf = (p) => p.evaluate(() => document.body.innerText);
const sectionIds = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-section], section[id]')].map((s) => s.dataset.section || s.id).filter((v, i, a) => v && a.indexOf(v) === i));
const switchTo = async (p, button) => { await p.click(button); await wait(1500); };

// ── Pages: load, screenshot, sideways scrolling, script errors, desktop and mobile, each language ──
const PAGES = [
  ['vfi-home', `${VFI}/`, ['en', 'sv']],
  ['vfi-events', `${VFI}/events`, ['en']],
  ['riga-home', `${RIGA}/riga`, ['en', 'lv']],
  ['riga-events', `${RIGA}/riga/events`, ['en']],
];
const shots = [];
for (const [name, url, langs] of PAGES) {
  if (name.endsWith('events') && !at('release')) continue; // the events pages arrive with #39
  for (const viewport of [DESKTOP, MOBILE]) {
    for (const lang of langs) {
      const p = await open(url, viewport);
      if (lang === 'sv') await switchTo(p, SV).catch(() => {});
      if (lang === 'lv') await switchTo(p, LV).catch(() => {});
      await reveal(p);
      const file = `${name}-${lang}-${viewport.width < 600 ? 'mobile' : 'desktop'}.jpg`;
      await p.screenshot({ path: join(out, file), fullPage: true, type: 'jpeg', quality: 55 });
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      shots.push({ file, url, lang, viewport: viewport.width, status: p.status, sections: await sectionIds(p) });
      check('Pages', `${file}: loads (HTTP ${p.status}) without script errors`, p.status === 200 && p.errors.length === 0, p.errors.slice(0, 2).join(' | '));
      check('Layout', `${file}: no sideways scrolling`, overflow <= 0, `overflow ${overflow}px`);
      await p.close();
    }
  }
}

// ── Languages: vfi EN/SV, Riga EN/LV ──
{
  const v = await open(`${VFI}/`);
  check('Languages', 'vfi offers English and Swedish only', !!(await v.$(SV)) && !(await v.$(LV)));
  await v.close();
  const r = await open(`${RIGA}/riga`);
  check('Languages', 'Riga offers English and Latvian only', !!(await r.$(LV)) && !(await r.$(SV)));
  if (at('final')) {
    await switchTo(r, LV);
    await reveal(r);
    const sw = [...new Set((await textOf(r)).match(/\b(genomfört|planerat|anmäl|boka|säsongen|sverige|och|för)\b/gi) ?? [])];
    check('Languages', 'Riga in Latvian: no Swedish words', sw.length === 0, sw.join(', '));
  }
  await r.close();
}

// ── Built-in content for the Site CMS (#38) ──
for (const [site, base] of [['vfi', VFI], ['riga', RIGA]]) {
  const res = await fetch(`${base}/cms/builtin/${site}.json`, { headers: { Accept: 'application/json' } });
  let body = null;
  try { body = await res.json(); } catch { /* HTML: not deployed yet */ }
  const ok = res.status === 200 && body?.site === site && Array.isArray(body.sections) && res.headers.get('access-control-allow-origin') === '*';
  if (at('release')) check('Site CMS', `${base}/cms/builtin/${site}.json is JSON, readable by the Admin Panel`, ok, body ? `${body.sections?.length} sections` : `HTTP ${res.status}, not JSON`);
  else check('Site CMS', `${base}/cms/builtin/${site}.json`, null, body ? 'already published' : 'not published yet (expected before #38)');
}

// ── Sections in order (#39 brings them as built-in content) ──
for (const [site, url, expected] of [
  ['vfi', `${VFI}/`, ['season-2026', 'riga-2027', 'opportunities']],
  ['Riga', `${RIGA}/riga`, ['riga-2027', 'season-2026', 'opportunities']],
]) {
  const p = await open(url);
  await reveal(p);
  const ids = await sectionIds(p);
  const pos = expected.map((id) => ids.indexOf(id));
  const ok = pos.every((i) => i >= 0) && pos.every((i, k) => k === 0 || i > pos[k - 1]);
  check('Sections', `${site}: ${expected.join(', ')} present, in this order`, at('release') ? ok : null, ids.join(','));
  await p.close();
}

// ── Riga content facts (after the Site CMS update) ──
const SWEDISH = /MISV|Mälardalen|Västerås|Eskilstuna|Växhuset|\bABF\b|Indisk BarnKlubb|\bIBK\b|Blix|(October|November|December) 2026|\bSEK\b|Lgr ?22/i;
for (const lang of ['en', 'lv']) {
  const p = await open(`${RIGA}/riga`);
  if (lang === 'lv') await switchTo(p, LV);
  await reveal(p);
  const all = await textOf(p);
  const season = await p.$eval('#season-2026', (e) => e.innerText).catch(() => '');
  const rest = season ? all.replace(season, '') : all;
  const hits = [...new Set(rest.match(new RegExp(SWEDISH.source, 'gi')) ?? [])];
  const feb = (rest.match(/12\.?\s*[–-]\s*13\.?\s*(February|februār)/gi) ?? []).length;
  const f = at('final');
  check('Riga content', `Riga (${lang}): no Swedish venues, partners, dates, prices or curriculum outside the Swedish journey`, f ? hits.length === 0 : null, hits.join(', ') || 'none');
  check('Riga content', `Riga (${lang}): the earlier "12–13 February" date is gone`, f ? feb === 0 : null, `${feb} mentions`);
  check('Riga content', `Riga (${lang}): 6 February 2027 at the International School of Riga`, f ? (lang === 'en' ? /6 February 2027/i.test(rest) && /International School of Riga/i.test(rest) : /6\. februāris|6 FEBRUĀRIS|6\. FEBRUĀRIS/i.test(rest) && /Rīgas Starptautiskā skola|International School of Riga/i.test(rest)) : null, '');
  check('Riga content', `Riga (${lang}): the University Grand Finale is under discussion`, f ? (lang === 'en' ? /under discussion/i.test(rest) : /tiek apspriests/i.test(rest)) : null, '');
  if (season || f) check('Riga content', `Riga (${lang}): the Swedish journey is labelled as Sweden`, f ? (lang === 'en' ? /in Sweden/i.test(season) : /Zviedrij/i.test(season)) : null, '');
  check('Results', `Riga (${lang}): "See the winners" shown`, null, /See the winners|Skatīt uzvarētājus/i.test(all) ? 'yes: results are published' : 'no: results not published');
  await p.close();
}
{
  const p = await open(`${VFI}/`);
  await reveal(p);
  const t = await textOf(p);
  check('vfi content', 'vfi hero: 2026 season completed', at('final') ? /SEASON COMPLETED/i.test(t) : null, '');
  check('vfi content', 'vfi footer keeps contact@robokidovation.se', /contact@robokidovation\.se/i.test(t), '');
  check('Results', 'vfi: "See the winners" shown', null, /See the winners|Se vinnarna/i.test(t) ? 'yes: results are published' : 'no: results not published');
  await p.close();
}

// ── Enquiry routes: every opportunities and Riga 2027 button opens the right region's register page ──
if (at('release')) {
  for (const [site, url, selector, prefix] of [
    ['vfi', `${VFI}/`, '#opportunities a, #opportunities button', '/register?tab='],
    ['vfi', `${VFI}/`, '#riga-2027 a, #riga-2027 button', '/riga'],
    ['Riga', `${RIGA}/riga`, '#opportunities a, #opportunities button, #riga-2027 a, #riga-2027 button', '/riga/register?tab='],
  ]) {
    const p0 = await open(url);
    await reveal(p0);
    const labels = await p0.$$eval(selector, (bs) => bs.map((b) => b.textContent.trim()));
    await p0.close();
    const res = [];
    for (const [i, label] of labels.entries()) {
      const p = await open(url);
      await reveal(p);
      const els = await p.$$(selector);
      const before = p.url();
      // A DOM click (the same handler a visitor's tap runs), then wait up to 4 s for the address to change.
      await els[i].evaluate((e) => { e.scrollIntoView({ block: 'center' }); e.click(); });
      for (let t = 0; t < 20 && p.url() === before; t++) await wait(200);
      await wait(300);
      const u = new URL(p.url());
      res.push([label, u.pathname + u.search]);
      await p.close();
    }
    check('Enquiry routes', `${site} ${selector.split(',')[0].split(' ')[0]}: every button opens ${prefix}…`, res.length > 0 && res.every(([, to]) => to.startsWith(prefix)), res.map(([l, to]) => `${l} → ${to}`).join(' | '));
  }
  for (const [site, url, want, not] of [
    ['vfi', `${VFI}/register?tab=mentor`, /Any VFI event/, /December 2026|december 2026/],
    ['Riga', `${RIGA}/riga/register?tab=mentor`, /Riga Future Innovators events/, /Västerås|December 2026|VFI event/],
  ]) {
    const p = await open(url);
    const t = await textOf(p);
    check('Enquiry routes', `${site}: the mentor form offers only current events`, want.test(t) && !not.test(t), (t.match(want) || [''])[0]);
    await p.close();
  }
}

// ── The other sites keep working (they deploy with the same build) ──
for (const url of process.env.VERIFY_OTHERS === '0' ? [] : ['https://indiskbarnklubb.se/ibk', 'https://esk.iniac.se/esk', 'https://vxo.iniac.se/vxo']) {
  const p = await open(url);
  check('Other sites', `${url} loads without script errors`, p.status === 200 && p.errors.length === 0, `HTTP ${p.status}${p.errors.length ? `; ${p.errors[0]}` : ''}`);
  await p.close();
}

await browser.close();
writeFileSync(join(out, 'verify-live.json'), JSON.stringify({ stage, at: new Date().toISOString(), shots, checks }, null, 1));
console.log(checks.map((c) => `${c.ok === null ? 'INFO' : c.ok ? 'PASS' : 'FAIL'} | ${c.area} | ${c.what}${c.detail ? ` | ${c.detail}` : ''}`).join('\n'));
console.log(`\nStage ${stage}: ${checks.filter((c) => c.ok).length}/${checks.filter((c) => c.ok !== null).length} checks passed; ${shots.length} screenshots in ${out}`);
process.exit(checks.some((c) => c.ok === false) ? 1 : 0);
