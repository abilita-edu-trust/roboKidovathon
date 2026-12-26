// Read-only production checks for the vfi + Riga release, run once the Supabase HTTP 402 restriction is lifted.
//
// Uses only the public anon key (the one in every site's JavaScript) and only GET requests. PostgREST runs a GET in a
// read-only transaction, so nothing in the database can change. The only other requests are GETs to vfi.iniac.se
// and riga.iniac.se. The key is never printed or saved.
//
//   SUPABASE_URL=https://qixtptnyiojeoehtzmal.supabase.co SUPABASE_ANON_KEY=<anon key> node rest-checks.mjs <out-dir>
//
// Writes to <out-dir> (keep it outside the repository; the content is public, but it is a production export):
//   vfi.saved.json, riga.saved.json   the saved Site CMS content ({ site, version, updated_at, content }), the export
//                                     cms-update/apply.ts and verify.ts read
//   rest-checks.json                  every check with what was expected and what was found
// Exit code: 0 as expected, 1 something needs a look (FAIL lines), 2 the service is still restricted (402).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RELEASE_SITES = { vfi: 'https://vfi.iniac.se', riga: 'https://riga.iniac.se' };
const OTHER_SITES = ['ibk', 'esk', 'vxo']; // must stay exactly as they are: reported, never changed
// The production versions the D2 update (cms-update/out-production) was reviewed against, exported 26 December 2026.
// A different version means an editor saved since: rerun apply.ts on the new export and review before saving.
const PREPARED_FROM = { vfi: 45, riga: 10 };
// The other sites' versions on 26 December 2026. The release must not change them.
const OTHERS_ON_26_DEC = { ibk: 36, esk: 10, vxo: 3 };
const PUBLIC_IDEA_KEYS = ['id', 'public_id', 'track', 'title', 'problem', 'solution', 'image_url', 'school_name',
  'country_slug', 'city_slug', 'votes_count', 'published_at', 'voting_open'];
const PRIVATE = /(email|phone|guardian|birth|pupil|student|first_name|last_name|full_name|address)/i;

export async function run({ base, key, out, fetcher = fetch, log = console.log }) {
  const checks = [];
  const record = (level, area, name, found, expected) => {
    checks.push({ level, area, name, found, ...(expected === undefined ? {} : { expected }) });
    log(`${level.padEnd(4)} [${area}] ${name}: ${found}${level === 'FAIL' && expected ? `  (expected: ${expected})` : ''}`);
  };
  const pass = (area, name, found) => record('PASS', area, name, found);
  const fail = (area, name, found, expected) => record('FAIL', area, name, found, expected);
  const info = (area, name, found) => record('INFO', area, name, found);
  const done = (code) => {
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, 'rest-checks.json'), JSON.stringify({ at: new Date().toISOString(), exit: code, checks }, null, 1));
    return code;
  };

  const read = async (res) => {
    const text = await res.text();
    try { return JSON.parse(text); } catch { return text; }
  };
  const rest = async (path) => {
    const res = await fetcher(`${base}/rest/v1/${path}`, { method: 'GET', headers: { apikey: key, Accept: 'application/json' } });
    return { status: res.status, body: await read(res) };
  };
  const errCode = (body) => (body && typeof body === 'object' ? body.code : undefined);

  // 1. Service
  const up = await rest('fut_inno_cities?select=code&limit=1');
  if (up.status === 402) { fail('Service', 'Database API', 'still restricted (402)', '200'); return done(2); }
  if (up.status !== 200) { fail('Service', 'Database API', `HTTP ${up.status}`, '200'); return done(1); }
  pass('Service', 'Database API', '200');

  // 2. Sites and the cities they register on
  const sites = await rest('fut_inno_sites?select=site,name,url,city_id&order=site');
  const countries = await rest('fut_inno_countries?select=id,slug');
  const cities = await rest('fut_inno_cities?select=id,slug,code,country_id,is_active,registrations_open,program_slugs&order=slug');
  if (![sites, countries, cities].every((r) => r.status === 200 && Array.isArray(r.body))) {
    fail('Sites', 'Read sites, countries and cities', [sites, countries, cities].map((r) => r.status).join('/'), '200/200/200');
    return done(1);
  }
  const countryOf = new Map(countries.body.map((c) => [c.id, c.slug]));
  const cityById = new Map(cities.body.map((c) => [c.id, c]));
  for (const [site, url] of Object.entries(RELEASE_SITES)) {
    const row = sites.body.find((s) => s.site === site);
    if (!row) { fail('Site CMS (C2, D2)', `${site} in fut_inno_sites`, 'missing', url); continue; }
    if (row.url === url) pass('Site CMS (C2, D2)', `${site} address (the Site CMS reads /cms/builtin there)`, row.url);
    else fail('Site CMS (C2, D2)', `${site} address (the Site CMS reads /cms/builtin there)`, row.url, url);
  }
  for (const s of sites.body) {
    const city = cityById.get(s.city_id);
    const where = city ? `${countryOf.get(city.country_id)}/${city.slug}` : 'no visible city';
    const name = `${s.site} registers on ${where}: registrations_open (pre-apply check for B1)`;
    if (city?.registrations_open === true) pass('Season closure (B1)', name, 'true');
    else fail('Season closure (B1)', name, city ? String(city.registrations_open) : 'city not visible (inactive?)', 'true');
  }
  for (const s of OTHER_SITES) {
    const row = sites.body.find((x) => x.site === s);
    info('Other sites', s, row ? `${row.name}, ${row.url}` : 'not in fut_inno_sites');
  }
  for (const [country, city] of [['sweden', 'vasteras'], ['latvia', 'riga']]) {
    const row = cities.body.find((c) => c.slug === city && countryOf.get(c.country_id) === country);
    info('Registration settings', `${country}/${city}`, row
      ? `active ${row.is_active}, registrations_open ${row.registrations_open}, programmes ${JSON.stringify(row.program_slugs)}`
      : 'not visible');
  }

  // 3. Season closure (B1): applied or not (both are fine before #107 is approved)
  const b1cols = await rest('fut_inno_cities?select=slug,idea_voting_open,registration_closed_forms&order=slug');
  const status = await rest('rpc/fut_inno_city_status?_country_slug=sweden&_city_slug=vasteras');
  const colsThere = b1cols.status === 200;
  const statusThere = status.status === 200;
  if (!colsThere && !['42703', 'PGRST204'].includes(errCode(b1cols.body)) && b1cols.status !== 400) {
    fail('Season closure (B1)', 'Read the closure columns', `HTTP ${b1cols.status}`, '200 or 400 (column missing)');
  }
  if (!statusThere && status.status !== 404) {
    fail('Season closure (B1)', 'fut_inno_city_status', `HTTP ${status.status} ${errCode(status.body) ?? ''}`, '200 or 404 (not there yet)');
  }
  if (colsThere && statusThere) {
    info('Season closure (B1)', 'Migration', 'applied');
    for (const c of b1cols.body.filter((c) => ['vasteras', 'riga'].includes(c.slug))) {
      info('Season closure (B1)', `${c.slug} settings`, `idea_voting_open ${c.idea_voting_open}, closed forms ${JSON.stringify(c.registration_closed_forms)}`);
    }
    info('Season closure (B1)', 'fut_inno_city_status(sweden, vasteras)', JSON.stringify(status.body));
  } else if (!colsThere && !statusThere) {
    info('Season closure (B1)', 'Migration', 'not applied (expected until #107 is approved; the sites treat this as open)');
  } else {
    fail('Season closure (B1)', 'Migration', `PARTLY applied (columns ${colsThere}, fut_inno_city_status ${statusThere})`, 'all or nothing');
  }

  // 4. Saved Site CMS content: the export for apply.ts / verify.ts, and the other sites' versions
  const add = Object.fromEntries(Object.entries(JSON.parse(readFileSync(new URL('../cms-update/actions.json', import.meta.url), 'utf8')).sites)
    .map(([site, steps]) => [site, steps.filter((s) => s.add).map((s) => s.add)]));
  const content = await rest(`fut_inno_site_content?select=site,version,updated_at,content&site=in.(${[...Object.keys(RELEASE_SITES), ...OTHER_SITES].join(',')})&order=site`);
  if (content.status !== 200 || !Array.isArray(content.body)) {
    fail('Site CMS (C2, D2)', 'Read saved content', `HTTP ${content.status}`, '200');
  } else {
    mkdirSync(out, { recursive: true });
    for (const site of Object.keys(RELEASE_SITES)) {
      const row = content.body.find((r) => r.site === site);
      const sections = row?.content?.sections;
      if (!row || !Array.isArray(sections)) { fail('Site CMS (C2, D2)', `${site} saved content`, row ? 'no sections list' : 'missing', 'a sections list'); continue; }
      writeFileSync(join(out, `${site}.saved.json`), JSON.stringify({ site, version: row.version, updated_at: row.updated_at, content: row.content }, null, 1));
      pass('Site CMS (C2, D2)', `${site} saved content exported`, `version ${row.version}, ${sections.length} sections, saved ${row.updated_at}`);
      if (row.version !== PREPARED_FROM[site]) {
        info('Site CMS (C2, D2)', `${site} saved since the update was prepared`, `version ${row.version} (prepared from ${PREPARED_FROM[site]}): rerun apply.ts and review before anyone saves`);
      }
      const have = add[site].filter((id) => sections.some((s) => s.id === id));
      info('Site CMS (C2, D2)', `${site} D2 update`, have.length === 0 ? 'not applied yet' : have.length === add[site].length ? 'sections already added' : `partly: ${have.join(', ')}`);
    }
    for (const site of OTHER_SITES) {
      const row = content.body.find((r) => r.site === site);
      const was = OTHERS_ON_26_DEC[site];
      const line = row ? `version ${row.version}, saved ${row.updated_at} (26 December: ${was})` : 'none saved (built-in content)';
      if (row && row.version === was) pass('Other sites', `${site} saved content unchanged since 26 December`, line);
      else info('Other sites', `${site} saved content changed since 26 December: check it was not the release`, line);
    }
  }

  // 5. Public read-only lists the sites show
  const ideas = await rest('rpc/fut_inno_public_ideas');
  if (ideas.status === 200 && Array.isArray(ideas.body)) {
    const keys = [...new Set(ideas.body.flatMap((r) => Object.keys(r)))];
    const extra = keys.filter((k) => !PUBLIC_IDEA_KEYS.includes(k));
    if (extra.length || keys.some((k) => PRIVATE.test(k))) fail('Privacy', 'Public ideas: fields', keys.join(', '), PUBLIC_IDEA_KEYS.join(', '));
    else pass('Privacy', 'Public ideas: fields', `${ideas.body.length} ideas; ${keys.join(', ') || '(none published)'}`);
  } else fail('Privacy', 'Public ideas', `HTTP ${ideas.status}`, '200');
  for (const [country, city] of [['sweden', 'vasteras'], ['latvia', 'riga']]) {
    const res = await rest(`rpc/fut_inno_hackathon_results?_country_slug=${country}&_city_slug=${city}`);
    if (res.status !== 200) { fail('Results (D1)', `${city} published results`, `HTTP ${res.status}`, '200'); continue; }
    const rows = Array.isArray(res.body) ? res.body : res.body ? [res.body] : [];
    const keys = [...new Set(rows.flatMap((r) => (r && typeof r === 'object' ? Object.keys(r) : [])))];
    if (keys.some((k) => PRIVATE.test(k))) fail('Privacy', `${city} published results: fields`, keys.join(', '), 'no personal fields');
    else pass('Results (D1)', `${city} published results`, rows.length ? `${rows.length} rows; ${keys.join(', ')}` : 'none published (the winners link stays hidden)');
  }

  // 6. The websites: built-in content for the Site CMS (C1)
  for (const [site, url] of Object.entries(RELEASE_SITES)) {
    const res = await fetcher(`${url}/cms/builtin/${site}.json`, { method: 'GET', headers: { Accept: 'application/json' } });
    const body = await read(res);
    const cors = res.headers.get('access-control-allow-origin');
    if (res.status === 200 && body && typeof body === 'object' && body.site === site && Array.isArray(body.sections)) {
      if (cors === '*') pass('Site CMS (C1)', `${url}/cms/builtin/${site}.json`, `${body.sections.length} built-in sections; readable from the Admin Panel`);
      else fail('Site CMS (C1)', `${url}/cms/builtin/${site}.json`, `served without Access-Control-Allow-Origin (${cors})`, '*');
    } else {
      info('Site CMS (C1)', `${url}/cms/builtin/${site}.json`, `not published yet (HTTP ${res.status}${typeof body === 'string' ? ', HTML' : ''}): expected until #38 is merged and deployed`);
    }
  }

  return done(checks.some((c) => c.level === 'FAIL') ? 1 : 0);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = process.argv[2];
  const base = (process.env.SUPABASE_URL ?? '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_ANON_KEY ?? '';
  if (!out || !base || !key) {
    console.error('Usage: SUPABASE_URL=… SUPABASE_ANON_KEY=… node rest-checks.mjs <out-dir>');
    process.exit(64);
  }
  process.exit(await run({ base, key, out }));
}
