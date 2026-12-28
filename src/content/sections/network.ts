// Home sections shared by vfi.iniac.se and riga.iniac.se: the 2026 season in Sweden, Riga 2027, and the
// opportunities for schools, universities, sponsors and industry. Their events come from content/network.ts
// (one list for both sites); their headings and texts are edited per site in the Site CMS. The photos and videos
// of the 2026 season are edited once, in vfi's "season-2026" section, and shown on both sites.
import type { SiteConfig } from '../../context/SiteContext';
import { pathForRoute } from '../../lib/routes';
import { tri, networkSiteOf, type NetworkSite } from '../network';
import type { Bi } from '../core';
import type { ReadMoreData } from './simple';

/** A photo or video from the 2026 season. Shown only when approved and it has a photo or video. */
export interface SeasonHighlight {
  title: Bi;
  caption: Bi;
  /** Photo (uploaded in the Site CMS; keep it under 500 KB). */
  image: string;
  /** Video link (YouTube or Vimeo); not uploaded. */
  video: string;
  /** Approved for publication: consent checked for everyone shown, no pupils' names. Off by default. */
  approved: boolean;
}

/** The highlights the public sees: approved, with a photo or video. */
export const publicHighlights = (list: SeasonHighlight[]): SeasonHighlight[] =>
  list.filter((h) => h && h.approved === true && (h.image || h.video));

/**
 * The highlights a site shows. They are kept once, in vfi's season section in the Site CMS: vfi shows its own, and
 * every other site (Riga, any later region) shows vfi's while vfi shows that section; its own list is not used.
 * Only approved items with a photo or video.
 */
export function sharedHighlights(
  siteKey: string,
  own: SeasonHighlight[],
  vfiSections: readonly { type?: string; visible?: boolean; data?: unknown }[],
): SeasonHighlight[] {
  if (siteKey === 'vfi') return publicHighlights(own);
  const shared = vfiSections.find((s) => s.type === 'season-2026');
  const gallery = (shared?.data as { gallery?: unknown } | undefined)?.gallery;
  return shared && shared.visible !== false && Array.isArray(gallery) ? publicHighlights(gallery as SeasonHighlight[]) : [];
}

export interface SeasonData {
  eyebrow: Bi;
  title: Bi;
  intro: Bi;
  galleryTitle: Bi;
  galleryEmpty: Bi;
  /** Edited on vfi only; Riga shows vfi's list. */
  gallery: SeasonHighlight[];
  watchVideo: Bi;
  /** The completed-events archive: labels under each event. */
  photosLabel: Bi;
  videosLabel: Bi;
  resultsLabel: Bi;
  cityPageLabel: Bi;
  first: Bi;
  second: Bi;
  third: Bi;
  /** Season figures, shown in their year once a value is entered (empty values stay hidden). */
  impactTitle: Bi;
  impact: { year: string; label: Bi; value: Bi }[];
}

export interface Riga2027Data {
  eyebrow: Bi;
  title: Bi;
  intro: Bi;
  programmesTitle: Bi;
  programmes: { id: 'robo' | 'kid' | 'young'; status: Bi; text: Bi }[];
  registerSchool: Bi;
  bookWorkshop: Bi;
  partner: Bi;
  /** vfi only: the button to the Riga site. */
  visit: Bi;
}

const BLANK_HIGHLIGHT: SeasonHighlight = { title: tri('', '', ''), caption: tri('', '', ''), image: '', video: '', approved: false };

export const seasonDefaults = (c: SiteConfig): SeasonData => {
  // Every site but vfi (Riga, and any later region) labels these as events that took place in Sweden.
  const riga = networkSiteOf(c.nav.homeRoute) !== 'vfi';
  return {
    eyebrow: riga
      ? tri('OUR SWEDISH JOURNEY · 2026', 'VÅR RESA I SVERIGE · 2026', 'MŪSU CEĻŠ ZVIEDRIJĀ · 2026')
      : tri('OUR JOURNEY', 'VÅR RESA', 'MŪSU CEĻŠ'),
    title: riga
      ? tri('Future Innovators 2026 in Sweden', 'Future Innovators 2026 i Sverige', 'Future Innovators 2026 Zviedrijā')
      : tri('Completed events', 'Genomförda evenemang', 'Notikušie pasākumi'),
    intro: riga
      ? tri(
          'Before Riga, Future Innovators ran in Sweden. These three events took place in Eskilstuna and Västerås, Sweden, with Swedish schools, venues and partners.',
          'Före Riga genomfördes Future Innovators i Sverige. De här tre evenemangen ägde rum i Eskilstuna och Västerås, med svenska skolor, platser och partner.',
          'Pirms Rīgas Future Innovators norisinājās Zviedrijā. Šie trīs pasākumi notika Eskilstunā un Vesterosā, Zviedrijā, ar Zviedrijas skolām, norises vietām un partneriem.',
        )
      : tri(
          'Every season stays online, by year, country, city and venue, with photos, videos and results under each event.',
          'Varje säsong finns kvar här, efter år, land, stad och plats, med bilder, filmer och resultat under varje evenemang.',
          'Katra sezona paliek šeit pēc gada, valsts, pilsētas un norises vietas, ar foto, video un rezultātiem pie katra pasākuma.',
        ),
    galleryTitle: tri('Highlights', 'Höjdpunkter', 'Spilgtākie mirkļi'),
    galleryEmpty: tri(
      'Approved photos and videos from the 2026 events will appear here.',
      'Godkända bilder och filmer från evenemangen 2026 visas här.',
      'Šeit būs redzami apstiprināti 2026. gada pasākumu foto un video.',
    ),
    gallery: [BLANK_HIGHLIGHT],
    watchVideo: tri('Watch the video', 'Se filmen', 'Skatīties video'),
    photosLabel: tri('Photos', 'Bilder', 'Foto'),
    videosLabel: tri('Videos', 'Filmer', 'Video'),
    resultsLabel: tri('Results', 'Resultat', 'Rezultāti'),
    cityPageLabel: tri('{city} page', 'Sidan för {city}', '{city} lapa'),
    first: tri('1st', '1:a', '1. vieta'),
    second: tri('2nd', '2:a', '2. vieta'),
    third: tri('3rd', '3:e', '3. vieta'),
    impactTitle: tri('What the {year} season achieved', 'Det här blev säsongen {year}', 'Ko sasniedza {year}. gada sezona'),
    impact: [
      { year: '2026', label: tri('Schools', 'Skolor', 'Skolas'), value: tri('', '', '') },
      { year: '2026', label: tri('Teams', 'Lag', 'Komandas'), value: tri('', '', '') },
      { year: '2026', label: tri('Pupils taking part', 'Deltagande elever', 'Skolēni, kas piedalījās'), value: tri('', '', '') },
      { year: '2026', label: tri('Ideas submitted', 'Inskickade idéer', 'Iesniegtās idejas'), value: tri('', '', '') },
    ],
  };
};

export const riga2027Defaults = (c: SiteConfig): Riga2027Data => {
  const onRiga = networkSiteOf(c.nav.homeRoute) === 'riga';
  return {
    eyebrow: onRiga
      ? tri('RIGA, LATVIA · 2027', 'RIGA, LETTLAND · 2027', 'RĪGA, LATVIJA · 2027')
      : tri('NEXT · RIGA, LATVIA 2027', 'NÄSTA · RIGA, LETTLAND 2027', 'NĀKAMAIS · RĪGA, LATVIJA 2027'),
    title: tri('Riga Future Innovators 2027', 'Riga Future Innovators 2027', 'Riga Future Innovators 2027'),
    intro: tri(
      'The same three programmes, now for schools in Riga: a school-level RoboKidovation event at the International School of Riga, school workshops, and a University Grand Finale under discussion.',
      'Samma tre program, nu för skolor i Riga: ett RoboKidovation-evenemang på skolnivå på International School of Riga, skolworkshoppar och en stor final på universitet som diskuteras.',
      'Tās pašas trīs programmas, tagad Rīgas skolām: RoboKidovation skolu līmeņa pasākums Rīgas Starptautiskajā skolā, skolu darbnīcas un universitātes lielais fināls, kas vēl tiek apspriests.',
    ),
    programmesTitle: tri('Three programmes', 'Tre program', 'Trīs programmas'),
    programmes: [
      {
        id: 'robo',
        status: tri('Planned · 6 February 2027', 'Planerat · 6 februari 2027', 'Plānots · 2027. gada 6. februāris'),
        text: tri(
          'Robotics for school teams: workshops, then a school-level competition at the International School of Riga.',
          'Robotik för skollag: workshoppar, sedan en tävling på skolnivå på International School of Riga.',
          'Robotika skolu komandām: darbnīcas, pēc tam skolu līmeņa sacensības Rīgas Starptautiskajā skolā.',
        ),
      },
      {
        id: 'kid',
        status: tri('Dates to be announced', 'Datum meddelas senare', 'Datumi tiks paziņoti'),
        text: tri(
          'Children develop their own idea for a problem they care about.',
          'Barn utvecklar en egen idé om ett problem de bryr sig om.',
          'Bērni izstrādā savu ideju problēmai, kas viņiem rūp.',
        ),
      },
      {
        id: 'young',
        status: tri('University Grand Finale under discussion', 'Stor final på universitet diskuteras', 'Universitātes lielais fināls tiek apspriests'),
        text: tri(
          'Students and young innovators solve real challenges with mentors.',
          'Elever och unga innovatörer löser verkliga utmaningar med mentorer.',
          'Skolēni un jaunie inovatori kopā ar mentoriem risina reālus izaicinājumus.',
        ),
      },
    ],
    registerSchool: tri('Register your school', 'Anmäl din skola', 'Reģistrēt savu skolu'),
    bookWorkshop: tri('Book a school workshop', 'Boka en skolworkshop', 'Pieteikt skolas darbnīcu'),
    partner: tri('Partner, sponsor or mentor', 'Partner, sponsor eller mentor', 'Partneris, atbalstītājs vai mentors'),
    visit: tri('Visit Riga Future Innovators', 'Besök Riga Future Innovators', 'Apmeklēt Riga Future Innovators'),
  };
};

/** Schools, universities, sponsors and industry: each card opens the site's own form (its register route), so
 *  enquiries are recorded for that site's city. */
export const opportunitiesDefaults = (c: SiteConfig): ReadMoreData => {
  const site: NetworkSite = networkSiteOf(c.nav.homeRoute) ?? 'vfi';
  const reg = (tab: string) => `${pathForRoute(c.nav.registerRoute)}?tab=${tab}`;
  return {
    eyebrow: site === 'riga'
      ? tri('GET INVOLVED · RIGA 2027', 'VAR MED · RIGA 2027', 'IESAISTIES · RĪGA 2027')
      : tri('GET INVOLVED · 2027', 'VAR MED · 2027', 'IESAISTIES · 2027'),
    title: tri('Opportunities', 'Möjligheter', 'Iespējas'),
    links: [
      {
        icon: 'School',
        title: tri('Schools', 'Skolor', 'Skolas'),
        text: tri('Book a robotics workshop or demo, then bring your teams to RoboKidovation.', 'Boka en robotworkshop eller demo och ta sedan med era lag till RoboKidovation.', 'Piesakiet robotikas darbnīcu vai demonstrāciju un pēc tam vediet savas komandas uz RoboKidovation.'),
        href: reg('workshop'),
      },
      {
        icon: 'GraduationCap',
        title: tri('Universities', 'Universitet', 'Universitātes'),
        text: site === 'riga'
          ? tri('A University Grand Finale is under discussion. Host it, or bring student mentors.', 'En stor final på universitet diskuteras. Var värd eller bidra med studentmentorer.', 'Tiek apspriests universitātes lielais fināls. Uzņemiet to vai iesaistiet studentus kā mentorus.')
          : tri('Host a final, bring student mentors or a research challenge.', 'Var värd för en final, bidra med studentmentorer eller en forskningsutmaning.', 'Uzņemiet finālu, iesaistiet studentus kā mentorus vai piedāvājiet pētniecības izaicinājumu.'),
        href: reg('partner'),
      },
      {
        icon: 'Handshake',
        title: tri('Sponsors', 'Sponsorer', 'Atbalstītāji'),
        text: tri('Support robotics kits for schools, prizes or an event day.', 'Stöd robotkit till skolor, priser eller en evenemangsdag.', 'Atbalstiet robotikas komplektus skolām, balvas vai pasākuma dienu.'),
        href: reg('partner'),
      },
      {
        icon: 'Lightbulb',
        title: tri('Industry and mentors', 'Näringsliv och mentorer', 'Nozare un mentori'),
        text: tri('Bring a real challenge for the InnoHack teams, or mentor them.', 'Bidra med en verklig utmaning till InnoHack-lagen, eller var mentor.', 'Piedāvājiet reālu izaicinājumu InnoHack komandām vai kļūstiet par to mentoru.'),
        href: reg('mentor'),
      },
    ],
  };
};
