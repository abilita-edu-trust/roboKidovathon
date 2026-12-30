import { lazy, Suspense, useState, useEffect, useCallback, useMemo } from 'react';
import { Navbar } from './components/Navbar';
import { RefWorkflowMindMap } from './components/RefWorkflowMindMap';
import { RefTrackComparison } from './components/RefTrackComparison';
import { RefKioskShowcase } from './components/RefKioskShowcase';
import { RefCompetitionFlow } from './components/RefCompetitionFlow';
import { VotePrompt } from './components/VotePrompt';
import { RefWorkshopTapeBanner } from './components/RefWorkshopTapeBanner';
import { RefFooter } from './components/RefFooter';
import { TeamContact } from './components/TeamContact';
import { ParticipationFees } from './components/ParticipationFees';
import { RoboKidoTeamsFinalDay } from './components/RoboKidoTeamsFinalDay';
import { teamsDefaults } from './content/sections/teams';

import { ChallengesPage } from './pages/ChallengesPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { WorkflowPage } from './pages/WorkflowPage';
import { ForSchoolsPage } from './pages/ForSchoolsPage';
import { AboutPage } from './pages/AboutPage';
import { Lgr22Page } from './pages/Lgr22Page';
import { EventsPage } from './pages/EventsPage';
import { IntakeRegisterPage, IntakeProgramTab } from './pages/IntakeRegisterPage';
import { REGISTER_TABS } from './pages/register/flow';
import { IdeasVotingPage } from './pages/IdeasVotingPage';
import { cityPageFor } from './components/city/citySites';
import { CityPage } from './components/city/CityPage';
import { GuardianConfirmPage } from './pages/GuardianConfirmPage';
import { PrivacyNoticePage } from './pages/PrivacyNoticePage';
import { WinterSplashPage } from './pages/WinterSplashPage';
import { WinterSplashPrivacyPage } from './pages/WinterSplashPrivacyPage';
import { InnohackProvider, innohackTracksFrom } from './content/innohackContext';
import { SITE_META } from './data/siteMeta';
import { SiteProvider, VFI_SITE } from './context/SiteContext';
import { HomeSections, type SectionEnv } from './content/registry';
import { useSiteDocument } from './content/useSiteDocument';
import { applyFrame } from './content/sections/frame';

import { EventDeckModal } from './components/EventDeckModal';
import { PartnerPreviewModal } from './components/PartnerPreviewModal';
import type { PartnerLogo } from './data/roboData';
import { RoboCursor } from './components/RoboCursor';
import { useLanguage, useSiteLanguage } from './context/LanguageContext';
import { hrefToTarget, initialRouteFromLocation, isExternalHref, pathForRoute, routeFromPath } from './lib/routes';

const RoboSprintScoreboard = lazy(() => import('./pages/RoboSprintScoreboard'));
const ROBO_SPRINT_META = { title: 'Robo Sprint Scoring | RoboKidovation', description: 'Live RoboKidovation standings and match results.' };

/** The INIAC Admin Panel's sign-in (the city sites' footers link here too). */
const ADMIN_PANEL_URL = 'https://iniac.se/auth';

/** The VFI register page and the RoboHack city register pages (e.g. 'vxo-register'). */
const isRegisterRoute = (route: string) => route === 'register' || route.endsWith('-register');
/** A valid ?tab= opens that form; anything else starts the register wizard at step 1 (null). */
const toRegisterTab = (tab: string | null): IntakeProgramTab | null =>
  REGISTER_TABS.includes(tab as IntakeProgramTab) ? (tab as IntakeProgramTab) : null;

const scrollToSection = (id: string) => {
  // Parts of a page that open something for a section (e.g. Find Your Path's "#innohack-kid" track) hear about it.
  window.dispatchEvent(new CustomEvent('site-section', { detail: id }));
  // Wait for the newly routed page to render before scrolling.
  setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
};

export function App() {
  const { language } = useLanguage();
  const [initial] = useState(initialRouteFromLocation);
  const [currentRoute, setCurrentRoute] = useState<string>(initial.route);
  const [registerInitialTab, setRegisterInitialTab] = useState<IntakeProgramTab | null>(() => toRegisterTab(initial.tab));
  const [isDeckOpen, setIsDeckOpen] = useState<boolean>(false);
  const [previewPartner, setPreviewPartner] = useState<{ name: string; url: string; role?: string } | null>(null);

  const handleSelectPartner = (partner: PartnerLogo) => {
    if (partner.url) {
      setPreviewPartner({ name: partner.name, url: partner.url, role: partner.role });
    }
  };


  // Rewrite legacy `?route=` links to their real path once, keeping other params (e.g. ?idea=).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('route')) return;
    params.delete('route');
    if (isRegisterRoute(initial.route) && initial.tab) params.set('tab', initial.tab);
    const query = params.toString();
    window.history.replaceState(null, '', pathForRoute(initial.route) + (query ? `?${query}` : '') + window.location.hash);
  }, [initial]);

  // Browser back / forward.
  useEffect(() => {
    const onPopState = () => {
      const route = routeFromPath(window.location.pathname);
      if (isRegisterRoute(route)) {
        setRegisterInitialTab(toRegisterTab(new URLSearchParams(window.location.search).get('tab')));
      }
      setCurrentRoute(route);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Tab title and description of the site the page belongs to (vfi, a city site, or IBK);
  // the built page per site carries the same text for link previews.
  const pageMeta = currentRoute === 'robo-sprint-scoring'
    ? ROBO_SPRINT_META : cityPageFor(currentRoute)?.city.meta ?? SITE_META.vfi;
  useEffect(() => {
    document.title = pageMeta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', pageMeta.description);
  }, [pageMeta]);

  // Deep links to a section, e.g. /#contact.
  useEffect(() => {
    if (window.location.hash) scrollToSection(window.location.hash.slice(1));
  }, []);

  /** Navigate to a route id, optionally with a register tab or a `route#section` anchor. */
  const handleNavigate = useCallback((target: string, tab?: IntakeProgramTab) => {
    const [route, section] = target.split('#');
    if (tab) setRegisterInitialTab(tab);
    else if (isRegisterRoute(route)) setRegisterInitialTab(null);

    const query = isRegisterRoute(route) && tab ? `?tab=${tab}` : '';
    const url = pathForRoute(route) + query + (section ? `#${section}` : '');
    if (url !== window.location.pathname + window.location.search + window.location.hash) {
      window.history.pushState(null, '', url);
    }
    setCurrentRoute(route);

    if (section) scrollToSection(section);
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openRegister = () => handleNavigate('register');

  const goToVote = () => handleNavigate('future-innovators#vote-ideas');

  /** Follows a link from the Site CMS: a page of this site, or https:, mailto:, tel:. */
  const goHref = useCallback(
    (href: string) => {
      if (!href) return;
      if (isExternalHref(href)) {
        if (/^https?:/i.test(href)) window.open(href, '_blank', 'noopener,noreferrer');
        else window.location.href = href;
        return;
      }
      const { target, tab } = hrefToTarget(href);
      handleNavigate(target, REGISTER_TABS.includes(tab as IntakeProgramTab) ? (tab as IntakeProgramTab) : undefined);
    },
    [handleNavigate]
  );

  // City sites (vxo.iniac.se, esk.iniac.se: /<city>, /<city>/register, /<city>/ideas) use
  // the same components as VFI; their site settings give them their name, routes and city.
  const cityPage = cityPageFor(currentRoute);
  const homeCity = cityPage?.city;
  const baseSite = homeCity ? homeCity.site : VFI_SITE;
  const sectionEnv: SectionEnv = {
    siteKey: homeCity ? homeCity.route : 'vfi',
    config: baseSite,
    city: homeCity,
    navigate: handleNavigate,
    register: (tab) => handleNavigate(baseSite.nav.registerRoute, tab),
    ideas: () => handleNavigate(homeCity ? `${homeCity.route}-ideas` : 'ideas'),
    go: goHref,
    selectPartner: handleSelectPartner,
  };
  // The language switch offers this site's second language (Latvian on Riga, else Swedish).
  useSiteLanguage(baseSite.secondLanguage ?? 'sv');
  // The site's CMS document (iniac.se Site CMS) over its built-in defaults.
  const { sections, pages, ready } = useSiteDocument(sectionEnv);
  // Future InnoHack's tracks from the same document, for the programme section's cards and the register page.
  const innohackTracks = useMemo(() => innohackTracksFrom(sections), [sections]);
  const fadeIn = `transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`;
  // Header and footer from the same document, on every page of the site.
  const site = useMemo(() => {
    const frame = applyFrame(baseSite, sections, language);
    if (homeCity || frame.nav.links.some(({ id }) => id === 'robo-sprint-scoring')) return frame;
    return { ...frame, nav: { ...frame.nav, links: [...frame.nav.links, { id: 'robo-sprint-scoring', label: { en: 'Live scoring', sv: 'Livepoäng' } }] } };
  }, [baseSite, homeCity, sections, language]);
  /** Header/footer links may point to other sites. */
  const navigateOrOpen = (target: string, tab?: IntakeProgramTab) =>
    isExternalHref(target) ? goHref(target) : handleNavigate(target, tab);

  if (currentRoute === 'robo-sprint-scoring') {
    return <Suspense fallback={<p role="status" className="p-6">Loading live scoring…</p>}><RoboSprintScoreboard /></Suspense>;
  }

  if (cityPage) {
    const { city, page, path } = cityPage;
    const goHome = () => handleNavigate(city.route);
    const goRegister = (tab?: IntakeProgramTab) => handleNavigate(site.nav.registerRoute, tab);
    const goIdeas = () => handleNavigate(`${city.route}-ideas`);
    return (
      <SiteProvider site={site}>
      <InnohackProvider tracks={innohackTracks}>
        <div key={language} className={`min-h-screen bg-white text-[#0A1930] font-sans selection:bg-[#FFCD00] selection:text-[#0A1930] relative overflow-x-hidden ${site.designV2 ? 'site-v2' : ''} ${fadeIn}`}>
          <RoboCursor />
          <Navbar activeTab={currentRoute} onNavigate={navigateOrOpen} onOpenRegister={() => goRegister()} />
          <main className="w-full">
            {page === 'home' && <HomeSections env={sectionEnv} sections={sections} />}
            {page === 'register' && (
              <IntakeRegisterPage key={registerInitialTab ?? 'start'} initialTab={registerInitialTab} onNavigateHome={goHome} onNavigateVoting={goIdeas} />
            )}
            {page === 'ideas' && <IdeasVotingPage onNavigateHome={goHome} onNavigateSubmit={() => goRegister('submit-idea')} />}
            {page === 'events' && <EventsPage go={goHref} onNavigateHome={goHome} />}
            {page === 'page' && <CityPage env={sectionEnv} page={pages.find((p) => p.path === path)} ready={ready} onNavigateHome={goHome} />}
            {page === 'guardian' && <GuardianConfirmPage onNavigateHome={goHome} />}
            {page === 'privacy' && <PrivacyNoticePage onNavigateHome={goHome} />}
            {page === 'winter-splash' && <WinterSplashPage onNavigateHome={goHome} />}
            {page === 'winter-splash-privacy' && <WinterSplashPrivacyPage onBack={() => handleNavigate('ibk-winter-splash')} />}
          </main>
          {!city.ownContact && <TeamContact />}
          <RefFooter onNavigate={navigateOrOpen} onSelectPartner={handleSelectPartner} />
          {page === 'home' && <VotePrompt onGoToVote={goIdeas} onSubmitIdea={() => goRegister('submit-idea')} />}
          {/* Partner Preview Modal */}
          <PartnerPreviewModal
            isOpen={Boolean(previewPartner)}
            onClose={() => setPreviewPartner(null)}
            partnerName={previewPartner?.name || ''}
            url={previewPartner?.url || ''}
            role={previewPartner?.role}
          />
        </div>
            </InnohackProvider>
      </SiteProvider>
    );
  }

  return (
    <SiteProvider site={site}>
      <InnohackProvider tracks={innohackTracks}>
    <div key={language} className={`min-h-screen bg-white text-[#0A1930] font-sans selection:bg-[#FFCD00] selection:text-[#0A1930] relative overflow-x-hidden ${site.designV2 ? 'site-v2' : ''} ${fadeIn}`}>
      {/* ── Custom Animated Robot Cursor ── */}
      <RoboCursor />
      
      {/* ── 0. Floating Responsive Header ── */}
      <Navbar
        activeTab={currentRoute}
        onNavigate={navigateOrOpen}
        onOpenRegister={openRegister}
      />

      {/* ── Page Router ── */}
      <main className="w-full">

        {/* Home: the sections from the Site CMS, in their saved order */}
        {currentRoute === 'future-innovators' && <HomeSections env={sectionEnv} sections={sections} />}

        {currentRoute === 'challenges' && (
          <ChallengesPage
            onOpenRegister={() => handleNavigate('register')}
            onOpenDeckModal={() => setIsDeckOpen(true)}
            onNavigateHome={() => handleNavigate('future-innovators')}
          />
        )}
        {currentRoute === 'challenges' && (
          <>
            <RefCompetitionFlow onOpenRegister={openRegister} onNavigate={handleNavigate} />
            <RoboKidoTeamsFinalDay data={teamsDefaults(sectionEnv.config)} textOnly />
            <RefTrackComparison onNavigate={handleNavigate} onOpenRegister={openRegister} />
            <section className="w-full bg-white px-4 sm:px-6 lg:px-10 pb-16">
              <div className="max-w-[1560px] mx-auto">
                <ParticipationFees />
              </div>
            </section>
          </>
        )}

        {currentRoute === 'how-it-works' && (
          <HowItWorksPage
            onOpenRegister={() => handleNavigate('register')}
            onNavigateHome={() => handleNavigate('future-innovators')}
          />
        )}

        {currentRoute === 'workflow' && (
          <WorkflowPage
            onOpenRegister={() => handleNavigate('register')}
            onOpenDeckModal={() => setIsDeckOpen(true)}
            onNavigateHome={() => handleNavigate('future-innovators')}
          />
        )}

        {currentRoute === 'workflow' && (
          <>
            <RefKioskShowcase onNavigate={handleNavigate} onOpenRegister={openRegister} />
            <RefWorkflowMindMap onNavigate={handleNavigate} onOpenRegister={openRegister} />
            <RefWorkshopTapeBanner
              onOpenRegister={openRegister}
              onOpenDeckModal={() => setIsDeckOpen(true)}
              onNavigate={handleNavigate}
            />
          </>
        )}

        {currentRoute === 'for-schools' && (
          <ForSchoolsPage
            onOpenRegister={() => handleNavigate('register')}
            onOpenDeckModal={() => setIsDeckOpen(true)}
            onNavigateHome={() => handleNavigate('future-innovators')}
          />
        )}

        {currentRoute === 'about' && (
          <AboutPage
            onOpenRegister={() => handleNavigate('register')}
            onNavigateHome={() => handleNavigate('future-innovators')}
          />
        )}

        {currentRoute === 'lgr22' && (
          <Lgr22Page
            onOpenRegister={() => handleNavigate('register')}
            onNavigateHome={() => handleNavigate('future-innovators')}
          />
        )}

        {currentRoute === 'events' && (
          <>
            <EventsPage go={goHref} onNavigateHome={() => handleNavigate('future-innovators')} />
            <section className="w-full bg-white px-4 sm:px-6 lg:px-10 pb-16">
              <div className="max-w-[1560px] mx-auto">
                <ParticipationFees />
              </div>
            </section>
          </>
        )}

        {currentRoute === 'register' && (
          <IntakeRegisterPage
            key={registerInitialTab ?? 'start'}
            initialTab={registerInitialTab}
            onNavigateHome={() => handleNavigate('future-innovators')}
            onNavigateVoting={() => handleNavigate('ideas')}
          />
        )}

        {currentRoute === 'ideas' && (
          <IdeasVotingPage
            onNavigateHome={() => handleNavigate('future-innovators')}
            onNavigateSubmit={() => handleNavigate('register', 'submit-idea')}
          />
        )}

        {currentRoute === 'guardian' && <GuardianConfirmPage onNavigateHome={() => handleNavigate('future-innovators')} />}
        {currentRoute === 'privacy' && <PrivacyNoticePage onNavigateHome={() => handleNavigate('future-innovators')} />}

        {/* The old website admin (idea curation) is retired: ideas and registrations are managed in the Admin Panel. */}
        {currentRoute === 'admin' && (
          <section className="w-full min-h-[60vh] bg-[#F8FAFC] text-[#0A1930] pt-28 pb-24 px-4">
            <div className="max-w-xl mx-auto bg-white border border-slate-200 p-8 text-center space-y-4">
              <h1 className="font-headline font-black text-2xl uppercase tracking-tight">Admin Portal</h1>
              <p className="text-sm text-slate-600">Ideas, public voting and registrations are managed in the INIAC Admin Panel.</p>
              <a
                href={ADMIN_PANEL_URL}
                className="inline-flex items-center gap-2 py-2.5 px-5 bg-[#0A1930] hover:bg-[#006AA7] text-white text-xs font-headline font-bold uppercase tracking-wider"
              >
                Open the Admin Panel
              </a>
            </div>
          </section>
        )}
      </main>

      {/* ── Contact us: the INIAC team ── */}
      <TeamContact />

      {/* ── Master Dark Footer with Verified Contacts ── */}
      <RefFooter onNavigate={navigateOrOpen} onSelectPartner={handleSelectPartner} />

      {/* ── Interactive Modals ── */}
      <EventDeckModal
        isOpen={isDeckOpen}
        onClose={() => setIsDeckOpen(false)}
      />

      <PartnerPreviewModal
        isOpen={Boolean(previewPartner)}
        onClose={() => setPreviewPartner(null)}
        partnerName={previewPartner?.name || ''}
        url={previewPartner?.url || ''}
        role={previewPartner?.role}
      />


      {/* Not over the forms or the voting page itself */}
      {!['admin', 'ideas', 'register', 'guardian', 'privacy'].includes(currentRoute) && (
        <VotePrompt onGoToVote={goToVote} onSubmitIdea={() => handleNavigate('register', 'submit-idea')} />
      )}

    </div>
          </InnohackProvider>
      </SiteProvider>
  );
}

export default App;
