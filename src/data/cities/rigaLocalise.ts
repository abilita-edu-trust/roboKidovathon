// Riga's own dates and venues in the built-in programme sections (Find your path, the programme cards,
// teams and the partner strip), which were written for Västerås 2026. Only the built-in defaults change:
// text saved in Riga's Site CMS still wins. Nothing here names a date, venue or partner that Riga's own
// configuration does not already have; everything else is "to be announced".
import type { Bi } from '../../content/core';

const L = (en: string, lv: string): Bi => ({ en, sv: en, lv });

/** Riga's confirmed partners: INIAC organises; SkillSkolan is the education and technology partner. Add a partner
 *  here (or in the Site CMS) only once it is confirmed for Riga. */
export const RIGA_PARTNERS = ['INIAC', 'SkillSkolan'];

const TBA = L('Dates to be announced', 'Datumi tiks paziņoti');
const TO_BE_ANNOUNCED = L('To be announced', 'Tiks paziņots');
const ISR_DATE = L('6 February 2027 · planned', '2027. gada 6. februāris · plānots');
const ISR = L('International School of Riga (ISR)', 'Rīgas Starptautiskā skola (ISR)');
const GRAND_FINALE = L('University Grand Finale under discussion', 'Universitātes lielais fināls tiek apspriests');
const NOT_OPEN = L('Registration opens when the dates are announced', 'Reģistrācija tiks atvērta, kad būs paziņoti datumi');

/** Built-in text (its English) → Riga's. */
const TEXT: Record<string, Bi> = {
  // RoboKidovation: the school-level event at ISR (planned)
  '5 December 2026': ISR_DATE,
  'MISV, Västerås': ISR,
  'Show your robot at MISV, Västerås on 5 December 2026.': L(
    'Show your robot at the school-level event at the International School of Riga, planned for 6 February 2027.',
    'Parādi savu robotu skolu līmeņa pasākumā Rīgas Starptautiskajā skolā, kas plānots 2027. gada 6. februārī.',
  ),
  'Cheer the team on at MISV, Västerås on 5 December 2026.': L(
    'Cheer the team on at the International School of Riga, planned for 6 February 2027.',
    'Atbalsti komandu Rīgas Starptautiskajā skolā – pasākums plānots 2027. gada 6. februārī.',
  ),
  'Teams compete in school on 12–25 November 2026.': L(
    'Teams first compete in school; dates to be announced.',
    'Vispirms komandas sacenšas skolā; datumi tiks paziņoti.',
  ),
  'Up to 4 teams per school compete at MISV on 5 December 2026.': L(
    'Your best teams compete at the International School of Riga, planned for 6 February 2027.',
    'Jūsu labākās komandas sacenšas Rīgas Starptautiskajā skolā – pasākums plānots 2027. gada 6. februārī.',
  ),
  '1–14 October 2026': TO_BE_ANNOUNCED,
  '15–28 October 2026': TO_BE_ANNOUNCED,
  '29 October – 11 November 2026': TO_BE_ANNOUNCED,
  '12–25 November 2026': TO_BE_ANNOUNCED,
  '26 November – 4 December 2026': TO_BE_ANNOUNCED,
  'Västerås Future Innovators Final': L('Riga school-level event', 'Rīgas skolu līmeņa pasākums'),
  'From school workshops and internal competitions, up to **4 teams** from each participating school or association qualify for the Västerås RoboKidovation Final on **5 December 2026**.': L(
    'From school workshops and internal competitions, the best teams go on to the school-level event at the International School of Riga, planned for **6 February 2027**.',
    'Pēc skolu darbnīcām un iekšējām sacensībām labākās komandas piedalās skolu līmeņa pasākumā Rīgas Starptautiskajā skolā, kas plānots **2027. gada 6. februārī**.',
  ),
  'Primary, Middle, and Secondary schools, and educational associations across Sweden.': L(
    'Primary, middle and secondary schools, and educational associations.',
    'Sākumskolas, pamatskolas un vidusskolas, kā arī izglītības biedrības.',
  ),

  // Future InnoHack: no Riga dates yet; the University Grand Finale is under discussion
  '5–12 December 2026': TBA,
  '10–12 December 2026': GRAND_FINALE,
  '12 December 2026': L('Under discussion', 'Tiek apspriests'),
  'Mälardalen University, Västerås': L('University Grand Finale · Riga', 'Universitātes lielais fināls · Rīga'),
  'Start at MISV · Final at Mälardalen University': L('Riga · venue to be confirmed', 'Rīga · norises vieta tiks precizēta'),
  'Final at Mälardalen University, Västerås': L('Riga · date and venue to be confirmed', 'Rīga · datums un norises vieta tiks precizēti'),
  'Grand Finale': L('Final', 'Fināls'),
  'Five teams of four': L('Teams of four', 'Četru dalībnieku komandas'),
  'Present at a university': L('Present your idea at the final', 'Prezentē savu ideju finālā'),
  'For grades 3–9. Sign up on your own or with up to three friends. We form five teams of four, each team gets a challenge, and mentors help you build and present your solution. Free, for up to 20 children.': L(
    'For grades 3–9. Sign up on your own or with up to three friends. We form teams of four, each team gets a challenge, and mentors help you build and present your solution. Dates, places and cost in Riga will be announced.',
    'No 3. līdz 9. klasei. Piesakies viens pats vai kopā ar līdz trim draugiem. Mēs izveidojam četru dalībnieku komandas, katra komanda saņem izaicinājumu, un mentori palīdz izveidot un prezentēt risinājumu. Datumi, vietu skaits un dalības maksa Rīgā tiks paziņoti.',
  ),
  '5 December, 11:00–12:00 at MISV: meet your team, get your challenge and learn NABC.': L(
    'Meet your team, get your challenge and learn NABC.',
    'Iepazīsti savu komandu, saņem izaicinājumu un apgūsti NABC.',
  ),
  '7 December, 17:30–18:30 online: understand the problem and what the customer needs.': L(
    'Understand the problem and what the customer needs.',
    'Izproti problēmu un to, kas vajadzīgs klientam.',
  ),
  '9 December, 17:30–18:30 online: show a sketch or first prototype, the benefits and what already exists.': L(
    'Show a sketch or first prototype, the benefits and what already exists.',
    'Parādi skici vai pirmo prototipu, ieguvumus un to, kas jau pastāv.',
  ),
  '11 December, 17:30–18:30 online: practise your NABC pitch and get feedback from your mentor.': L(
    'Practise your NABC pitch and get feedback from your mentor.',
    'Trenē savu NABC prezentāciju un saņem mentora atsauksmes.',
  ),
  '12 December from the morning at MDU: finish, present, and celebrate at the closing ceremony and awards.': L(
    'Finish, present, and celebrate at the closing ceremony and awards.',
    'Pabeidz darbu, prezentē un svini noslēguma ceremonijā un apbalvošanā.',
  ),
  'Free, 10–12 December 2026: online kickoff, flexible teamwork with online checkpoints, then a hybrid finale at MDU or online. 50 places on campus and 25 online (then a waiting list), up to 15 teams. Register by 7 December 2026.': L(
    'For gymnasium and university students and professionals: a kickoff, teamwork with mentors, then a final where teams pitch to a jury. A University Grand Finale in Riga is under discussion; dates, venue and places will be announced.',
    'Ģimnāzistiem, studentiem un profesionāļiem: atklāšana, komandas darbs ar mentoriem un fināls, kurā komandas prezentē risinājumu žūrijai. Tiek apspriests Universitātes lielais fināls Rīgā; datumi, norises vieta un vietu skaits tiks paziņoti.',
  ),
  'Hybrid (online 10–11 December, at MDU on 12 December) or fully online.': L(
    'How you can take part (on site or online) will be announced with the dates.',
    'Dalības veids (klātienē vai tiešsaistē) tiks paziņots kopā ar datumiem.',
  ),
  'A first and an optional second: AI Apps & Fan Engagement, Smart Systems & Automation, or Circular Battery & Sustainability. Or be open to any theme.': L(
    'Choose the themes you want to work on. The Riga themes will be announced with the dates.',
    'Izvēlies tēmas, ar kurām vēlies strādāt. Rīgas tēmas tiks paziņotas kopā ar datumiem.',
  ),
  'Online kickoff on 10 December, 17:00–18:30; flexible teamwork with online checkpoints on 11 December.': L(
    'A kickoff, then teamwork with checkpoints and mentors.',
    'Atklāšana, pēc tam komandas darbs ar starpposmiem un mentoriem.',
  ),
  'Hybrid finale on 12 December 2026, 09:00–17:00: at MDU or online.': L(
    'Pitch your solution to the jury at the final.',
    'Prezentē savu risinājumu žūrijai finālā.',
  ),
  'Three innovation themes': L('Innovation themes', 'Inovāciju tēmas'),
  'AI Apps & Fan Engagement · Smart Systems & Automation · Circular Battery & Sustainability. You choose two when you register; detailed problem statements come at the kickoff.': L(
    'The Riga themes will be announced with the dates.',
    'Rīgas tēmas tiks paziņotas kopā ar datumiem.',
  ),
  'Solve one of six company challenges, alone or in a team.': L('Solve a real challenge, alone or in a team.', 'Atrisini reālu izaicinājumu – viens pats vai komandā.'),
  'Kid InnoHack: grades 3–9 in five teams of four, 5–12 December.': L(
    'Kid InnoHack: grades 3–9, in teams of four. Dates to be announced.',
    'Kid InnoHack: 3.–9. klase, četru dalībnieku komandās. Datumi tiks paziņoti.',
  ),
  'Young InnoHack: gymnasium, university and professionals, three themes, hybrid or online, 10–12 December.': L(
    'Young InnoHack: gymnasium, university and professionals. A University Grand Finale is under discussion.',
    'Young InnoHack: ģimnāzisti, studenti un profesionāļi. Tiek apspriests Universitātes lielais fināls.',
  ),
  'Free participation. Final presentations for both tracks on **12 December 2026** at Mälardalen University, Västerås.': L(
    'A **University Grand Finale** in Riga is under discussion. Dates and venue will be announced.',
    'Tiek apspriests **Universitātes lielais fināls** Rīgā. Datumi un norises vieta tiks paziņoti.',
  ),

  // Programme strip
  '// VÄSTERÅS FUTURE INNOVATORS 2026': L('// RIGA FUTURE INNOVATORS 2027', '// RĪGA FUTURE INNOVATORS 2027'),
  'VÄSTERÅS | 5–12 DECEMBER 2026': L('RIGA, LATVIA | 2027', 'RĪGA, LATVIJA | 2027'),
  'VÄSTERÅS | 5 & 11–12 DECEMBER 2026': L('RIGA, LATVIA | 2027', 'RĪGA, LATVIJA | 2027'),

  // Teams
  'RoboKidovation 2026': L('RoboKidovation Riga 2027', 'RoboKidovation Rīga 2027'),
  'Teams form in Nov, week 1': L('Teams form at the first workshop', 'Komandas veidojas pirmajā darbnīcā'),
  'At the first workshop, balanced by age, experience and gender.': L('Balanced by age, experience and gender.', 'Līdzsvarotas pēc vecuma, pieredzes un dzimuma.'),
  'Teams will be formed during the first workshop in the first week of November.': L(
    'Teams will be formed during the first workshop.',
    'Komandas tiks izveidotas pirmās darbnīcas laikā.',
  ),
  // The Swedish curriculum (Lgr22) is not Riga's: the wording Riga's Site CMS content already uses.
  'Lgr22-aligned workshops with kits and instructors, leading to an inter-school final for your best teams.': L(
    'Curriculum-aligned workshops with kits and instructors, leading to an inter-school final for your best teams.',
    'Mācību saturam atbilstošas darbnīcas ar komplektiem un instruktoriem, kas noslēdzas ar starpskolu finālu jūsu labākajām komandām.',
  ),
  'Plan with Lgr22': L('Plan with the curriculum', 'Plāno atbilstoši mācību saturam'),
  'Connect learning to LGR22': L('Connect learning to the curriculum', 'Saisti mācīšanos ar mācību saturu'),
  'Lgr22 curriculum-aligned robotics demos and 20-hour STEM workshops delivered straight to your school.': L(
    'Curriculum-aligned robotics demos and 20-hour STEM workshops delivered straight to your school.',
    'Mācību saturam atbilstošas robotikas demonstrācijas un 20 stundu STEM darbnīcas tieši jūsu skolā.',
  ),
  'Lgr22 Aligned': L('Curriculum aligned', 'Atbilst mācību saturam'),
};

const isBi = (v: unknown): v is Bi =>
  !!v && typeof v === 'object' && !Array.isArray(v) && typeof (v as Bi).en === 'string' &&
  Object.keys(v).every((k) => k === 'en' || k === 'sv' || k === 'lv');

const replaceText = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(replaceText);
  if (isBi(v)) return TEXT[v.en] ?? v;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, replaceText(x)]));
  return v;
};

type Obj = Record<string, unknown>;
const row = (date: Bi, activity: Bi, detail: Bi) => ({ date, activity, detail });
/** Kid InnoHack's five sessions, the same format as in Sweden, without dates or times. */
const session = (key: string, title: Bi, place: Bi, online: boolean, detail: Bi) => ({
  key, date: L('Date to be announced', 'Datums tiks paziņots'), weekday: L('', ''), time: L('', ''), place, online, title, detail,
});
const RIGA = L('Riga', 'Rīga');
const ONLINE = L('Online', 'Tiešsaistē');
const KID_SESSIONS = [
  session('s1', L('Kickoff', 'Atklāšana'), RIGA, false, L(
    'The challenges are released and the teams are formed. You learn NABC and start to understand your problem.',
    'Tiek paziņoti izaicinājumi un izveidotas komandas. Jūs apgūstat NABC un sākat izprast savu problēmu.',
  )),
  session('s2', L('Checkpoint 1', 'Starpposms 1'), ONLINE, true, L(
    'Understand the problem and what the customer needs.', 'Izprotiet problēmu un to, kas vajadzīgs klientam.',
  )),
  session('s3', L('Checkpoint 2', 'Starpposms 2'), ONLINE, true, L(
    'Show a sketch or a first prototype, the benefits, and what already exists.', 'Parādiet skici vai pirmo prototipu, ieguvumus un to, kas jau pastāv.',
  )),
  session('s4', L('Checkpoint 3', 'Starpposms 3'), ONLINE, true, L(
    'Practise your NABC pitch, get feedback from your mentor and get ready for the final.',
    'Trenējiet savu NABC prezentāciju, saņemiet mentora atsauksmes un sagatavojieties finālam.',
  )),
  session('s5', L('Final', 'Fināls'), RIGA, false, L(
    'Finish your prototype and presentation, present your idea, then the closing ceremony and awards.',
    'Pabeidziet prototipu un prezentāciju, prezentējiet savu ideju, pēc tam – noslēguma ceremonija un apbalvošana.',
  )),
];

/** Kid and Young InnoHack: Riga's (unannounced) programme in place of Västerås's dated one. */
function localiseTrack(t: Obj): Obj {
  const highlights = ((t.highlights as Bi[]) ?? []).filter((h) => !/^(Free|\d+ on campus|Up to \d+ teams)/.test(h.en));
  if (t.id === 'kid') {
    return {
      ...t,
      highlights,
      closedMessage: NOT_OPEN,
      // No Kid InnoHack ideas form in Riga until its dates are announced.
      audiences: ((t.audiences as Obj[]) ?? []).map((a) => ({ ...a, secondaryCta: { label: L('', ''), href: '' } })),
      schedule: [row(TBA, L('Kickoff, three checkpoints and a final', 'Atklāšana, trīs starpposmi un fināls'),
        L('The Riga dates and venue will be announced here.', 'Rīgas datumi un norises vieta tiks paziņoti šeit.'))],
      facts: [
        { label: L('Who', 'Kam'), value: L('Grades 3–9', '3.–9. klase') },
        { label: L('Teams', 'Komandas'), value: L('Teams of four', 'Četru dalībnieku komandas') },
        { label: L('Dates', 'Datumi'), value: TO_BE_ANNOUNCED },
      ],
      sessions: KID_SESSIONS,
    };
  }
  if (t.id === 'young') {
    return {
      ...t,
      highlights,
      closedMessage: NOT_OPEN,
      schedule: [row(TBA, L('Kickoff, teamwork with mentors and the final', 'Atklāšana, komandas darbs ar mentoriem un fināls'),
        L('A University Grand Finale in Riga is under discussion. Dates and venue will be announced here.',
          'Tiek apspriests Universitātes lielais fināls Rīgā. Datumi un norises vieta tiks paziņoti šeit.'))],
    };
  }
  return t;
}

/** Riga's version of a built-in section (see SiteConfig.localise). */
export function localiseForRiga(type: string, data: unknown): unknown {
  const d = replaceText(data) as Obj;
  if (!d || typeof d !== 'object') return d;
  switch (type) {
    case 'partners':
      // Only Riga's confirmed partners: never the Västerås ones, nor any not yet confirmed for Riga.
      return { ...d, logos: ((d.logos as { name: string }[]) ?? []).filter((l) => RIGA_PARTNERS.includes(l.name)) };
    case 'journey':
      return {
        ...d,
        programmes: ((d.programmes as Obj[]) ?? []).map((p) =>
          Array.isArray(p.tracks) ? { ...p, tracks: (p.tracks as Obj[]).map(localiseTrack) } : p,
        ),
      };
    case 'experience':
      return {
        ...d,
        venues: [
          { label: L('RoboKidovation · school-level event (planned)', 'RoboKidovation · skolu līmeņa pasākums (plānots)'), name: ISR, detail: ISR_DATE, image: '', theme: 'robo' },
          { label: L('Future InnoHack · University Grand Finale', 'Future InnoHack · Universitātes lielais fināls'), name: L('To be confirmed', 'Tiks precizēts'), detail: GRAND_FINALE, image: '', theme: 'hack' },
        ],
      };
    default:
      return d;
  }
}
