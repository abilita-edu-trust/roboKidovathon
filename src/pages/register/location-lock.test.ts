import { describe, expect, it, vi } from 'vitest';

// vfi and IBK file every registration, idea, volunteer and partner under Västerås: their events are all in Västerås, and
// two RoboKidovation children chosen as "Stockholm" in the old city picker were hidden from the Västerås Admin lists
// (audit AUD-09, 1 December 2026). The city sites keep their own city; nothing else in what is sent changes.
(globalThis as unknown as { window: unknown }).window = {
  location: { origin: 'https://vfi.iniac.se', hostname: 'localhost', pathname: '/', search: '', hash: '' },
};
const rpc = vi.fn(async (..._args: unknown[]) => ({ data: 'EU-SWE-VAST-001', error: null }));
vi.mock('../../lib/supabase', () => ({ supabase: { rpc }, isSupabaseConfigured: false }));

const flow = await import('./flow');
const ui = await import('./ui');
const { VFI_SITE } = await import('../../context/SiteContext');
const { CITY_SITES } = await import('../../components/city/citySites');
const { FORMS } = await import('./forms');
const { GRADE_GROUP_OPTIONS } = await import('../../data/vfiFacts');

type Site = typeof VFI_SITE;
type Path = import('./flow').RegisterPath;
const IBK = CITY_SITES.ibk.site;
const L = (en: string) => en;
const ctxFor = (site: Site, path: Path) =>
  ({ site, language: 'en', lang: 'en', sv: false, L, path, programme: site.intake.programmes.find((p) => p.id === path.programme) ?? site.intake.programmes[0], gradeOptions: GRADE_GROUP_OPTIONS }) as import('./ui').FormCtx;
// What a visitor could have chosen in the old picker.
const values = {
  contactName: 'Test Person', email: 't@example.org', phone: '+46 70 000 00 00', orgName: 'Test School', teamName: 'Test Team', consentAgreed: true,
  children: [{ full_name: 'Kid', grade: '1' }], members: [{ full_name: 'A', grade: '5' }], countrySlug: 'sweden', citySlug: 'stockholm', customCity: '',
};

const sent = async (site: Site, path: Path) => {
  const id = flow.formFor(path)!;
  const ctx = ctxFor(site, path);
  rpc.mockClear();
  await FORMS[id].submit({ ...(FORMS[id].initial?.(ctx) ?? {}), ...values } as never, ctx);
  return { id, text: JSON.stringify(rpc.mock.calls[0]) };
};

const PATHS: Path[] = [
  { programme: 'robo', role: 'individual', activity: 'competition' },
  { programme: 'robo', role: 'team', activity: 'competition' },
  { programme: 'robo', role: 'individual', activity: 'build-play' },
  { programme: 'robo', role: 'school', activity: 'workshop' },
  { programme: 'robo', role: 'association', activity: 'workshop' },
  { programme: 'community', role: 'member' },
];

describe('vfi and IBK forms are filed under Västerås', () => {
  for (const [name, site] of [['vfi', VFI_SITE], ['IBK', IBK]] as const) {
    it(`${name}: no country or city question, and Västerås whatever the old picker said`, async () => {
      expect(ui.lockedLocation(site)).toMatchObject({ countrySlug: 'sweden', citySlug: 'vasteras', cityName: 'Västerås' });
      expect(ui.locationInitial(site)).toEqual({});
      for (const path of PATHS) {
        const { id, text } = await sent(site, path);
        expect(text, id).toContain('"city_slug":"vasteras"');
        expect(text, id).not.toContain('stockholm');
        expect(ui.locationRow(values, ctxFor(site, path)), id).toEqual([]);
      }
    });
  }

  it('the city sites keep their own city, and a site with no city at all still asks', () => {
    expect(ui.lockedLocation(CITY_SITES.esk.site)?.citySlug).toBe('eskilstuna');
    expect(ui.lockedLocation(CITY_SITES.vxo.site)?.citySlug).toBe('vaxjo');
    expect(ui.lockedLocation(CITY_SITES.riga.site)?.citySlug).toBe('riga');
    const open = { ...VFI_SITE, formLocation: undefined } as Site;
    expect(ui.lockedLocation(open)).toBeNull();
    expect(ui.resolveLocation(values, open)).toMatchObject({ city_slug: 'stockholm' });
  });

  it('the site itself still has no fixed location (the pages look as before)', () => {
    expect(VFI_SITE.location).toBeNull();
    expect(IBK.location).toBeNull();
  });
});
