// Rebuilds the database from the SkillSkolan migrations and writes each site's saved Site CMS content and versions.
// Usage: node cms_docs.mjs <SkillSkolan>/supabase/migrations <out-dir>
import { build } from '../../step-1/db-test/chain.mjs';
import { writeFileSync } from 'node:fs';
const [dir, out] = process.argv.slice(2);
const db = await build(dir, null, { quiet: false });
const sites = (await db.query(`select site, city_id, name, url from public.fut_inno_sites order by site`)).rows;
const cities = (await db.query(`select c.id, c.slug, c.name, co.slug as country_slug, co.name as country_name, co.id as country_id from public.fut_inno_cities c join public.fut_inno_countries co on co.id = c.country_id`)).rows;
writeFileSync(`${out}/sites.json`, JSON.stringify({ sites, cities }, null, 1));
for (const s of sites) {
  const doc = (await db.query(`select content, version, updated_at from public.fut_inno_site_content where site = $1`, [s.site])).rows[0];
  const versions = (await db.query(`select version, summary, saved_by_name, saved_at, restored_from, content from public.fut_inno_site_versions where site = $1 order by version`, [s.site])).rows;
  writeFileSync(`${out}/${s.site}.saved.json`, JSON.stringify({ site: s.site, version: doc?.version, content: doc?.content, versions }, null, 1));
  console.log(s.site, 'version', doc?.version, 'sections', doc?.content?.sections?.map((x) => x.id).join(','), 'versions', versions.length);
}
await db.close();
