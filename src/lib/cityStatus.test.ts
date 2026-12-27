import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { OPEN_CITY, formTypeOf, ideasOpenFor, isFormClosed, readCityStatus, siteCity } from './cityStatus';
import { canVote } from './ideasService';
import { VFI_SITE } from '../context/SiteContext';
import { ibkSite } from '../data/cities/ibk';
import { CITY_SITES } from '../components/city/citySites';
import { wsEventOver } from '../pages/WinterSplashPage';
import { seasonCompleted } from '../pages/EventsPage';
import { eventsFor } from '../content/network';
import { experienceDefaults } from '../content/sections/programmes';

describe('a city closing its completed season', () => {
  it('reads the settings, and anything missing or unexpected as open (the database still decides)', () => {
    expect(readCityStatus({ registrations_open: true, closed_forms: ['competition', 'build-play'], idea_voting_open: false })).toEqual({
      registrationsOpen: true,
      closedForms: ['competition', 'build-play'],
      ideaVotingOpen: false,
    });
    for (const nothing of [null, undefined, 'x', [], {}]) expect(readCityStatus(nothing)).toEqual(OPEN_CITY);
    expect(readCityStatus({ closed_forms: ['competition', 3, null] }).closedForms).toEqual(['competition']);
  });

  it('knows the form type each wizard form sends to submit_fut_inno_registration', () => {
    expect(formTypeOf('competition', {})).toBe('competition');
    expect(formTypeOf('buildplay', {})).toBe('build-play');
    expect(formTypeOf('booking', { activity: 'demo' })).toBe('demo');
    expect(formTypeOf('booking', { activity: 'workshop' })).toBe('workshop');
    expect(formTypeOf('association', {})).toBe('association');
    expect(formTypeOf('community', {})).toBe('community');
    expect(formTypeOf('squad', {})).toBe('hackathon');
    // The public idea form (submit_kid_idea) closes with the city's 'idea'.
    expect(formTypeOf('idea', {})).toBe('idea');
    // Forms with their own database functions and switches are not closed by this setting.
    for (const own of ['young', 'kid', 'volunteer', 'mentor', 'partner', null] as const) expect(formTypeOf(own, {})).toBeNull();
  });

  it('closes only the listed forms, or every form of a city that has not launched', () => {
    const vasteras = { ...OPEN_CITY, closedForms: ['competition', 'build-play'] };
    expect(isFormClosed(vasteras, 'competition')).toBe(true);
    expect(isFormClosed(vasteras, 'build-play')).toBe(true);
    expect(isFormClosed(vasteras, 'workshop')).toBe(false);
    expect(isFormClosed(vasteras, null)).toBe(false);
    expect(isFormClosed({ ...OPEN_CITY, registrationsOpen: false }, 'workshop')).toBe(true);
    expect(isFormClosed(OPEN_CITY, 'competition')).toBe(false);
    // Ideas close only by the city's list, as in the database.
    expect(isFormClosed({ ...OPEN_CITY, closedForms: ['idea'] }, 'idea')).toBe(true);
    expect(isFormClosed({ ...OPEN_CITY, registrationsOpen: false }, 'idea')).toBe(false);
  });

  it('closes public ideas per site: the Future InnoHack sites after 7 December 2026, the others by their city only', () => {
    const beforeDeadline = Date.parse('2026-12-01T12:00:00+01:00');
    const after = Date.parse('2026-12-21T12:00:00+01:00');
    const riga = CITY_SITES.riga.site;
    expect(siteCity(VFI_SITE)?.citySlug).toBe('vasteras');
    expect(siteCity(ibkSite)?.citySlug).toBe('vasteras');
    expect(siteCity(riga)?.citySlug).toBe('riga');
    expect(ideasOpenFor(VFI_SITE, OPEN_CITY, beforeDeadline)).toBe(true);
    expect(ideasOpenFor(VFI_SITE, OPEN_CITY, after)).toBe(false);
    expect(ideasOpenFor(ibkSite, OPEN_CITY, after)).toBe(false);
    // Riga's 2027 season is not closed by the Västerås deadline, only by its own city.
    expect(ideasOpenFor(riga, OPEN_CITY, after)).toBe(true);
    expect(ideasOpenFor(riga, { ...OPEN_CITY, closedForms: ['idea'] }, after)).toBe(false);
  });

  it('shows Winter Splash and the Västerås events page as completed once they are over', () => {
    expect(wsEventOver(Date.parse('2026-12-12T16:59:00+01:00'))).toBe(false);
    expect(wsEventOver(Date.parse('2026-12-12T17:00:00+01:00'))).toBe(true);
    expect(seasonCompleted(Date.parse('2026-12-12T20:00:00+01:00'))).toBe(false);
    expect(seasonCompleted(Date.parse('2026-12-13T00:00:00+01:00'))).toBe(true);
    // The events page lists the three Swedish finals as completed, with highlights and results instead of registration.
    const done = eventsFor({ region: 'sweden', when: 'completed' });
    expect(done.map((e) => e.id)).toEqual(['ies-eskilstuna-2026', 'misv-vasteras-2026', 'mdu-grand-finale-2026']);
    for (const e of done) expect(e.links.every((l) => !l.path.includes('register')), e.id).toBe(true);
  });

  it('keeps every site\'s programme-card register buttons on its own register page', () => {
    expect(experienceDefaults(CITY_SITES.riga.site).cards.map((c) => c.register?.href)).toEqual([
      '/riga/register?tab=competition',
      '/riga/register?tab=hackathon',
    ]);
    expect(experienceDefaults(VFI_SITE).cards.map((c) => c.register?.href)).toEqual([
      '/register?tab=competition',
      '/register?tab=hackathon',
    ]);
  });

  it('keeps ideas votable until their city closes the vote (and before the migration adds voting_open)', () => {
    expect(canVote({})).toBe(true);
    expect(canVote({ voting_open: true })).toBe(true);
    expect(canVote({ voting_open: false })).toBe(false);
  });

  it('every vote button and idea button on the public pages follows the settings', () => {
    for (const f of ['src/components/VotePrompt.tsx', 'src/components/VoteYoungMindsSection.tsx', 'src/pages/IdeasVotingPage.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).toMatch(/canVote\(/);
      expect(src, f).toMatch(/useIdeasOpen\(site\)/);
      expect(src, f).not.toMatch(/ideasClosed\(\)/);
    }
    // The popup and its floating button disappear entirely once nothing can be voted for.
    expect(readFileSync('src/components/VotePrompt.tsx', 'utf8')).toMatch(/if \(!active\) return null;/);
    const wizard = readFileSync('src/pages/register/RegisterWizard.tsx', 'utf8');
    expect(wizard).toMatch(/useCityStatus\(lockedLocation\(site\)\)/);
    expect(wizard).toMatch(/\(formClosed && kind === 'form'\)/);
    // The idea panel no longer points to registrations that have ended.
    expect(wizard).not.toMatch(/until 3 December 2026/);
  });
});
