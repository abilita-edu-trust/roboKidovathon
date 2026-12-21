import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { OPEN_CITY, formTypeOf, isFormClosed, readCityStatus } from './cityStatus';
import { canVote } from './ideasService';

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
    // Forms with their own database functions and switches are not closed by this setting.
    for (const own of ['young', 'kid', 'idea', 'volunteer', 'mentor', 'partner', null] as const) expect(formTypeOf(own, {})).toBeNull();
  });

  it('closes only the listed forms, or every form of a city that has not launched', () => {
    const vasteras = { ...OPEN_CITY, closedForms: ['competition', 'build-play'] };
    expect(isFormClosed(vasteras, 'competition')).toBe(true);
    expect(isFormClosed(vasteras, 'build-play')).toBe(true);
    expect(isFormClosed(vasteras, 'workshop')).toBe(false);
    expect(isFormClosed(vasteras, null)).toBe(false);
    expect(isFormClosed({ ...OPEN_CITY, registrationsOpen: false }, 'workshop')).toBe(true);
    expect(isFormClosed(OPEN_CITY, 'competition')).toBe(false);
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
      expect(src, f).toMatch(/ideasClosed\(\)/);
    }
    // The popup and its floating button disappear entirely once nothing can be voted for.
    expect(readFileSync('src/components/VotePrompt.tsx', 'utf8')).toMatch(/if \(!active\) return null;/);
    const wizard = readFileSync('src/pages/register/RegisterWizard.tsx', 'utf8');
    expect(wizard).toMatch(/useCityStatus\(lockedLocation\(site\)\)/);
    expect(wizard).toMatch(/\(formClosed && kind === 'form'\)/);
  });
});
