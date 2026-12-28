// The network's home sections and event card, shared by vfi.iniac.se and riga.iniac.se (see content/network.ts).
import React, { useEffect, useState } from 'react';
import { ArrowRight, CalendarDays, MapPin } from 'lucide-react';
import { useT } from '../../content/useT';
import { useSite } from '../../context/SiteContext';
import { isFormClosed, useCityStatus } from '../../lib/cityStatus';
import { fetchHackathonResults } from '../../lib/hackathonResults';
import { rigaSite } from '../../data/cities/riga';
import {
  eventsFor, linkShown, NETWORK_EVENTS, networkHref, networkSiteOf, PROGRAMME_NAMES, resultsKey, STATUS_LABELS, SWEDEN_LABEL,
  type EventStatus, type NetworkEvent, type NetworkLink,
} from '../../content/network';
import type { Riga2027Data } from '../../content/sections/network';
import { linkHref } from '../../content/events';

const STATUS_STYLE: Record<EventStatus, string> = {
  completed: 'bg-slate-200 text-[#0A1930]',
  planned: 'bg-[#FFCD00] text-[#0A1930]',
  discussion: 'border border-dashed border-[#006AA7] text-[#006AA7] bg-white',
  open: 'bg-[#006AA7] text-white',
  tba: 'border border-slate-300 text-[#0A1930] bg-white',
};

export const StatusPill: React.FC<{ status: EventStatus }> = ({ status }) => {
  const { t } = useT();
  return (
    <span className={`inline-flex items-center px-2.5 py-1 text-[11px] font-mono-code font-bold uppercase tracking-wider ${STATUS_STYLE[status]}`}>
      {t(STATUS_LABELS[status])}
    </span>
  );
};

/** The cities whose results the events link to; each is asked once per page load. */
const RESULT_CITIES = [...new Map(NETWORK_EVENTS.flatMap((e) => e.links).filter((l) => l.results).map((l) => [resultsKey(l.results!), l.results!])).values()];
let publishedResults: Promise<Set<string>> | null = null;
const loadPublishedResults = () =>
  (publishedResults ??= Promise.all(
    RESULT_CITIES.map((w) => fetchHackathonResults(w.countrySlug, w.citySlug).then((r) => (r ? resultsKey(w) : null)).catch(() => null)),
  ).then((keys) => new Set(keys.filter((k): k is string => !!k))));

/** The cities whose hackathon results are published (empty until known). */
function usePublishedResults(): ReadonlySet<string> {
  const [published, setPublished] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    let alive = true;
    loadPublishedResults().then((s) => alive && setPublished(s));
    return () => {
      alive = false;
    };
  }, []);
  return published;
}

/** Riga's registration and contact links follow Riga's own form settings; result links wait for published results. */
export function useOpenLinks(): (l: NetworkLink) => boolean {
  const riga = useCityStatus(rigaSite.location ?? null);
  const published = usePublishedResults();
  return (l) => linkShown(l, (tab) => isFormClosed(riga, tab), published);
}

export const NetworkEventCard: React.FC<{ e: NetworkEvent; go: (href: string) => void; markSweden?: boolean }> = ({ e, go, markSweden }) => {
  const { t } = useT();
  const linkOpen = useOpenLinks();
  const links = e.links.filter(linkOpen);
  return (
    <article className="bg-white border-2 border-slate-200 p-5 flex flex-col gap-3" data-event={e.id} data-status={e.status}>
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill status={e.status} />
        {markSweden && e.region === 'sweden' && e.status === 'completed' && (
          <span className="text-[11px] font-mono-code font-bold uppercase tracking-wider text-[#006AA7]">🇸🇪 {t(SWEDEN_LABEL)}</span>
        )}
      </div>
      <h3 className="font-headline font-black text-xl uppercase tracking-tight text-[#0A1930]">{t(e.title)}</h3>
      <div className="space-y-1 text-sm text-slate-700">
        <p className="flex items-start gap-2"><CalendarDays className="w-4 h-4 mt-0.5 shrink-0 text-[#006AA7]" />{t(e.date)}</p>
        <p className="flex items-start gap-2"><MapPin className="w-4 h-4 mt-0.5 shrink-0 text-[#006AA7]" />{t(e.venue)} · {t(e.place)}</p>
      </div>
      <p className="text-sm text-slate-600 flex-1">{t(e.summary)}</p>
      <p className="text-[11px] font-mono-code font-bold uppercase tracking-wider text-slate-500">
        {e.programmes.map((p) => t(PROGRAMME_NAMES[p])).join(' · ')}
      </p>
      {links.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {links.map((l) => (
            <a
              key={l.path}
              href={linkHref(l)}
              onClick={(ev) => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); go(linkHref(l)); }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#0A1930] text-white text-xs font-bold uppercase tracking-wide hover:bg-[#006AA7] transition-colors"
            >
              {t(l.label)} <ArrowRight className="w-3.5 h-3.5" />
            </a>
          ))}
        </div>
      )}
    </article>
  );
};

/** Riga 2027: the planned events, the three programmes and the ways to take part. Prominent on vfi, the core of Riga. */
export const Riga2027Section: React.FC<{ data: Riga2027Data; go: (href: string) => void }> = ({ data, go }) => {
  const { t } = useT();
  const site = useSite();
  const onRiga = networkSiteOf(site.nav.homeRoute) === 'riga';
  const linkOpen = useOpenLinks();
  const buttons = [
    { label: data.registerSchool, path: '/riga/register?tab=competition' },
    { label: data.bookWorkshop, path: '/riga/register?tab=workshop' },
    { label: data.partner, path: '/riga/register?tab=partner' },
    ...(onRiga ? [] : [{ label: data.visit, path: '/riga' }]),
  ].filter((b) => t(b.label) && linkOpen({ label: b.label, site: 'riga', path: b.path }));
  return (
    <section id="riga-2027" className="w-full bg-[#0A1930] text-white py-10 sm:py-14 px-4 sm:px-6 lg:px-10 scroll-mt-20" data-section="riga-2027">
      <div className="max-w-[1400px] mx-auto space-y-8">
        <div className="max-w-3xl space-y-3">
          <span className="text-[13px] font-mono-code font-bold tracking-[0.2em] text-[#FFCD00] uppercase block">🇱🇻 {t(data.eyebrow)}</span>
          <h2 className="font-headline font-black text-3xl sm:text-5xl uppercase tracking-tight">{t(data.title)}</h2>
          <p className="text-white/80 text-lg">{t(data.intro)}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {eventsFor({ region: 'latvia' }).map((e) => <NetworkEventCard key={e.id} e={e} go={go} />)}
        </div>
        <div className="space-y-4">
          <h3 className="font-headline font-black text-2xl uppercase tracking-tight text-[#FFCD00]">{t(data.programmesTitle)}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.programmes.map((p) => (
              <div key={p.id} className="border border-white/20 bg-white/5 p-5 space-y-2">
                <p className="font-headline font-black text-xl uppercase">{t(PROGRAMME_NAMES[p.id])}</p>
                <p className="text-[11px] font-mono-code font-bold uppercase tracking-wider text-[#FFCD00]">{t(p.status)}</p>
                <p className="text-sm text-white/80">{t(p.text)}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          {buttons.map((b, i) => (
            <a
              key={b.path}
              href={networkHref('riga', b.path)}
              onClick={(ev) => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); go(networkHref('riga', b.path)); }}
              className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-bold uppercase tracking-wide transition-colors ${
                i === 0 ? 'bg-[#FFCD00] text-[#0A1930] hover:bg-white' : 'border-2 border-white/60 text-white hover:bg-white hover:text-[#0A1930]'
              }`}
            >
              {t(b.label)} <ArrowRight className="w-4 h-4" />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};
