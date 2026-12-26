// Shows vfi and Riga as the website renders them (saved Site CMS content over the built-in defaults, as
// useSiteDocument does), before and after the Site CMS update, and checks what the release needs.
//
//   cd <roboKidovathon worktree on fi-2027/vfi-riga>
//   npx vite-node <this folder>/verify.ts <saved-dir> <updated-dir> <out.json>
//
// Exit code 1 when a check fails.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

(globalThis as unknown as { window: unknown }).window = {
  location: { origin: 'https://vfi.iniac.se', hostname: 'vfi.iniac.se', pathname: '/', search: '', hash: '' },
};
const { VFI_SITE } = await import('/src/context/SiteContext');
const { CITY_SITES } = await import('/src/components/city/citySites');
const { defaultSections, KNOWN_SECTION_TYPES, SECTION_DEFS } = await import('/src/content/registry');
const { resolveDocument } = await import('/src/content/document');
const { pick } = await import('/src/content/core');

const [savedDir, updatedDir, out] = process.argv.slice(2);
type Doc = { id: string; type: string; visible: boolean; data?: Record<string, unknown>; [k: string]: unknown };
const noop = () => undefined;
const envFor = (site: string) => {
  const city = site === 'vfi' ? undefined : CITY_SITES[site];
  return { siteKey: site, config: city ? city.site : VFI_SITE, city, navigate: noop, register: noop, ideas: noop, go: noop, selectPartner: noop };
};
/** What the website shows for a saved document (useSiteDocument). */
function rendered(site: string, content: { sections: Doc[] }): Doc[] {
  const env = envFor(site);
  const defaults = defaultSections(env as never) as Doc[];
  const dataFor = (s: Doc) => {
    const d = defaults.find((x) => x.id === s.id);
    return d && d.type === s.type ? d.data : SECTION_DEFS[s.type]?.defaults(env as never);
  };
  return resolveDocument(content.sections as never, defaults as never, dataFor as never, KNOWN_SECTION_TYPES) as unknown as Doc[];
}
const load = (dir: string, site: string, file: string) => JSON.parse(readFileSync(join(dir, `${site}.${file}.json`), 'utf8')).content;

/** Every text the visitor sees in a language: [section, path, text]. */
function texts(sections: Doc[], lang: 'en' | 'sv' | 'lv'): [string, string, string][] {
  const outList: [string, string, string][] = [];
  const walk = (v: unknown, path: string, sec: string) => {
    if (v && typeof v === 'object' && !Array.isArray(v) && typeof (v as { en?: unknown }).en === 'string' && Object.keys(v).every((k) => ['en', 'sv', 'lv'].includes(k))) {
      const t = pick(v as never, lang);
      if (t) outList.push([sec, path, t]);
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`, sec));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k, sec);
  };
  for (const s of sections.filter((x) => x.visible)) walk(s.type === 'people' ? s : s.data, '', s.id);
  return outList;
}

const checks: { site: string; check: string; ok: boolean; detail?: string }[] = [];
const check = (site: string, name: string, ok: boolean, detail?: string) => checks.push({ site, check: name, ok, detail });
const SWEDISH = /MISV|Västerås|Mälardalen|\bMDU\b|Eskilstuna|Växhuset|\bABF\b|\bIBK\b|Indisk|(October|November|December) 2026|\bSEK\b|lgr ?22/i;
const report: Record<string, unknown> = {};

for (const site of ['riga', 'vfi']) {
  const before = rendered(site, load(savedDir, site, 'saved'));
  const after = rendered(site, load(updatedDir, site, 'updated'));
  const order = (list: Doc[]) => list.filter((s) => s.visible).map((s) => s.id);
  const sec = (list: Doc[], id: string) => list.find((s) => s.id === id);
  const all = (list: Doc[], lang: 'en' | 'sv' | 'lv') => texts(list, lang).map(([, , t]) => t).join('\n');
  report[site] = { before: order(before), after: order(after) };

  if (site === 'riga') {
    // Riga's own information: everything but the labelled Swedish journey.
    for (const lang of ['en', 'lv'] as const) {
      const own = texts(after.filter((s) => s.type !== 'season-2026'), lang).filter(([, , t]) => SWEDISH.test(t));
      const was = texts(before.filter((s) => s.type !== 'season-2026'), lang).filter(([, , t]) => SWEDISH.test(t));
      check(site, `no Swedish venues, dates, prices or curriculum in Riga's own information (${lang})`, own.length === 0,
        `${was.length} before (${was.slice(0, 4).map(([s, p, t]) => `${s}.${p}: ${t.slice(0, 50)}`).join(' | ')}), ${own.length} after${own.length ? `: ${own.map(([s, p]) => `${s}.${p}`).join(', ')}` : ''}`);
    }
    const en = all(after, 'en');
    const wasEn = all(before, 'en');
    check(site, 'no "12–13 February" hackathon date', !/12–13 February/i.test(en), `${(wasEn.match(/12–13 February/gi) ?? []).length} before, ${(en.match(/12–13 February/gi) ?? []).length} after`);
    check(site, '6 February 2027 at the International School of Riga kept', /6 February 2027/i.test(en) && /International School of Riga|\bISR\b/.test(en));
    check(site, 'University Grand Finale under discussion', /University Grand Finale[^\n]*under discussion|Under discussion/i.test(en));
    check(site, 'Riga 2027 right after the hero, then the programme, with the Swedish journey and opportunities', order(after).slice(0, 3).join(',') === 'header,hero,riga-2027' && order(after).includes('season-2026') && order(after).includes('opportunities'), order(after).join(','));
    const logos = (sec(after, 'partners')?.data?.logos ?? []) as { name: string; role: { en: string } }[];
    const savedLogos = ((sec(before, 'partners')?.data?.logos ?? []) as { name: string }[]).filter((l) => ['INIAC', 'SkillSkolan'].includes(l.name));
    check(site, 'partner strip: INIAC and SkillSkolan only, exactly as saved (no Blix, no IBK)', logos.map((l) => l.name).join(',') === 'INIAC,SkillSkolan' && JSON.stringify(logos) === JSON.stringify(savedLogos), logos.map((l) => `${l.name} (${l.role.en})`).join(', '));
    check(site, 'Blix not named anywhere on Riga (EN, LV)', !/Blix/.test(all(after, 'en')) && !/Blix/.test(all(after, 'lv')), `${(all(before, 'en').match(/Blix/g) ?? []).length} before`);
    const rh = sec(after, 'header')?.data as { links: { label: { en: string }; href: string }[] };
    const rf = sec(after, 'footer')?.data as { programmeLinks: { label: { en: string }; href: string }[] };
    check(site, 'menu and footer: Events opens /riga/events, Sweden 2026 opens /riga#season-2026; Young InnoHack and Register kept',
      rh.links.some((l) => l.href === '/riga/events') && rh.links.some((l) => l.href === '/riga#season-2026') && rh.links.some((l) => l.href === '/riga/register')
        && rf.programmeLinks.some((l) => l.href === '/riga/events') && rf.programmeLinks.some((l) => l.href === '/riga#season-2026'),
      rh.links.map((l) => `${l.label.en} ${l.href}`).join(' · '));
    const progBefore = (sec(before, 'journey')?.data as { programmes: { title: unknown; audiences: unknown[] }[] }).programmes[1];
    const progAfter = (sec(after, 'journey')?.data as { programmes: { title: unknown; audiences: unknown[] }[] }).programmes[1];
    check(site, "the editors' Young Future InnoHack programme kept (title, audiences), only its dates changed",
      JSON.stringify(progAfter.title) === JSON.stringify(progBefore.title) && progAfter.audiences.length === progBefore.audiences.length, `${progAfter.audiences.length} audiences`);
    const opp = JSON.stringify(sec(after, 'opportunities')?.data ?? {});
    check(site, 'every enquiry route opens Riga’s own form', [...opp.matchAll(/"href":"([^"]+)"/g)].every((m) => /^\/riga\/register\?tab=/.test(m[1])), [...opp.matchAll(/"href":"([^"]+)"/g)].map((m) => m[1]).join(' '));
    const season = sec(after, 'season-2026')?.data as { title?: { en: string }; gallery?: { approved: boolean }[] } | undefined;
    check(site, 'the Swedish journey is labelled as Sweden', /Sweden/.test(season?.title?.en ?? ''), season?.title?.en);
    const timeline = JSON.stringify(sec(after, 'experience')?.data ?? {});
    check(site, "Riga's own RoboKidovation timeline kept (ISR sessions 20 and 27 January, 3 February 2027)", /20 January · 27 January · 3 February 2027/.test(timeline));
    const noLv = texts(after.filter((s) => s.type !== 'people'), 'lv').filter(([, , t], i) => t === texts(after.filter((s) => s.type !== 'people'), 'en')[i]?.[2] && /[a-z]{4}/i.test(t));
    report.rigaEnglishInLatvian = noLv.map(([s, p, t]) => `${s}.${p}: ${t}`);
  } else {
    const prog = ['journey', 'experience', 'teams', 'fees', 'vote', 'winners', 'meet-us', 'volunteer', 'read-more', 'jury', 'speakers'];
    const changed = prog.filter((id) => JSON.stringify(sec(before, id)) !== JSON.stringify(sec(after, id)));
    check(site, 'programme sections exactly as before (journey, experience, teams, fees, vote, …)', changed.length === 0, changed.join(', '));
    check(site, 'the 2026 season, Riga 2027 and the opportunities right after the hero', order(after).slice(0, 5).join(',') === 'header,hero,season-2026,riga-2027,opportunities', order(after).join(','));
    const hero = sec(after, 'hero')?.data as { badge: { en: string }; events: unknown[] };
    check(site, 'hero: 2026 season completed, four events', /SEASON COMPLETED/.test(hero.badge.en) && hero.events.length === 4, hero.badge.en);
    const footer = sec(after, 'footer')?.data as { email: string; description: { en: string } };
    check(site, "the editors' own footer kept (contact@robokidovation.se)", footer.email === 'contact@robokidovation.se', footer.email);
    check(site, 'partner strip and footer description exactly as saved', JSON.stringify(sec(after, 'partners')) === JSON.stringify(sec(before, 'partners'))
      && JSON.stringify(footer.description) === JSON.stringify((sec(before, 'footer')?.data as { description: unknown }).description));
    const header = sec(after, 'header')?.data as { links: { href: string; label: { en: string } }[]; registerLabel: { en: string } };
    const savedLinks = (sec(before, 'header')?.data as { links: { href: string }[] }).links;
    check(site, "the menu as saved plus Riga 2027 (/#riga-2027); register button books a workshop or demo",
      JSON.stringify(header.links.filter((l) => l.href !== '/#riga-2027')) === JSON.stringify(savedLinks) && header.links.some((l) => l.href === '/#riga-2027') && /BOOK A WORKSHOP/.test(header.registerLabel.en),
      header.links.map((l) => l.label.en).join(' · '));
    const facts = (sec(after, 'hero')?.data as { facts: unknown[] }).facts;
    check(site, 'hero fact boxes exactly as saved (four, English and Swedish)', JSON.stringify(facts) === JSON.stringify((sec(before, 'hero')?.data as { facts: unknown[] }).facts), `${facts.length} boxes`);
    const gallery = (sec(after, 'season-2026')?.data as { gallery: { approved: boolean }[] }).gallery;
    check(site, 'no photo or video public until approved', gallery.every((g) => g.approved === false), `${gallery.length} item(s), none approved`);
  }
}

writeFileSync(out, JSON.stringify({ checks, report }, null, 1));
for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.site.padEnd(5)} ${c.check}${c.detail ? `  — ${c.detail}` : ''}`);
const failed = checks.filter((c) => !c.ok).length;
console.log(`${checks.length - failed}/${checks.length} checks passed`);
if (failed) process.exitCode = 1;
