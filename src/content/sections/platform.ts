// The Future Innovators platform's home sections on vfi.iniac.se and riga.iniac.se: the two hero cards, the
// region choice and the upcoming events. Their texts are edited per site in the Site CMS; the events themselves
// are one list, kept in vfi's "events" section (content/events.ts).
import type { SiteConfig } from '../../context/SiteContext';
import type { CmsLink, Bi } from '../core';
import { networkSiteOf, tri, type Region } from '../network';
import { DEFAULT_EVENTS, type CmsEvent } from '../events';

const link = (label: Bi, href: string): CmsLink => ({ label, href });
const onRiga = (c: SiteConfig) => networkSiteOf(c.nav.homeRoute) === 'riga';

/** One of the hero's two equal cards. Its rows are the events themselves (completed or upcoming). */
export interface HeroCard {
  kicker: Bi;
  chip: Bi;
  title: Bi;
  text: Bi;
  cta: CmsLink;
  altCta: CmsLink;
}

export interface HeroCards {
  /** The last completed season. */
  past: HeroCard;
  /** What comes next. */
  next: HeroCard;
}

export const heroCardsDefaults = (c: SiteConfig): HeroCards | undefined => {
  const site = networkSiteOf(c.nav.homeRoute);
  if (!site) return undefined;
  if (site === 'riga') {
    return {
      past: {
        kicker: tri('2026 · Our journey in Sweden', '2026 · Vår resa i Sverige', '2026 · Mūsu ceļš Zviedrijā'),
        chip: tri('Completed', 'Genomfört', 'Noticis'),
        title: tri('Three finals in Sweden', 'Tre finaler i Sverige', 'Trīs fināli Zviedrijā'),
        text: tri('', '', ''),
        cta: link(tri('Our Swedish journey 2026', 'Vår resa i Sverige 2026', 'Mūsu ceļš Zviedrijā 2026'), '/riga#season-2026'),
        altCta: link(tri('', '', ''), ''),
      },
      next: {
        kicker: tri('2027 · Upcoming in Riga', '2027 · På gång i Riga', '2027 · Gaidāmais Rīgā'),
        chip: tri('Planned', 'Planerat', 'Plānots'),
        title: tri('Riga Future Innovators 2027', 'Riga Future Innovators 2027', 'Riga Future Innovators 2027'),
        text: tri('Registrations and enquiries for Riga stay on this site.', 'Anmälningar och frågor för Riga hanteras på den här webbplatsen.', 'Rīgas reģistrācijas un jautājumi tiek apstrādāti šajā vietnē.'),
        cta: link(tri('See Riga events', 'Se evenemangen i Riga', 'Skatīt Rīgas pasākumus'), '/riga#events'),
        altCta: link(tri('Register your school', 'Anmäl din skola', 'Reģistrēt savu skolu'), '/riga/register'),
      },
    };
  }
  return {
    past: {
      kicker: tri('2026 · Our journey', '2026 · Vår resa', '2026 · Mūsu ceļš'),
      chip: tri('Completed', 'Genomfört', 'Noticis'),
      title: tri('Three finals in Sweden', 'Tre finaler i Sverige', 'Trīs fināli Zviedrijā'),
      text: tri('Eskilstuna and Västerås · December 2026', 'Eskilstuna och Västerås · december 2026', 'Eskilstuna un Vesterosa · 2026. gada decembris'),
      cta: link(tri('Explore the 2026 journey', 'Utforska resan 2026', 'Iepazīt 2026. gada ceļu'), '/#season-2026'),
      altCta: link(tri('', '', ''), ''),
    },
    next: {
      kicker: tri('2027 · Upcoming events', '2027 · Kommande evenemang', '2027 · Gaidāmie pasākumi'),
      chip: tri('Planned', 'Planerat', 'Plānots'),
      title: tri('Riga, Latvia, then new Swedish dates', 'Riga i Lettland, sedan nya datum i Sverige', 'Rīga, Latvija, pēc tam jauni datumi Zviedrijā'),
      text: tri('Each event has its own date, venue and registration.', 'Varje evenemang har eget datum, egen plats och egen anmälan.', 'Katram pasākumam ir savs datums, norises vieta un reģistrācija.'),
      cta: link(tri('See all upcoming events', 'Se alla kommande evenemang', 'Skatīt visus gaidāmos pasākumus'), '/#events'),
      altCta: link(tri('Book a workshop', 'Boka en workshop', 'Pieteikt darbnīcu'), '/register?tab=workshop'),
    },
  };
};

/** A region card: Sweden (vfi.iniac.se) or Latvia · Riga (riga.iniac.se). */
export interface RegionCard {
  region: Region;
  title: Bi;
  text: Bi;
  /** City or venue names; one with a link opens that city's page (Eskilstuna: /esk). */
  places: { name: Bi; href: string }[];
  button: CmsLink;
}

export interface RegionsData {
  eyebrow: Bi;
  title: Bi;
  intro: Bi;
  /** The badge on the visitor's own region. */
  here: Bi;
  cards: RegionCard[];
}

export const regionsDefaults = (c: SiteConfig): RegionsData => {
  const sweden: RegionCard = {
    region: 'sweden',
    title: tri('Sweden', 'Sverige', 'Zviedrija'),
    text: onRiga(c)
      ? tri('Future Innovators in Sweden: programmes, the 2026 season and Swedish events.', 'Future Innovators i Sverige: programmen, säsongen 2026 och svenska evenemang.', 'Future Innovators Zviedrijā: programmas, 2026. gada sezona un pasākumi Zviedrijā.')
      : tri('Programmes, events, photos and results for every Swedish city, on this site.', 'Program, evenemang, bilder och resultat för alla svenska städer, på den här webbplatsen.', 'Programmas, pasākumi, foto un rezultāti visām Zviedrijas pilsētām šajā vietnē.'),
    places: [
      { name: tri('Västerås', 'Västerås', 'Vesterosa'), href: '/#season-2026' },
      { name: tri('Eskilstuna', 'Eskilstuna', 'Eskilstuna'), href: '/esk' },
      { name: tri('Växjö', 'Växjö', 'Vekše'), href: '/vxo' },
    ],
    button: onRiga(c)
      ? link(tri('Go to vfi.iniac.se', 'Till vfi.iniac.se', 'Uz vfi.iniac.se'), '/')
      : link(tri('Swedish events', 'Svenska evenemang', 'Pasākumi Zviedrijā'), '/#events'),
  };
  const latvia: RegionCard = {
    region: 'latvia',
    title: tri('Latvia · Riga', 'Lettland · Riga', 'Latvija · Rīga'),
    text: onRiga(c)
      ? tri('Programmes, events and registration for schools in Riga, in English and Latvian.', 'Program, evenemang och anmälan för skolor i Riga, på engelska och lettiska.', 'Programmas, pasākumi un reģistrācija Rīgas skolām angļu un latviešu valodā.')
      : tri('Riga Future Innovators 2027 has its own website in English and Latvian. Registrations stay separate.', 'Riga Future Innovators 2027 har en egen webbplats på engelska och lettiska. Anmälningarna hålls separata.', 'Riga Future Innovators 2027 ir sava vietne angļu un latviešu valodā. Reģistrācijas tiek glabātas atsevišķi.'),
    places: [
      { name: tri('Riga', 'Riga', 'Rīga'), href: '' },
      { name: tri('International School of Riga', 'International School of Riga', 'Rīgas Starptautiskā skola'), href: '' },
    ],
    button: onRiga(c)
      ? link(tri('Riga events', 'Evenemang i Riga', 'Rīgas pasākumi'), '/riga#events')
      : link(tri('Go to riga.iniac.se', 'Till riga.iniac.se', 'Uz riga.iniac.se'), '/riga'),
  };
  return {
    eyebrow: tri('Choose your region', 'Välj region', 'Izvēlies reģionu'),
    title: tri('Where does your school take part?', 'Var deltar din skola?', 'Kur piedalās jūsu skola?'),
    intro: onRiga(c)
      ? tri('Riga has its own site and its own registration. Future Innovators in Sweden is on vfi.iniac.se.', 'Riga har en egen webbplats och egen anmälan. Future Innovators i Sverige finns på vfi.iniac.se.', 'Rīgai ir sava vietne un sava reģistrācija. Future Innovators Zviedrijā ir vietnē vfi.iniac.se.')
      : tri('One platform for every Swedish city. Latvia has its own site, with its own registration and enquiries.', 'En plattform för alla svenska städer. Lettland har en egen webbplats, med egen anmälan och egna frågor.', 'Viena platforma visām Zviedrijas pilsētām. Latvijai ir sava vietne ar savu reģistrāciju un jautājumiem.'),
    here: tri('You are here', 'Du är här', 'Jūs esat šeit'),
    cards: onRiga(c) ? [latvia, sweden] : [sweden, latvia],
  };
};

export interface EventsData {
  eyebrow: Bi;
  title: Bi;
  intro: Bi;
  all: Bi;
  /** Shown while no upcoming event is listed. */
  empty: Bi;
  /** A line under the table. */
  note: Bi;
  dateLabel: Bi;
  eventLabel: Bi;
  placeLabel: Bi;
  statusLabel: Bi;
  allEvents: CmsLink;
  /** vfi only: every event of the platform (completed and upcoming), also shown on Riga. */
  items?: CmsEvent[];
}

export const eventsDefaults = (c: SiteConfig): EventsData => {
  const riga = onRiga(c);
  return {
    eyebrow: tri("What's next", 'På gång', 'Gaidāmais'),
    title: riga ? tri('Upcoming events in Riga', 'Kommande evenemang i Riga', 'Gaidāmie pasākumi Rīgā') : tri('Upcoming events', 'Kommande evenemang', 'Gaidāmie pasākumi'),
    intro: tri('', '', ''),
    all: tri('All', 'Alla', 'Visi'),
    empty: tri('New dates are announced here.', 'Nya datum meddelas här.', 'Jaunie datumi tiks paziņoti šeit.'),
    note: riga
      ? tri('', '', '')
      : tri(
          'When a Swedish city confirms a date, it is added here with its own venue and registration.',
          'När en svensk stad bekräftar ett datum läggs det till här, med egen plats och anmälan.',
          'Kad kāda Zviedrijas pilsēta apstiprina datumu, tas tiek pievienots šeit ar savu norises vietu un reģistrāciju.',
        ),
    dateLabel: tri('Date', 'Datum', 'Datums'),
    eventLabel: tri('Event', 'Evenemang', 'Pasākums'),
    placeLabel: tri('Where', 'Var', 'Kur'),
    statusLabel: tri('Status', 'Status', 'Statuss'),
    allEvents: link(tri('All events', 'Alla evenemang', 'Visi pasākumi'), riga ? '/riga/events' : '/events'),
    ...(riga ? {} : { items: DEFAULT_EVENTS }),
  };
};
