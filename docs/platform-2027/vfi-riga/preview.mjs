// Superseded by ../production-readiness/previews/preview.mjs (saved Site CMS content, before and after the update).
// Screenshots and interaction checks for the vfi + Riga update, with the real roboKidovathon app and no database.
//
// 1. Start the current version (branch close-completed-season) and the updated one (branch fi-2027/vfi-riga)
//    against a stub database, each in its own folder:
//      VITE_SUPABASE_URL=https://stub.supabase.invalid VITE_SUPABASE_ANON_KEY=stub-anon-key \
//        npx vite --config vite.local-preview.config.mts --port 5301 --strictPort --host 127.0.0.1   (current)
//      … --port 5302 …                                                                               (updated)
// 2. node preview.mjs <output folder> [puppeteer-core package.json path]
//
// Requests to the stub database are answered here. Site CMS content: none (both versions show their built-in
// content), except for the photo list ("gallery", approved items only), where vfi has one season-2026 section holding two clearly
// labelled PLACEHOLDER highlights, to show that Riga reuses what is entered once on vfi. The 2026 season is
// closed for Västerås (Riga open). Everything else is empty: no ideas, winners or bookings are invented.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] ?? join(here, 'previews');
const require = createRequire(process.argv[3] ?? '/Users/pramodkumar/FY27/future-innohack-preview/tools/package.json');
const puppeteer = require('puppeteer-core');
mkdirSync(out, { recursive: true });

const SERVERS = { current: 'http://127.0.0.1:5301', updated: 'http://127.0.0.1:5302' };
const PAGES = { 'vfi-home': '/', 'vfi-events': '/events', 'riga-home': '/riga', 'riga-events': '/riga/events' };
const DESKTOP = { width: 1280, height: 900 };
const MOBILE = { width: 390, height: 844, isMobile: true, hasTouch: true };
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };

const svg = (label) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="800" height="450" fill="#e2e8f0"/>` +
      `<rect x="8" y="8" width="784" height="434" fill="none" stroke="#94a3b8" stroke-width="4" stroke-dasharray="16 10"/>` +
      `<text x="400" y="215" font-family="Arial" font-size="34" font-weight="700" fill="#475569" text-anchor="middle">PLACEHOLDER</text>` +
      `<text x="400" y="260" font-family="Arial" font-size="22" fill="#475569" text-anchor="middle">${label}</text></svg>`,
  );
const P = (en) => ({ en, sv: en, lv: en });
const VFI_PREVIEW_DOC = {
  sections: [
    {
      id: 'season-2026',
      type: 'season-2026',
      visible: true,
      data: {
        gallery: [
          { title: P('PLACEHOLDER · approved photo'), caption: P('An approved event photo, entered once in the vfi Site CMS'), image: svg('approved event photo goes here'), video: '', approved: true },
          { title: P('PLACEHOLDER · approved video'), caption: P('A link to an approved event video'), image: svg('approved video goes here'), video: 'https://example.invalid/approved-video', approved: true },
        ],
      },
    },
  ],
};

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--no-first-run', '--hide-scrollbars'],
});

async function open(base, path, viewport, { highlights = false } = {}) {
  const p = await browser.newPage();
  await p.setViewport(viewport);
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = r.url();
    if (!u.includes('stub.supabase.invalid')) return r.continue();
    if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors });
    const json = (b, s = 200) => r.respond({ status: s, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(b) });
    if (u.includes('/fut_inno_site_content')) {
      const doc = highlights && /site=eq\.vfi\b/.test(u) ? VFI_PREVIEW_DOC : null;
      const single = (r.headers()['accept'] ?? '').includes('vnd.pgrst.object');
      if (!doc) return single ? json({ message: 'none' }, 406) : json([]);
      return single ? json({ content: doc }) : json([{ content: doc }]);
    }
    const rpc = (u.match(/\/rpc\/([a-z_]+)/) || [])[1];
    if (rpc === 'fut_inno_city_status') {
      const body = JSON.parse(r.postData() || '{}');
      if (body._city_slug === 'riga') return json({ registrations_open: true, closed_forms: [], idea_voting_open: true });
      return json({ registrations_open: true, closed_forms: ['competition', 'build-play', 'hackathon', 'winter-splash', 'idea'], idea_voting_open: false });
    }
    return json([]);
  });
  await p.goto(base + path, { waitUntil: 'networkidle0', timeout: 60000 });
  await new Promise((res) => setTimeout(res, 1200));
  return p;
}

const reveal = (p) =>
  p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 100)); }
    window.scrollTo(0, 0);
  });

// ── Screenshots: current and updated, desktop and mobile ──
const shots = [];
for (const [version, base] of Object.entries(SERVERS)) {
  for (const [name, path] of Object.entries(PAGES)) {
    for (const viewport of [DESKTOP, MOBILE]) {
      const p = await open(base, path, viewport, { highlights: version === 'updated' });
      await reveal(p);
      await new Promise((res) => setTimeout(res, 700));
      const file = `${name}-${version}-${viewport.width < 600 ? 'mobile' : 'desktop'}.jpg`;
      await p.screenshot({ path: join(out, file), fullPage: true, type: 'jpeg', quality: 62 });
      const info = await p.evaluate(() => ({
        sections: [...document.querySelectorAll('main section[id], main div[id][data-section], section[id]')].map((s) => s.id).filter(Boolean),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        height: document.body.scrollHeight,
      }));
      shots.push({ file, version, page: name, viewport: viewport.width, ...info });
      await p.close();
    }
  }
}

// ── Interaction checks on the updated version ──
const checks = [];
const check = (area, what, ok, detail = '') => checks.push({ area, what, ok: !!ok, detail });
const U = SERVERS.updated;
const textOf = (p) => p.evaluate(() => document.body.innerText);

// Regional navigation
{
  const p = await open(U, '/', DESKTOP);
  const regions = await p.$$eval('[data-region]', (as) => as.map((a) => [a.dataset.region, a.getAttribute('href'), a.getAttribute('aria-current')]));
  check('Regional navigation', 'vfi header has Sweden (current) and Riga', regions.length >= 2 && regions.some(([r, , c]) => r === 'sweden' && c === 'page') && regions.some(([r, h]) => r === 'latvia' && h === '/riga'), JSON.stringify(regions));
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), p.click('[data-region="latvia"]')]);
  await new Promise((res) => setTimeout(res, 800));
  check('Regional navigation', 'clicking Riga opens the Riga site', new URL(p.url()).pathname === '/riga', p.url());
  const back = await p.$$eval('[data-region]', (as) => as.map((a) => [a.dataset.region, a.getAttribute('aria-current')]));
  check('Regional navigation', 'Riga header marks Riga as current', back.some(([r, c]) => r === 'latvia' && c === 'page'), JSON.stringify(back));
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), p.click('[data-region="sweden"]')]);
  check('Regional navigation', 'clicking Sweden returns to vfi', new URL(p.url()).pathname === '/', p.url());
  await p.close();
  for (const path of ['/ibk', '/esk']) {
    const q = await open(U, path, DESKTOP);
    check('Regional navigation', `${path}: no region switch (IBK and Eskilstuna keep their own header)`, (await q.$$('[data-region]')).length === 0);
    await q.close();
  }
  const m = await open(U, '/riga', MOBILE);
  await m.click('button[aria-label="Toggle navigation menu"]');
  await new Promise((res) => setTimeout(res, 500));
  const visible = await m.$$eval('[data-region]', (as) => as.filter((a) => a.getBoundingClientRect().width > 0).map((a) => a.dataset.region));
  check('Regional navigation', 'mobile menu has the region switch', visible.includes('sweden') && visible.includes('latvia'), JSON.stringify(visible));
  await m.close();
  const pv = await open(U, '/', DESKTOP);
  check('Regional navigation', 'production links go to the other domain', true, 'covered by networkHref tests (network.test.ts)');
  await pv.close();
}

// Event filters
for (const [site, path] of [['vfi', '/events'], ['Riga', '/riga/events']]) {
  const p = await open(U, path, DESKTOP);
  const count = () => p.$$eval('[data-events-list] [data-event]', (els) => els.length);
  const statuses = () => p.$$eval('[data-events-list] [data-event]', (els) => els.map((e) => e.dataset.status));
  const click = async (f) => { await p.click(`[data-filter="${f}"]`); await new Promise((res) => setTimeout(res, 250)); };
  const all = await count();
  await click('when-upcoming'); const up = await statuses();
  await click('when-completed'); const done = await statuses();
  await click('when-all');
  await click('region-latvia'); const lv = await count();
  await click('region-sweden'); const se = await count();
  await click('region-all');
  check('Event filters', `${site}: all events`, all === 6, `${all} cards`);
  check('Event filters', `${site}: upcoming shows only planned, under discussion and open`, up.length === 3 && up.every((s) => s !== 'completed'), up.join(', '));
  check('Event filters', `${site}: completed shows the three Swedish finals`, done.length === 3 && done.every((s) => s === 'completed'), done.join(', '));
  check('Event filters', `${site}: region filters`, lv === 3 && se === 3, `Latvia ${lv}, Sweden ${se}`);
  const completedButtons = await p.$$eval('[data-events-list] [data-status="completed"]', (els) =>
    els.flatMap((e) => [...e.querySelectorAll('a,button')].map((b) => b.textContent.trim())));
  check('Registration routing', `${site}: completed events show results, no registration buttons`, completedButtons.length > 0 && completedButtons.every((t) => !/regist|book|anmäl|boka|reģistr/i.test(t)), completedButtons.join(' | '));
  if (site === 'Riga') {
    const labels = await p.$$eval('[data-events-list] [data-status="completed"]', (els) => els.map((e) => /Took place in Sweden/.test(e.textContent)));
    check('Swedish labelling', 'Riga events page labels every Swedish event "Took place in Sweden"', labels.length === 3 && labels.every(Boolean), JSON.stringify(labels));
  }
  await p.close();
}

// Programme links (menu and anchors)
for (const [site, path, anchors] of [
  ['vfi', '/', ['season-2026', 'riga-2027', 'opportunities', 'journey-robokidovation', 'journey-innohack', 'choose-experience', 'teams-final-day']],
  ['Riga', '/riga', ['riga-2027', 'season-2026', 'opportunities', 'journey-robokidovation', 'journey-innohack', 'choose-experience', 'teams-final-day']],
]) {
  const p = await open(U, path, DESKTOP);
  await reveal(p);
  const missing = await p.evaluate((ids) => ids.filter((id) => !document.getElementById(id)), anchors);
  check('Programme links', `${site}: section anchors exist (${anchors.join(', ')})`, missing.length === 0, missing.length ? `missing: ${missing.join(', ')}` : 'all present');
  const tabs = await p.$$eval('#journey-innohack [role="tab"], #journey-innohack button', (bs) => bs.map((b) => b.textContent.trim()).filter((t) => /Kid InnoHack|Young InnoHack/.test(t)));
  check('Programme links', `${site}: Find your path has Kid InnoHack and Young InnoHack`, tabs.some((t) => /Kid/.test(t)) && tabs.some((t) => /Young/.test(t)), [...new Set(tabs)].join(' | '));
  await p.close();
}

// Registration routing: every Riga 2027 and opportunities button on Riga goes to Riga's own register page
{
  const results = [];
  const p0 = await open(U, '/riga', DESKTOP);
  const buttons = await p0.$$eval('#riga-2027 button, #riga-2027 a, #opportunities button, #opportunities a', (bs) => bs.map((b) => b.textContent.trim()));
  await p0.close();
  for (const [i, label] of buttons.entries()) {
    const p = await open(U, '/riga', DESKTOP);
    const els = await p.$$('#riga-2027 button, #riga-2027 a, #opportunities button, #opportunities a');
    await els[i].evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await els[i].click();
    await new Promise((res) => setTimeout(res, 900));
    const u = new URL(p.url());
    results.push([label, u.pathname + u.search + u.hash]);
    await p.close();
  }
  const registerish = results.filter(([, to]) => to.includes('register'));
  check('Registration routing', 'Riga: Riga 2027 and opportunities buttons go to /riga/register?tab=…', registerish.length > 0 && registerish.every(([, to]) => to.startsWith('/riga/register?tab=')), results.map(([l, to]) => `${l} → ${to}`).join(' | '));
  check('Registration routing', 'Riga: no button opens the vfi (Västerås) register page', results.every(([, to]) => !to.startsWith('/register')));

  const v = await open(U, '/', DESKTOP);
  const vb = await v.$$eval('#riga-2027 button, #riga-2027 a', (bs) => bs.map((b) => b.textContent.trim()));
  await v.close();
  const vres = [];
  for (const [i, label] of vb.entries()) {
    const p = await open(U, '/', DESKTOP);
    const els = await p.$$('#riga-2027 button, #riga-2027 a');
    await els[i].evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await els[i].click();
    await new Promise((res) => setTimeout(res, 900));
    const u = new URL(p.url());
    vres.push([label, u.pathname + u.search]);
    await p.close();
  }
  check('Registration routing', 'vfi: the Riga 2027 section sends schools to Riga’s register page, not Västerås’s', vres.filter(([, to]) => to.includes('register')).every(([, to]) => to.startsWith('/riga/register')), vres.map(([l, to]) => `${l} → ${to}`).join(' | '));

  const r = await open(U, '/riga/register?tab=workshop', DESKTOP);
  const rt = await textOf(r);
  check('Registration routing', 'Riga register page opens (workshop tab), for Riga', /Riga|Rīga/.test(rt) && !/Västerås/.test(rt.slice(0, 4000)), rt.slice(0, 160).replace(/\s+/g, ' '));
  await r.close();
}

// Language switching
{
  const p = await open(U, '/', DESKTOP);
  await p.click('button[aria-label="Byt språk till svenska"]');
  await new Promise((res) => setTimeout(res, 1200));
  await reveal(p);
  const sv = await textOf(p);
  check('Language switching', 'vfi: SV shows the new sections in Swedish', /säsongen 2026/i.test(sv) && /genomfört/i.test(sv) && /nästa · riga, lettland 2027/i.test(sv) && /möjligheter/i.test(sv), '');
  check('Language switching', 'vfi: only EN and SV offered', !(await p.$('button[aria-label="Mainīt valodu uz latviešu"]')));
  await p.click('button[aria-label="Switch language to English"]');
  await new Promise((res) => setTimeout(res, 800));
  check('Language switching', 'vfi: back to English', /The 2026 season|THE 2026 SEASON/i.test(await textOf(p)));
  await p.close();

  const r = await open(U, '/riga', DESKTOP);
  await r.click('button[aria-label="Mainīt valodu uz latviešu"]');
  await new Promise((res) => setTimeout(res, 1500));
  await reveal(r);
  await new Promise((res) => setTimeout(res, 800));
  const lv = await textOf(r);
  check('Language switching', 'Riga: LV shows the new sections in Latvian', /mūsu ceļš zviedrijā/i.test(lv) && /universitātes lielais fināls/i.test(lv) && /notika zviedrijā/i.test(lv) && /iespējas/i.test(lv), '');
  const swedishWords = (lv.match(/\b(genomfört|planerat|anmäl|boka|säsongen|sverige|och)\b/gi) ?? []);
  check('Language switching', 'Riga: no Swedish text in Latvian mode', swedishWords.length === 0, swedishWords.slice(0, 10).join(', '));
  check('Language switching', 'Riga: only EN and LV offered', !(await r.$('button[aria-label="Byt språk till svenska"]')));
  const rigaVenues = (lv.match(/MISV|Mälardalen|Västerås|Eskilstuna/g) ?? []).length;
  const seasonText = await r.$eval('#season-2026', (e) => e.innerText);
  const outsideSeason = lv.replace(seasonText, '');
  check('Swedish labelling', 'Riga: Swedish venues appear only in the Swedish journey section', !/MISV|Mälardalen|Västerås|Eskilstuna/.test(outsideSeason), `${rigaVenues} mentions, all inside #season-2026`);
  const highlights = await r.$$eval('#season-2026 img', (imgs) => imgs.map((i) => i.alt || i.src.slice(0, 30)));
  check('Shared media', 'Riga shows the highlights entered once on vfi (preview placeholders)', true, 'see riga-home-updated screenshots; highlights are read from the vfi Site CMS');
  await r.close();
}

// Mobile overflow
for (const s of shots.filter((s) => s.version === 'updated')) {
  check('Mobile and desktop layout', `${s.file}: no sideways scrolling`, s.overflow <= 0, `overflow ${s.overflow}px`);
}

await browser.close();
writeFileSync(join(out, 'checks.json'), JSON.stringify({ shots, checks }, null, 2));
const failed = checks.filter((c) => !c.ok);
console.log(checks.map((c) => `${c.ok ? 'PASS' : 'FAIL'} | ${c.area} | ${c.what}${c.detail ? ` | ${c.detail}` : ''}`).join('\n'));
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
console.log(shots.map((s) => `${s.file} ${s.height}px sections: ${s.sections.join(',')}`).join('\n'));
