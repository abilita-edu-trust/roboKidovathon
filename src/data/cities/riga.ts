// Riga Future Innovators (riga.iniac.se): the VFI site for Riga, in English and Latvian, with the same three
// programmes (RoboKidovation, Kid InnoHack, Young InnoHack). Planned: a school-level RoboKidovation event on
// 6 February 2027 at the International School of Riga (ISR). A University Grand Finale is under discussion (no
// date or venue). Riga's partners, venues and registration are its own; the Swedish 2026 events appear only in
// the "Swedish journey" section, labelled as having taken place in Sweden. No fees or payment details yet.
import type { SiteConfig } from '../../context/SiteContext';
import { pathForRoute } from '../../lib/routes';
import { localiseForRiga } from './rigaLocalise';

const NAME = 'Riga Future Innovators';

/** A text in English and Latvian (the site has no Swedish, so the Swedish slot repeats the English). */
const enLv = (en: string, lv: string) => ({ en, sv: en, lv });
/** Same text in both languages. */
const same = (text: string) => ({ en: text, sv: text });

export const rigaSite: SiteConfig = {
  location: { countrySlug: 'latvia', citySlug: 'riga', countryName: 'Latvia', cityName: 'Riga' },
  cityName: 'Riga',
  hackLabel: 'Young Inno Hack',
  finalsLabel: 'the Riga Finals',
  organiser: `${NAME} / INIAC`,
  ideasPath: pathForRoute('riga-ideas'),
  ideasFilter: { only: { countrySlug: 'latvia', citySlug: 'riga' } },
  meetUsCity: 'Riga',
  secondLanguage: 'lv',

  nav: {
    brand: 'RIGA FUTURE INNOVATORS',
    brandChip: '2027',
    homeRoute: 'riga',
    registerRoute: 'riga-register',
    darkRoutes: ['riga'],
    links: [
      { id: 'riga', label: enLv('Home', 'Sākums') },
      { id: 'riga#journey-robokidovation', label: same('RoboKidovation') },
      { id: 'riga#journey-innohack', label: same('InnoHack') },
      { id: 'riga-events', label: enLv('Events', 'Pasākumi') },
      { id: 'riga#season-2026', label: enLv('Sweden 2026', 'Zviedrija 2026') },
      { id: 'riga#contact-us', label: enLv('Contact', 'Kontakti') },
    ],
    registerLabel: enLv('REGISTER YOUR SCHOOL', 'REĢISTRĒT SKOLU'),
    registerShort: enLv('REGISTER', 'REĢISTRĒTIES'),
    season: enLv('Riga, Latvia · 2027 programme', 'Rīga, Latvija · 2027. gada programma'),
  },

  hero: {
    badge: enLv('RIGA, LATVIA · 2027', 'RĪGA, LATVIJA · 2027'),
    lines: [enLv('Young Future', 'Jaunie nākotnes'), enLv('Innovators.', 'inovatori.')],
    intro: enLv(
      'Three programmes for schools in Riga: robotics, ideas and innovation. Built on Future Innovators, which held three finals in Sweden in 2026.',
      'Trīs programmas Rīgas skolām: robotika, idejas un inovācijas. Balstītas uz Future Innovators, kas 2026. gadā Zviedrijā aizvadīja trīs finālus.'
    ),
    events: [
      {
        date: enLv('6 FEBRUARY 2027 · PLANNED', '2027. GADA 6. FEBRUĀRIS · PLĀNOTS'),
        title: same('RoboKidovation'),
        kind: enLv('School-level event · International School of Riga', 'Skolu līmeņa pasākums · Rīgas Starptautiskā skola'),
        audience: enLv('Grades 3–9', '3.–9. klase'),
        target: 'riga-register',
        tab: 'competition',
      },
      {
        date: enLv('BOOK NOW', 'PIESAKIES TAGAD'),
        title: enLv('School workshops', 'Skolu darbnīcas'),
        kind: enLv('Robotics workshops and demos at your school', 'Robotikas darbnīcas un demonstrācijas jūsu skolā'),
        audience: enLv('Riga schools', 'Rīgas skolas'),
        target: 'riga-register',
        tab: 'workshop',
      },
      {
        date: enLv('UNDER DISCUSSION', 'TIEK APSPRIESTS'),
        title: enLv('University Grand Finale', 'Universitātes lielais fināls'),
        kind: enLv('Kid InnoHack and Young InnoHack', 'Kid InnoHack un Young InnoHack'),
        audience: enLv('Date and venue to be confirmed', 'Datums un vieta tiks precizēti'),
        target: 'riga#riga-2027',
      },
    ],
    primary: { label: enLv('Register your school', 'Reģistrēt savu skolu'), target: 'riga-register' },
    secondary: { label: enLv('OUR SWEDISH JOURNEY 2026', 'MŪSU CEĻŠ ZVIEDRIJĀ 2026'), target: 'riga#season-2026' },
    facts: [
      { label: 'GRADES', value: '1–9 + GYM' },
      { label: 'ROBOTICS TRAINING', value: '20H STEM' },
      { label: 'ARENA', value: '244 × 122 CM' },
      { label: 'SCHOOL-LEVEL EVENT (PLANNED)', value: '6 FEBRUARY 2027 · ISR' },
      { label: 'UNIVERSITY GRAND FINALE', value: 'UNDER DISCUSSION' },
    ],
  },

  // No banner until there is Riga artwork (the Västerås one has the city in the image).
  banner: '',
  journey: {
    finals: 'on 6 February 2027 at the International School of Riga (planned)',
    audienceJourneys: true,
    // The same three programmes as vfi (RoboKidovation, Kid InnoHack and Young InnoHack), as layout only: Riga's
    // ideas, forms and challenges stay its own, not tied to the Västerås 2026 Future InnoHack.
    innohackTracks: true,
    dates: [
      { label: 'Your path', value: 'Try → Learn → Practise → Represent your school' },
      { label: 'RoboKidovation', value: '6 February 2027, school-level event (planned, International School of Riga)' },
      { label: 'Kid InnoHack', value: 'Dates to be announced' },
      { label: 'Young InnoHack', value: 'University Grand Finale under discussion' },
    ],
  },
  // Riga's own dates and venues in the shared programme sections (never Västerås's).
  localise: localiseForRiga,

  footer: {
    title: 'RIGA FUTURE INNOVATORS 2027',
    description: enLv(
      'Hands-on STEM programme and robotics competition for schools, associations and independent teams in Riga. Hosted by INIAC and SkillSkolan, with Blix as technology and kit partner.',
      'Praktiska STEM programma un robotikas sacensības Rīgas skolām, biedrībām un neatkarīgām komandām. Rīko INIAC un SkillSkolan, tehnoloģiju un komplektu partneris – Blix.'
    ),
    location: 'RIGA, LATVIA',
    audience: 'GRADES 1–9 & GYMNASIUM',
    programmeTitle: enLv('PROGRAMME', 'PROGRAMMA'),
    programmeLinks: [
      { id: 'riga', label: enLv('Home', 'Sākums') },
      { id: 'riga#journey-robokidovation', label: same('RoboKidovation') },
      { id: 'riga#journey-innohack', label: same('Kid & Young InnoHack') },
      { id: 'riga-events', label: enLv('Events', 'Pasākumi') },
      { id: 'riga#season-2026', label: enLv('Sweden 2026', 'Zviedrija 2026') },
      { id: 'riga#teams-final-day', label: enLv('Categories & final day', 'Kategorijas un fināla diena') },
      { id: 'riga-ideas', label: enLv('Ideas & Vote', 'Idejas un balsošana') },
      { id: 'riga-register', label: enLv('Register', 'Reģistrācija') },
    ],
    orgTitle: enLv('ORGANIZATION & CONTACT', 'ORGANIZĀCIJA UN KONTAKTI'),
    orgLinks: [{ id: 'riga#contact-us', label: enLv('Contact us', 'Sazinies ar mums') }],
    email: 'contact@iniac.se',
    orgLines: ['INIAC', 'Riga, Latvia'],
    registerText: enLv(
      'Schools in Riga can register now. Planned: a school-level RoboKidovation event on 6 February 2027 at the International School of Riga.',
      'Rīgas skolas var reģistrēties jau tagad. Plānots: RoboKidovation skolu līmeņa pasākums 2027. gada 6. februārī Rīgas Starptautiskajā skolā.'
    ),
    register: { label: enLv('REGISTER YOUR SCHOOL', 'REĢISTRĒT SKOLU'), target: 'riga-register' },
    copyright: '© 2026 RIGA FUTURE INNOVATORS · INIAC',
    // City admins sign in on the iniac.se dashboard.
    adminHref: 'https://iniac.se/auth',
  },

  volunteerCta: {
    eyebrow: enLv('VOLUNTEERS // RIGA 2027', 'BRĪVPRĀTĪGIE // RĪGA 2027'),
    title: enLv(`Volunteer with ${NAME}`, `Kļūsti par ${NAME} brīvprātīgo`),
    body: enLv(
      'Help us run robotics finals, hackathons and school events across Riga. Pick your role, your time and the events you want to support.',
      'Palīdzi mums rīkot robotikas finālus, hakatonus un skolu pasākumus visā Rīgā. Izvēlies savu lomu, laiku un pasākumus, kurus vēlies atbalstīt.'
    ),
    button: enLv('REGISTER AS A VOLUNTEER', 'PIETEIKTIES KĀ BRĪVPRĀTĪGAJAM'),
  },

  intake: {
    eyebrow: 'OFFICIAL PROGRAM INTAKE // RIGA 2027',
    programmes: [
      {
        id: 'robo',
        title: same('RoboKidovation'),
        subtitle: enLv('School robotics · Grades 1–9 & GYM', 'Skolu robotika · 1.–9. klase un ģimnāzija'),
        date: enLv('6 February 2027 · planned', '2027. gada 6. februāris · plānots'),
        venue: enLv('International School of Riga (ISR)', 'Rīgas Starptautiskā skola (ISR)'),
        image: '/register/robokidovation.jpg',
      },
      {
        id: 'hack',
        title: same('Young Inno Hack'),
        subtitle: enLv('Ideas and squads · Grade 7 to university', 'Idejas un komandas · no 7. klases līdz augstskolai'),
        date: enLv('University Grand Finale under discussion', 'Universitātes lielais fināls tiek apspriests'),
        venue: enLv('Riga · date and venue to be confirmed', 'Rīga · datums un norises vieta tiks precizēti'),
        image: '/register/hackathon.jpg',
      },
      {
        id: 'community',
        title: enLv('Join the Innovation Community', 'Pievienojies inovāciju kopienai'),
        subtitle: enLv('Volunteer, mentor, partner or stay connected.', 'Kļūsti par brīvprātīgo, mentoru vai partneri vai vienkārši paliec saziņā.'),
      },
    ],
    associationContact: 'the organisers',
    // The VFI fees and payment details belong to Västerås.
    showFees: false,
    volunteer: {
      eventOptions: [{ value: 'riga-future-innovators', en: `${NAME} events`, sv: `${NAME} events`, lv: `${NAME} pasākumi` }],
      eyebrow: enLv('OPTION 5 // VOLUNTEER', '5. IESPĒJA // BRĪVPRĀTĪGAIS'),
      intro: enLv(`Help us run ${NAME} events. All fields are required.`, `Palīdzi mums rīkot ${NAME} pasākumus. Visi lauki ir obligāti.`),
      teamName: NAME,
    },
  },
};
