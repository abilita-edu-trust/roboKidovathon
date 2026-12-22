// The network's home sections and event card, shared by vfi.iniac.se and riga.iniac.se (see content/network.ts).
import React from 'react';
import { ArrowRight, CalendarDays, ImageIcon, MapPin, PlayCircle } from 'lucide-react';
import { useT } from '../../content/useT';
import { useSite } from '../../context/SiteContext';
import { useSiteContent } from '../../lib/siteContent';
import { isFormClosed, useCityStatus } from '../../lib/cityStatus';
import { rigaSite } from '../../data/cities/riga';
import {
  eventsFor, networkHref, networkSiteOf, PROGRAMME_NAMES, STATUS_LABELS, SWEDEN_LABEL,
  type EventStatus, type NetworkEvent, type NetworkLink,
} from '../../content/network';
import type { Riga2027Data, SeasonData, SeasonHighlight } from '../../content/sections/network';

const STATUS_STYLE: Record<EventStatus, string> = {
  completed: 'bg-slate-200 text-[#0A1930]',
  planned: 'bg-[#FFCD00] text-[#0A1930]',
  discussion: 'border border-dashed border-[#006AA7] text-[#006AA7] bg-white',
  open: 'bg-[#006AA7] text-white',
};

export const StatusPill: React.FC<{ status: EventStatus }> = ({ status }) => {
  const { t } = useT();
  return (
    <span className={`inline-flex items-center px-2.5 py-1 text-[11px] font-mono-code font-bold uppercase tracking-wider ${STATUS_STYLE[status]}`}>
      {t(STATUS_LABELS[status])}
    </span>
  );
};

/** The form a link opens (?tab=…), to hide links to forms the city has closed. */
const tabOf = (path: string): string | null => /[?&]tab=([a-z-]+)/.exec(path)?.[1] ?? null;

/** Registration and contact links of Riga's events follow Riga's own form settings. */
export function useOpenLinks(): (l: NetworkLink) => boolean {
  const riga = useCityStatus(rigaSite.location ?? null);
  return (l) => l.site !== 'riga' || !isFormClosed(riga, tabOf(l.path));
}

export const NetworkEventCard: React.FC<{ e: NetworkEvent; go: (href: string) => void; markSweden?: boolean }> = ({ e, go, markSweden }) => {
  const { t } = useT();
  const linkOpen = useOpenLinks();
  const links = e.links.filter(linkOpen);
  return (
    <article className="bg-white border-2 border-slate-200 p-5 flex flex-col gap-3" data-event={e.id} data-status={e.status}>
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill status={e.status} />
        {markSweden && e.region === 'sweden' && (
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
              href={networkHref(l.site, l.path)}
              onClick={(ev) => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); go(networkHref(l.site, l.path)); }}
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

/** The season's photos and videos: vfi's own list, or vfi's published list on the other network sites. */
function useHighlights(ownSite: string, own: SeasonHighlight[]): SeasonHighlight[] {
  const vfi = useSiteContent('vfi');
  const list = ownSite === 'vfi'
    ? own
    : ((vfi.sections.find((s) => s.type === 'season-2026') as { data?: { highlights?: SeasonHighlight[] } } | undefined)?.data?.highlights ?? []);
  return list.filter((h) => h && (h.image || h.video));
}

const Highlight: React.FC<{ h: SeasonHighlight; watch: string }> = ({ h, watch }) => {
  const { t } = useT();
  return (
    <figure className="bg-white border-2 border-slate-200 overflow-hidden flex flex-col">
      {h.image ? (
        <img src={h.image} alt={t(h.title)} loading="lazy" decoding="async" className="w-full aspect-video object-cover" />
      ) : (
        <div className="w-full aspect-video bg-[#0A1930] grid place-items-center"><PlayCircle className="w-12 h-12 text-[#FFCD00]" /></div>
      )}
      <figcaption className="p-4 space-y-1 flex-1">
        <p className="font-headline font-black uppercase text-[#0A1930]">{t(h.title)}</p>
        {t(h.caption) && <p className="text-sm text-slate-600">{t(h.caption)}</p>}
        {h.video && (
          <a href={h.video} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#006AA7] hover:underline">
            <PlayCircle className="w-4 h-4" /> {watch}
          </a>
        )}
      </figcaption>
    </figure>
  );
};

/** The 2026 season in Sweden: the three completed finals, their results and the approved highlights. */
export const SeasonSection: React.FC<{ data: SeasonData; siteKey: string; go: (href: string) => void }> = ({ data, siteKey, go }) => {
  const { t } = useT();
  const onRiga = siteKey === 'riga';
  const highlights = useHighlights(siteKey, data.highlights ?? []);
  return (
    <section id="season-2026" className="w-full bg-[#F2F8FD] text-[#0A1930] py-10 sm:py-14 px-4 sm:px-6 lg:px-10 scroll-mt-20" data-section="season-2026">
      <div className="max-w-[1400px] mx-auto space-y-8">
        <div className="max-w-3xl space-y-3">
          <span className="text-[13px] font-mono-code font-bold tracking-[0.2em] text-[#006AA7] uppercase block">{t(data.eyebrow)}</span>
          <h2 className="font-headline font-black text-3xl sm:text-4xl uppercase tracking-tight">{t(data.title)}</h2>
          <p className="text-slate-700">{t(data.intro)}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {eventsFor({ region: 'sweden', when: 'completed' }).map((e) => (
            <NetworkEventCard key={e.id} e={e} go={go} markSweden={onRiga} />
          ))}
        </div>
        <div className="space-y-4">
          <h3 className="font-headline font-black text-2xl uppercase tracking-tight flex items-center gap-2">
            <ImageIcon className="w-6 h-6 text-[#006AA7]" /> {t(data.highlightsTitle)}
          </h3>
          {highlights.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {highlights.map((h, i) => <Highlight key={i} h={h} watch={t(data.watchVideo)} />)}
            </div>
          ) : (
            <p className="border-2 border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">{t(data.highlightsEmpty)}</p>
          )}
        </div>
      </div>
    </section>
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
