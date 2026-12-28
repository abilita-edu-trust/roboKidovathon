import { describe, expect, it } from 'vitest';

// The section builders read the browser location for links; any site address works (as in journey.test.ts).
(globalThis as unknown as { window: unknown }).window = {
  location: { origin: 'https://vfi.iniac.se', hostname: 'localhost', pathname: '/', search: '', hash: '' },
};
const { VFI_SITE, VFI_SITE_2026 } = await import('../context/SiteContext');
const { CITY_SITES } = await import('../components/city/citySites');
const { ibkSite } = await import('../data/cities/ibk');
const { defaultSections, SECTION_DEFS, KNOWN_SECTION_TYPES } = await import('./registry');
const { resolveDocument } = await import('./document');
const { NETWORK_EVENTS, eventsFor, linkShown, networkHref, networkSiteOf } = await import('./network');
const { publicHighlights, sharedHighlights } = await import('./sections/network');

type Env = Parameters<typeof defaultSections>[0];
const noop = () => {};
const envFor = (siteKey: string): Env => {
  const city = siteKey === 'vfi' ? undefined : CITY_SITES[siteKey];
  return { siteKey, config: city ? city.site : VFI_SITE, city, navigate: noop, register: noop, ideas: noop, go: noop, selectPartner: noop };
};
const sections = (siteKey: string) => defaultSections(envFor(siteKey));
const data = (siteKey: string, type: string) => sections(siteKey).find((s) => s.type === type)?.data as Record<string, unknown>;

type Bi = { en: string; sv: string; lv?: string };
const isBi = (v: unknown): v is Bi =>
  !!v && typeof v === 'object' && typeof (v as Bi).en === 'string' && Object.keys(v).every((k) => ['en', 'sv', 'lv'].includes(k));
/** Every bilingual text in a value, with its path. */
function* texts(v: unknown, path = ''): Generator<[string, Bi]> {
  if (isBi(v)) yield [path, v];
  else if (Array.isArray(v)) for (const [i, x] of v.entries()) yield* texts(x, `${path}[${i}]`);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) yield* texts(x, `${path}.${k}`);
}
/** Every link (href or path) in a value. */
function* hrefs(v: unknown): Generator<string> {
  if (Array.isArray(v)) for (const x of v) yield* hrefs(x);
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) {
      if ((k === 'href' || k === 'path') && typeof x === 'string') yield x;
      else yield* hrefs(x);
    }
}

describe('the vfi and Riga network: shared events', () => {
  it('lists the three Swedish finals as completed, and Riga 2027 as planned, under discussion or open', () => {
    expect(eventsFor({ region: 'sweden' }).map((e) => [e.isoDate, e.status])).toEqual([
      ['2026-12-02', 'completed'],
      ['2026-12-05', 'completed'],
      ['2026-12-12', 'completed'],
    ]);
    expect(eventsFor({ region: 'latvia' }).map((e) => [e.id, e.isoDate, e.status])).toEqual([
      ['isr-riga-2027', '2027-02-06', 'planned'],
      ['riga-university-final-2027', undefined, 'discussion'],
      ['riga-school-workshops-2027', undefined, 'open'],
    ]);
    expect(eventsFor({ when: 'upcoming' }).every((e) => e.region === 'latvia')).toBe(true);
    expect(eventsFor({ when: 'completed' }).every((e) => e.region === 'sweden')).toBe(true);
  });

  it('gives completed events highlights and results, never a registration link', () => {
    for (const e of eventsFor({ when: 'completed' })) {
      expect(e.links.length, e.id).toBeGreaterThan(0);
      for (const l of e.links) expect(l.path, e.id).not.toMatch(/register/);
    }
  });

  it('keeps Swedish events on vfi and Riga events on Riga’s own register page', () => {
    for (const e of NETWORK_EVENTS) {
      expect(e.site, e.id).toBe(e.region === 'sweden' ? 'vfi' : 'riga');
      for (const l of e.links) {
        expect(l.site, e.id).toBe(e.site);
        if (l.path.includes('register')) expect(l.path, e.id).toMatch(/^\/riga\/register\?tab=/);
      }
      // Swedish venues are named as being in Sweden; Riga's in Latvia.
      expect(e.place.en, e.id).toMatch(e.region === 'sweden' ? /, Sweden$/ : /, Latvia$/);
    }
  });

  it('has every event text in English, Swedish and Latvian', () => {
    for (const [path, b] of texts(NETWORK_EVENTS)) {
      expect(b.sv, path).toBeTruthy();
      expect(b.lv, path).toBeTruthy();
    }
  });
});

describe('the vfi and Riga network: links between the sites', () => {
  it('keeps links on the same address locally, and goes to the other domain live', () => {
    expect(networkHref('riga', '/riga', 'localhost')).toBe('/riga');
    expect(networkHref('vfi', '/', '127.0.0.1')).toBe('/');
    expect(networkHref('riga', '/riga', 'vfi.iniac.se')).toBe('https://riga.iniac.se/riga');
    expect(networkHref('vfi', '/ideas', 'riga.iniac.se')).toBe('https://vfi.iniac.se/ideas');
    expect(networkHref('riga', '/riga/events', 'riga.iniac.se')).toBe('/riga/events');
    expect(networkHref('vfi', '/', 'vfi.iniac.se')).toBe('/');
  });

  it('shows the region switch on vfi and Riga only', () => {
    expect(networkSiteOf(VFI_SITE.nav.homeRoute)).toBe('vfi');
    expect(networkSiteOf(CITY_SITES.riga.site.nav.homeRoute)).toBe('riga');
    for (const route of ['ibk', 'esk', 'vxo']) expect(networkSiteOf(CITY_SITES[route].site.nav.homeRoute), route).toBeNull();
  });
});

describe('the vfi and Riga network: home pages', () => {
  it('puts the region choice, what comes next, the programmes and the completed events first on vfi, and keeps every earlier section', () => {
    const types = sections('vfi').map((s) => s.id);
    expect(types.slice(0, 7)).toEqual(['header', 'hero', 'regions', 'events', 'journey', 'season-2026', 'opportunities']);
    for (const kept of ['partners', 'meet-us', 'riga-2027', 'experience', 'teams', 'fees', 'vote', 'jury', 'speakers', 'volunteer', 'read-more', 'footer']) {
      expect(types, kept).toContain(kept);
    }
  });

  it('puts the region choice and Riga’s upcoming events first on Riga, then the programmes, the Swedish journey and the opportunities', () => {
    const types = sections('riga').map((s) => s.type);
    expect(types.slice(0, 4)).toEqual(['header', 'hero', 'regions', 'events']);
    for (const t of ['journey', 'experience', 'riga-2027', 'season-2026', 'opportunities', 'teams', 'vote']) expect(types, t).toContain(t);
    expect(types.indexOf('journey')).toBeLessThan(types.indexOf('season-2026'));
  });

  it('puts the new sections in the same place on a live site whose saved Site CMS document predates them', () => {
    const NEW = ['regions', 'events'];
    for (const [site, after] of [['vfi', ['hero', 'regions', 'events', 'journey']], ['riga', ['hero', 'regions', 'events', 'partners']]] as const) {
      const env = envFor(site);
      const defaults = sections(site);
      // A saved document from before this change: the same sections without the new ones, edited text kept.
      const saved = defaults.filter((s) => !NEW.includes(s.type)).map((s) => (s.type === 'hero' ? { ...s, data: { badge: { en: 'SAVED', sv: '' } } } : s));
      const resolved = resolveDocument(saved, defaults, (s) => SECTION_DEFS[s.type]?.defaults(env) as Record<string, unknown>, KNOWN_SECTION_TYPES);
      const ids = resolved.map((s) => s.id);
      expect(ids.slice(1, 1 + after.length), site).toEqual(after);
      expect(ids, site).toEqual(defaults.map((s) => s.id));
      // Saved values still win over the built-in ones.
      expect((resolved.find((s) => s.id === 'hero')!.data as { badge: Bi }).badge.en).toBe('SAVED');
    }
  });

  it('labels the Swedish journey on Riga as having taken place in Sweden', () => {
    const season = data('riga', 'season-2026') as { eyebrow: Bi; title: Bi; intro: Bi };
    expect(season.title.en).toContain('in Sweden');
    expect(season.title.lv).toContain('Zviedrijā');
    expect(season.intro.en).toContain('took place in Eskilstuna and Västerås, Sweden');
  });

  it('shows Riga the same three programmes with its own dates and venues, never Västerås’s', () => {
    const journey = data('riga', 'journey') as { programmes: { id: string; dateLabel: Bi; tracks?: { id: string; dateLabel: Bi }[] }[] };
    expect(journey.programmes.map((p) => [p.id, p.dateLabel.en, (p.tracks ?? []).map((t) => [t.id, t.dateLabel.en])])).toEqual([
      ['robokidovation', '6 February 2027 · planned', []],
      ['innohack', 'Dates to be announced', [['kid', 'Dates to be announced'], ['young', 'University Grand Finale under discussion']]],
    ]);
    // Nor the Swedish curriculum (Lgr22).
    const leak = /MISV|Västerås|Mälardalen|\bMDU\b|Eskilstuna|Växhuset|(October|November|December) 2026|\bSEK\b|\bABF\b|lgr ?22/i;
    // The Swedish journey and the menu, hero and footer links to it are about Sweden on purpose.
    // The region choice names the Swedish cities on purpose too (its Sweden card links to vfi.iniac.se).
    const own = sections('riga').filter((s) => !['season-2026', 'regions', 'header', 'hero', 'footer'].includes(s.type));
    for (const s of own)
      for (const [path, b] of texts(s.data)) {
        expect(b.en, `${s.type}${path}`).not.toMatch(leak);
        if (b.lv) expect(b.lv, `${s.type}${path}`).not.toMatch(leak);
      }
  });

  it('shows Riga only its confirmed partners, with SkillSkolan as education and technology partner on both sites', () => {
    const partners = data('riga', 'partners') as { logos: { name: string; role: Bi }[] };
    expect(partners.logos.map((l) => l.name)).toEqual(['INIAC', 'SkillSkolan']);
    const vfi = (data('vfi', 'partners') as { logos: { name: string; role: Bi }[] }).logos;
    expect(vfi.length).toBe(5);
    for (const logos of [partners.logos, vfi]) {
      expect(logos.find((l) => l.name === 'SkillSkolan')?.role.en).toBe('Education & Technology Partner');
    }
    expect(vfi.find((l) => l.name === 'Blix')?.role.en).toBe('Robotics-Kit Partner');
    // No text on either site calls anyone but SkillSkolan the technology partner.
    for (const site of ['vfi', 'riga']) {
      for (const s of sections(site)) {
        for (const [path, t] of texts(s.data)) {
          if (/technology (and kit )?partner/i.test(t.en)) expect(t.en, `${site} ${s.id}${path}`).toMatch(/SkillSkolan|Education & Technology/);
        }
      }
    }
    expect(CITY_SITES.riga.site.footer.description.en).toMatch(/SkillSkolan as education and technology partner/);
    expect(CITY_SITES.riga.site.footer.description.en).not.toMatch(/Blix/);
    expect(VFI_SITE.footer.description.en).toMatch(/SkillSkolan as education and technology partner/);
  });

  it('shows a season highlight only once it is approved and has a photo or video, on vfi and Riga alike', () => {
    const base = { title: { en: 'Final', sv: '' }, caption: { en: '', sv: '' }, image: '/site/final.jpg', video: '' };
    expect(publicHighlights([{ ...base, approved: false }])).toEqual([]);
    expect(publicHighlights([{ ...base } as never])).toEqual([]);
    expect(publicHighlights([{ ...base, image: '', approved: true }])).toEqual([]);
    expect(publicHighlights([{ ...base, approved: true }])).toHaveLength(1);
    const blank = (data('vfi', 'season-2026') as { gallery: { approved: boolean }[] }).gallery;
    expect(blank.every((h) => h.approved === false)).toBe(true);
  });

  it('keeps the highlights once, on vfi: Riga and later regions show vfi\'s approved ones while vfi shows its section', () => {
    const item = (title: string, approved: boolean) =>
      ({ title: { en: title, sv: title }, caption: { en: '', sv: '' }, image: `/site/${title}.jpg`, video: '', approved });
    const vfiGallery = [item('approved', true), item('waiting-for-consent', false)];
    const vfiSaved = [{ type: 'hero', data: {} }, { type: 'season-2026', visible: true, data: { gallery: vfiGallery } }];
    const rigaOwn = [item('riga-own', true)];
    const titles = (l: { title: { en: string } }[]) => l.map((h) => h.title.en);
    expect(titles(sharedHighlights('vfi', vfiGallery, []))).toEqual(['approved']);
    // Riga ignores its own list and shows exactly what vfi shows; so does a new region.
    for (const site of ['riga', 'tallinn']) expect(titles(sharedHighlights(site, rigaOwn, vfiSaved))).toEqual(['approved']);
    // vfi's section hidden, missing or without a list: nothing on Riga either.
    expect(sharedHighlights('riga', rigaOwn, [{ ...vfiSaved[1], visible: false }])).toEqual([]);
    expect(sharedHighlights('riga', rigaOwn, [vfiSaved[0]])).toEqual([]);
    expect(sharedHighlights('riga', rigaOwn, [{ type: 'season-2026', data: {} }])).toEqual([]);
    // The built-in Riga season section carries no media of its own.
    expect((data('riga', 'season-2026') as { gallery: { image: string; video: string }[] }).gallery.every((h) => !h.image && !h.video)).toBe(true);
  });

  it('links to results only once they are published, and to Riga forms only while Riga has them open', () => {
    const winners = NETWORK_EVENTS.flatMap((e) => e.links).find((l) => l.path === '/#winners')!;
    const open = () => false;
    expect(linkShown(winners, open, new Set())).toBe(false);
    expect(linkShown(winners, open, new Set(['sweden/vasteras']))).toBe(true);
    const workshop = { label: winners.label, site: 'riga' as const, path: '/riga/register?tab=workshop' };
    expect(linkShown(workshop, open, new Set())).toBe(true);
    expect(linkShown(workshop, (tab) => tab === 'workshop', new Set())).toBe(false);
  });

  it('works for a new region the same way: its own form, and the Swedish journey labelled as Sweden', async () => {
    // A new region's site adds its routes, as Riga's did (src/lib/routes.ts).
    const { ROUTE_PATHS } = await import('../lib/routes');
    ROUTE_PATHS['tallinn-register'] = '/tallinn/register';
    const tallinn = { ...CITY_SITES.riga.site, nav: { ...CITY_SITES.riga.site.nav, homeRoute: 'tallinn', registerRoute: 'tallinn-register' } };
    const opp = SECTION_DEFS.opportunities.defaults({ ...envFor('riga'), siteKey: 'tallinn', config: tallinn, city: undefined });
    for (const h of hrefs(opp)) expect(h).toMatch(/^\/tallinn\/register\?tab=[\w-]+$/);
    const season = SECTION_DEFS['season-2026'].defaults({ ...envFor('riga'), siteKey: 'tallinn', config: tallinn, city: undefined }) as { title: Bi };
    expect(season.title.en).toMatch(/in Sweden/);
    delete ROUTE_PATHS['tallinn-register'];
  });

  it('sends every Riga registration to Riga’s own register page, and every vfi one to vfi’s', () => {
    const rigaLinks = sections('riga').flatMap((s) => [...hrefs(s.data)]).filter((h) => h.includes('register'));
    expect(rigaLinks.length).toBeGreaterThan(5);
    for (const h of rigaLinks) expect(h).toMatch(/^\/riga\/register(\?tab=[\w-]+)?$/);
    const vfiLinks = [...hrefs(data('vfi', 'opportunities')), ...hrefs(data('vfi', 'riga-2027'))].filter((h) => h.includes('register'));
    for (const h of vfiLinks) expect(h).toMatch(/^\/(riga\/)?register\?tab=[\w-]+$/);
  });

  it('has the new Riga texts in Latvian and the new vfi texts in Swedish', () => {
    for (const type of ['riga-2027', 'season-2026', 'opportunities'])
      for (const [path, b] of texts(data('riga', type))) if (b.en.trim()) expect(b.lv, `${type}${path}`).toBeTruthy();
    // Programme names stay as they are in every language.
    const names = new Set(['RoboKidovation']);
    for (const [path, b] of texts(CITY_SITES.riga.site.hero)) if (b.en.trim() && !names.has(b.en)) expect(b.lv, `hero${path}`).toBeTruthy();
    for (const type of ['riga-2027', 'season-2026', 'opportunities'])
      for (const [path, b] of texts(data('vfi', type))) if (b.en.trim()) expect(b.sv, `${type}${path}`).toBeTruthy();
    for (const [path, b] of texts({ hero: VFI_SITE.hero, nav: VFI_SITE.nav, footer: VFI_SITE.footer.registerText }))
      if (b.en.trim()) expect(b.sv, path).toBeTruthy();
  });

  it('keeps IBK, Eskilstuna and Växjö as they were', () => {
    expect(ibkSite.hero.badge).toEqual(VFI_SITE_2026.hero.badge);
    expect(ibkSite.hero.events?.map((e) => e.title)).toEqual(VFI_SITE_2026.hero.events?.map((e) => e.title));
    expect(ibkSite.nav.registerLabel).toEqual(VFI_SITE_2026.nav.registerLabel);
    for (const site of ['ibk', 'esk', 'vxo']) {
      const types = sections(site).map((s) => s.type);
      for (const t of ['season-2026', 'riga-2027', 'opportunities']) expect(types, `${site} ${t}`).not.toContain(t);
      expect(CITY_SITES[site].site.localise, site).toBeUndefined();
    }
  });
});
