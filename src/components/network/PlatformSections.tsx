// The Future Innovators platform's home sections (vfi.iniac.se and riga.iniac.se): the hero's two cards, the
// region choice, the upcoming events and the completed-events archive with each event's photos, videos and
// results. The events come from one list in vfi's Site CMS (content/events.ts); the texts from each site's own.
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, CalendarDays, ImageIcon, MapPin, Medal, PlayCircle, Trophy } from 'lucide-react';
import { useT } from '../../content/useT';
import { useSite } from '../../context/SiteContext';
import { useSiteContent } from '../../lib/siteContent';
import { isExternalHref } from '../../lib/routes';
import { fill, type Bi, type CmsLink } from '../../content/core';
import { hasLabel } from '../../content/sections/frame';
import { fetchHackathonResults, type HackathonResults } from '../../lib/hackathonResults';
import { networkHref, networkSiteOf, PROGRAMME_NAMES, REGIONS, SWEDEN_LABEL, tri, type ProgrammeId, type Region } from '../../content/network';
import { isUpcoming, linkHref, useSiteEvents, youtubeId, youtubeThumb, youtubeWatch, type SiteEvent } from '../../content/events';
import type { EventsData, HeroCard, HeroCards, RegionsData } from '../../content/sections/platform';
import { sharedHighlights, type SeasonData } from '../../content/sections/network';
import { StatusPill, useOpenLinks } from './NetworkSections';

/** The address of a CMS link: a page of its own site (riga.iniac.se for /riga…, vfi.iniac.se otherwise). */
const cmsHref = (href: string): string =>
  isExternalHref(href) ? href : networkHref(/^\/riga(\/|\?|#|$)/.test(href) ? 'riga' : 'vfi', href);

/** A link that follows the site's navigation on a plain click and keeps the browser's own behaviour otherwise. */
const Go: React.FC<{ href: string; go: (href: string) => void; className?: string; children: React.ReactNode }> = ({ href, go, className, children }) => (
  <a
    href={href}
    onClick={(ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
      ev.preventDefault();
      go(href);
    }}
    className={className}
  >
    {children}
  </a>
);

const programmeLine = (e: SiteEvent, t: (b: Bi) => string) => e.programmes.map((p) => t(PROGRAMME_NAMES[p])).join(' · ');

/** Which site the visitor is on (vfi or Riga). */
function useHere() {
  return networkSiteOf(useSite().nav.homeRoute) ?? 'vfi';
}

/** The events a site lists as upcoming: vfi every region, Riga its own. */
function useUpcoming(): SiteEvent[] {
  const here = useHere();
  const events = useSiteEvents();
  return events.filter((e) => isUpcoming(e) && (here === 'vfi' || e.site === here));
}

/** The completed events a site shows: vfi all of them, other sites the Swedish ones (their "journey in Sweden"). */
function useCompleted(): SiteEvent[] {
  const here = useHere();
  const events = useSiteEvents();
  return events.filter((e) => e.status === 'completed' && (here === 'vfi' || e.region === 'sweden'));
}

/* ───────────────────────────── Hero: two equal cards ───────────────────────────── */

const HeroCardBox: React.FC<{ card: HeroCard; rows: SiteEvent[]; go: (href: string) => void; showStatus: boolean; sweden: boolean }> = ({
  card, rows, go, showStatus, sweden,
}) => {
  const { t } = useT();
  const links = [card.cta, card.altCta].filter((l): l is CmsLink => hasLabel(l) && !!l.href);
  return (
    <div className="relative flex flex-col p-5 sm:p-6 bg-black/55 backdrop-blur-md border border-white/15" data-hero-card>
      <span className="absolute top-0 left-0 h-[2px] w-10 bg-[#FFCD00]" aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono-code font-bold text-[13px] sm:text-sm tracking-[0.2em] uppercase text-[#FFCD00]">{t(card.kicker)}</span>
        {t(card.chip) && (
          <span className={`shrink-0 px-2 py-0.5 text-[11px] font-mono-code font-bold uppercase tracking-wider ${showStatus ? 'bg-[#FFCD00] text-[#0A1930]' : 'bg-slate-200 text-[#0A1930]'}`}>
            {t(card.chip)}
          </span>
        )}
      </div>
      <h2 className="mt-3 font-headline font-black text-2xl sm:text-[1.7rem] text-white leading-tight">{t(card.title)}</h2>
      {sweden && (
        <span className="mt-2 w-fit inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-mono-code font-bold uppercase tracking-wider border border-sky-300/40 bg-sky-300/10 text-sky-100">
          🇸🇪 {t(SWEDEN_LABEL)}
        </span>
      )}
      {t(card.text) && <p className="mt-2 text-sm sm:text-[15px] text-white/75">{t(card.text)}</p>}
      <ul className="mt-4 border-t border-white/15 flex-1">
        {rows.map((e) => (
          <li key={e.id} className="grid grid-cols-[6.5rem_1fr] sm:grid-cols-[7.5rem_1fr_auto] gap-x-3 gap-y-1.5 items-baseline py-3 border-b border-white/15">
            <span className="font-mono-code font-bold text-[12px] sm:text-[13px] tracking-wider uppercase text-[#FFCD00]">{t(e.date)}</span>
            <span className="min-w-0">
              <span className="block font-headline font-bold text-[15px] sm:text-base text-white leading-snug">{t(e.title)}</span>
              <span className="block text-[12px] sm:text-[13px] uppercase tracking-wide text-white/65">{t(e.venue)}</span>
            </span>
            {showStatus && <span className="col-start-2 sm:col-start-auto justify-self-start"><StatusPill status={e.status} /></span>}
          </li>
        ))}
      </ul>
      {links.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          {links.map((l, i) => (
            <Go
              key={l.href}
              href={cmsHref(l.href)}
              go={go}
              className={`group inline-flex items-center gap-1.5 text-sm sm:text-[15px] font-bold ${i === 0 ? 'text-sky-300' : 'text-emerald-300'} hover:underline`}
            >
              {t(l.label)} <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Go>
          ))}
        </div>
      )}
    </div>
  );
};

/** The hero's cards: the last completed season and what comes next, both from the event list. */
export const NetworkHeroCards: React.FC<{ cards: HeroCards; go: (href: string) => void }> = ({ cards, go }) => {
  const here = useHere();
  const completed = useCompleted();
  const upcoming = useUpcoming();
  const lastYear = completed.reduce((y, e) => (e.year > y ? e.year : y), '');
  const past = completed.filter((e) => e.year === lastYear).slice(0, 4);
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-hero-cards>
      <HeroCardBox card={cards.past} rows={past} go={go} showStatus={false} sweden={here !== 'vfi' && past.every((e) => e.region === 'sweden')} />
      <HeroCardBox card={cards.next} rows={upcoming.slice(0, 4)} go={go} showStatus sweden={false} />
    </div>
  );
};

/* ───────────────────────────── Choose your region ───────────────────────────── */

export const RegionsSection: React.FC<{ data: RegionsData; go: (href: string) => void }> = ({ data, go }) => {
  const { t } = useT();
  const here = useHere();
  return (
    <section id="regions" className="w-full bg-white text-[#0A1930] py-10 sm:py-14 px-4 sm:px-6 lg:px-10 scroll-mt-20" data-section="regions">
      <div className="max-w-[1400px] mx-auto space-y-6">
        <SectionHead eyebrow={data.eyebrow} title={data.title} intro={data.intro} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.cards.map((c, i) => {
            const region: Region = c.region === 'latvia' ? 'latvia' : 'sweden';
            const mine = REGIONS[region].site === here;
            return (
              <article key={i} className="relative border-2 border-slate-200 bg-white p-5 sm:p-7 grid grid-cols-[3rem_1fr] sm:grid-cols-[4rem_1fr] gap-4" data-region-card={region}>
                <span className="absolute -top-0.5 -left-0.5 h-[3px] w-10 bg-[#FFCD00]" aria-hidden="true" />
                <span className="text-4xl sm:text-5xl leading-none" aria-hidden="true">{REGIONS[region].flag}</span>
                <div className="min-w-0 space-y-3">
                  <h3 className="font-headline font-black text-2xl uppercase tracking-tight flex flex-wrap items-center gap-2">
                    {t(c.title)}
                    {mine && <span className="px-2 py-0.5 bg-[#006AA7] text-white text-[11px] font-mono-code font-bold uppercase tracking-wider">{t(data.here)}</span>}
                  </h3>
                  <p className="text-slate-700">{t(c.text)}</p>
                  {c.places.some((p) => t(p.name)) && (
                    <div className="flex flex-wrap gap-2">
                      {c.places.filter((p) => t(p.name)).map((p, j) =>
                        p.href ? (
                          <Go key={j} href={cmsHref(p.href)} go={go} className="px-2.5 py-1 border border-slate-300 bg-[#F2F8FD] text-sm font-semibold hover:border-[#006AA7] hover:text-[#006AA7]">
                            {t(p.name)}
                          </Go>
                        ) : (
                          <span key={j} className="px-2.5 py-1 border border-slate-200 bg-[#F2F8FD] text-sm font-semibold">{t(p.name)}</span>
                        ),
                      )}
                    </div>
                  )}
                  {hasLabel(c.button) && c.button.href && (
                    <Go
                      href={cmsHref(c.button.href)}
                      go={go}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold uppercase tracking-wide transition-colors ${
                        mine ? 'bg-[#0A1930] text-white hover:bg-[#006AA7]' : 'bg-[#FFCD00] text-[#0A1930] hover:bg-[#E6B800]'
                      }`}
                    >
                      {t(c.button.label)} {mine ? <ArrowRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </Go>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const SectionHead: React.FC<{ eyebrow: Bi; title: Bi; intro?: Bi; dark?: boolean }> = ({ eyebrow, title, intro, dark }) => {
  const { t } = useT();
  return (
    <div className="max-w-3xl space-y-3">
      {t(eyebrow) && <span className={`text-[13px] font-mono-code font-bold tracking-[0.2em] uppercase block ${dark ? 'text-[#FFCD00]' : 'text-[#006AA7]'}`}>{t(eyebrow)}</span>}
      <h2 className="font-headline font-black text-3xl sm:text-4xl uppercase tracking-tight">{t(title)}</h2>
      {intro && t(intro) && <p className={dark ? 'text-white/80' : 'text-slate-700'}>{t(intro)}</p>}
    </div>
  );
};

/* ───────────────────────────── Upcoming events ───────────────────────────── */

type Filter = 'all' | Region | ProgrammeId;

const Chip: React.FC<{ on: boolean; onClick: () => void; children: React.ReactNode; name: string }> = ({ on, onClick, children, name }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    data-filter={name}
    className={`min-h-[44px] px-3.5 py-2 text-sm font-bold uppercase tracking-wide border-2 transition-colors ${
      on ? 'bg-[#0A1930] border-[#0A1930] text-white' : 'bg-white border-slate-300 text-[#0A1930] hover:border-[#006AA7]'
    }`}
  >
    {children}
  </button>
);

const EventButtons: React.FC<{ e: SiteEvent; go: (href: string) => void; tone?: 'dark' | 'light' }> = ({ e, go, tone = 'dark' }) => {
  const { t } = useT();
  const linkOpen = useOpenLinks();
  const links = e.links.filter((l) => t(l.label) && linkOpen(l));
  if (!links.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {links.map((l, i) => {
        const href = linkHref(l);
        const away = /^https?:/i.test(href);
        return (
          <Go
            key={l.path}
            href={href}
            go={go}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wide transition-colors whitespace-nowrap ${
              tone === 'dark' && i === 0 ? 'bg-[#0A1930] text-white hover:bg-[#006AA7]' : 'border-2 border-[#0A1930] text-[#0A1930] bg-white hover:bg-[#0A1930] hover:text-white'
            }`}
          >
            {t(l.label)} {away ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
          </Go>
        );
      })}
    </div>
  );
};

/** The table's columns, the same on every row (each row is its own grid): date, event, where, status, buttons. */
const EVENT_COLS = 'lg:grid-cols-[9rem_minmax(0,1.4fr)_minmax(0,1.2fr)_9.5rem_15rem]';

export const UpcomingEventsSection: React.FC<{ data: EventsData; go: (href: string) => void }> = ({ data, go }) => {
  const { t } = useT();
  const here = useHere();
  const upcoming = useUpcoming();
  const [filter, setFilter] = useState<Filter>('all');
  const regions = [...new Set(upcoming.map((e) => e.region))];
  const programmes = (['robo', 'kid', 'young'] as ProgrammeId[]).filter((p) => upcoming.some((e) => e.programmes.includes(p)));
  const shown = upcoming.filter((e) => filter === 'all' || e.region === filter || e.programmes.includes(filter as ProgrammeId));
  const filters: Filter[] = ['all', ...(here === 'vfi' && regions.length > 1 ? regions : []), ...(programmes.length > 1 ? programmes : [])];

  return (
    <section id="events" className="w-full bg-[#F2F8FD] text-[#0A1930] py-10 sm:py-14 px-4 sm:px-6 lg:px-10 scroll-mt-20" data-section="events">
      <div className="max-w-[1400px] mx-auto space-y-6">
        <SectionHead eyebrow={data.eyebrow} title={data.title} intro={data.intro} />
        {filters.length > 2 && (
          <div className="flex flex-wrap gap-2" role="group">
            {filters.map((f) => (
              <Chip key={f} name={f} on={filter === f} onClick={() => setFilter(f)}>
                {f === 'all' ? t(data.all) : f === 'sweden' || f === 'latvia' ? `${REGIONS[f].flag} ${t(tri(f === 'sweden' ? 'Sweden' : 'Latvia', f === 'sweden' ? 'Sverige' : 'Lettland', f === 'sweden' ? 'Zviedrija' : 'Latvija'))}` : t(PROGRAMME_NAMES[f])}
              </Chip>
            ))}
          </div>
        )}
        {shown.length ? (
          <div className="bg-white border-2 border-slate-200" data-events-table>
            <div className={`hidden lg:grid ${EVENT_COLS} gap-4 px-5 py-3 border-b-2 border-slate-200 text-xs font-mono-code font-bold uppercase tracking-widest text-slate-500`}>
              <span>{t(data.dateLabel)}</span><span>{t(data.eventLabel)}</span><span>{t(data.placeLabel)}</span><span>{t(data.statusLabel)}</span><span />
            </div>
            <ul>
              {shown.map((e) => (
                <li
                  key={e.id}
                  id={`event-${e.id}`}
                  data-event={e.id}
                  data-status={e.status}
                  className={`grid grid-cols-1 ${EVENT_COLS} gap-2 lg:gap-4 px-5 py-4 border-b border-slate-200 last:border-b-0 items-start scroll-mt-24`}
                >
                  <span className="font-mono-code font-bold text-sm uppercase tracking-wider">{t(e.date)}</span>
                  <span className="min-w-0">
                    <span className="block font-headline font-black text-lg leading-snug">{t(e.title)}</span>
                    <span className="block text-sm font-semibold text-slate-500">{programmeLine(e, t)}</span>
                  </span>
                  <span className="min-w-0 text-[15px] text-slate-700">
                    <span className="flex items-start gap-1.5">
                      <span aria-hidden="true">{REGIONS[e.region].flag}</span>
                      {e.cityPage ? (
                        <Go href={cmsHref(e.cityPage)} go={go} className="font-semibold text-[#006AA7] hover:underline">{t(e.place)}</Go>
                      ) : (
                        <span>{t(e.place)}</span>
                      )}
                    </span>
                    <span className="block">{t(e.venue)}</span>
                  </span>
                  <span><StatusPill status={e.status} /></span>
                  <span className="lg:flex lg:justify-end"><EventButtons e={e} go={go} /></span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="border-2 border-dashed border-slate-300 bg-white p-6 text-slate-600">{t(data.empty)}</p>
        )}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {t(data.note) ? <p className="text-sm text-slate-600 max-w-3xl">{t(data.note)}</p> : <span />}
          {hasLabel(data.allEvents) && data.allEvents.href && (
            <Go href={cmsHref(data.allEvents.href)} go={go} className="inline-flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-[#006AA7] hover:underline">
              {t(data.allEvents.label)} <ArrowRight className="w-4 h-4" />
            </Go>
          )}
        </div>
      </div>
    </section>
  );
};

/* ───────────────────────────── Completed events (archive) ───────────────────────────── */

const resultsCache = new Map<string, Promise<HackathonResults | null>>();
/** A city's published winners, asked once per page load; null until published (or when the request fails). */
function useResults(city: SiteEvent['resultsCity']): HackathonResults | null {
  const key = city ? `${city.countrySlug}/${city.citySlug}` : '';
  const [results, setResults] = useState<HackathonResults | null>(null);
  useEffect(() => {
    if (!city) return;
    let alive = true;
    if (!resultsCache.has(key)) resultsCache.set(key, fetchHackathonResults(city.countrySlug, city.citySlug).catch(() => null));
    resultsCache.get(key)!.then((r) => alive && setResults(r));
    return () => {
      alive = false;
    };
  }, [key]);
  return results;
}

const MediaLabel: React.FC<{ icon: React.ElementType; children: React.ReactNode }> = ({ icon: Icon, children }) => (
  <p className="flex items-center gap-1.5 text-xs font-mono-code font-bold uppercase tracking-widest text-slate-500">
    <Icon className="w-4 h-4 text-[#006AA7]" /> {children}
  </p>
);

const EventResults: React.FC<{ e: SiteEvent; data: SeasonData }> = ({ e, data }) => {
  const { t } = useT();
  const results = useResults(e.resultsCity);
  if (!results) return null;
  const places: Record<number, string> = { 1: t(data.first), 2: t(data.second), 3: t(data.third) };
  const tracks = [...new Set(results.results.map((r) => r.track))];
  return (
    <div className="space-y-2" data-event-results data-no-translate="true">
      <MediaLabel icon={Trophy}>{t(data.resultsLabel)}</MediaLabel>
      <div className="grid gap-3 sm:grid-cols-2">
        {tracks.map((track) => (
          <div key={track} className="bg-[#0A1930] text-white p-3.5 space-y-2">
            <p className="font-headline font-black uppercase text-sm">{track}</p>
            <ol className="space-y-1.5">
              {results.results.filter((r) => r.track === track).sort((a, b) => a.rank - b.rank).map((r) => (
                <li key={`${r.rank}-${r.squad}`} className="flex items-center gap-2 text-sm">
                  <Medal className={`w-4 h-4 shrink-0 ${r.rank === 1 ? 'text-[#FFCD00]' : r.rank === 2 ? 'text-slate-300' : 'text-orange-400'}`} />
                  <span className="w-12 shrink-0 font-mono-code font-bold text-white/70">{places[r.rank] || r.rank}</span>
                  <span className="min-w-0 truncate font-semibold">{r.squad}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </div>
  );
};

const EventPhotos: React.FC<{ e: SiteEvent; label: string }> = ({ e, label }) => {
  const { t } = useT();
  if (!e.photos.length) return null;
  return (
    <div className="space-y-2" data-event-photos>
      <MediaLabel icon={ImageIcon}>{label}</MediaLabel>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {e.photos.map((p, i) => (
          <a key={i} href={p.image} target="_blank" rel="noreferrer" className="group block bg-slate-100 overflow-hidden" title={t(p.caption) || t(p.title)}>
            <img src={p.image} alt={t(p.caption) || t(p.title) || t(e.title)} loading="lazy" decoding="async" className="w-full aspect-[4/3] object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
          </a>
        ))}
      </div>
    </div>
  );
};

const EventVideos: React.FC<{ e: SiteEvent; label: string }> = ({ e, label }) => {
  const { t } = useT();
  if (!e.videos.length) return null;
  return (
    <div className="space-y-2" data-event-videos>
      <MediaLabel icon={PlayCircle}>{label}</MediaLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {e.videos.map((v, i) => {
          const id = youtubeId(v.youtube);
          return (
            <a key={i} href={youtubeWatch(id)} target="_blank" rel="noreferrer" className="group block border border-slate-200 bg-white">
              <span className="relative block bg-[#0A1930]">
                <img src={youtubeThumb(id)} alt="" loading="lazy" decoding="async" className="w-full aspect-video object-cover opacity-90 group-hover:opacity-100" />
                <PlayCircle className="absolute inset-0 m-auto w-12 h-12 text-white drop-shadow" aria-hidden="true" />
              </span>
              {t(v.title) && <span className="block px-3 py-2 text-sm font-semibold text-[#0A1930]">{t(v.title)}</span>}
            </a>
          );
        })}
      </div>
    </div>
  );
};

const ArchiveEvent: React.FC<{ e: SiteEvent; data: SeasonData; go: (href: string) => void }> = ({ e, data, go }) => {
  const { t } = useT();
  return (
    <article id={`event-${e.id}`} data-event={e.id} data-status={e.status} className="bg-white border-2 border-slate-200 p-5 flex flex-col gap-3 scroll-mt-24">
      <p className="text-[13px] font-mono-code font-bold uppercase tracking-wider text-[#006AA7]">{t(e.venue)}</p>
      <h4 className="font-headline font-black text-xl uppercase tracking-tight leading-tight">{t(e.title)}</h4>
      <div className="space-y-1 text-sm text-slate-700">
        <p className="flex items-start gap-2"><CalendarDays className="w-4 h-4 mt-0.5 shrink-0 text-[#006AA7]" />{t(e.date)}</p>
        <p className="text-sm font-semibold text-slate-500">{programmeLine(e, t)}</p>
      </div>
      {t(e.summary) && <p className="text-sm text-slate-600">{t(e.summary)}</p>}
      <EventButtons e={e} go={go} />
      <EventPhotos e={e} label={t(data.photosLabel)} />
      <EventVideos e={e} label={t(data.videosLabel)} />
      <EventResults e={e} data={data} />
    </article>
  );
};

/** The season's legacy highlights (vfi's season gallery), shown only while no event has photos of its own. */
const LegacyHighlights: React.FC<{ data: SeasonData; siteKey: string }> = ({ data, siteKey }) => {
  const { t } = useT();
  const vfi = useSiteContent('vfi');
  const list = sharedHighlights(siteKey, data.gallery ?? [], vfi.sections);
  if (!list.length) return null;
  return (
    <div className="space-y-4">
      <h3 className="font-headline font-black text-2xl uppercase tracking-tight flex items-center gap-2">
        <ImageIcon className="w-6 h-6 text-[#006AA7]" /> {t(data.galleryTitle)}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((h, i) => {
          const id = youtubeId(h.video);
          const img = h.image || (id ? youtubeThumb(id) : '');
          return (
            <figure key={i} className="bg-white border-2 border-slate-200 overflow-hidden flex flex-col">
              {img ? <img src={img} alt={t(h.title)} loading="lazy" decoding="async" className="w-full aspect-video object-cover" /> : <div className="w-full aspect-video bg-[#0A1930] grid place-items-center"><PlayCircle className="w-12 h-12 text-[#FFCD00]" /></div>}
              <figcaption className="p-4 space-y-1 flex-1">
                <p className="font-headline font-black uppercase text-[#0A1930]">{t(h.title)}</p>
                {t(h.caption) && <p className="text-sm text-slate-600">{t(h.caption)}</p>}
                {h.video && (
                  <a href={h.video} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#006AA7] hover:underline">
                    <PlayCircle className="w-4 h-4" /> {t(data.watchVideo)}
                  </a>
                )}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
};

/** Completed events by year › country › city › venue, each with its photos, videos and results. */
export const EventArchiveSection: React.FC<{ data: SeasonData; siteKey: string; go: (href: string) => void }> = ({ data, siteKey, go }) => {
  const { t } = useT();
  const here = useHere();
  const completed = useCompleted();
  const years = useMemo(() => [...new Set(completed.map((e) => e.year || '—'))].sort().reverse(), [completed]);
  const [chosen, setChosen] = useState<string>('');
  const year = years.includes(chosen) ? chosen : years[0] ?? '';
  const inYear = completed.filter((e) => (e.year || '—') === year);
  const countries = [...new Set(inYear.map((e) => e.region))];
  const impact = (data.impact ?? []).filter((m) => m && m.year === year && t(m.value));
  const hasOwnPhotos = completed.some((e) => e.photos.length > 0 || e.videos.length > 0);

  return (
    <section id="season-2026" className="w-full bg-white text-[#0A1930] py-10 sm:py-14 px-4 sm:px-6 lg:px-10 scroll-mt-20" data-section="season-2026">
      <div id="journey-archive" className="max-w-[1400px] mx-auto space-y-8">
        <SectionHead eyebrow={data.eyebrow} title={data.title} intro={data.intro} />
        {years.length > 1 && (
          <div className="flex flex-wrap gap-2" role="tablist">
            {years.map((y) => <Chip key={y} name={`year-${y}`} on={y === year} onClick={() => setChosen(y)}>{y}</Chip>)}
          </div>
        )}
        {countries.map((country) => {
          const ofCountry = inYear.filter((e) => e.region === country);
          const cities = [...new Map(ofCountry.map((e) => [t(e.city) || t(e.place), e])).keys()];
          return (
            <div key={country} className="space-y-4" data-archive-country={country}>
              <h3 className="font-headline font-black text-2xl uppercase tracking-tight flex flex-wrap items-center gap-3">
                <span aria-hidden="true">{REGIONS[country].flag}</span>
                {t(tri(country === 'sweden' ? 'Sweden' : 'Latvia', country === 'sweden' ? 'Sverige' : 'Lettland', country === 'sweden' ? 'Zviedrija' : 'Latvija'))}
                <span className="text-sm font-mono-code font-bold text-slate-500">{year}</span>
                {here !== 'vfi' && country === 'sweden' && (
                  <span className="px-2 py-1 text-[11px] font-mono-code font-bold uppercase tracking-wider bg-[#E8F1F8] text-[#013A63] border border-[#B9D3E8]">🇸🇪 {t(SWEDEN_LABEL)}</span>
                )}
              </h3>
              {cities.map((city) => {
                const ofCity = ofCountry.filter((e) => (t(e.city) || t(e.place)) === city);
                const page = ofCity.find((e) => e.cityPage)?.cityPage;
                return (
                  <div key={city} className="grid grid-cols-1 lg:grid-cols-[12rem_1fr] gap-4 border-t-2 border-slate-200 pt-5" data-archive-city={city}>
                    <div className="space-y-1">
                      <h4 className="font-headline font-black text-xl uppercase tracking-tight flex items-center gap-1.5"><MapPin className="w-5 h-5 text-[#006AA7]" />{city}</h4>
                      {page && (
                        <Go href={cmsHref(page)} go={go} className="inline-flex items-center gap-1 text-sm font-bold text-[#006AA7] hover:underline">
                          {fill(t(data.cityPageLabel), { city }).join('')} <ArrowRight className="w-3.5 h-3.5" />
                        </Go>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {ofCity.map((e) => <ArchiveEvent key={e.id} e={e} data={data} go={go} />)}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
        {impact.length > 0 && (
          <div className="bg-[#0A1930] text-white p-5 sm:p-7 space-y-4" data-impact>
            <h3 className="font-headline font-black text-2xl uppercase tracking-tight">{fill(t(data.impactTitle), { year }).join('')}</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {impact.map((m, i) => (
                <div key={i} className="border border-white/15 bg-white/5 p-4">
                  <p className="font-headline font-black text-3xl text-[#FFCD00]">{t(m.value)}</p>
                  <p className="text-sm text-white/75">{t(m.label)}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        {!hasOwnPhotos && <LegacyHighlights data={data} siteKey={siteKey} />}
      </div>
    </section>
  );
};
