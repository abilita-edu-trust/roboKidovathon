import { isSupabaseConfigured, supabase } from '../../lib/supabase';

export const categories = { junior: 'Junior Robo Goal Sprint', senior: 'Senior Smart Sprint' } as const;
export const roundLabels = { qualification: 'Qualification', quarterfinals: 'Quarterfinals', semifinals: 'Semifinals', final: 'Grand final', third: 'Third-place match', complete: 'Final results' } as const;
export type Standing = { id: string; group: number; rounds: (number | null)[]; total: number | null; rank: number | null; status: string };
type Match = { id: string; stage: 'quarterfinals' | 'semifinals' | 'final' | 'third'; teams: [string | null, string | null]; scores: (number | null)[]; winner: string | null };
export type PublicCompetition = {
  id: string; location: string; date: string; category: keyof typeof categories; publishedAt: string;
  timer: { duration: number; remaining: number; startedAt: string | null };
  scoreboard: {
    attempts: number; round: Exclude<keyof typeof roundLabels, 'third'>; standings: Standing[]; matches: Match[];
    podium: { winner?: string; runnerUp?: string; third?: string };
  };
};
export type ScoreFeed = { serverNow: string; events: PublicCompetition[] };

export async function publishedScores(signal: AbortSignal): Promise<ScoreFeed> {
  if (!isSupabaseConfigured) throw new Error('The scoreboard connection is unavailable.');
  const { data, error } = await supabase.rpc('robo_sprint_scoreboard').abortSignal(signal);
  if (error || !Array.isArray(data?.events) || !Number.isFinite(Date.parse(data.serverNow))) throw new Error('Could not load the live scoreboard.');
  return data;
}

export const groupName = (index: number) => String.fromCharCode(65 + index);
export const dateLabel = (date: string) => new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
export function secondsLeft(timer: PublicCompetition['timer'], now: number) {
  return Math.max(0, timer.remaining - (timer.startedAt ? Math.max(0, Math.floor((now - Date.parse(timer.startedAt)) / 1000)) : 0));
}
