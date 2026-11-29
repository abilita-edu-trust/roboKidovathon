import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const cards = [
  { id: '1', public_id: 'A', track: 'kid', title: 'Lunch robot', problem: null, solution: 'S', image_url: null, school_name: 'X', country_slug: 'sweden', city_slug: 'vasteras', votes_count: 3, published_at: '' },
  { id: '2', public_id: 'B', track: 'young', title: 'ExamShield', problem: 'P', solution: 'S', image_url: null, school_name: 'Y', country_slug: 'sweden', city_slug: 'vasteras', votes_count: 2, published_at: '' },
  { id: '3', public_id: 'C', track: null, title: 'Riga idea', problem: null, solution: 'S', image_url: null, school_name: 'Z', country_slug: 'latvia', city_slug: 'riga', votes_count: 1, published_at: '' },
];
vi.mock('./supabase', () => ({ supabase: { rpc: vi.fn(async (name: string) => (name === 'fut_inno_public_ideas' ? { data: cards, error: null } : { data: null, error: { message: 'unexpected' } })) } }));

describe('public idea cards', async () => {
  const { fetchApprovedIdeas, matchesTrack } = await import('./ideasService');

  it('reads only the public cards, filtered per site (vfi and IBK the same list)', async () => {
    expect((await fetchApprovedIdeas({ exclude: ['riga', 'eskilstuna'] })).map((i) => i.public_id)).toEqual(['A', 'B']);
    expect((await fetchApprovedIdeas({ only: { countrySlug: 'latvia', citySlug: 'riga' } })).map((i) => i.public_id)).toEqual(['C']);
  });

  it('filters: All Ideas, Kid InnoHack, Young InnoHack', async () => {
    const all = await fetchApprovedIdeas({ exclude: ['riga'] });
    expect(all.filter((i) => matchesTrack(i, 'all'))).toHaveLength(2);
    expect(all.filter((i) => matchesTrack(i, 'kid')).map((i) => i.title)).toEqual(['Lunch robot']);
    expect(all.filter((i) => matchesTrack(i, 'young')).map((i) => i.title)).toEqual(['ExamShield']);
  });

  it('no public page reads student details, voice notes, videos or the ideas table', () => {
    for (const f of ['src/lib/ideasService.ts', 'src/pages/IdeasVotingPage.tsx', 'src/components/VoteYoungMindsSection.tsx', 'src/components/VotePrompt.tsx']) {
      const src = readFileSync(f, 'utf8').replace(/export interface SubmitIdeaPayload[\s\S]*?\n}\n/, '');
      expect(src, f).not.toMatch(/student_name|student_age|student_grade|contact_email|contact_phone|voice_note_url|video_url|from\('idea_submissions'\)/);
    }
  });
});
