// Calls each enquiry RPC the website sends (payloads captured from enquiry-routes.test.ts) on the rebuilt database
// and reports where the row was filed.
// Usage: node enquiry_rpc.mjs <SkillSkolan>/supabase/migrations enquiry_payloads.json
import { build } from '../../step-1/db-test/chain.mjs';
import { readFileSync } from 'node:fs';
const [dir, file] = process.argv.slice(2);
const calls = JSON.parse(readFileSync(file, 'utf8'));
const db = await build(dir, null, { quiet: true });
const fns = (await db.query(`select p.proname, pg_get_function_identity_arguments(p.oid) a from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'submit_%' order by 1`)).rows;
console.log('functions:', fns.map((f) => f.proname).join(', '));
await db.exec(`set role anon`).catch(() => {});
const seen = new Set();
for (const c of calls) {
  const [fn, { payload }] = c.call;
  const key = fn + payload.city_slug + (payload.form_type ?? '') + (payload.role ?? '');
  if (seen.has(key)) continue; seen.add(key);
  try {
    const r = await db.query(`select public.${fn}($1::jsonb) as id`, [JSON.stringify(payload)]);
    console.log('OK  ', c.href.padEnd(32), fn.padEnd(30), 'returned', JSON.stringify(r.rows[0].id));
  } catch (e) { console.log('FAIL', c.href.padEnd(32), fn.padEnd(30), e.message); }
}
await db.exec(`reset role`).catch(() => {});
const q = async (label, sql) => { try { console.log(label, JSON.stringify((await db.query(sql)).rows)); } catch (e) { console.log(label, 'ERR', e.message); } };
await q('registrations:', `select r.public_id, r.form_type, ci.slug as city_of_city_id from public.registrations r left join public.fut_inno_cities ci on ci.id = r.city_id where r.email='t@example.org' order by 1`);
await q('partners:', `select p.public_id, p.city_slug, ci.slug as city_of_city_id from public.fut_inno_partner_requests p left join public.fut_inno_cities ci on ci.id = p.city_id where p.email='t@example.org' order by 1`);
await q('volunteers:', `select v.public_id, v.city_slug, ci.slug as city_of_city_id from public.volunteer_registrations v left join public.fut_inno_cities ci on ci.id = v.city_id where v.email='t@example.org' order by 1`);
await db.close();
