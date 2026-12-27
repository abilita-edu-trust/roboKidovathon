// Rebuilds the database from the SkillSkolan migrations and writes the rows the Admin Panel needs to open a city's Site
// CMS (countries, cities, programmes, sites), for the CMS demonstration.
// Usage: node admin_rows.mjs <SkillSkolan>/supabase/migrations <out.json>
import { build } from '../../step-1/db-test/chain.mjs';
import { writeFileSync } from 'node:fs';
const db = await build(process.argv[2], null, { quiet: true });
const q = async (sql) => (await db.query(sql)).rows;
const out = {
  fut_inno_countries: await q(`select * from public.fut_inno_countries order by sort_order`),
  fut_inno_cities: await q(`select * from public.fut_inno_cities order by sort_order`),
  fut_inno_programs: await q(`select * from public.fut_inno_programs order by sort_order`),
  fut_inno_sites: await q(`select site, city_id, name, url, created_at from public.fut_inno_sites order by site`),
};
writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join(', '));
console.log(out.fut_inno_sites.map((s) => `${s.site} ${s.url} ${s.city_id}`).join('\n'));
await db.close();
