// The Latvian review sheet: every text Riga shows in Latvian after the release and the Site CMS update, with its
// English, where it is edited, and whether its Latvian is new in this release (a draft) or was there before.
//
//   cd <roboKidovathon worktree on fi-2027/vfi-riga>
//   npx vite-node <this folder>/latvian-sheet.ts <saved-dir> <updated-dir> <roboKidovathon step-1 worktree> <out.csv>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

(globalThis as unknown as { window: unknown }).window = {
  location: { origin: 'https://riga.iniac.se', hostname: 'riga.iniac.se', pathname: '/riga', search: '', hash: '' },
};
const { CITY_SITES } = await import('/src/components/city/citySites');
const { defaultSections, KNOWN_SECTION_TYPES, SECTION_DEFS } = await import('/src/content/registry');
const { resolveDocument } = await import('/src/content/document');
const { pick } = await import('/src/content/core');

const [savedDir, updatedDir, step1, out] = process.argv.slice(2);
const before = (await import(join(step1, 'src/translations/lv.ts'))).lvTranslations as Record<string, string>;
const beforeKeys = new Set(Object.keys(before).map((k) => k.toLowerCase()));
type Doc = { id: string; type: string; visible: boolean; data?: Record<string, unknown> };
const noop = () => undefined;
const city = CITY_SITES.riga;
const env = { siteKey: 'riga', config: city.site, city, navigate: noop, register: noop, ideas: noop, go: noop, selectPartner: noop };
const defaults = defaultSections(env as never) as Doc[];
const dataFor = (s: Doc) => {
  const d = defaults.find((x) => x.id === s.id);
  return d && d.type === s.type ? d.data : SECTION_DEFS[s.type]?.defaults(env as never);
};
const load = (dir: string, file: string) => JSON.parse(readFileSync(join(dir, `riga.${file}.json`), 'utf8')).content as { sections: Doc[] };
const saved = load(savedDir, 'saved');
const updated = load(updatedDir, 'updated');
const shown = resolveDocument(updated.sections as never, defaults as never, dataFor as never, KNOWN_SECTION_TYPES) as unknown as Doc[];

/** English → Latvian pairs in Riga's saved content before the update (reviewed or not, they were there). */
const savedPairs = new Set<string>();
const collect = (v: unknown) => {
  if (Array.isArray(v)) v.forEach(collect);
  else if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (typeof o.en === 'string' && typeof o.lv === 'string' && o.lv) savedPairs.add(`${o.en}\u0000${o.lv}`);
    else Object.values(o).forEach(collect);
  }
};
collect(saved.sections);

const PRODUCT = /^(\/\/\s*)?(RIGA FUTURE INNOVATORS( 2027)?|Riga Future Innovators( 2027)?|RoboKidovation|InnoHack|Kid InnoHack|Young InnoHack|Future InnoHack|Kid & Young InnoHack|RoboKido (Junior|Senior|GYM)|20H STEM|INIAC|© 2026 RIGA FUTURE INNOVATORS · INIAC)$/i;
const rows: string[][] = [];
const seen = new Set<string>();
const walk = (v: unknown, path: string, s: Doc) => {
  if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${path}[${i}]`, s));
  if (!v || typeof v !== 'object') return;
  const o = v as Record<string, unknown>;
  if (typeof o.en === 'string' && Object.keys(o).every((k) => ['en', 'sv', 'lv'].includes(k))) {
    const en = o.en.trim();
    if (!en || PRODUCT.test(en) || /^[\d\s.,:·–/+×-]+$/.test(en)) return;
    const lvText = pick(o as never, 'lv');
    const key = `${en}\u0000${lvText}`;
    if (seen.has(key)) return;
    seen.add(key);
    const stored = typeof o.lv === 'string' && o.lv ? 'Site CMS (Riga)' : 'Website translation table';
    const status = lvText === en ? 'MISSING' : savedPairs.has(key) || (stored !== 'Site CMS (Riga)' && beforeKeys.has(en.toLowerCase())) ? 'existing' : 'NEW (draft)';
    rows.push([s.id, path, status, stored, en, lvText === en ? '' : lvText, '']);
    return;
  }
  for (const [k, x] of Object.entries(o)) walk(x, path ? `${path}.${k}` : k, s);
};
for (const s of shown.filter((x) => x.visible && x.type !== 'people')) walk(s.data, '', s);

const csv = (cells: string[]) => cells.map((c) => `"${c.replace(/"/g, '""')}"`).join(',');
writeFileSync(out, [csv(['Section', 'Field', 'Latvian status', 'Where it is edited', 'English', 'Latvian on the site', 'Reviewed Latvian (fill in when it should change)']), ...rows.map(csv)].join('\n') + '\n');
const count = (st: string) => rows.filter((r) => r[2] === st).length;
console.log(`${rows.length} texts: ${count('NEW (draft)')} new drafts, ${count('existing')} existing, ${count('MISSING')} missing Latvian`);
