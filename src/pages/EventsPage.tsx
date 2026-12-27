import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, MapPin, Calendar, CheckCircle2 } from 'lucide-react';
import { UPCOMING_EVENTS, UpcomingEvent } from '../data/roboData';
import { VenueBanner } from '../components/VenueBanner';

interface EventsPageProps {
  onNavigateHome: () => void;
  onOpenRegister: () => void;
  /** The register page on the workshop booking, which stays open after the season. */
  onBookWorkshop?: () => void;
  /** The ideas page with the final votes. */
  onNavigateVoting?: () => void;
}

/** The autumn 2026 season ended with the Future InnoHack final on 12 December 2026. From then the page is the season's
 *  record: every event marked completed, no registration buttons, and what can still be booked. */
const SEASON_END = new Date('2026-12-12T23:59:59+01:00');
export const seasonCompleted = (now: number = Date.now()) => now > SEASON_END.getTime();

export const EventsPage: React.FC<EventsPageProps> = ({
  onNavigateHome,
  onOpenRegister,
  onBookWorkshop,
  onNavigateVoting,
}) => {
  const done = seasonCompleted();
  return (
    <div className="w-full min-h-screen bg-white text-[#0A1930] pt-28 pb-24 px-3 sm:px-6 select-none">
      <div className="w-full space-y-16">

        {/* Back Button */}
        <motion.button
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={onNavigateHome}
          className="inline-flex items-center gap-2 text-xs font-mono-code font-bold tracking-wider text-[#006AA7] uppercase hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>BACK TO HOME</span>
        </motion.button>

        {/* ── HEADER ── */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="border-b border-slate-200 pb-12"
        >
          <span className="text-xs font-mono-code font-medium tracking-[0.2em] text-slate-500 uppercase block mb-3">
            VÄSTERÅS TOURNAMENT CALENDAR // AUTUMN 2026
          </span>

          <h1
            className="font-headline font-black uppercase tracking-tight leading-[1.02]"
            style={{ fontSize: 'clamp(3.2rem, 7.5vw, 6.5rem)' }}
          >
            <span className="text-stroke block">{done ? '2026 SEASON' : 'UPCOMING'}</span>
            <span className="text-[#0A1930] block">{done ? 'COMPLETED' : 'EVENTS'}</span>
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slate-600 font-light max-w-2xl leading-relaxed">
            {done
              ? 'The autumn 2026 season in Västerås has ended: qualifiers in participating schools and associations on 12–25 November, the Robo-Sprint City Final at Mälardalen International School (MISV) on 5 December 2026 and the Future InnoHack final presentations at Mälardalen University, Västerås on 12 December 2026. Registration for these events is closed; every registration made is kept.'
              : 'A clear timeline of the autumn season in Västerås: qualifiers in participating schools and associations on 12–25 November, then the Robo-Sprint City Final at Mälardalen International School (MISV) on 5 December 2026 and the Future InnoHack final presentations at Mälardalen University, Västerås on 12 December 2026.'}
          </p>
          {done && (
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={onBookWorkshop ?? onOpenRegister}
                className="bg-[#FFCD00] hover:bg-[#FACC15] text-[#0A1930] font-syne font-black text-xs uppercase tracking-wider py-3.5 px-6 shadow-md flex items-center gap-2 transition-all active:scale-95"
              >
                <span>BOOK A SCHOOL WORKSHOP OR DEMO</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              {onNavigateVoting && (
                <button
                  onClick={onNavigateVoting}
                  className="border border-slate-300 hover:bg-slate-50 text-[#0A1930] font-syne font-black text-xs uppercase tracking-wider py-3.5 px-6 flex items-center gap-2 transition-colors"
                >
                  <span>SEE THE IDEAS AND FINAL VOTES</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </motion.div>

        {/* ── CHRONOLOGICAL EVENT CARDS ── */}
        <div className="space-y-8">

          {/* Pre-Event: School Qualifiers */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="border border-slate-200 bg-[#F8FAFC] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 shadow-sm"
          >
            <div className="lg:col-span-3 space-y-2">
              <span className="inline-block text-xs font-mono-code font-bold text-[#006AA7] uppercase tracking-wider">
                STAGE 01 QUALIFIERS{done && ' · COMPLETED'}
              </span>
              <div className="flex items-center gap-2 text-[#006AA7] pt-2">
                <Calendar className="w-4 h-4" />
                <span className="text-sm font-mono-code font-bold uppercase">12–25 NOVEMBER 2026</span>
              </div>
              <div className="flex items-center gap-2 text-slate-500">
                <MapPin className="w-4 h-4" />
                <span className="text-xs font-mono-code uppercase">IN EACH PARTICIPATING SCHOOL OR ASSOCIATION</span>
              </div>
            </div>

            <div className="lg:col-span-9 space-y-3">
              <h2 className="font-headline font-black text-2xl sm:text-3xl uppercase tracking-tight text-[#0A1930]">
                RoboSkolan In-School Qualifiers
              </h2>
              <p className="text-xs font-mono-code font-bold text-[#006AA7] uppercase tracking-wide">
                10-Session In-School STEM Project Climax
              </p>
              <p className="text-sm text-slate-600 font-light leading-relaxed max-w-2xl">
                Held inside each participating school or association after the 20-hour STEM project. Student teams test their built robots under official 3-minute referee match conditions in the Junior (Grades 3–6) and Senior (Grades 7–9) categories. Up to 4 teams from each participating school or association qualify for the Final. Grades 1–2 take part as participants, not as a competition category.
              </p>
              <div className="pt-2">
                <span className="text-xs font-mono-code font-bold text-[#0A1930] uppercase tracking-wider">
                  Advancement: Up to 4 Teams per School or Association
                </span>
              </div>
            </div>
          </motion.div>

          {/* Event 1: Friday City Final */}
          {UPCOMING_EVENTS.map((event: UpcomingEvent, idx: number) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: idx * 0.1 }}
              className={`border p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 shadow-sm ${
                event.id === 'robokidovation-final'
                  ? 'border-[#006AA7]/40 bg-white'
                  : 'border-slate-200 bg-[#F8FAFC]'
              }`}
            >
              <div className="lg:col-span-3 space-y-2">
                <span className="inline-block text-xs font-mono-code font-bold text-[#0A1930] uppercase tracking-wider">
                  {event.day}
                </span>
                <div className="flex items-center gap-2 text-[#006AA7] pt-2">
                  <Calendar className="w-4 h-4" />
                  <span className="text-sm font-mono-code font-bold uppercase">{event.date}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-500">
                  <MapPin className="w-4 h-4" />
                  <span className="text-xs font-mono-code uppercase">{event.location}</span>
                </div>
              </div>

              <div className="lg:col-span-9 space-y-3">
                <h2 className="font-headline font-black text-2xl sm:text-3xl uppercase tracking-tight text-[#0A1930]">
                  {event.title}
                </h2>
                <p className="text-xs sm:text-sm font-mono-code font-bold text-slate-500 uppercase tracking-wide">
                  {event.subtitle}
                </p>
                <p className="text-sm text-slate-600 font-light leading-relaxed max-w-2xl">
                  {event.description}
                </p>

                {event.curriculumNote && (
                  <p className="text-xs text-slate-500 font-light leading-relaxed max-w-2xl pt-2 border-t border-slate-100">
                    {event.curriculumNote}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
                  {event.categories && (
                    <div className="flex flex-wrap gap-2">
                      {event.categories.map((c) => (
                        <span
                          key={c}
                          className="text-xs font-mono-code font-bold text-[#0A1930] bg-[#F8FAFC] border border-slate-200 px-3 py-1.5 uppercase tracking-wide"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  )}

                  {done ? (
                    <span className="inline-flex items-center gap-2 text-xs font-mono-code font-bold text-slate-600 uppercase tracking-wider py-3.5 px-1">
                      <CheckCircle2 className="w-4 h-4 text-[#006AA7]" aria-hidden="true" />
                      <span>Completed</span>
                    </span>
                  ) : (
                    <button
                      onClick={onOpenRegister}
                      className="bg-[#FFCD00] hover:bg-[#FACC15] text-[#0A1930] font-syne font-black text-xs uppercase tracking-wider py-3.5 px-6 shadow-md flex items-center gap-2 transition-all active:scale-95"
                    >
                      <span>{event.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* ── FINAL VENUE ── */}
        <VenueBanner />

        {/* ── BOTTOM FAQ BANNER ── */}
        <div className="p-8 sm:p-12 bg-[#013A63] text-white text-center space-y-4">
          <h3 className="font-headline font-black text-2xl uppercase tracking-tight">
            {done ? 'Bring Robotics to Your School' : 'Questions About Event Attendance & Schedules?'}
          </h3>
          <p className="text-xs sm:text-sm text-slate-200 font-light max-w-lg mx-auto leading-relaxed">
            {done
              ? 'Schools and associations can still book a hands-on workshop or a demo. Dates for the next season will be published on this site once they are confirmed.'
              : 'School coordinators and parents can register student teams or request spectator passes for the Grand Finale in Västerås.'}
          </p>
          <div className="pt-2">
            <button
              onClick={done ? onBookWorkshop ?? onOpenRegister : onOpenRegister}
              className="bg-[#FFCD00] hover:bg-[#FACC15] text-[#0A1930] font-syne font-black text-xs sm:text-sm uppercase tracking-wider py-3.5 px-8 shadow-md transition-all active:scale-95"
            >
              <span>{done ? 'BOOK A WORKSHOP OR DEMO' : 'REGISTER SCHOOL, ASSOCIATION OR TEAM'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
