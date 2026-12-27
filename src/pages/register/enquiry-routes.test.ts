import { describe, expect, it, vi } from 'vitest';

// Every enquiry route on vfi and Riga (the opportunities cards, the Riga 2027 buttons and the hero's event links)
// opens one of the existing forms, and what the form sends is filed under that form's own city: Västerås for vfi's
// forms, Riga for Riga's (also when the link is on vfi). No new form or backend.
(globalThis as unknown as { window: unknown }).window = {
  location: { origin: 'https://vfi.iniac.se', hostname: 'localhost', pathname: '/', search: '', hash: '' },
};
const rpc = vi.fn(async (..._args: unknown[]) => ({ data: 'EU-TEST-001', error: null }));
vi.mock('../../lib/supabase', () => ({ supabase: { rpc }, isSupabaseConfigured: false }));

const flow = await import('./flow');
const { FORMS } = await import('./forms');
const { VFI_SITE } = await import('../../context/SiteContext');
const { CITY_SITES } = await import('../../components/city/citySites');
const { SECTION_DEFS } = await import('../../content/registry');
const { NETWORK_EVENTS } = await import('../../content/network');
const { GRADE_GROUP_OPTIONS } = await import('../../data/vfiFacts');

type Site = typeof VFI_SITE;
const RIGA = CITY_SITES.riga.site;
const noop = () => {};
const env = (siteKey: string, config: Site) => ({ siteKey, config, city: siteKey === 'vfi' ? undefined : CITY_SITES[siteKey], navigate: noop, register: noop, ideas: noop, go: noop, selectPartner: noop });
// What a visitor fills in: every field the forms ask for, so each form's own checks pass.
const values = (site: Site) => ({
  contactName: 'Test Person', email: 't@example.org', phone: '+371 2000 0000', orgName: 'Test School', teamName: 'Test Team',
  children: [{ full_name: 'Kid', grade: '5' }], members: [{ full_name: 'A', grade: '5' }], message: 'Hello', preferredDate: '2027-03-01',
  category: GRADE_GROUP_OPTIONS[1], ways: [(site.intake.partnerWays ?? [{ en: 'Sponsorship' }])[0].en], ageGroup: '18-plus', availability: 'full-day', tshirtSize: 'M',
  events: [(site.intake.volunteer?.eventOptions ?? [{ value: 'any-vfi-event' }])[0].value],
  consentAgreed: true, gdprAgreed: true,
});

/** The form a register link opens, and what it sends, on the site whose register page it is. */
async function follow(href: string) {
  const m = /^(\/riga)?\/register\?tab=([a-z-]+)$/.exec(href);
  if (!m) throw new Error(`not a register link: ${href}`);
  const site = m[1] ? RIGA : VFI_SITE;
  let path = flow.pathForTab(m[2] as never, site.intake.programmes);
  // The register page asks a school booking who is booking; a school answers "school".
  if (!flow.formFor(path) && path.programme === 'robo') path = { ...path, role: 'school' };
  const id = flow.formFor(path);
  expect(id, href).not.toBeNull();
  const programme = site.intake.programmes.find((p) => p.id === path.programme) ?? site.intake.programmes[0];
  const ctx = { site, language: 'en', lang: 'en', sv: false, L: (en: string) => en, path, programme, gradeOptions: GRADE_GROUP_OPTIONS } as never;
  const filled = { ...(FORMS[id!].initial?.(ctx) ?? {}), ...values(site) };
  expect(FORMS[id!].validate?.(filled as never, ctx) ?? '', `${href} → ${id}`).toBe('');
  rpc.mockClear();
  await FORMS[id!].submit(filled as never, ctx);
  expect(rpc, href).toHaveBeenCalled();
  return { site: m[1] ? 'riga' : 'vfi', form: id!, sent: JSON.stringify(rpc.mock.calls[0]) };
}

const linksOf = (v: unknown): string[] =>
  Array.isArray(v) ? v.flatMap(linksOf) : v && typeof v === 'object'
    ? Object.entries(v).flatMap(([k, x]) => ((k === 'href' || k === 'path') && typeof x === 'string' ? [x] : linksOf(x)))
    : [];
const registerLinks = (v: unknown) => linksOf(v).filter((h) => /\/register\?tab=/.test(h));

describe('enquiry routes on vfi and Riga use the existing forms, filed under the right city', () => {
  const cases: [string, string[]][] = [
    ['vfi opportunities', registerLinks(SECTION_DEFS.opportunities.defaults(env('vfi', VFI_SITE) as never))],
    ['Riga opportunities', registerLinks(SECTION_DEFS.opportunities.defaults(env('riga', RIGA) as never))],
    // The Riga 2027 section's buttons (NetworkSections.tsx) and the Riga events' links, on vfi and Riga alike.
    ['Riga 2027 buttons and events', ['/riga/register?tab=competition', '/riga/register?tab=workshop', '/riga/register?tab=partner',
      ...NETWORK_EVENTS.filter((e) => e.site === 'riga').flatMap((e) => e.links.map((l) => l.path))]],
  ];

  it.each(cases)('%s', async (_name, links) => {
    expect(links.length).toBeGreaterThan(0);
    for (const href of links) {
      const { site, form, sent } = await follow(href);
      expect(sent, `${href} → ${form}`).toContain(site === 'riga' ? '"city_slug":"riga"' : '"city_slug":"vasteras"');
      expect(sent, href).not.toContain(site === 'riga' ? 'vasteras' : '"city_slug":"riga"');
    }
  });

  it('schools book a workshop, universities and sponsors reach the partner form, industry and mentors the mentor form', async () => {
    const forms = async (site: Site, key: string) => {
      const opp = SECTION_DEFS.opportunities.defaults(env(key, site) as never) as { links: { title: { en: string }; href: string }[] };
      return Object.fromEntries(await Promise.all(opp.links.map(async (l) => [l.title.en, (await follow(l.href)).form])));
    };
    const expected = { Schools: 'booking', Universities: 'partner', Sponsors: 'partner', 'Industry and mentors': 'mentor' };
    expect(await forms(VFI_SITE, 'vfi')).toEqual(expected);
    expect(await forms(RIGA, 'riga')).toEqual(expected);
  });

  it('the mentor and volunteer forms offer no completed 2026 events, and Riga only its own', () => {
    const shown = (site: Site) => (site.intake.volunteer?.eventOptions ?? []).map((o) => [o.en, o.sv, o.lv ?? ''].join(' | '));
    expect(shown(VFI_SITE).length).toBeGreaterThan(0);
    for (const o of shown(VFI_SITE)) expect(o).not.toMatch(/2026|December|december/);
    expect(shown(RIGA)).toEqual([expect.stringMatching(/^Riga Future Innovators events \|/)]);
  });
});
