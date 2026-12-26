// Which city site is rendering: Västerås Future Innovators (default) or a RoboHack city
// site such as vxo.iniac.se. The shared components (header, hero, footer, forms, voting)
// read it, so every site uses the same components with its own routes, city and wording.
import React, { createContext, useContext } from 'react';
import type { IntakeProgramTab, RegisterProgramme } from '../pages/register/flow';
import type { PartnerLogo } from '../data/roboData';
import type { SecondLanguage } from '../translations';
import type { Language } from './LanguageContext';
import { pick } from '../content/core';

/** Riga's texts also have Latvian (`lv`). */
export type Bilingual = { en: string; sv: string; lv?: string };

/** Same text in both languages: the site-wide translator handles Swedish (VFI). */
const same = (text: string): Bilingual => ({ en: text, sv: text });

export interface SiteLocation {
  countrySlug: string;
  citySlug: string;
  countryName: string;
  cityName: string;
}

export interface IdeasCityFilter {
  /** Only ideas from this city. */
  only?: { countrySlug: string; citySlug: string };
  /** Leave out ideas from these city slugs (cities that have their own site). */
  exclude?: string[];
}

export interface IntakeVolunteerConfig {
  eventOptions: { value: string; en: string; sv: string; lv?: string }[];
  eyebrow?: Bilingual;
  /** The volunteer form's intro; the form's own wording when left out. */
  intro?: Bilingual;
  teamName: string;
}

/** A link target: a route id or `route#section`. */
export interface SiteLink {
  id: string;
  label: Bilingual;
}

/** A button that opens a route, optionally on one register form. */
export interface SiteAction {
  label: Bilingual;
  target: string;
  tab?: IntakeProgramTab;
}

/** An event card in the hero: its date, name, kind and audience, linking to its details or registration. */
export interface HeroEvent {
  date: Bilingual;
  title: Bilingual;
  kind: Bilingual;
  audience: Bilingual;
  target: string;
  tab?: IntakeProgramTab;
}

export interface SiteConfig {
  /** Adapts a built-in section default to the site's region (Riga: its own dates and venues). */
  localise?: (type: string, data: unknown) => unknown;
  /** vfi and IBK: the calmer type system and shorter page (Plus Jakarta Sans headings, Inter text, no all-caps labels). */
  designV2?: boolean;
  /** City the site belongs to; null = the open multi-city VFI intake. */
  location: SiteLocation | null;
  /** vfi and IBK: the city every registration and idea from the site's forms is filed under. Their events are all in
   *  Västerås, so the forms no longer ask for a country and city (two Västerås children were filed under Stockholm and
   *  hidden from the Västerås Admin lists; audit AUD-09, 1 December 2026). Display stays as for location null. */
  formLocation?: SiteLocation;
  cityName: string;
  /** Name of the hackathon programme, e.g. "Young Inno Hack" or "RoboHack". */
  hackLabel: string;
  /** What winning ideas go on to, e.g. "the Västerås Finals". */
  finalsLabel: string;
  /** Who runs it, for consent text. */
  organiser: string;
  /** Path of the public ideas & voting page. */
  ideasPath: string;
  ideasFilter: IdeasCityFilter;
  /** "Meet us at" lists only the bookings in this city; unset = all cities. */
  meetUsCity?: string;
  /** The language next to English in the language switch; unset = Swedish. */
  secondLanguage?: SecondLanguage;

  /** Header: the name top-left and the menu. */
  nav: {
    brand: string;
    brandChip: string;
    homeRoute: string;
    registerRoute: string;
    /** Routes with the dark video hero behind the header. */
    darkRoutes: string[];
    links: SiteLink[];
    registerLabel: Bilingual;
    registerShort: Bilingual;
    /** Line at the bottom of the mobile menu. */
    season: Bilingual;
  };
  /** Video hero on the home page. */
  hero: {
    badge: string | Bilingual;
    /** Headline lines; the last one is yellow. */
    lines: Bilingual[];
    intro: Bilingual;
    /** Event cards under the intro; with them the hero shows the events layout (no second button or facts). */
    events?: HeroEvent[];
    primary: SiteAction;
    secondary: SiteAction;
    facts: { label: string; value: string }[];
  };
  /** "<City> Future Innovators 2026" artwork above the programmes (a file in public/); its heading is part of the image. */
  banner?: string;
  /** Dates for the students/parents/teachers guide on the home page; without it the guide is hidden. */
  journey?: {
    /** When and where the final is, read after "the Final", e.g. "on 5 December 2026 at MISV, Västerås". */
    finals: string;
    dates: { label: string; value: string }[];
    /** Added to the students' last step, e.g. the international stage. */
    studentsExtra?: string;
    /** Footnote under the dates. */
    note?: string;
    /** Where the guide's Rules button goes; default the vfi Challenges page. */
    rulesTarget?: string;
    /** Show the RoboKidovation and Young Future InnoHack programme boxes instead of the single guide. */
    audienceJourneys?: boolean;
    /** The hackathon box is Future InnoHack with its Kid and Young tracks (vfi and IBK). This also ties the site to
     *  the Västerås 2026 Future InnoHack: its ideas deadline, its published company challenges and track tags. */
    futureInnohack?: boolean;
    /** Show the same Future InnoHack box (Kid and Young tracks) and programme card, as layout only: none of the
     *  Västerås 2026 deadlines or challenges (Riga, whose own dates are not announced yet). */
    innohackTracks?: boolean;
  };
  footer: {
    title: string;
    description: Bilingual;
    location: string;
    audience: string;
    programmeTitle: Bilingual;
    programmeLinks: SiteLink[];
    orgTitle: Bilingual;
    orgLinks: SiteLink[];
    email: string;
    orgLines: string[];
    registerText: Bilingual;
    /** null hides the button (emptied in the Site CMS). */
    register: SiteAction | null;
    /** Heading over the register text; default "REGISTER". */
    registerTitle?: Bilingual;
    /** Line next to the copyright; default the hardware/GDPR line. */
    complianceLine?: Bilingual;
    /** Partner logos row; default the built-in partner list (the Site CMS uses the Partners section's logos). */
    logos?: PartnerLogo[];
    copyright: string;
    /** External admin login; null = the in-app admin portal. */
    adminHref: string | null;
  };
  volunteerCta: { eyebrow: Bilingual; title: Bilingual; body: Bilingual; button: Bilingual };

  intake: {
    eyebrow: string;
    /** Forms this site accepts (in its questions and by ?tab= link); omitted = every form. */
    tabs?: IntakeProgramTab[];
    /** Step-1 cards of the register questions, in order; with one, step 1 is skipped. */
    programmes: RegisterProgramme[];
    /** Who contacts associations, e.g. "the IBK team". */
    associationContact: string;
    showFees: boolean;
    /** RoboKidovation's categories are Build & Play (preschool–grade 2, parent and child, free, not a competition), Junior and
     *  Senior, each with its poster (vfi and IBK); other sites keep Junior, Senior and GYM. */
    buildAndPlay?: boolean;
    volunteer?: IntakeVolunteerConfig;
    /** Ways a partner can help, on the partner form; omitted = the general list. */
    partnerWays?: Bilingual[];
  };
}

/** Cities with their own site; their ideas are kept off the Västerås pages. */
export const CITY_SITE_SLUGS = ['vaxjo', 'eskilstuna', 'riga'];

/** vfi.iniac.se as it was for the 2026 season. IBK (indiskbarnklubb.se) is built on it and keeps it unchanged. */
export const VFI_SITE_2026: SiteConfig = {
  designV2: true,
  location: null,
  formLocation: { countrySlug: 'sweden', citySlug: 'vasteras', countryName: 'Sweden', cityName: 'Västerås' },
  cityName: 'Västerås',
  hackLabel: 'Future InnoHack',
  finalsLabel: 'the Västerås Finals',
  organiser: 'Västerås Future Innovators / INIAC',
  ideasPath: '/ideas',
  ideasFilter: { exclude: CITY_SITE_SLUGS },

  nav: {
    brand: 'VÄSTERÅS FUTURE INNOVATORS',
    brandChip: '2026',
    homeRoute: 'future-innovators',
    registerRoute: 'register',
    darkRoutes: ['ibk', 'future-innovators'],
    links: [
      { id: 'future-innovators', label: { en: 'Home', sv: 'Hem' } },
      { id: 'challenges', label: { en: 'Competition', sv: 'Tävling' } },
      { id: 'events', label: { en: 'Events', sv: 'Evenemang' } },
      { id: 'register', label: { en: 'Register', sv: 'Registrering' } },
      { id: 'about', label: { en: 'About', sv: 'Om oss' } },
      { id: 'future-innovators#contact-us', label: { en: 'Contact', sv: 'Kontakt' } },
    ],
    registerLabel: { en: 'REGISTER SCHOOL, ASSOCIATION OR TEAM', sv: 'REGISTRERA SKOLA, FÖRENING ELLER LAG' },
    registerShort: { en: 'REGISTER', sv: 'REGISTRERA' },
    season: { en: 'Västerås, Sweden · Autumn 2026 Season', sv: 'Västerås, Sverige · Höstterminen 2026' },
  },

  hero: {
    badge: { en: 'VÄSTERÅS, SWEDEN · DECEMBER 2026', sv: 'VÄSTERÅS, SVERIGE · DECEMBER 2026' },
    lines: [same('Young Future'), same('Innovators.')],
    intro: {
      en: 'Two events. One mission. Inspiring the next generation of builders, creators and innovators.',
      sv: 'Två evenemang. Ett uppdrag. Vi inspirerar nästa generation byggare, skapare och innovatörer.',
    },
    events: [
      {
        date: same('5 DECEMBER'),
        title: same('RoboKidovation'),
        kind: { en: 'Robotics Competition', sv: 'Robottävling' },
        audience: { en: 'Preschool–Grade 9', sv: 'Förskola–årskurs 9' },
        target: 'register',
        tab: 'competition',
      },
      {
        date: same('5–12 DECEMBER'),
        title: same('Future InnoHack'),
        kind: { en: 'Turn ideas into solutions. Kid and Young tracks.', sv: 'Gör idéer till lösningar. Kid- och Young-spår.' },
        audience: { en: 'Grades 3–9 · Gymnasium · University · Professionals', sv: 'Årskurs 3–9 · gymnasium · universitet · yrkesverksamma' },
        target: 'register',
        tab: 'hackathon',
      },
    ],
    primary: { label: { en: 'Explore Events & Register', sv: 'Utforska evenemang och registrera dig' }, target: 'events' },
    secondary: { label: same('EXPLORE EVENTS'), target: 'events' },
    facts: [
      { label: 'GRADES', value: 'PRESCHOOL–9' },
      { label: 'PRIZE POOL', value: 'SEK 3,000' },
      { label: 'PROGRAMME', value: '20H STEM' },
      { label: 'LGR22', value: 'CURRICULUM FIT' },
      { label: 'ARENA', value: '244 × 122 CM' },
      { label: 'ROBOKIDOVATION FINAL', value: '5 DECEMBER 2026' },
      { label: 'FUTURE INNOHACK FINAL', value: '12 DECEMBER 2026' },
    ],
  },

  banner: '/ves.jpeg',
  journey: {
    finals: 'on 5 December 2026 at MISV, Västerås',
    audienceJourneys: true,
    futureInnohack: true,
    dates: [
      { label: 'School demos', value: '1–14 October 2026' },
      { label: 'School qualifiers', value: '12–25 November 2026' },
      { label: 'RoboKidovation', value: '5 December 2026 (MISV, Västerås)' },
      { label: 'Build & Play', value: '5 December 2026 (MISV, Västerås)' },
      { label: 'Kid InnoHack', value: '5–12 December 2026 (final at Mälardalen University, Västerås)' },
      { label: 'Young InnoHack', value: '10–12 December 2026 (final at Mälardalen University, Västerås)' },
    ],
  },

  footer: {
    title: 'VÄSTERÅS FUTURE INNOVATORS 2026',
    description: same(
      'Hands-on STEM programme and robotics competition for schools, associations and independent teams. Hosted by Indisk BarnKlubb (IBK) Västerås, INIAC and SkillSkolan, with Blix as technology and kit partner.'
    ),
    location: 'VÄSTERÅS, SWEDEN',
    audience: 'GRADES 1–9 & GYMNASIUM',
    programmeTitle: same('PROGRAMME'),
    programmeLinks: [
      { id: 'future-innovators', label: same('Future Innovators') },
      { id: 'for-schools', label: same('For Schools') },
      { id: 'workflow', label: same('STEM Workflow') },
      { id: 'challenges', label: same('Competition Tracks') },
      { id: 'how-it-works', label: same('How It Works') },
      { id: 'lgr22', label: same('Lgr22 Curriculum') },
      { id: 'events', label: same('Events & Final') },
    ],
    orgTitle: same('ORGANIZATION & CONTACT'),
    orgLinks: [
      { id: 'ibk', label: same('Indisk Barnklubb (IBK)') },
      { id: 'future-innovators#contact-us', label: { en: 'Contact us', sv: 'Kontakta oss' } },
      { id: 'about', label: same('About the League') },
    ],
    email: 'contact@iniac.se',
    orgLines: ['Indisk BarnKlubb (IBK) Västerås & INIAC', 'Västerås, Sweden'],
    registerText: same(
      'Registration is open for schools, associations and independent teams. Finals: RoboKidovation on 5 December 2026 (qualifiers 12–25 November) and Future InnoHack on 12 December 2026.'
    ),
    register: { label: same('REGISTER SCHOOL, ASSOCIATION OR TEAM'), target: 'register' },
    copyright: '© 2026 VÄSTERÅS FUTURE INNOVATORS · INDISK BARNKLUBB VÄSTERÅS',
    adminHref: 'https://iniac.se/auth',
  },

  volunteerCta: {
    eyebrow: { en: 'VOLUNTEERS // VÄSTERÅS 2026', sv: 'VOLONTÄRER // VÄSTERÅS 2026' },
    title: { en: 'Volunteer with Västerås Future Innovators', sv: 'Bli volontär hos Västerås Future Innovators' },
    body: {
      en: 'Help us run robotics finals, hackathons and school events across Västerås. Pick your role, your time and the events you want to support.',
      sv: 'Hjälp oss att genomföra robotikfinaler, hackathons och skolevenemang i Västerås. Välj din roll, din tid och de evenemang du vill stötta.',
    },
    button: { en: 'REGISTER AS A VOLUNTEER', sv: 'ANMÄL DIG SOM VOLONTÄR' },
  },

  intake: {
    eyebrow: 'OFFICIAL PROGRAM INTAKE // VÄSTERÅS 2026',
    programmes: [
      {
        id: 'robo',
        title: same('RoboKidovation'),
        subtitle: { en: 'School robotics · Build & Play, Junior Robo Sprint and Senior Robo Sprint · Preschool–Grade 9', sv: 'Skolrobotik · Build & Play, Junior Robo Sprint och Senior Robo Sprint · förskola–årskurs 9' },
        date: { en: '5 December 2026', sv: '5 december 2026' },
        venue: same('MISV, Västerås'),
        image: '/register/robokidovation.jpg',
      },
      {
        id: 'hack',
        title: same('Future InnoHack'),
        subtitle: {
          en: 'Kid InnoHack (grades 3–9) · Young InnoHack (gymnasium to professionals)',
          sv: 'Kid InnoHack (åk 3–9) · Young InnoHack (gymnasium till yrkesverksamma)',
        },
        date: { en: '5–12 December 2026', sv: '5–12 december 2026' },
        venue: { en: 'Mälardalen University, Västerås', sv: 'Mälardalens universitet, Västerås' },
        image: '/register/hackathon.jpg',
        tracks: ['kid', 'young'],
      },
      {
        id: 'community',
        title: { en: 'Join the Innovation Community', sv: 'Gå med i innovationsgemenskapen' },
        subtitle: { en: 'Volunteer, mentor, partner or stay connected.', sv: 'Bli volontär, mentor eller partner, eller håll kontakten.' },
      },
    ],
    associationContact: 'the IBK team',
    // The participation-fee box is not shown under the registration forms (decided 17 November 2026).
    showFees: false,
    buildAndPlay: true,
  },
};

/**
 * vfi.iniac.se, the reference site of the Future Innovators network: the completed 2026 season in Sweden
 * (IES Eskilstuna 2 December, MISV 5 December, the Grand Finale at Mälardalen University 12 December) and
 * Riga 2027 next. The programme information stays as it was.
 */
export const VFI_SITE: SiteConfig = {
  ...VFI_SITE_2026,
  nav: {
    ...VFI_SITE_2026.nav,
    registerLabel: { en: 'BOOK A WORKSHOP OR DEMO', sv: 'BOKA WORKSHOP ELLER DEMO' },
    registerShort: { en: 'BOOK', sv: 'BOKA' },
    season: { en: 'Sweden · 2026 season completed · Riga 2027 next', sv: 'Sverige · säsongen 2026 genomförd · Riga 2027 härnäst' },
  },
  hero: {
    ...VFI_SITE_2026.hero,
    badge: { en: 'FUTURE INNOVATORS · SWEDEN 2026 · SEASON COMPLETED', sv: 'FUTURE INNOVATORS · SVERIGE 2026 · SÄSONGEN GENOMFÖRD' },
    intro: {
      en: 'Three finals in Sweden in 2026: robotics in Eskilstuna and Västerås, and the Future InnoHack Grand Finale. Next: Riga, Latvia, in 2027.',
      sv: 'Tre finaler i Sverige 2026: robotik i Eskilstuna och Västerås, och Future InnoHacks stora final. Nästa: Riga i Lettland, 2027.',
    },
    events: [
      { date: same('2 DECEMBER 2026'), title: same('RoboKidovation · Eskilstuna'), kind: { en: 'COMPLETED · IES ESKILSTUNA', sv: 'GENOMFÖRT · IES ESKILSTUNA' }, audience: { en: 'See all events', sv: 'Se alla evenemang' }, target: 'events' },
      { date: same('5 DECEMBER 2026'), title: same('RoboKidovation · Västerås'), kind: { en: 'COMPLETED · MISV', sv: 'GENOMFÖRT · MISV' }, audience: { en: 'See the ideas and final votes', sv: 'Se idéerna och slutrösterna' }, target: 'ideas' },
      { date: same('12 DECEMBER 2026'), title: { en: 'Future InnoHack Grand Finale', sv: 'Future InnoHack, stora finalen' }, kind: { en: 'COMPLETED · MÄLARDALEN UNIVERSITY', sv: 'GENOMFÖRT · MÄLARDALENS UNIVERSITET' }, audience: { en: 'See the 2026 season', sv: 'Se säsongen 2026' }, target: 'future-innovators#season-2026' },
      { date: { en: '6 FEBRUARY 2027', sv: '6 FEBRUARI 2027' }, title: same('Riga Future Innovators'), kind: { en: 'PLANNED · INTERNATIONAL SCHOOL OF RIGA', sv: 'PLANERAT · INTERNATIONAL SCHOOL OF RIGA' }, audience: { en: 'Riga, Latvia', sv: 'Riga, Lettland' }, target: 'riga' },
    ],
    primary: { label: { en: 'See the 2026 season', sv: 'Se säsongen 2026' }, target: 'future-innovators#season-2026' },
    secondary: { label: { en: 'RIGA 2027', sv: 'RIGA 2027' }, target: 'future-innovators#riga-2027' },
    facts: [
      { label: 'GRADES', value: 'PRESCHOOL–9' },
      { label: 'PROGRAMME', value: '20H STEM' },
      { label: 'LGR22', value: 'CURRICULUM FIT' },
      { label: 'ARENA', value: '244 × 122 CM' },
      { label: '2026 FINALS · SWEDEN', value: '2, 5 & 12 DECEMBER' },
      { label: 'NEXT · RIGA (PLANNED)', value: '6 FEBRUARY 2027' },
    ],
  },
  intake: {
    ...VFI_SITE_2026.intake,
    // The volunteer and mentor form stays open after the 2026 season (workshops, demos and 2027 events), so it no
    // longer offers the completed December 2026 events. Same stored values as before, for the Admin filters.
    volunteer: {
      eventOptions: [
        { value: 'school-workshops-demos', en: 'In-school workshops & demos', sv: 'Workshoppar och demos på skolor' },
        { value: 'any-vfi-event', en: 'Any VFI event', sv: 'Valfritt VFI-evenemang' },
      ],
      teamName: 'VFI',
    },
  },
  footer: {
    ...VFI_SITE_2026.footer,
    description: {
      en: 'Hands-on STEM programme and robotics competition for schools, associations and independent teams. Hosted by Indisk BarnKlubb (IBK) Västerås and INIAC, with SkillSkolan as education and technology partner and Blix as robotics-kit partner.',
      sv: 'Ett praktiskt STEM-program och en robotiktävling för skolor, föreningar och fristående lag. Arrangeras av Indisk BarnKlubb (IBK) Västerås och INIAC, med SkillSkolan som utbildnings- och teknikpartner och Blix som partner för robotbyggsatser.',
    },
    registerText: {
      en: 'The 2026 season in Sweden is completed. Schools can book a robotics workshop or demo now; universities, sponsors and companies can get in touch about 2027.',
      sv: 'Säsongen 2026 i Sverige är genomförd. Skolor kan boka en robotworkshop eller demo nu; universitet, sponsorer och företag kan höra av sig om 2027.',
    },
    register: VFI_SITE_2026.footer.register && { ...VFI_SITE_2026.footer.register, label: { en: 'BOOK A WORKSHOP OR DEMO', sv: 'BOKA WORKSHOP ELLER DEMO' } },
  },
};

const SiteContext = createContext<SiteConfig>(VFI_SITE);

export const SiteProvider: React.FC<{ site: SiteConfig; children: React.ReactNode }> = ({ site, children }) => (
  <SiteContext.Provider value={site}>{children}</SiteContext.Provider>
);

export const useSite = (): SiteConfig => useContext(SiteContext);

/** Picks the visitor's language from a Bilingual text. */
/** The text in the visitor's language; `true`/`false` mean Swedish/English. */
export const pickLang = (b: Bilingual, lang: Language | boolean): string => pick(b, lang);
