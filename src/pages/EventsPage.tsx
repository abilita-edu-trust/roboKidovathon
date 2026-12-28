// The events page of the Future Innovators network (vfi.iniac.se/events and riga.iniac.se/riga/events): past,
// current and upcoming events from one list (content/network.ts), filtered by time and region. Completed events
// link to their results, ideas and highlights; upcoming ones to their own region's forms, only while those are open.
import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { UPCOMING_EVENTS } from '../data/roboData';
import { useT } from '../content/useT';
import { useSite } from '../context/SiteContext';
import { networkSiteOf, tri, REGIONS, type Region } from '../content/network';
import { isUpcoming, useSiteEvents } from '../content/events';
import { NetworkEventCard } from '../components/network/NetworkSections';

interface EventsPageProps {
  onNavigateHome: () => void;
  /** Follows a link (site path or full address). */
  go: (href: string) => void;
}

const SEASON_END = new Date('2026-12-12T23:59:59+01:00');
/** The Swedish 2026 season ended with the Grand Finale on 12 December 2026. */
export const seasonCompleted = (now: number = Date.now()) => now > SEASON_END.getTime();

type When = 'all' | 'upcoming' | 'completed';

const TEXT = {
  back: tri('Back', 'Tillbaka', 'Atpakaļ'),
  eyebrow: tri('FUTURE INNOVATORS · EVENTS', 'FUTURE INNOVATORS · EVENEMANG', 'FUTURE INNOVATORS · PASĀKUMI'),
  title: tri('Events', 'Evenemang', 'Pasākumi'),
  intro: tri(
    'Upcoming events in Riga and the completed 2026 season in Sweden. Each region keeps its own dates, venues, partners and registration.',
    'Kommande evenemang i Riga och den genomförda säsongen 2026 i Sverige. Varje region har egna datum, platser, partner och anmälan.',
    'Gaidāmie pasākumi Rīgā un noslēgusies 2026. gada sezona Zviedrijā. Katram reģionam ir savi datumi, norises vietas, partneri un reģistrācija.',
  ),
  when: tri('When', 'När', 'Kad'),
  region: tri('Region', 'Region', 'Reģions'),
  all: tri('All', 'Alla', 'Visi'),
  upcoming: tri('Upcoming and open', 'Kommande och öppna', 'Gaidāmie un atvērtie'),
  completed: tri('Completed', 'Genomförda', 'Notikušie'),
  none: tri('No events match these filters.', 'Inga evenemang matchar filtren.', 'Neviens pasākums neatbilst šiem filtriem.'),
  timeline: tri('Västerås 2026 programme timeline', 'Programmets tidslinje i Västerås 2026', 'Vesterosas 2026. gada programmas laika grafiks'),
  timelineIntro: tri('How the 2026 season ran in Västerås, Sweden.', 'Så gick säsongen 2026 i Västerås.', 'Kā 2026. gada sezona noritēja Vesterosā, Zviedrijā.'),
};

const Chip: React.FC<{ on: boolean; onClick: () => void; children: React.ReactNode; name: string }> = ({ on, onClick, children, name }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    data-filter={name}
    className={`min-h-[44px] px-4 py-2 text-sm font-bold uppercase tracking-wide border-2 transition-colors ${
      on ? 'bg-[#0A1930] border-[#0A1930] text-white' : 'bg-white border-slate-300 text-[#0A1930] hover:border-[#006AA7]'
    }`}
  >
    {children}
  </button>
);

export const EventsPage: React.FC<EventsPageProps> = ({ onNavigateHome, go }) => {
  const { t } = useT();
  const site = useSite();
  const onRiga = networkSiteOf(site.nav.homeRoute) === 'riga';
  const [when, setWhen] = useState<When>('all');
  const [region, setRegion] = useState<Region | 'all'>('all');
  // Upcoming first: the next events matter most for outreach; then the completed ones.
  // One list for both sites, edited in vfi's Site CMS (content/events.ts).
  // Riga lists its own upcoming events and the completed ones in Sweden (as its home page does), never Swedish
  // events still to come: those register on vfi.
  const list = useSiteEvents().filter(
    (e) =>
      (!onRiga || e.region === 'latvia' || !isUpcoming(e)) &&
      (region === 'all' || e.region === region) &&
      (when === 'all' || (when === 'completed' ? !isUpcoming(e) : isUpcoming(e))),
  );
  const ordered = [...list.filter(isUpcoming), ...list.filter((e) => !isUpcoming(e))];

  return (
    <div className="w-full min-h-screen bg-white text-[#0A1930] pt-28 pb-24 px-3 sm:px-6">
      <div className="max-w-[1400px] mx-auto space-y-10">
        <button onClick={onNavigateHome} className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[#006AA7] hover:underline">
          <ArrowLeft className="w-4 h-4" /> {t(TEXT.back)}
        </button>

        <header className="space-y-3 max-w-3xl">
          <span className="text-[13px] font-mono-code font-bold tracking-[0.2em] text-[#006AA7] uppercase block">{t(TEXT.eyebrow)}</span>
          <h1 className="font-headline font-black text-4xl sm:text-6xl uppercase tracking-tight">{t(TEXT.title)}</h1>
          <p className="text-slate-700 text-lg">{t(TEXT.intro)}</p>
        </header>

        <div className="flex flex-col lg:flex-row gap-4 lg:gap-10">
          <div className="space-y-2">
            <p className="text-xs font-mono-code font-bold uppercase tracking-widest text-slate-500">{t(TEXT.when)}</p>
            <div className="flex flex-wrap gap-2">
              {(['all', 'upcoming', 'completed'] as When[]).map((w) => (
                <Chip key={w} name={`when-${w}`} on={when === w} onClick={() => setWhen(w)}>{t(TEXT[w])}</Chip>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-mono-code font-bold uppercase tracking-widest text-slate-500">{t(TEXT.region)}</p>
            <div className="flex flex-wrap gap-2">
              <Chip name="region-all" on={region === 'all'} onClick={() => setRegion('all')}>{t(TEXT.all)}</Chip>
              {(Object.keys(REGIONS) as Region[]).map((r) => (
                <Chip key={r} name={`region-${r}`} on={region === r} onClick={() => setRegion(r)}>{REGIONS[r].flag} {t(REGIONS[r].short)}</Chip>
              ))}
            </div>
          </div>
        </div>

        {ordered.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" data-events-list>
            {ordered.map((e) => <NetworkEventCard key={e.id} e={e} go={go} markSweden={onRiga} />)}
          </div>
        ) : (
          <p className="border-2 border-dashed border-slate-300 p-6 text-slate-600">{t(TEXT.none)}</p>
        )}

        {!onRiga && region !== 'latvia' && when !== 'upcoming' && (
          <section className="space-y-4 border-t-2 border-slate-200 pt-10">
            <h2 className="font-headline font-black text-2xl sm:text-3xl uppercase tracking-tight">{t(TEXT.timeline)}</h2>
            <p className="text-slate-600">{t(TEXT.timelineIntro)}</p>
            <ol className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {UPCOMING_EVENTS.map((e) => (
                <li key={e.id} className="border-2 border-slate-200 p-5 space-y-2">
                  <p className="flex items-center gap-2 text-xs font-mono-code font-bold uppercase tracking-wider text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-[#006AA7]" /> {e.date} · {e.location}
                  </p>
                  <p className="font-headline font-black text-lg uppercase">{e.title}</p>
                  <p className="text-sm text-slate-600">{e.description}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
};
