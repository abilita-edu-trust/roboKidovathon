// The Future Innovators network as both vfi.iniac.se (Sweden) and riga.iniac.se (Latvia) show it: one list of
// events, read by the home sections, the events pages and the region switch of both sites. Each event keeps its
// own region, venue, date, status and links; nothing here is shared between regions except the programme names.
//
// Facts only. The 2026 events took place in Sweden (Eskilstuna and Västerås) with Swedish venues; the Riga 2027
// events are planned or under discussion and say so. No results, partners or media are listed here: results
// link to the pages that publish them, and photos and videos come from the vfi Site CMS (season-2026 section).
import type { Bi } from './core';

/** A text in English, Swedish and Latvian. */
export const tri = (en: string, sv: string, lv: string): Bi => ({ en, sv, lv });

export type NetworkSite = 'vfi' | 'riga';
export type Region = 'sweden' | 'latvia';
/** completed: took place · planned: announced by the organisers · discussion: not decided · open: running now ·
 *  tba: dates and venues to be announced. */
export type EventStatus = 'completed' | 'planned' | 'discussion' | 'open' | 'tba';
export type ProgrammeId = 'robo' | 'kid' | 'young';

export interface NetworkLink {
  label: Bi;
  site: NetworkSite;
  /** The path on that site, e.g. /ideas or /riga/register?tab=workshop. */
  path: string;
  /** Shown only once this city's hackathon results are published (approved) in the Admin Panel. */
  results?: { countrySlug: string; citySlug: string };
}

export const resultsKey = (w: { countrySlug: string; citySlug: string }) => `${w.countrySlug}/${w.citySlug}`;

/**
 * Whether a link is shown: links to Riga's forms follow Riga's form settings (`formClosed`, by ?tab=…), and links
 * to results only once those results are published (`published`: resultsKey of each published city).
 */
export function linkShown(l: NetworkLink, formClosed: (tab: string | null) => boolean, published: ReadonlySet<string>): boolean {
  if (l.results && !published.has(resultsKey(l.results))) return false;
  return l.site !== 'riga' || !formClosed(/[?&]tab=([a-z-]+)/.exec(l.path)?.[1] ?? null);
}

export interface NetworkEvent {
  id: string;
  region: Region;
  /** The site that runs the event and takes its registrations. */
  site: NetworkSite;
  /** ISO date for sorting and for "past or upcoming"; absent when no date is set. */
  isoDate?: string;
  date: Bi;
  title: Bi;
  venue: Bi;
  place: Bi;
  programmes: ProgrammeId[];
  status: EventStatus;
  summary: Bi;
  /** Completed events: results and ideas. Upcoming events: registration or contact. */
  links: NetworkLink[];
}

export const REGIONS: Record<Region, { site: NetworkSite; name: Bi; short: Bi; flag: string }> = {
  sweden: { site: 'vfi', name: tri('Sweden · Future Innovators 2026', 'Sverige · Future Innovators 2026', 'Zviedrija · Future Innovators 2026'), short: tri('Sweden', 'Sverige', 'Zviedrija'), flag: '🇸🇪' },
  latvia: { site: 'riga', name: tri('Latvia · Riga Future Innovators 2027', 'Lettland · Riga Future Innovators 2027', 'Latvija · Riga Future Innovators 2027'), short: tri('Riga', 'Riga', 'Rīga'), flag: '🇱🇻' },
};

export const PROGRAMME_NAMES: Record<ProgrammeId, Bi> = {
  robo: tri('RoboKidovation', 'RoboKidovation', 'RoboKidovation'),
  kid: tri('Kid InnoHack', 'Kid InnoHack', 'Kid InnoHack'),
  young: tri('Young InnoHack', 'Young InnoHack', 'Young InnoHack'),
};

export const STATUS_LABELS: Record<EventStatus, Bi> = {
  completed: tri('Completed', 'Genomfört', 'Noticis'),
  planned: tri('Planned', 'Planerat', 'Plānots'),
  discussion: tri('Under discussion', 'Diskuteras', 'Tiek apspriests'),
  open: tri('Open now', 'Öppet nu', 'Atvērts tagad'),
  tba: tri('To be announced', 'Meddelas senare', 'Tiks paziņots'),
};

const SWEDEN = tri('Took place in Sweden', 'Genomfört i Sverige', 'Notika Zviedrijā');
/** The label every Swedish event carries on the Riga site, so no one reads it as a Latvian event. */
export const SWEDEN_LABEL = SWEDEN;

export const NETWORK_EVENTS: NetworkEvent[] = [
  {
    id: 'ies-eskilstuna-2026',
    region: 'sweden',
    site: 'vfi',
    isoDate: '2026-12-02',
    date: tri('2 December 2026', '2 december 2026', '2026. gada 2. decembris'),
    title: tri('RoboKidovation Eskilstuna final', 'RoboKidovation, final i Eskilstuna', 'RoboKidovation fināls Eskilstunā'),
    venue: tri('IES Eskilstuna (Internationella Engelska Skolan)', 'IES Eskilstuna (Internationella Engelska Skolan)', 'IES Eskilstuna (Internationella Engelska Skolan)'),
    place: tri('Eskilstuna, Sweden', 'Eskilstuna, Sverige', 'Eskilstuna, Zviedrija'),
    programmes: ['robo'],
    status: 'completed',
    summary: tri(
      'The RoboKidovation final for school teams in Eskilstuna.',
      'RoboKidovation-finalen för skollag i Eskilstuna.',
      'RoboKidovation fināls Eskilstunas skolu komandām.',
    ),
    links: [{ label: tri('See the Eskilstuna ideas', 'Se idéerna från Eskilstuna', 'Skatīt Eskilstunas idejas'), site: 'vfi', path: '/esk/ideas' }],
  },
  {
    id: 'misv-vasteras-2026',
    region: 'sweden',
    site: 'vfi',
    isoDate: '2026-12-05',
    date: tri('5 December 2026', '5 december 2026', '2026. gada 5. decembris'),
    title: tri('RoboKidovation Västerås final', 'RoboKidovation, final i Västerås', 'RoboKidovation fināls Vesterosā'),
    venue: tri('MISV (Mälardalen International School Västerås)', 'MISV (Mälardalen International School Västerås)', 'MISV (Mälardalen International School Västerås)'),
    place: tri('Västerås, Sweden', 'Västerås, Sverige', 'Vesterosa, Zviedrija'),
    programmes: ['robo', 'kid'],
    status: 'completed',
    summary: tri(
      'The RoboKidovation final, with Build & Play and the Kid InnoHack kickoff.',
      'RoboKidovation-finalen med Build & Play, och kickoff för Kid InnoHack.',
      'RoboKidovation fināls ar Build & Play un Kid InnoHack atklāšana.',
    ),
    links: [{ label: tri('See the ideas and final votes', 'Se idéerna och slutrösterna', 'Skatīt idejas un balsojuma rezultātus'), site: 'vfi', path: '/ideas' }],
  },
  {
    id: 'mdu-grand-finale-2026',
    region: 'sweden',
    site: 'vfi',
    isoDate: '2026-12-12',
    date: tri('12 December 2026', '12 december 2026', '2026. gada 12. decembris'),
    title: tri('Future InnoHack Grand Finale', 'Future InnoHack, stora finalen', 'Future InnoHack lielais fināls'),
    venue: tri('Mälardalen University (MDU)', 'Mälardalens universitet (MDU)', 'Mälardalenas universitāte (MDU)'),
    place: tri('Västerås, Sweden', 'Västerås, Sverige', 'Vesterosa, Zviedrija'),
    programmes: ['kid', 'young'],
    status: 'completed',
    summary: tri(
      'The Grand Finale of Future InnoHack, for Kid InnoHack and Young InnoHack.',
      'Future InnoHacks stora final, för Kid InnoHack och Young InnoHack.',
      'Future InnoHack lielais fināls – Kid InnoHack un Young InnoHack.',
    ),
    links: [
      { label: tri('See the winners', 'Se vinnarna', 'Skatīt uzvarētājus'), site: 'vfi', path: '/#winners', results: { countrySlug: 'sweden', citySlug: 'vasteras' } },
      { label: tri('See the ideas and final votes', 'Se idéerna och slutrösterna', 'Skatīt idejas un balsojuma rezultātus'), site: 'vfi', path: '/ideas' },
    ],
  },
  {
    id: 'isr-riga-2027',
    region: 'latvia',
    site: 'riga',
    isoDate: '2027-02-06',
    date: tri('6 February 2027', '6 februari 2027', '2027. gada 6. februāris'),
    title: tri('RoboKidovation Riga school-level event', 'RoboKidovation Riga, skolnivå', 'RoboKidovation Rīga – skolu līmeņa pasākums'),
    venue: tri('International School of Riga (ISR)', 'International School of Riga (ISR)', 'Rīgas Starptautiskā skola (ISR)'),
    place: tri('Riga, Latvia', 'Riga, Lettland', 'Rīga, Latvija'),
    programmes: ['robo'],
    status: 'planned',
    summary: tri(
      'Planned: school teams from Riga compete with the robots they build in the programme.',
      'Planerat: skollag från Riga tävlar med robotarna de bygger i programmet.',
      'Plānots: Rīgas skolu komandas sacenšas ar robotiem, ko tās būvē programmā.',
    ),
    links: [{ label: tri('Register your school', 'Anmäl din skola', 'Reģistrēt savu skolu'), site: 'riga', path: '/riga/register?tab=competition' }],
  },
  {
    id: 'riga-university-final-2027',
    region: 'latvia',
    site: 'riga',
    date: tri('Date to be confirmed', 'Datum ej bestämt', 'Datums tiks precizēts'),
    title: tri('University Grand Finale', 'Stora finalen på universitet', 'Universitātes lielais fināls'),
    venue: tri('University in Riga · under discussion', 'Universitet i Riga · diskuteras', 'Universitāte Rīgā · tiek apspriests'),
    place: tri('Riga, Latvia', 'Riga, Lettland', 'Rīga, Latvija'),
    programmes: ['kid', 'young'],
    status: 'discussion',
    summary: tri(
      'A Grand Finale for Kid and Young InnoHack at a Riga university is under discussion. Universities that want to take part: talk to us.',
      'En stor final för Kid och Young InnoHack på ett universitet i Riga diskuteras. Universitet som vill vara med: hör av er.',
      'Tiek apspriests Kid un Young InnoHack lielais fināls kādā Rīgas universitātē. Universitātes, kas vēlas piedalīties, aicinām sazināties ar mums.',
    ),
    links: [{ label: tri('Talk to us as a university', 'Kontakta oss som universitet', 'Sazināties kā universitātei'), site: 'riga', path: '/riga/register?tab=partner' }],
  },
  {
    id: 'riga-school-workshops-2027',
    region: 'latvia',
    site: 'riga',
    date: tri('Bookable now', 'Bokningsbart nu', 'Var pieteikt jau tagad'),
    title: tri('School workshops and demos in Riga', 'Skolworkshoppar och demo i Riga', 'Skolu darbnīcas un demonstrācijas Rīgā'),
    venue: tri('At your school', 'På din skola', 'Jūsu skolā'),
    place: tri('Riga, Latvia', 'Riga, Lettland', 'Rīga, Latvija'),
    programmes: ['robo'],
    status: 'open',
    summary: tri(
      'Hands-on robotics workshops and demos that prepare school teams for RoboKidovation.',
      'Praktiska robotworkshoppar och demo som förbereder skollag för RoboKidovation.',
      'Praktiskas robotikas darbnīcas un demonstrācijas, kas sagatavo skolu komandas RoboKidovation.',
    ),
    links: [{ label: tri('Book a workshop or demo', 'Boka workshop eller demo', 'Pieteikt darbnīcu vai demonstrāciju'), site: 'riga', path: '/riga/register?tab=workshop' }],
  },
];

/** Completed events first in date order, then upcoming ones; events without a date last. */
export const eventsFor = (filter: { region?: Region | 'all'; when?: 'all' | 'upcoming' | 'completed' } = {}): NetworkEvent[] =>
  NETWORK_EVENTS.filter((e) => !filter.region || filter.region === 'all' || e.region === filter.region)
    .filter((e) => !filter.when || filter.when === 'all' || (filter.when === 'completed' ? e.status === 'completed' : e.status !== 'completed'))
    .slice()
    .sort((a, b) => (a.isoDate ?? '9999').localeCompare(b.isoDate ?? '9999'));

const SITE_HOSTS: Record<NetworkSite, string> = { vfi: 'vfi.iniac.se', riga: 'riga.iniac.se' };
const PROD_HOSTS = new Set(['vfi.iniac.se', 'riga.iniac.se', 'iniac.se', 'www.iniac.se', 'esk.iniac.se', 'vxo.iniac.se', 'indiskbarnklubb.se', 'www.indiskbarnklubb.se']);

/**
 * The address of a page on one of the network's sites, from the page the visitor is on: a path on the same
 * site (and locally, where every site runs under one address), the full address on the live domains.
 */
export function networkHref(site: NetworkSite, path: string, host: string = typeof window === 'undefined' ? '' : window.location.hostname): string {
  const h = host.toLowerCase();
  if (!PROD_HOSTS.has(h) || h === SITE_HOSTS[site]) return path;
  // vfi.iniac.se serves every route, so Riga's pages also open there; prefer Riga's own domain.
  return `https://${SITE_HOSTS[site]}${path}`;
}

/** The network site a site belongs to (vfi.iniac.se or riga.iniac.se), from its home route; other sites have none. */
export const networkSiteOf = (homeRoute: string): NetworkSite | null =>
  homeRoute === 'future-innovators' ? 'vfi' : homeRoute === 'riga' ? 'riga' : null;
