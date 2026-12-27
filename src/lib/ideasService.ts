import { supabase } from './supabase';
import type { IdeasCityFilter } from '../context/SiteContext';

export interface SubmitIdeaPayload {
  student_name: string;
  /** Site language when sent; the receipt email uses it. */
  language?: 'en' | 'sv';
  student_age?: number | string;
  student_grade?: string;
  contact_email: string;
  contact_phone?: string;
  school_name: string;
  country_slug?: string;
  city_slug?: string;
  city_name?: string;
  country_name?: string;
  idea_title: string;
  idea_description?: string;
  photo_url?: string | null;
  voice_note_url?: string | null;
  video_url?: string | null;
  video_type?: 'file' | 'link' | 'none';
  category?: string;
  /** Kid InnoHack or Young InnoHack: which programme's form the idea came from. */
  track?: IdeaTrack | null;
  problem_statement?: string;
  beneficiaries?: string;
  develop_further?: string;
  consent_agreed?: boolean;
  gdpr_agreed?: boolean;
}

/** Generates or retrieves a persistent anonymous voter token for the browser */
export function getVoterToken(): string {
  let token = localStorage.getItem('vfi_voter_token');
  if (!token) {
    token = 'voter_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36);
    localStorage.setItem('vfi_voter_token', token);
  }
  return token;
}

/** Check if the current browser session has voted for an idea */
export function hasVotedLocally(ideaId: string): boolean {
  try {
    const votes = JSON.parse(localStorage.getItem('vfi_voted_ideas') || '[]');
    return Array.isArray(votes) && votes.includes(ideaId);
  } catch {
    return false;
  }
}

/** Mark an idea as voted in localStorage */
export function markVotedLocally(ideaId: string) {
  try {
    const votes = JSON.parse(localStorage.getItem('vfi_voted_ideas') || '[]');
    if (!votes.includes(ideaId)) {
      votes.push(ideaId);
      localStorage.setItem('vfi_voted_ideas', JSON.stringify(votes));
    }
  } catch {
    // Ignore storage issues
  }
}

/**
 * Uploads a photo, voice note or video for an idea. Visitors can't write to storage
 * directly: the idea-upload-url edge function hands out a one-time signed link
 * (rate-limited; the bucket allows 50 MB of image/audio/video).
 */
export async function uploadIdeaMedia(file: File, folder: 'photos' | 'audio' | 'videos'): Promise<string> {
  const fromName = file.name.includes('.') ? file.name.split('.').pop() : '';
  const ext = (fromName || file.type.split('/')[1]?.split(';')[0] || '').toLowerCase();

  const { data, error: linkError } = await supabase.functions.invoke('idea-upload-url', { body: { folder, ext } });
  const link = data as { path: string; token: string } | null;
  if (linkError || !link?.token) {
    console.error('Upload link error:', linkError ?? link);
    throw new Error('This file could not be uploaded. Use a photo, voice note or video under 50 MB.');
  }

  const { data: uploaded, error } = await supabase.storage
    .from('idea-media')
    .uploadToSignedUrl(link.path, link.token, file, { contentType: file.type || undefined });

  if (error) {
    console.error('Storage upload error:', error);
    throw new Error(error.message || 'File upload failed');
  }

  const { data: publicUrlData } = supabase.storage
    .from('idea-media')
    .getPublicUrl(uploaded.path);

  return publicUrlData.publicUrl;
}

/** Submit an idea */
export async function submitIdea(payload: SubmitIdeaPayload) {
  const { data, error } = await supabase.rpc('submit_kid_idea', { payload });
  if (error) {
    console.error('Submit idea error:', error);
    throw new Error(error.message || 'Failed to submit idea');
  }
  return data as { id: string; public_id: string; school_mapped: boolean; status: string };
}

export type IdeaTrack = 'kid' | 'young';

/**
 * One idea as the public sees it: only what an organiser has approved and published in the Admin Panel.
 * Names, ages, grades, contact details, voice notes and videos are never part of it: the database function
 * fut_inno_public_ideas returns nothing else, and the ideas table itself is closed to the public.
 */
export interface PublicIdea {
  id: string;
  public_id: string;
  track: IdeaTrack | null;
  title: string;
  problem: string | null;
  solution: string | null;
  image_url: string | null;
  school_name: string;
  country_slug: string;
  city_slug: string;
  votes_count: number;
  published_at: string;
  /** False once the idea's city has closed its public vote (the idea stays, with its final votes). Missing until
   *  SkillSkolan migration 20261221100000 is applied: open, as before. */
  voting_open?: boolean;
}

/** Whether visitors can still vote for the idea; the database refuses a vote either way once its city's vote closes. */
export const canVote = (idea: Pick<PublicIdea, 'voting_open'>): boolean => idea.voting_open !== false;

/** Published ideas for the public vote (most votes first), optionally for one city's site. vfi and IBK read the same list. */
export async function fetchApprovedIdeas(filter?: IdeasCityFilter): Promise<PublicIdea[]> {
  const { data, error } = await supabase.rpc('fut_inno_public_ideas');
  if (error) {
    console.error('Fetch published ideas error:', error);
    return [];
  }
  return ((data as PublicIdea[] | null) || []).filter((i) =>
    filter?.only
      ? i.country_slug === filter.only.countrySlug && i.city_slug === filter.only.citySlug
      : !filter?.exclude?.includes(i.city_slug),
  );
}

/** The public filter tabs: All Ideas, Kid InnoHack, Young InnoHack. */
export type IdeaTrackFilter = 'all' | IdeaTrack;
export const matchesTrack = (idea: PublicIdea, f: IdeaTrackFilter) => f === 'all' || idea.track === f;
export const TRACK_NAME: Record<IdeaTrack, string> = { kid: 'Kid InnoHack', young: 'Young InnoHack' };

/** Cast a vote for an idea */
export async function voteForIdea(ideaId: string) {
  const token = getVoterToken();
  const { data, error } = await supabase.rpc('vote_for_idea', {
    p_idea_id: ideaId,
    p_voter_token: token
  });

  if (error) {
    console.error('Vote for idea error:', error);
    if (/Too many requests/.test(error.message)) {
      throw new Error('Too many votes from this network today. Please try again tomorrow.');
    }
    throw new Error(error.message || 'Failed to register vote');
  }

  if (data?.voted) {
    markVotedLocally(ideaId);
  }

  return data as { success: boolean; voted: boolean; already_voted?: boolean; votes_count: number; message: string };
}

/** Fetch list of confirmed / registered schools to autocomplete / pick */
export async function fetchRegisteredSchools(): Promise<{ name: string; city: string }[]> {
  try {
    const { data } = await supabase
      .from('registrations')
      .select('school_name, city_id')
      .eq('registration_type', 'school')
      .not('school_name', 'is', null);

    if (!data) return [];
    
    // Deduplicate school names
    const unique = new Map<string, string>();
    data.forEach((r: any) => {
      if (r.school_name && !unique.has(r.school_name.toLowerCase())) {
        unique.set(r.school_name.toLowerCase(), r.school_name);
      }
    });

    return Array.from(unique.values()).map(name => ({ name, city: 'Västerås' }));
  } catch (err) {
    console.warn('Failed to fetch registered schools:', err);
    return [];
  }
}
