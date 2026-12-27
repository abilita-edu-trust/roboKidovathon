// Applies the Supabase shim and then every migration in order to a fresh in-memory PGlite database.
// Usage: node chain.mjs <migrations-dir> [--stop-before <file-prefix>] [--dump <out.tar.gz>]
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export async function build(dir, stopBefore = null, { quiet = false } = {}) {
const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(readFileSync(new URL('./supabase_shim.sql', import.meta.url), 'utf8'));

const DRIFT = [
  ['20260926072949_city_sites_registration_status_and_public_views.sql', 'date_range_start text', 'date_range_start date'],
  ['20260926072949_city_sites_registration_status_and_public_views.sql', 'date_range_end text', 'date_range_end date'],
];
const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
let n = 0;
for (const f of files) {
  if (stopBefore && f >= stopBefore) break;
  let sql = readFileSync(join(dir, f), 'utf8');
  // pg_cron is provided by the shim's cron schema.
  sql = sql.replace(/CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;/gi, '-- (pg_cron: shim)');
  // Known drift: these columns existed in the live database (created outside migrations) before the
  // "add column if not exists" lines ran, with the types later migrations rely on.
  for (const [file, from, to] of DRIFT) if (f === file) sql = sql.split(from).join(to);
  // Known drift: registrations.notes exists in the live database (created outside migrations); a trigger uses it.
  if (f === '20260926130000_eu_skola_registrations.sql') sql = 'ALTER TABLE public.registrations ADD COLUMN IF NOT EXISTS notes TEXT;\n' + sql;
  try {
    await db.exec(sql);
    n++;
  } catch (e) {
    console.error(`FAILED at ${f}: ${e.message}`);
    if (e.position) {
      const pos = Number(e.position);
      console.error('…' + sql.slice(Math.max(0, pos - 300), pos) + ' <<<HERE>>> ' + sql.slice(pos, pos + 200));
    }
    if (e.where) console.error('where:', e.where);
    throw e;
  }
}
if (!quiet) console.log(`applied ${n} migrations` + (stopBefore ? ` (stopped before ${stopBefore})` : ''));
return db;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const stop = args.includes('--stop-before') ? args[args.indexOf('--stop-before') + 1] : null;
  const db = await build(args[0], stop);
  for (const f of args.filter((a, i) => args[i - 1] === '--def')) console.log((await db.query(`select pg_get_functiondef('${f}'::regprocedure) d`)).rows[0].d);
  await db.close();
}
