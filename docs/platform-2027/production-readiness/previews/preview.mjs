// Final local previews of vfi and Riga, with the real roboKidovathon app, the saved Site CMS content and no database.
//
// Three states:
//   current  today's site (branch close-completed-season) with the content saved in the Site CMS today;
//   release  the new code (branch fi-2027/vfi-riga) with the same saved content, before any Site CMS change;
//   final    the new code with the Site CMS update applied (../cms-update: apply.ts output).
//
// 1. Start both versions against a stub database, each in its own worktree:
//      VITE_SUPABASE_URL=https://stub.supabase.invalid VITE_SUPABASE_ANON_KEY=stub-anon-key \
//        npx vite --config vite.local-preview.config.mts --port 5301 --strictPort --host 127.0.0.1   (current)
//      … --port 5302 …                                                                               (new code)
// 2. node preview.mjs <saved-dir> <updated-dir> [out-dir] [puppeteer-core package.json]
//      <saved-dir>    <site>.saved.json ({ content }), as stored in fut_inno_site_content (rebuilt from the
//                     SkillSkolan migrations; before going live, an export of the production rows)
//      <updated-dir>  <site>.updated.json from ../cms-update/apply.ts
//
// Requests to the stub database are answered here: each site's saved content, the 2026 season closed for Västerås
// and Riga open (as after step 1), and nothing else. No ideas, winners or bookings are invented. In the final state
// vfi's photo list holds three clearly labelled PLACEHOLDER items, two approved and one not, to show that Riga shows
// what is approved once on vfi and that an item without approval appears nowhere. No real media is used.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const [savedDir, updatedDir] = process.argv.slice(2);
if (!updatedDir) throw new Error('Usage: node preview.mjs <saved-dir> <updated-dir> [out-dir] [puppeteer-core package.json]');
const out = process.argv[4] ?? here;
const require = createRequire(process.argv[5] ?? '/Users/pramodkumar/FY27/future-innohack-preview/tools/package.json');
const puppeteer = require('puppeteer-core');
mkdirSync(out, { recursive: true });

const SERVERS = { current: 'http://127.0.0.1:5301', release: 'http://127.0.0.1:5302', final: 'http://127.0.0.1:5302' };
const PAGES = { 'vfi-home': '/', 'riga-home': '/riga', 'vfi-events': '/events', 'riga-events': '/riga/events' };
const DESKTOP = { width: 1280, height: 900 };
const MOBILE = { width: 390, height: 844, isMobile: true, hasTouch: true };
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };

const read = (f) => JSON.parse(readFileSync(f, 'utf8')).content;
const SITES = ['vfi', 'riga', 'ibk', 'esk', 'vxo'];
const saved = Object.fromEntries(SITES.map((s) => [s, read(join(savedDir, `${s}.saved.json`))]));
const svg = (label) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="800" height="450" fill="#e2e8f0"/>` +
      `<rect x="8" y="8" width="784" height="434" fill="none" stroke="#94a3b8" stroke-width="4" stroke-dasharray="16 10"/>` +
      `<text x="400" y="215" font-family="Arial" font-size="34" font-weight="700" fill="#475569" text-anchor="middle">PLACEHOLDER</text>` +
      `<text x="400" y="260" font-family="Arial" font-size="22" fill="#475569" text-anchor="middle">${label}</text></svg>`,
  );
const S = (en, sv = en) => ({ en, sv });
const PLACEHOLDERS = [
  { title: S('PLACEHOLDER · approved photo'), caption: S('An approved event photo, entered once in the vfi Site CMS'), image: svg('approved event photo goes here'), video: '', approved: true },
  { title: S('PLACEHOLDER · approved video'), caption: S('A link to an approved event video'), image: svg('approved video goes here'), video: 'https://example.invalid/approved-video', approved: true },
  { title: S('PLACEHOLDER · NOT APPROVED'), caption: S('Waiting for consent: must not appear on any site'), image: svg('not approved'), video: '', approved: false },
];
const withPlaceholders = (doc) => ({
  ...doc,
  sections: doc.sections.map((s) => (s.type === 'season-2026' ? { ...s, data: { ...s.data, gallery: PLACEHOLDERS } } : s)),
});
const final = { ...saved, vfi: withPlaceholders(read(join(updatedDir, 'vfi.updated.json'))), riga: read(join(updatedDir, 'riga.updated.json')) };
const CONTENT = { current: saved, release: saved, final };

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--no-first-run', '--hide-scrollbars'],
});

// Each page gets its own browser context, so a language chosen on one page (kept in localStorage) doesn't carry over.
// quiet: for the button checks only. The voting popup (VotePrompt, after 6 s, once per visit) is marked as already
// seen, and smooth scrolling is off, so a click lands on the button that was scrolled to and not on whatever passes under
// the pointer while the page is still scrolling. The screenshots keep both.
async function open(state, path, viewport = DESKTOP, quiet = false) {
  const context = await browser.createBrowserContext();
  const p = await context.newPage();
  if (quiet)
    await p.evaluateOnNewDocument(() => {
      try { sessionStorage.setItem('vote_prompt_shown', '1'); } catch { /* storage blocked */ }
      document.addEventListener('DOMContentLoaded', () => {
        const st = document.createElement('style');
        st.textContent = '*, html { scroll-behavior: auto !important; }';
        document.head.appendChild(st);
      });
    });
  p.on('close', () => context.close().catch(() => {}));
  await p.setViewport(viewport);
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = r.url();
    if (!u.includes('stub.supabase.invalid')) return r.continue();
    if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors });
    const json = (b, s = 200) => r.respond({ status: s, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(b) });
    if (u.includes('/fut_inno_site_content')) {
      const site = (u.match(/site=eq\.([a-z]+)/) || [])[1];
      const doc = CONTENT[state][site];
      const single = (r.headers()['accept'] ?? '').includes('vnd.pgrst.object');
      if (!doc) return single ? json({ message: 'none' }, 406) : json([]);
      return single ? json({ content: doc }) : json([{ content: doc }]);
    }
    const rpc = (u.match(/\/rpc\/([a-z_]+)/) || [])[1];
    if (rpc === 'fut_inno_city_status') {
      const body = JSON.parse(r.postData() || '{}');
      if (body._city_slug === 'riga') return json({ registrations_open: true, closed_forms: [], idea_voting_open: true });
      // As after the step-1 season closure (SkillSkolan supabase/manual/fut_inno_close_2026_season.sql).
      if (body._city_slug === 'eskilstuna') return json({ registrations_open: true, closed_forms: ['competition', 'build-play', 'idea'], idea_voting_open: false });
      return json({ registrations_open: true, closed_forms: ['competition', 'build-play', 'hackathon', 'winter-splash', 'idea'], idea_voting_open: false });
    }
    if (rpc === 'fut_inno_hackathon_results') return json(null);
    return json([]);
  });
  await p.goto(SERVERS[state] + path, { waitUntil: 'networkidle0', timeout: 60000 });
  await new Promise((res) => setTimeout(res, 1200));
  return p;
}

const reveal = (p) =>
  p.evaluate(async () => {
    document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; });
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 100)); }
    window.scrollTo(0, 0);
  });
const textOf = (p) => p.evaluate(() => document.body.innerText);
const sectionIds = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-section], section[id]')].map((s) => s.dataset.section || s.id).filter((v, i, a) => v && a.indexOf(v) === i));

// ── Screenshots ──
const shots = [];
for (const state of Object.keys(SERVERS)) {
  for (const [name, path] of Object.entries(PAGES)) {
    if (state !== 'final' && name.endsWith('events')) continue; // the events pages don't use saved content
    for (const viewport of state === 'final' ? [DESKTOP, MOBILE] : [DESKTOP]) {
      const p = await open(state, path, viewport);
      await reveal(p);
      await new Promise((res) => setTimeout(res, 700));
      const file = `${name}-${state}-${viewport.width < 600 ? 'mobile' : 'desktop'}.jpg`;
      await p.screenshot({ path: join(out, file), fullPage: true, type: 'jpeg', quality: 60 });
      const info = await p.evaluate(() => ({ overflow: document.documentElement.scrollWidth - window.innerWidth, height: document.body.scrollHeight }));
      shots.push({ file, state, page: name, viewport: viewport.width, sections: await sectionIds(p), ...info });
      await p.close();
    }
  }
}

// ── Checks ──
const checks = [];
const check = (area, what, ok, detail = '') => checks.push({ area, what, ok: ok === null ? null : !!ok, detail });
const SWEDISH = /MISV|Mälardalen|Västerås|Eskilstuna|Växhuset|\bABF\b|Indisk BarnKlubb|\bIBK\b|Blix|(October|November|December) 2026|\bSEK\b|Lgr ?22/i;
const outside = async (p, id) => {
  const all = await textOf(p);
  const inner = await p.$eval(`#${id}`, (e) => e.innerText).catch(() => '');
  return inner ? all.replace(inner, '') : all;
};

// Riga before and after the Site CMS update (release code)
for (const state of ['release', 'final']) {
  for (const lang of ['en', 'lv']) {
    const p = await open(state, '/riga', DESKTOP, true);
    if (lang === 'lv') {
      // Click LV until the page shows Latvian (a click while the header is still animating can be lost).
      const LV = 'button[aria-label="Mainīt valodu uz latviešu"]';
      for (let k = 0; k < 3; k++) {
        await p.click(LV);
        const on = await p.waitForFunction((sel) => document.querySelector(sel)?.className.includes('bg-[#006AA7]'), { timeout: 3000 }, LV).then(() => true, () => false);
        if (on) break;
      }
      await new Promise((res) => setTimeout(res, 1500));
    }
    await reveal(p);
    await new Promise((res) => setTimeout(res, 600));
    const rest = await outside(p, 'season-2026');
    const hits = [...new Set(rest.match(new RegExp(SWEDISH.source, 'gi')) ?? [])];
    const feb = (rest.match(/12\.?\s*[–-]\s*13\.?\s*(February|februār)/gi) ?? []).length;
    if (state === 'final') {
      check('Riga content', `final (${lang}): no Swedish venues, partners, dates, prices or curriculum outside "Our Swedish journey"`, hits.length === 0, hits.join(', ') || 'none');
      check('Riga content', `final (${lang}): the earlier "12–13 February" hackathon date is gone`, feb === 0, `${feb} mentions`);
      check('Riga content', `final (${lang}): 6 February 2027 at the International School of Riga`, lang === 'en' ? /6 February 2027/i.test(rest) && /International School of Riga/i.test(rest) : /6\. februāris|6 FEBRUĀRIS|6\. FEBRUĀRIS/i.test(rest) && /Rīgas Starptautiskā skola|International School of Riga/i.test(rest), '');
      check('Riga content', `final (${lang}): the University Grand Finale is under discussion`, lang === 'en' ? /under discussion/i.test(rest) : /tiek apspriests/i.test(rest), '');
      const season = await p.$eval('#season-2026', (e) => e.innerText).catch(() => '');
      check('Riga content', `final (${lang}): the Swedish journey is labelled as Sweden`, lang === 'en' ? /in Sweden/i.test(season) && /Took place in Sweden/i.test(season) : /Zviedrij/i.test(season), '');
    } else {
      check('Riga content', `release before the Site CMS update (${lang}): what the saved content still shows`, null, `${hits.length ? hits.join(', ') : 'no Swedish terms'}; "12–13 February" ${feb}×`);
    }
    await p.close();
  }
}

// Section order in the final state
for (const [site, path, expected] of [
  ['vfi', '/', ['season-2026', 'riga-2027', 'opportunities']],
  ['Riga', '/riga', ['riga-2027', 'season-2026', 'opportunities']],
]) {
  const p = await open('final', path);
  await reveal(p);
  const ids = await sectionIds(p);
  const at = expected.map((id) => ids.indexOf(id));
  check('Sections', `${site}: ${expected.join(', ')} present, in this order`, at.every((i) => i >= 0) && at.every((i, k) => k === 0 || i > at[k - 1]), ids.join(','));
  await p.close();
}

// Shared photos and videos: approved once on vfi, shown on vfi and Riga; not approved: nowhere
for (const [site, path] of [['vfi', '/'], ['Riga', '/riga']]) {
  const p = await open('final', path);
  await reveal(p);
  const t = await p.$eval('#season-2026', (e) => e.innerText).catch(() => '');
  check('Shared content', `${site}: shows the two approved placeholders from vfi`, /approved photo/i.test(t) && /approved video/i.test(t), '');
  check('Shared content', `${site}: the item without approval appears nowhere`, !/NOT APPROVED/i.test(await textOf(p)) && !(await p.$$eval('img', (is) => is.some((i) => decodeURIComponent(i.src).includes('not approved')))), '');
  check('Shared content', `${site}: no "See the winners" link before results are published`, !/See the winners/i.test(t), '');
  await p.close();
}

// Enquiry routes: every opportunities and Riga 2027 button opens the right region's register page
for (const [site, path, selector, prefix] of [
  ['vfi', '/', '#opportunities a, #opportunities button', '/register?tab='],
  ['vfi', '/', '#riga-2027 a, #riga-2027 button', '/riga'],
  ['Riga', '/riga', '#opportunities a, #opportunities button, #riga-2027 a, #riga-2027 button', '/riga/register?tab='],
]) {
  const p0 = await open('final', path, DESKTOP, true);
  await reveal(p0);
  const labels = await p0.$$eval(selector, (bs) => bs.map((b) => b.textContent.trim()));
  await p0.close();
  const res = [];
  for (const [i, label] of labels.entries()) {
    const p = await open('final', path, DESKTOP, true);
    await reveal(p);
    const els = await p.$$(selector);
    await els[i].evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await new Promise((res2) => setTimeout(res2, 300));
    await els[i].click();
    await new Promise((res2) => setTimeout(res2, 900));
    const u = new URL(p.url());
    res.push([label, u.pathname + u.search]);
    await p.close();
  }
  check('Enquiry routes', `${site} ${selector.split(',')[0].split(' ')[0]}: every button opens ${prefix}…`, res.length > 0 && res.every(([, to]) => to.startsWith(prefix)), res.map(([l, to]) => `${l} → ${to}`).join(' | '));
}
for (const [site, path, want, not] of [
  ['vfi', '/register?tab=mentor', /Any VFI event/, /December 2026|december 2026/],
  ['Riga', '/riga/register?tab=mentor', /Riga Future Innovators events/, /Västerås|December 2026|VFI event/],
]) {
  const p = await open('final', path);
  const t = await textOf(p);
  check('Enquiry routes', `${site}: the mentor form offers only current events`, want.test(t) && !not.test(t), (t.match(want) || [''])[0]);
  await p.close();
}

// Languages: vfi EN/SV, Riga EN/LV
{
  const p = await open('final', '/');
  check('Languages', 'vfi offers English and Swedish only', !!(await p.$('button[aria-label="Byt språk till svenska"]')) && !(await p.$('button[aria-label="Mainīt valodu uz latviešu"]')));
  await p.close();
  const r = await open('final', '/riga');
  check('Languages', 'Riga offers English and Latvian only', !!(await r.$('button[aria-label="Mainīt valodu uz latviešu"]')) && !(await r.$('button[aria-label="Byt språk till svenska"]')));
  await r.click('button[aria-label="Mainīt valodu uz latviešu"]');
  await new Promise((res) => setTimeout(res, 1500));
  await reveal(r);
  const sw = [...new Set((await textOf(r)).match(/\b(genomfört|planerat|anmäl|boka|säsongen|sverige|och|för)\b/gi) ?? [])];
  check('Languages', 'Riga in Latvian: no Swedish words', sw.length === 0, sw.join(', '));
  await r.close();
}

for (const s of shots.filter((x) => x.state === 'final')) check('Layout', `${s.file}: no sideways scrolling`, s.overflow <= 0, `overflow ${s.overflow}px`);

// The desktop header: the menu, region switch, language switch and register button all on screen (none cut off at the
// right edge), in both languages, from 1280 px (where the full menu starts) to 1920 px.
for (const [site, path, second] of [['vfi', '/', 'sv'], ['Riga', '/riga', 'lv']]) {
  for (const lang of ['en', second]) {
    const cut = [];
    for (const width of [1280, 1366, 1440, 1536, 1600, 1800, 1920]) {
      const p = await open('final', path, { width, height: 900 }, true);
      if (lang !== 'en') {
        await p.evaluate((l) => localStorage.setItem('app_language', l), lang);
        await p.reload({ waitUntil: 'networkidle0' });
        await new Promise((res) => setTimeout(res, 800));
      }
      const off = await p.evaluate(() =>
        [...document.querySelectorAll('header a, header button')]
          .filter((e) => e.offsetParent !== null && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > window.innerWidth + 0.5)
          .map((e) => (e.getAttribute('aria-label') || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 30)),
      );
      if (off.length) cut.push(`${width}px: ${off.join(' | ')}`);
      await p.close();
    }
    check('Layout', `${site} (${lang}): desktop header fits from 1280 to 1920 px, nothing cut off`, cut.length === 0, cut.join('; ') || 'fits');
  }
}

await browser.close();
writeFileSync(join(out, 'checks.json'), JSON.stringify({ shots, checks }, null, 2));
const failed = checks.filter((c) => c.ok === false);
console.log(checks.map((c) => `${c.ok === null ? 'INFO' : c.ok ? 'PASS' : 'FAIL'} | ${c.area} | ${c.what}${c.detail ? ` | ${c.detail}` : ''}`).join('\n'));
console.log(`\n${checks.filter((c) => c.ok).length}/${checks.filter((c) => c.ok !== null).length} checks passed`);
console.log(shots.map((s) => `${s.file} ${s.height}px: ${s.sections.join(',')}`).join('\n'));
process.exit(failed.length ? 1 : 0);
