// The Future Innovators event list, edited in the Site CMS (iniac.se) without a new deployment: kept once, in
// vfi's "events" section, and read by both sites (vfi.iniac.se and riga.iniac.se) for the hero cards, the
// upcoming-events table, the completed-events archive and the events page. Each event carries its own photos,
// YouTube videos and published results. Until the list is saved, the built-in list below (the live facts of
// content/network.ts, plus Sweden 2027 "to be announced") is shown.
import { useMemo } from 'react';
import { useSiteContent } from '../lib/siteContent';
import { isExternalHref } from '../lib/routes';
import { mergeData, type Bi, type CmsLink } from './core';
import {
  NETWORK_EVENTS, networkHref, tri, type EventStatus, type NetworkEvent, type NetworkLink, type NetworkSite, type ProgrammeId, type Region,
} from './network';

/** A photo of an event. Shown only when approved: consent checked for everyone shown, no pupils' names. */
export interface EventPhoto {
  image: string;
  title: Bi;
  caption: Bi;
  approved: boolean;
}

/** A YouTube video of an event (https://youtu.be/… or https://www.youtube.com/watch?v=…). */
export interface EventVideo {
  title: Bi;
  youtube: string;
}

/** One event as the Site CMS stores it. */
export interface CmsEvent {
  /** A stable name for the event (the page anchor #event-<id>); new events may leave it empty. */
  id: string;
  /** completed · planned · open (bookable now) · discussion (not decided) · tba (dates to be announced). */
  status: EventStatus;
  /** sweden (vfi.iniac.se) or latvia (riga.iniac.se). */
  region: Region;
  /** YYYY-MM-DD, for the order and the year; empty while no date is set. */
  isoDate: string;
  date: Bi;
  title: Bi;
  city: Bi;
  /** The city's own page, e.g. /esk for Eskilstuna; empty for none. */
  cityPage: string;
  venue: Bi;
  robo: boolean;
  kid: boolean;
  young: boolean;
  summary: Bi;
  /** Buttons: registration for upcoming events; ideas or the city page for completed ones. */
  links: CmsLink[];
  /** Winners from the Admin Panel, shown under the event once published: "country/city", e.g. sweden/vasteras. */
  results: string;
  photos: EventPhoto[];
  videos: EventVideo[];
}

const STATUSES: EventStatus[] = ['completed', 'planned', 'open', 'discussion', 'tba'];
const PROGRAMMES: ProgrammeId[] = ['robo', 'kid', 'young'];

/** "Eskilstuna, Sweden" → "Eskilstuna" (the built-in events keep the country in `place`). */
const cityOf = (place: Bi): Bi => {
  const strip = (s: string | undefined) => (s ?? '').split(',')[0].trim();
  return { en: strip(place.en), sv: strip(place.sv), lv: strip(place.lv) };
};

const CITY_PAGES: Record<string, string> = { 'ies-eskilstuna-2026': '/esk' };

const resultsOf = (e: NetworkEvent): string => {
  const r = e.links.find((l) => l.results)?.results;
  return r ? `${r.countrySlug}/${r.citySlug}` : '';
};

const fromNetwork = (e: NetworkEvent): CmsEvent => ({
  id: e.id,
  status: e.status,
  region: e.region,
  isoDate: e.isoDate ?? '',
  date: e.date,
  title: e.title,
  city: cityOf(e.place),
  cityPage: CITY_PAGES[e.id] ?? '',
  venue: e.venue,
  robo: e.programmes.includes('robo'),
  kid: e.programmes.includes('kid'),
  young: e.programmes.includes('young'),
  summary: e.summary,
  // Results show under the event itself, so the "See the winners" link becomes the results field.
  links: e.links.filter((l) => !l.results).map((l) => ({ label: l.label, href: l.path })),
  results: resultsOf(e),
  photos: [],
  videos: [],
});

/** Sweden 2027: no city or date yet. Replace it with the real events once they are confirmed. */
const SWEDEN_2027: CmsEvent = {
  id: 'sweden-2027',
  status: 'tba',
  region: 'sweden',
  isoDate: '',
  date: tri('2027', '2027', '2027'),
  title: tri('Sweden 2027', 'Sverige 2027', 'Zviedrija 2027'),
  city: tri('Sweden', 'Sverige', 'Zviedrija'),
  cityPage: '',
  venue: tri('Cities and venues to be announced', 'Städer och platser meddelas senare', 'Pilsētas un norises vietas tiks paziņotas'),
  robo: true,
  kid: true,
  young: true,
  summary: tri(
    'New Swedish dates are added here as soon as they are confirmed. Schools can book a workshop now.',
    'Nya datum i Sverige läggs till här så snart de är bekräftade. Skolor kan boka en workshop redan nu.',
    'Jaunie datumi Zviedrijā tiks pievienoti šeit, tiklīdz tie būs apstiprināti. Skolas jau tagad var pieteikt darbnīcu.',
  ),
  links: [{ label: tri('Book a workshop', 'Boka en workshop', 'Pieteikt darbnīcu'), href: '/register?tab=workshop' }],
  results: '',
  photos: [],
  videos: [],
};

/** The built-in list: the 2026 finals in Sweden, Riga 2027, then Sweden 2027. */
export const DEFAULT_EVENTS: CmsEvent[] = [...NETWORK_EVENTS.map(fromNetwork), SWEDEN_2027];

/**
 * A saved list laid over the built-in item shape (missing fields filled, wrong types ignored). A saved event
 * with a built-in id is laid over that built-in event, so a language the CMS does not edit on vfi (Latvian
 * for Swedish events, Swedish for Riga events) keeps its built-in text; its buttons too, matched by address.
 */
export const eventsFromSaved = (saved: unknown): CmsEvent[] => {
  if (!Array.isArray(saved)) return DEFAULT_EVENTS;
  const builtIn = new Map(DEFAULT_EVENTS.map((e) => [e.id, e]));
  return mergeData<CmsEvent[]>(DEFAULT_EVENTS, saved).map((e, i) => {
    const base = builtIn.get(e.id);
    if (!base) return e;
    const merged = mergeData<CmsEvent>(base, saved[i]);
    const savedLinks: unknown[] = Array.isArray((saved[i] as { links?: unknown })?.links) ? (saved[i] as { links: unknown[] }).links : [];
    return {
      ...merged,
      links: merged.links.map((l, j) => {
        const same = base.links.find((b) => b.href === l.href);
        const label = (savedLinks[j] as { label?: unknown } | undefined)?.label;
        return same ? { ...l, label: mergeData<Bi>(same.label, label) } : l;
      }),
    };
  });
};

/** An event as the sections show it. */
export interface SiteEvent extends NetworkEvent {
  city: Bi;
  cityPage: string;
  /** The year it belongs to (from its date); empty while undated. */
  year: string;
  resultsCity: { countrySlug: string; citySlug: string } | null;
  photos: EventPhoto[];
  videos: EventVideo[];
}

const siteOfHref = (href: string): NetworkSite => (/^\/riga(\/|\?|#|$)/.test(href) ? 'riga' : 'vfi');

export const toSiteEvent = (e: CmsEvent, index: number): SiteEvent => {
  const region: Region = e.region === 'latvia' ? 'latvia' : 'sweden';
  const status: EventStatus = STATUSES.includes(e.status) ? e.status : 'tba';
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(e.isoDate ?? '') ? e.isoDate : '';
  const [country, city] = (e.results ?? '').split('/').map((s) => s.trim());
  const country_ = region === 'latvia' ? tri('Latvia', 'Lettland', 'Latvija') : tri('Sweden', 'Sverige', 'Zviedrija');
  const cityName = e.city ?? tri('', '', '');
  return {
    id: e.id || `event-${index + 1}`,
    region,
    site: region === 'latvia' ? 'riga' : 'vfi',
    isoDate: iso || undefined,
    date: e.date,
    title: e.title,
    venue: e.venue,
    place: cityName.en && cityName.en !== country_.en
      ? { en: `${cityName.en}, ${country_.en}`, sv: `${cityName.sv || cityName.en}, ${country_.sv}`, lv: `${cityName.lv || cityName.en}, ${country_.lv}` }
      : country_,
    city: cityName,
    cityPage: e.cityPage ?? '',
    programmes: PROGRAMMES.filter((p) => e[p] === true),
    status,
    summary: e.summary,
    links: (e.links ?? []).filter((l) => l && l.href).map((l): NetworkLink => ({ label: l.label, site: siteOfHref(l.href), path: l.href })),
    year: iso ? iso.slice(0, 4) : '',
    resultsCity: country && city ? { countrySlug: country, citySlug: city } : null,
    photos: (e.photos ?? []).filter((p) => p && p.approved === true && p.image),
    videos: (e.videos ?? []).filter((v) => v && youtubeId(v.youtube)),
  };
};

/** Undated events last; otherwise by date. */
const byDate = (a: SiteEvent, b: SiteEvent) => (a.isoDate ?? '9999').localeCompare(b.isoDate ?? '9999');

export const siteEvents = (list: CmsEvent[]): SiteEvent[] => list.map(toSiteEvent).sort(byDate);

/** The events section of vfi's saved content (the one list), or the built-in list. */
export function eventListOf(vfiSections: readonly { type?: string; data?: unknown }[]): CmsEvent[] {
  const saved = (vfiSections.find((s) => s.type === 'events')?.data as { items?: unknown } | undefined)?.items;
  return eventsFromSaved(saved);
}

/** Every event, from vfi's Site CMS on both sites. */
export function useSiteEvents(): SiteEvent[] {
  const vfi = useSiteContent('vfi');
  return useMemo(() => siteEvents(eventListOf(vfi.sections)), [vfi]);
}

export const isUpcoming = (e: SiteEvent) => e.status !== 'completed';

/** The address a link opens: a page on its own site (riga.iniac.se for /riga…), or the link itself. */
export const linkHref = (l: NetworkLink): string => (isExternalHref(l.path) ? l.path : networkHref(l.site, l.path));

/** The video's YouTube id, or '' when the link is not a YouTube video. */
export function youtubeId(url: string | undefined): string {
  const s = (url ?? '').trim();
  const m =
    /^https?:\/\/(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)([\w-]{11})/i.exec(s) ??
    /^https?:\/\/youtu\.be\/([\w-]{11})/i.exec(s) ??
    /^https?:\/\/(?:www\.)?youtube-nocookie\.com\/embed\/([\w-]{11})/i.exec(s);
  return m ? m[1] : '';
}

export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const youtubeWatch = (id: string) => `https://www.youtube.com/watch?v=${id}`;
