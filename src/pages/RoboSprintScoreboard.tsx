import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, Maximize, Minimize, Radio, Timer, Trophy } from 'lucide-react';
import { categories, dateLabel, groupName, publishedScores, roundLabels, secondsLeft, type PublicCompetition, type ScoreFeed } from '../features/robo-sprint/scoreboard';

const action = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-400/40 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-300';
const surface = 'overflow-hidden rounded-xl border border-slate-700 bg-[#102239]';
const digits = 'font-mono tabular-nums';

function useFeed() {
  const [feed, setFeed] = useState<ScoreFeed | null>(null);
  const [failed, setFailed] = useState(false);
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    let disposed = false;
    let pending: AbortController | null = null;
    const refresh = async () => {
      if (disposed || pending || document.visibilityState === 'hidden') return;
      const request = new AbortController();
      pending = request;
      const timeout = window.setTimeout(() => request.abort(), 7000);
      const requestStart = Date.now();
      try {
        const data = await publishedScores(request.signal);
        if (!disposed) {
          setOffset(Date.parse(data.serverNow) - (Date.now() + requestStart) / 2);
          setFeed(data); setFailed(false);
        }
      } catch {
        if (!disposed) setFailed(true);
      } finally { window.clearTimeout(timeout); pending = null; }
    };
    void refresh();
    const interval = window.setInterval(refresh, 3000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      disposed = true;
      pending?.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return { feed, failed, offset };
}

function Countdown({ timer, offset }: { timer: PublicCompetition['timer']; offset: number }) {
  const [now, setNow] = useState(Date.now);
  const remaining = secondsLeft(timer, now + offset);
  const running = Boolean(timer.startedAt && remaining > 0);
  useEffect(() => { setNow(Date.now()); }, [timer.startedAt, timer.remaining]);
  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, [running]);
  return <div className="shrink-0 rounded-xl border border-slate-700 bg-[#162b46] px-5 py-3">
    <p className="flex items-center gap-2 text-xs font-semibold text-slate-200"><Timer className="size-4" /> Match timer</p>
    <p className={`${digits} text-4xl font-bold leading-tight text-[#FFCD00] sm:text-5xl`} aria-label="Time remaining">
      {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
    </p>
    <p className="text-xs text-slate-300">{running ? 'Running' : !remaining ? 'Time expired' : remaining === timer.duration ? 'Ready' : 'Paused'}</p>
  </div>;
}

export default function RoboSprintScoreboard() {
  const { feed, failed, offset } = useFeed();
  const [picked, setPicked] = useState(() => new URLSearchParams(location.search).get('event') ?? '');
  const [presentation, setPresentation] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const events = feed?.events ?? [];
  const active = events.find((event) => event.id === picked) ?? (!picked ? events[0] : undefined);
  const availableChoice = picked && !active ? '' : active?.id ?? '';

  useEffect(() => {
    const onFullscreen = () => {
      setFullscreen(Boolean(document.fullscreenElement));
      if (!document.fullscreenElement) setPresentation(false);
    };
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => document.removeEventListener('fullscreenchange', onFullscreen);
  }, []);

  function selectEvent(id: string) {
    setPicked(id);
    const url = new URL(location.href);
    if (id) url.searchParams.set('event', id); else url.searchParams.delete('event');
    history.replaceState(null, '', url);
  }

  async function togglePresentation() {
    if (presentation) {
      setPresentation(false);
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
    } else {
      setPresentation(true);
      await root.current?.requestFullscreen?.().catch(() => undefined);
    }
  }

  return <div ref={root} className={`min-h-screen bg-[#0A1930] text-white ${presentation ? 'fixed inset-0 z-[100] overflow-y-auto' : ''}`}>
    <div className={`mx-auto max-w-[108rem] px-4 py-5 sm:px-7 lg:px-10 ${presentation ? 'lg:py-8' : ''}`}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 pb-4">
        {!presentation ? <a href="/" className="inline-flex min-h-11 items-center gap-2 font-semibold text-white hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-300"><ArrowLeft className="size-4" aria-hidden="true" /> VFI home</a>
          : <p className="text-sm font-bold text-[#FFCD00]">RoboKidovation</p>}
        <button type="button" className={action} aria-pressed={presentation} onClick={() => void togglePresentation()}>
          {presentation ? <Minimize className="size-4" /> : <Maximize className="size-4" />}{presentation ? (fullscreen ? 'Exit full screen' : 'Exit presentation') : 'Presentation mode'}
        </button>
      </header>

      <main className={presentation ? 'space-y-5 pt-4' : 'space-y-6 pt-6 sm:pt-8'}>
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0">
            {!presentation && <p className="text-sm font-bold text-[#FFCD00]">RoboKidovation</p>}
            <h1 className="mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl 2xl:text-6xl">Robo Sprint Scoring</h1>
            {active && <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-200 sm:text-base">
              <span>{active.location} · {dateLabel(active.date)}</span>
              <span className="rounded-full border border-slate-600 px-2.5 py-1 font-semibold text-white">{categories[active.category]}</span>
              <span className="rounded-full bg-[#FFCD00] px-2.5 py-1 font-bold text-[#0A1930]">{roundLabels[active.scoreboard.round]}</span>
            </div>}
          </div>
          {active && <Countdown timer={active.timer} offset={offset} />}
        </div>

        {events.length > 0 && <div className="flex flex-wrap items-end justify-between gap-3">
          <label className="w-full max-w-[27rem] space-y-1.5 text-sm font-semibold">
            <span className="block">Event and category</span>
            <span className="relative block">
              <select className="min-h-11 w-full appearance-none rounded-lg border border-slate-500 bg-[#102239] pl-3 pr-9 text-sm text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-300" value={availableChoice} onChange={(e) => selectEvent(e.target.value)}>
                {!availableChoice && <option value="">Select a published competition</option>}
                {events.map((event) => <option key={event.id} value={event.id}>{event.location} · {dateLabel(event.date)} · {categories[event.category]}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-3 size-4" aria-hidden="true" />
            </span>
          </label>
          {active && <p className="flex items-center gap-2 text-sm text-slate-300" role="status">
            <Radio className={`size-4 ${failed ? 'text-amber-300' : 'text-emerald-300'}`} aria-hidden="true" />
            {failed ? 'Connection interrupted · showing last published results' : `Live · Updated ${new Date(active.publishedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Stockholm' })} Stockholm`}
          </p>}
        </div>}

        {!feed && <p className={`${surface} p-5 text-slate-200`} role="status">{failed ? 'The scoreboard is temporarily unavailable. It will retry automatically.' : 'Loading published scores…'}</p>}
        {feed && !active && <p className={`${surface} p-5 text-slate-200`} role="status">
          {feed.events.length === 0 ? 'No scores have been published yet. Results will appear here automatically.' : 'This competition has no published scoreboard. Choose another competition above.'}
        </p>}
        {active && <CompetitionBoard event={active} />}
      </main>
    </div>
  </div>;
}

function CompetitionBoard({ event }: { event: PublicCompetition }) {
  const { attempts, standings, matches, podium } = event.scoreboard;
  const groups = [...new Set(standings.map((row) => row.group))];
  const qualified = standings.filter((row) => row.status === 'Qualified');
  const stages = (['quarterfinals','semifinals','final','third'] as const).filter(stage => matches.some(match => match.stage === stage));
  const pending = matches.filter((match) => !match.winner && match.teams.every(Boolean));
  return <>
    {podium.winner && <section aria-label="Podium" className="grid gap-3 rounded-xl border border-[#FFCD00]/60 p-4 sm:grid-cols-3">
      {([['Winner',podium.winner], ['Runner-up',podium.runnerUp], ['Third place',podium.third]] as const).map(([label, id]) => <div key={label} className="flex items-center gap-3 p-2">
        <Trophy className={`size-6 ${label === 'Winner' ? 'text-[#FFCD00]' : 'text-slate-300'}`} aria-hidden="true" />
        <div><p className="text-sm text-slate-200">{label}</p><p className={`${digits} text-2xl font-bold`}>{id ?? 'Pending'}</p></div>
      </div>)}
    </section>}
    {!!pending.length && <section className={`${surface} p-4`} aria-label="Upcoming matches">
      <h2 className="text-lg font-bold">Upcoming matches</h2>
      <ul className="mt-2 flex flex-wrap gap-2">{pending.map((m) => <li className="rounded border border-slate-600 px-3 py-1.5 text-sm" key={m.id}>{m.id} · {m.teams.join(' vs ')}</li>)}</ul>
    </section>}
    <section aria-labelledby="robo-bracket" hidden={!stages.length} className="space-y-3">
      <h2 id="robo-bracket" className="text-2xl font-bold">Knockout bracket</h2>
      <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">{stages.map((stage) => <section key={stage} className={surface}>
        <h3 className="border-b border-slate-700 px-4 py-3 font-semibold">{roundLabels[stage]}</h3>
        <div className="divide-y divide-slate-700">{matches.filter((match) => match.stage === stage).map((match) => <div key={match.id} className="space-y-2 p-4">
          <p className="text-xs font-semibold text-slate-300">Match {match.id}</p>
          {match.teams.map((id, i) => <p key={i} className={`flex justify-between gap-2 text-base ${id && id === match.winner ? 'font-bold text-[#FFCD00]' : 'text-white'}`}><span>{id ?? 'Bye'}</span><span className={digits}>{match.scores[i] ?? '—'}</span></p>)}
          {match.winner && <p className="text-xs font-semibold text-emerald-300">Winner · {match.winner}</p>}
        </div>)}</div>
      </section>)}</div>
    </section>
    <section aria-labelledby="robo-standings" className="space-y-3">
      <h2 id="robo-standings" className="text-2xl font-bold">Group standings</h2>
      {qualified.length > 0 && <p className="text-sm text-emerald-200">Qualified · {qualified.map(({ id }) => id).join(', ')}</p>}
      {!standings.length && <p className={`${surface} p-4 text-slate-200`}>No team scores have been published for this competition yet.</p>}
      <div className="grid gap-3 xl:grid-cols-2">{groups.map(group =>
        <div key={group} className={`${surface} overflow-x-auto`}>
          <table className="w-full min-w-[22rem] whitespace-nowrap text-left text-sm lg:text-base">
            <caption className="border-b border-slate-700 bg-[#162b46] px-3 py-3 text-left font-bold sm:px-4">Group {groupName(group)}</caption>
            <thead className="text-xs text-slate-300 sm:text-sm"><tr><th scope="col" className="px-2 py-2.5 sm:px-3">Team ID</th>
              {Array.from({ length: attempts }, (_, n) => <th scope="col" key={n} className="px-2 py-2.5 sm:px-3"><span className="sr-only sm:not-sr-only">Round </span><span className="sm:hidden" aria-hidden="true">R</span>{n + 1}</th>)}
              <th scope="col" className="px-2 py-2.5 sm:px-3">Total</th><th scope="col" className="px-2 py-2.5 sm:px-3">Rank</th><th scope="col" className="px-2 py-2.5 sm:px-3">Status</th>
            </tr></thead>
            <tbody>{standings.filter(row => row.group === group).map(row => <tr key={row.id} className="border-t border-slate-700">
              <th scope="row" className={`${digits} px-2 py-3 font-semibold sm:px-3`}>{row.id}</th>
              {row.rounds.map((score, n) => <td key={n} className={`${digits} px-2 py-3 sm:px-3`}>{score ?? '—'}</td>)}
              <td className={`${digits} px-2 py-3 font-bold sm:px-3`}>{row.total ?? '—'}</td><td className={`${digits} px-2 py-3 sm:px-3`}>{row.rank ?? '—'}</td>
              <td className={`px-2 py-3 text-xs sm:px-3 sm:text-sm ${row.status === 'Qualified' ? 'font-semibold text-emerald-300' : row.status === 'Tie-break required' ? 'font-semibold text-amber-300' : 'text-slate-200'}`}>{row.status}</td>
            </tr>)}</tbody>
          </table>
        </div>)}</div>
    </section>
  </>;
}
