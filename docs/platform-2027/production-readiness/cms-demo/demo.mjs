// Site CMS management demonstration: the INIAC Admin Panel's Site CMS (SkillSkolan, branch
// fut-inno/site-cms-section-tools) on Riga's and vfi's saved content, with screenshots of each step.
// Nothing reaches a real database or website: every request goes to a stub answered here.
//
// 1. Start the Admin Panel against a stub database (in the SkillSkolan worktree; process variables win over .env):
//      VITE_SUPABASE_URL=https://stub.supabase.invalid VITE_SUPABASE_PUBLISHABLE_KEY=stub-anon-key \
//      VITE_SUPABASE_ANON_KEY=stub-anon-key VITE_SUPABASE_PROJECT_ID=stub \
//        npx vite --port 5310 --strictPort --host 127.0.0.1
//    and the new website (roboKidovathon fi-2027/vfi-riga) on 127.0.0.1:5302, which serves /cms/builtin/<site>.json
//    and the media in place of riga.iniac.se and vfi.iniac.se.
// 2. node demo.mjs <cmsdocs-dir> [out-dir] [puppeteer-core package.json]
//      <cmsdocs-dir>  <site>.saved.json ({ content, version, versions }) and admin_rows.json (countries, cities,
//                     programmes, sites), rebuilt from the SkillSkolan migrations
//
// The signed-in user is a stub super admin. Saving goes to an in-memory copy, so the version history updates as it
// would; it is thrown away when the script ends.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const [docs] = process.argv.slice(2);
if (!docs) throw new Error('Usage: node demo.mjs <cmsdocs-dir> [out-dir] [puppeteer-core package.json]');
const out = process.argv[3] ?? here;
const require = createRequire(process.argv[4] ?? '/Users/pramodkumar/FY27/future-innohack-preview/tools/package.json');
const puppeteer = require('puppeteer-core');
mkdirSync(out, { recursive: true });

const ADMIN = 'http://127.0.0.1:5310';
const WEBSITE = 'http://127.0.0.1:5302';
const SITE_HOSTS = ['vfi.iniac.se', 'riga.iniac.se', 'esk.iniac.se', 'vxo.iniac.se', 'indiskbarnklubb.se'];
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Access-Control-Expose-Headers': '*' };

// ── The stub database ──
const tables = JSON.parse(readFileSync(join(docs, 'admin_rows.json'), 'utf8'));
const state = {};
for (const s of tables.fut_inno_sites) {
  const d = JSON.parse(readFileSync(join(docs, `${s.site}.saved.json`), 'utf8'));
  state[s.site] = {
    version: d.version,
    content: d.content,
    versions: d.versions.map((v) => ({ site: s.site, ...v })),
  };
}
const USER = {
  id: '00000000-0000-4000-8000-00000000de00',
  aud: 'authenticated', role: 'authenticated', email: 'demo-admin@example.invalid',
  app_metadata: { provider: 'email' }, user_metadata: { full_name: 'Demo Admin' }, created_at: '2026-01-01T00:00:00Z',
};
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const exp = Math.floor(Date.now() / 1000) + 6 * 3600;
const JWT = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER.id, role: 'authenticated', email: USER.email, exp, aud: 'authenticated' })}.stub`;
const SESSION = { access_token: JWT, token_type: 'bearer', expires_in: 6 * 3600, expires_at: exp, refresh_token: 'stub', user: USER };

/** PostgREST eq filters (col=eq.value) applied to rows. */
const filter = (rows, url) => {
  const q = new URL(url).searchParams;
  return rows.filter((r) => [...q.entries()].every(([k, v]) => !v.startsWith('eq.') || String(r[k]) === decodeURIComponent(v.slice(3))));
};
const log = [];

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--no-first-run', '--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000 });
await page.evaluateOnNewDocument((session) => localStorage.setItem('sb-stub-auth-token', JSON.stringify(session)), SESSION);
page.on('dialog', async (d) => { log.push(`dialog: ${d.message()}`); await d.accept(d.type() === 'prompt' ? 'Events' : undefined); });
await page.setRequestInterception(true);
page.on('request', async (r) => {
  const u = new URL(r.url());
  const json = (b, s = 200, headers = {}) => r.respond({ status: s, headers: { ...cors, 'content-type': 'application/json', ...headers }, body: JSON.stringify(b) });
  if (u.hostname === '127.0.0.1' || u.protocol === 'data:' || u.protocol === 'blob:') return r.continue();
  // The websites: served by the local new website instead.
  if (SITE_HOSTS.includes(u.hostname)) {
    try {
      const res = await fetch(WEBSITE + u.pathname + u.search);
      const body = Buffer.from(await res.arrayBuffer());
      return r.respond({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') ?? 'application/octet-stream' }, body });
    } catch { return r.respond({ status: 502, body: '' }); }
  }
  if (u.hostname !== 'stub.supabase.invalid') { log.push(`blocked: ${u.hostname}${u.pathname}`); return r.abort(); }
  if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors });
  const single = (r.headers()['accept'] ?? '').includes('vnd.pgrst.object');
  const rows = (list) => (single ? (list.length ? json(list[0]) : json({ code: 'PGRST116', message: 'no rows' }, 406)) : json(list, 200, { 'content-range': `0-${Math.max(list.length - 1, 0)}/${list.length}` }));
  const p = u.pathname;
  if (p.startsWith('/auth/v1/user')) return json(USER);
  if (p.startsWith('/auth/v1/token')) return json(SESSION);
  if (p.startsWith('/auth/v1/')) return json({});
  if (p === '/rest/v1/user_roles') return rows([{ role: 'super_admin' }]);
  const table = p.replace('/rest/v1/', '');
  if (tables[table]) return rows(filter(tables[table], r.url()));
  if (table === 'fut_inno_site_content') {
    const site = (u.searchParams.get('site') ?? '').slice(3);
    const s = state[site];
    return rows(s ? [{ site, content: s.content, version: s.version, updated_at: '2026-12-20T10:00:00Z', updated_by: null }] : []);
  }
  if (table === 'fut_inno_site_versions') {
    const all = Object.values(state).flatMap((s) => s.versions);
    return rows(filter(all, r.url()).sort((a, b) => b.version - a.version));
  }
  if (table === 'rpc/fut_inno_save_site_content') {
    const { _site, _content, _base_version, _summary } = JSON.parse(r.postData() || '{}');
    const s = state[_site];
    if (s.version !== _base_version) return json({ code: '40001', message: 'Someone saved since' }, 409);
    s.version += 1;
    s.content = _content;
    s.versions.push({ site: _site, version: s.version, summary: _summary, saved_by_name: 'Demo Admin', saved_at: new Date().toISOString(), restored_from: null, content: _content });
    log.push(`saved ${_site} version ${s.version}: ${_summary}`);
    return json(s.version);
  }
  log.push(`stub: ${r.method()} ${p}${u.search.slice(0, 80)}`);
  return rows([]);
});

const wait = (ms) => new Promise((res) => setTimeout(res, ms));
const shots = [];
const shot = async (name, what, el = null) => {
  await wait(500);
  const file = `${String(shots.length + 1).padStart(2, '0')}-${name}.png`;
  if (el) await el.screenshot({ path: join(out, file) });
  else await page.screenshot({ path: join(out, file), fullPage: false });
  shots.push({ file, what });
};
const clickText = async (selector, text) => {
  const handle = await page.waitForFunction(
    (sel, t) => [...document.querySelectorAll(sel)].find((e) => e.textContent.replace(/\s+/g, ' ').trim().includes(t)),
    { timeout: 20000 }, selector, text,
  );
  await handle.asElement().evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await handle.asElement().click();
  await wait(400);
};
const dialog = () => page.$('[role="dialog"]');
const textIn = (sel) => page.$eval(sel, (e) => e.innerText).catch(() => '');

// ── 1. Riga: the built-in sections that aren't in the saved content ──
await page.goto(`${ADMIN}/super-admin/fut-inno/latvia/riga/cms`, { waitUntil: 'networkidle0', timeout: 90000 });
await page.waitForSelector('[data-testid="missing-builtins"]', { timeout: 30000 });
const missing = await textIn('[data-testid="missing-builtins"]');
await shot('riga-missing-builtins', 'Riga: the new built-in sections the saved content lacks, each with Add. The website already shows them.');

// ── 2. Add one; Undo appears; nothing is published until Save ──
await page.click('button[aria-label="Add Riga 2027 (planned events and programmes)"]');
await wait(600);
const bar = await textIn('.fixed.inset-x-0.bottom-0');
await shot('riga-added-riga-2027', 'Added "Riga 2027": selected for editing, an Undo banner, and the unsaved-changes bar with the change log.');

// ── 3. Reset one section, part by part, with a before-and-after preview ──
await clickText('button', 'Hero (top banner)');
await clickText('button', 'Reset to built-in');
await page.waitForSelector('[data-testid="reset-parts"]');
const parts = await textIn('[data-testid="reset-parts"]');
await shot('riga-reset-dialog', 'Reset the hero: what stays (visibility, own media and wording when ticked) and each part with its number of changes.', await dialog());
// Keep the promo part, show the changes of the first part.
const keepPromo = await page.$('[role="dialog"] button[aria-label^="Reset Round badge"]');
if (!keepPromo) throw new Error('no promo part');
await keepPromo.click();
await wait(300);
await clickText('[data-testid="reset-parts"] button', 'show');
await shot('riga-reset-preview', 'Before and after, field by field (Now / After), for the parts that will be reset; the promo part is kept.', await dialog());
await page.click('[role="dialog"] button[aria-label="Confirm"]');
await wait(300);
const confirmText = await page.$eval('[role="dialog"]', (d) => [...d.querySelectorAll('label')].map((l) => l.innerText).find((t) => /I understand|replace|confirm/i.test(t)) ?? '');
await shot('riga-reset-confirm', 'Explicit confirmation before the reset button is enabled.', await dialog());
const resetButton = await page.waitForFunction(() => [...document.querySelectorAll('[role="dialog"] button')].find((b) => /^Reset (this section|\d+ parts?)$/.test(b.textContent.trim()) && !b.disabled));
await resetButton.asElement().click();
await wait(700);
const undoBanner = await textIn('[role="status"]');
await shot('riga-reset-undo', 'After the reset: the Undo banner names the section and what changed; the save bar lists it in the change log.');

// ── 4. Undo puts the previous content back ──
await clickText('[role="status"] button', 'Undo');
await wait(500);
const afterUndoBar = await textIn('.fixed.inset-x-0.bottom-0');
await shot('riga-after-undo', 'Undo: the hero is back as it was before the reset (only the added Riga 2027 section is still unsaved).');

// ── 5. Put one section back from an earlier saved version ──
await clickText('button', 'Hero (top banner)');
await clickText('button', 'Earlier version');
await page.waitForSelector('[role="dialog"] [aria-label="Version"]');
await page.click('[role="dialog"] [aria-label="Version"]');
await wait(400);
const options = await page.$$('[role="option"]');
const optionTexts = await Promise.all(options.map((o) => o.evaluate((e) => e.textContent.trim())));
if (options.length) await options[Math.min(1, options.length - 1)].click();
await wait(900);
await shot('riga-restore-version', 'Earlier version: pick a saved version, preview this one section before and after, confirm, then "Put this section back".', await dialog());
await clickText('[role="dialog"] button', 'Cancel');

// ── 6. The events address is reserved ──
await clickText('button', 'Add page');
await wait(600);
// The page address field: the one holding the address the editor chose.
const inputs = await Promise.all((await page.$$('input')).map(async (i) => [i, await i.evaluate((e) => e.value)]));
const pathInput = inputs.find(([, v]) => /^events-/.test(v))?.[0];
const autoPath = pathInput ? await pathInput.evaluate((e) => e.value) : '';
if (pathInput) {
  await pathInput.click({ clickCount: 3 });
  await pathInput.type('events');
  await wait(500);
}
const problem = await textIn('.fixed.inset-x-0.bottom-0');
await shot('riga-reserved-events', `A page named "Events" gets the address "${autoPath}"; typing "events" is refused, and Save stays off.`);

// ── 7. Discard, then save one real change and see it in the history ──
await clickText('.fixed.inset-x-0.bottom-0 button', 'Discard');
await wait(600);
await page.waitForSelector('[data-testid="missing-builtins"]');
await page.click('button[aria-label="Add Riga 2027 (planned events and programmes)"]');
await wait(500);
await clickText('.fixed.inset-x-0.bottom-0 button', 'Save and publish');
await wait(1200);
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await wait(500);
await shot('riga-saved-history', 'Saved (to the stub): a new version with its change log in the history; every earlier version stays available.');

// ── 8. vfi: the same tools, and IBK (same city) untouched ──
await page.goto(`${ADMIN}/super-admin/fut-inno/sweden/vasteras/cms`, { waitUntil: 'networkidle0', timeout: 90000 });
await wait(800);
const siteButtons = await page.$$eval('[role="group"][aria-label$="websites"] button', (bs) => bs.map((b) => b.textContent.trim()));
const vfiButton = await page.waitForFunction(() => [...document.querySelectorAll('[role="group"][aria-label$="websites"] button')].find((b) => /vfi|Future Innovators/i.test(b.textContent)));
await vfiButton.asElement().click();
await page.waitForSelector('[data-testid="missing-builtins"]', { timeout: 30000 });
const vfiMissing = await textIn('[data-testid="missing-builtins"]');
await shot('vfi-missing-builtins', 'vfi: the same three new sections can be added; each site is edited on its own.');
const ibkButton = await page.waitForFunction(() => [...document.querySelectorAll('[role="group"][aria-label$="websites"] button')].find((b) => /IBK|Indisk/i.test(b.textContent)));
await ibkButton.asElement().click();
await wait(1500);
const ibkMissing = await textIn('[data-testid="missing-builtins"]');
await shot('ibk-unchanged', 'IBK (same city): its own saved content and built-in sections, unaffected by the vfi and Riga update.');

await browser.close();
const result = { shots, observed: { missing, bar, parts, confirmText, undoBanner, afterUndoBar, optionTexts, autoPath, problem, siteButtons, vfiMissing, ibkMissing }, log };
writeFileSync(join(out, 'demo.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result.observed, null, 2));
console.log(shots.map((s) => `${s.file}: ${s.what}`).join('\n'));
console.log(log.filter((l) => !l.startsWith('stub:')).join('\n'));
console.log([...new Set(log.filter((l) => l.startsWith('stub:')))].join('\n'));
