// Tests readonly-checks.sql and rest-checks.mjs on a local copy of the database rebuilt from the migrations (PGlite),
// never on production. Three states:
//   402      the API still answers 402: rest-checks.mjs stops with exit code 2
//   before   main (b4c1f75e) as it is: season closure not applied, the websites without /cms/builtin
//   after    main + the season-closure migration (B1), the websites serving /cms/builtin (C1)
// The REST requests are answered from the copy as the anon role in a READ ONLY transaction, as PostgREST answers a
// GET, so a check that tried to write would fail. The SQL queries also run in READ ONLY transactions.
//
//   node test-on-replay.mjs <SkillSkolan main checkout> <SkillSkolan B1 checkout> <roboKidovathon C1+ checkout> <out-dir>
import { build } from '../../step-1/db-test/chain.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { run } from './rest-checks.mjs';

const [mainRepo, b1Repo, siteRepo, out] = process.argv.slice(2);
if (!out) throw new Error('Usage: test-on-replay.mjs <SkillSkolan main> <SkillSkolan B1> <roboKidovathon C1+> <out-dir>');
const here = new URL('.', import.meta.url).pathname;
const sql = readFileSync(join(here, 'readonly-checks.sql'), 'utf8');
const queries = sql.split(/^-- ── (Q\d+)\..*$/m).slice(1).reduce((a, x, i, all) => (i % 2 ? a : [...a, [x, all[i + 1]]]), []);
let failed = 0;
const expect = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ` (${extra})` : ''}`); if (!ok) failed++; };

// A small PostgREST stand-in for the GET requests rest-checks.mjs makes.
function postgrest(db) {
  const ident = (s) => { if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error(`bad identifier ${s}`); return s; };
  const json = (status, body, headers = {}) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers });
  return async (url, init = {}) => {
    if ((init.method ?? 'GET') !== 'GET') throw new Error(`not a GET: ${init.method} ${url}`);
    const u = new URL(url);
    const path = u.pathname.replace(/^\/rest\/v1\//, '');
    const params = [...u.searchParams.entries()];
    let text; const args = [];
    if (path.startsWith('rpc/')) {
      const fn = ident(path.slice(4));
      const f = (await db.query(`SELECT proretset FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND proname = $1`, [fn])).rows[0];
      if (!f) return json(404, { code: 'PGRST202', message: `Could not find the function public.${fn}` });
      const named = params.map(([k, v]) => { args.push(v); return `${ident(k)} => $${args.length}`; }).join(', ');
      text = f.proretset
        ? `SELECT coalesce(json_agg(row_to_json(r)), '[]') AS j FROM public.${fn}(${named}) r`
        : `SELECT to_json(public.${fn}(${named})) AS j`;
    } else {
      const table = ident(path);
      let cols = '*', order = '', limit = '';
      const where = [];
      for (const [k, v] of params) {
        if (k === 'select') cols = v.split(',').map(ident).join(', ');
        else if (k === 'order') { const [c, dir] = v.split('.'); order = ` ORDER BY ${ident(c)}${dir === 'desc' ? ' DESC' : ''}`; }
        else if (k === 'limit') limit = ` LIMIT ${Number(v)}`;
        else if (v.startsWith('eq.')) { args.push(v.slice(3)); where.push(`${ident(k)}::text = $${args.length}`); }
        else if (v.startsWith('in.(')) { args.push(v.slice(4, -1).split(',')); where.push(`${ident(k)}::text = ANY($${args.length})`); }
        else throw new Error(`filter not handled: ${k}=${v}`);
      }
      text = `SELECT coalesce(json_agg(row_to_json(q)), '[]') AS j FROM (SELECT ${cols} FROM public.${table}${where.length ? ` WHERE ${where.join(' AND ')}` : ''}${order}${limit}) q`;
    }
    await db.exec(`BEGIN READ ONLY; SELECT set_config('request.jwt.claims', '{"role":"anon"}', true); SET LOCAL ROLE anon;`);
    try {
      const r = (await db.query(text, args)).rows[0].j;
      return json(200, r);
    } catch (e) {
      return json(e.code === '42883' ? 404 : 400, { code: e.code, message: e.message });
    } finally {
      await db.exec('ROLLBACK');
    }
  };
}

const websites = (deployed) => async (url) => {
  const m = /^https:\/\/(vfi|riga)\.iniac\.se\/cms\/builtin\/(\w+)\.json$/.exec(url);
  if (!m) throw new Error(`unexpected website request ${url}`);
  if (!deployed) return new Response('<!doctype html><html><body><div id="root"></div></body></html>', { status: 200, headers: { 'content-type': 'text/html' } });
  return new Response(readFileSync(join(siteRepo, 'public/cms/builtin', `${m[2]}.json`)), {
    status: 200, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' },
  });
};

async function sqlChecks(db, state, versions) {
  await db.exec(`CREATE SCHEMA IF NOT EXISTS supabase_migrations;
                 CREATE TABLE IF NOT EXISTS supabase_migrations.schema_migrations (version text PRIMARY KEY, statements text[], name text);`);
  for (const v of versions) await db.query(`INSERT INTO supabase_migrations.schema_migrations (version, name) VALUES ($1, $2) ON CONFLICT DO NOTHING`, v);
  const result = {};
  for (const [q, text] of queries) {
    await db.exec('BEGIN READ ONLY');
    try { result[q] = (await db.query(text)).rows; }
    catch (e) { result[q] = e; }
    finally { await db.exec('ROLLBACK'); }
    expect(`${state}: SQL ${q} runs read-only`, !(result[q] instanceof Error), result[q] instanceof Error ? result[q].message : `${result[q].length} rows`);
  }
  for (const r of result.Q1 ?? []) console.log(`       ${r.ok ? 'ok ' : 'NO '} ${r.area} · ${r.check_name}: ${r.found}`);
  return result;
}

const migrations = (repo) => readdirSync(join(repo, 'supabase/migrations')).filter((f) => f.endsWith('.sql')).sort()
  .map((f) => [f.split('_')[0], f.replace(/^\d+_/, '').replace(/\.sql$/, '')]);
const quiet = () => undefined;

// 402
{
  const code = await run({ base: 'https://example.supabase.co', key: 'k', out: join(out, '402'), log: quiet,
    fetcher: async () => new Response('{"message":"exceed_cached_egress_quota"}', { status: 402 }) });
  expect('402: rest-checks stops with exit code 2', code === 2, `exit ${code}`);
}

// before: main as it is
{
  const db = await build(join(mainRepo, 'supabase/migrations'), null, { quiet: true });
  const q = await sqlChecks(db, 'before', migrations(mainRepo));
  expect('before: every Q1 check ok', q.Q1.every((r) => r.ok));
  expect('before: B1 reported as not applied', q.Q1.some((r) => r.check_name === 'Season-closure migration applied?' && r.found.startsWith('not applied')));
  expect('before: all three B1 anchors found', q.Q1.filter((r) => r.check_name.startsWith('Migration anchor')).every((r) => r.found === 'anchor found'));
  expect('before: Q5 and Q6 empty (production = main)', q.Q5.length === 0 && q.Q6.length === 0);
  expect('before: Q2 lists the cities, closure columns null', q.Q2.length > 0 && q.Q2.every((r) => r.idea_voting_open === null));
  const lines = [];
  const site = postgrest(db);
  const web = websites(false);
  const code = await run({ base: 'https://example.supabase.co', key: 'k', out: join(out, 'before'), log: (l) => lines.push(l),
    fetcher: (url, init) => (url.startsWith('https://example.supabase.co/') ? site(url, init) : web(url, init)) });
  lines.forEach((l) => console.log(`       ${l}`));
  expect('before: rest-checks exit code 0', code === 0, `exit ${code}`);
  expect('before: B1 not applied; C1 not published', lines.some((l) => l.includes('Migration: not applied')) && lines.filter((l) => l.includes('not published yet')).length === 2);
  for (const s of ['vfi', 'riga']) {
    const saved = JSON.parse(readFileSync(join(out, 'before', `${s}.saved.json`), 'utf8'));
    const direct = (await db.query(`SELECT version, content FROM public.fut_inno_site_content WHERE site = $1`, [s])).rows[0];
    expect(`before: ${s}.saved.json is the saved row`, saved.version === direct.version && JSON.stringify(saved.content) === JSON.stringify(direct.content), `version ${saved.version}`);
  }
}

// after: main + season-closure migration; websites with /cms/builtin
{
  const db = await build(join(b1Repo, 'supabase/migrations'), null, { quiet: true });
  const q = await sqlChecks(db, 'after', migrations(b1Repo));
  expect('after: every Q1 check ok', q.Q1.every((r) => r.ok));
  expect('after: B1 reported as applied', q.Q1.some((r) => r.check_name === 'Season-closure migration applied?' && r.found === 'applied'));
  expect('after: all three B1 anchors already patched', q.Q1.filter((r) => r.check_name.startsWith('Migration anchor')).every((r) => r.found === 'already patched'));
  expect('after: Q6 lists the B1 migration (not on main yet)', q.Q6.length === 1 && q.Q6[0].version === '20261221100000');
  expect('after: Q2 shows the closure settings', q.Q2.every((r) => r.idea_voting_open === true));
  const lines = [];
  const site = postgrest(db);
  const web = websites(true);
  const code = await run({ base: 'https://example.supabase.co', key: 'k', out: join(out, 'after'), log: (l) => lines.push(l),
    fetcher: (url, init) => (url.startsWith('https://example.supabase.co/') ? site(url, init) : web(url, init)) });
  lines.forEach((l) => console.log(`       ${l}`));
  expect('after: rest-checks exit code 0', code === 0, `exit ${code}`);
  expect('after: B1 applied; C1 published for both sites', lines.some((l) => l.includes('Migration: applied')) && lines.filter((l) => l.includes('readable from the Admin Panel')).length === 2);
}

console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
