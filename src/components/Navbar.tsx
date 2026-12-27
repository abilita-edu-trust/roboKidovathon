import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ArrowRight, Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { RegionSwitch } from './network/RegionSwitch';
import { isExternalHref, pathForRoute } from '../lib/routes';
import { useSite, pickLang } from '../context/SiteContext';

interface NavbarProps {
  activeTab: string;
  onNavigate: (route: string) => void;
  onOpenRegister: () => void;
  onOpenFaq?: () => void;
}

/** The second-language button: Swedish on the Swedish sites, Latvian on Riga. */
const SECOND_LANGUAGE = {
  sv: { code: 'SV', flag: '🇸🇪', word: 'Språk', title: 'Växla hela webbplatsen till svenska', label: 'Byt språk till svenska', toSecond: 'Byt till svenska', toEnglish: 'Byt till engelska', toggle: 'Växla språk' },
  lv: { code: 'LV', flag: '🇱🇻', word: 'Valoda', title: 'Pārslēgt visu vietni uz latviešu valodu', label: 'Mainīt valodu uz latviešu', toSecond: 'Pārslēgt uz latviešu valodu', toEnglish: 'Pārslēgt uz angļu valodu', toggle: 'Mainīt valodu' },
} as const;

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onNavigate,
  onOpenRegister,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { language, secondLanguage, setLanguage, toggleLanguage } = useLanguage();
  // The language next to English: Latvian on Riga, Swedish on the other sites.
  const second = SECOND_LANGUAGE[secondLanguage];
  // The site (VFI or a city site like vxo.iniac.se) sets the name, menu and button text.
  const { nav, location } = useSite();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Prevent background scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const navLinks = nav.links.map((l) => ({ id: l.id, label: pickLang(l.label, language) }));

  const registerLabel = pickLang(nav.registerLabel, language);

  // Real links (shareable, open-in-new-tab) that navigate in-app on a plain click.
  const handleLinkClick = (e: React.MouseEvent, id: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setMobileMenuOpen(false);
    if (isExternalHref(id)) {
      if (/^https?:/i.test(id)) window.open(id, '_blank', 'noopener,noreferrer');
      else window.location.href = id;
      return;
    }
    onNavigate(id);
  };

  const hrefFor = (id: string) => {
    if (isExternalHref(id)) return id;
    const [route, section] = id.split('#');
    return pathForRoute(route) + (section ? `#${section}` : '');
  };

  const isDarkHeader = nav.darkRoutes.includes(activeTab) && !isScrolled;

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 w-full transition-all duration-300 select-none ${
          isDarkHeader
            ? 'bg-transparent border-b border-transparent py-4 sm:py-5 text-white'
            : 'bg-white/95 backdrop-blur-md border-b border-slate-200 py-3 text-[#0A1930] shadow-sm'
        }`}
      >
        <div className="w-full px-4 sm:px-6 flex items-center justify-between gap-4">

          {/* Brand Mark Logo */}
          <motion.a
            href={pathForRoute(nav.homeRoute)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={(e) => handleLinkClick(e, nav.homeRoute)}
            className="text-left group focus:outline-none flex items-center gap-2.5"
          >
            {/* The site's country flag: Latvia (Riga), else Sweden */}
            {location?.countrySlug === 'latvia' ? (
              <div className="w-5 h-5 bg-[#9E3039] relative overflow-hidden shadow-2xs flex-shrink-0" aria-hidden="true">
                <div className="absolute left-0 right-0 top-[40%] h-[20%] bg-white" />
              </div>
            ) : (
              <div className="w-5 h-5 bg-[#006AA7] flex items-center justify-center relative overflow-hidden shadow-2xs flex-shrink-0">
                <div className="absolute top-0 bottom-0 left-[35%] w-[22%] bg-[#FFCD00]" />
                <div className="absolute left-0 right-0 top-[38%] h-[24%] bg-[#FFCD00]" />
              </div>
            )}

            <span
              className={`flex flex-col items-start gap-0.5 font-headline font-black text-sm sm:text-base 2xl:text-lg leading-none tracking-tight uppercase whitespace-nowrap transition-colors duration-300 ${
                isDarkHeader
                  ? 'text-white group-hover:text-[#FFCD00]'
                  : 'text-[#0A1930] group-hover:text-[#006AA7]'
              }`}
            >
              <span>{nav.brand}</span>
              <span
                className={`font-mono-code font-bold text-xs leading-none px-1.5 py-0.5 border transition-colors ${
                  isDarkHeader
                    ? 'text-[#FFCD00] bg-white/10 border-white/20'
                    : 'text-[#006AA7] bg-slate-100 border-slate-200'
                }`}
              >
                {nav.brandChip}
              </span>
            </span>
          </motion.a>

          {/* Desktop Navigation Links */}
          <nav
            className={`hidden xl:flex items-center gap-1 p-1 transition-all duration-300 ${
              isDarkHeader
                ? 'bg-black/30 border border-white/20 backdrop-blur-sm'
                : 'bg-slate-100 border border-slate-200'
            }`}
          >
            {navLinks.map((item, index) => {
              const isActive = activeTab === item.id;
              return (
                <a
                  key={`${item.id}-${index}`}
                  href={hrefFor(item.id)}
                  onClick={(e) => handleLinkClick(e, item.id)}
                  className={`relative px-2 2xl:px-3 py-1.5 text-xs font-sans font-medium tracking-wide whitespace-nowrap transition-all duration-200 ${
                    isDarkHeader
                      ? isActive
                        ? 'text-[#0A1930] font-bold'
                        : 'text-white/90 hover:text-white hover:bg-white/15'
                      : isActive
                      ? 'text-white font-bold'
                      : 'text-slate-700 hover:text-[#0A1930] hover:bg-slate-200/60'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeNavIndicator"
                      transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                      className={`absolute inset-0 ${
                        isDarkHeader ? 'bg-[#FFCD00]' : 'bg-[#006AA7]'
                      }`}
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Action Button & Language Toggle (Right) */}
          <div className="hidden xl:flex items-center gap-2.5">
            {/* Future Innovators regions (vfi and Riga only). Next to the full menu it only fits on very wide screens;
                below that it is in the mobile menu, and the menus link the other region (Riga 2027, Sweden 2026). */}
            <div className="hidden min-[1800px]:block">
              <RegionSwitch dark={isDarkHeader} />
            </div>
            {/* Second language / English Language Switcher Pill */}
            <div
              className={`flex items-center p-0.5 transition-all duration-300 ${
                isDarkHeader
                  ? 'bg-black/40 border border-white/20 text-white backdrop-blur-sm'
                  : 'bg-slate-100 border border-slate-200 text-[#0A1930]'
              }`}
            >
              <button
                type="button"
                onClick={() => setLanguage(secondLanguage)}
                className={`relative flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono-code font-bold transition-all ${
                  language === secondLanguage
                    ? 'bg-[#006AA7] text-white shadow-xs'
                    : isDarkHeader
                    ? 'text-white/70 hover:text-white hover:bg-white/10'
                    : 'text-slate-600 hover:text-[#0A1930] hover:bg-slate-200/60'
                }`}
                title={second.title}
                aria-label={second.label}
              >
                <span className="hidden 2xl:inline text-xs leading-none">{second.flag}</span>
                <span>{second.code}</span>
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`relative flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono-code font-bold transition-all ${
                  language === 'en'
                    ? 'bg-[#0A1930] text-white shadow-xs'
                    : isDarkHeader
                    ? 'text-white/70 hover:text-white hover:bg-white/10'
                    : 'text-slate-600 hover:text-[#0A1930] hover:bg-slate-200/60'
                }`}
                title="Switch whole site to English"
                aria-label="Switch language to English"
              >
                <span className="hidden 2xl:inline text-xs leading-none">🇬🇧</span>
                <span>EN</span>
              </button>
            </div>

            <motion.a
              href={pathForRoute(nav.registerRoute)}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={(e) => handleLinkClick(e, nav.registerRoute)}
              className="btn-pill-lime text-xs font-black py-2.5 px-4 2xl:px-5 whitespace-nowrap transition-all duration-200 shadow-md flex items-center gap-2 group relative overflow-hidden"
            >
              {/* The long label only fits next to the full menu and the region switch on very wide screens */}
              <span className="min-[1800px]:hidden">{pickLang(nav.registerShort, language)}</span>
              <span className="hidden min-[1800px]:inline">{registerLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
            </motion.a>
          </div>

          {/* Phones, tablets and small laptops (below 1280 px): language button + menu. The full desktop menu,
              language switch and button only fit from 1280 px. */}
          <div className="flex xl:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className={`px-2.5 py-1.5 text-xs font-mono-code font-bold border flex items-center gap-1.5 transition-colors ${
                isDarkHeader
                  ? 'bg-black/30 border-white/20 text-white hover:bg-white/15'
                  : 'bg-slate-100 border-slate-200 text-[#0A1930] hover:bg-slate-200'
              }`}
              title={language === 'en' ? second.toSecond : second.toEnglish}
              aria-label={second.toggle}
            >
              <span>{language === 'en' ? '🇬🇧 EN' : `${second.flag} ${second.code}`}</span>
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`p-2 rounded-lg focus:outline-none transition-colors ${
                isDarkHeader ? 'text-white hover:bg-white/10' : 'text-[#0A1930] hover:bg-slate-100'
              }`}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="xl:hidden overflow-hidden bg-white border-b border-slate-200 shadow-2xl max-h-[calc(100vh-80px)] overflow-y-auto text-[#0A1930]"
            >
              <div className="px-6 py-6 space-y-4">
                <RegionSwitch className="w-fit" />
                <div className="flex flex-col gap-1">
                  {navLinks.map((item, idx) => {
                    const isActive = activeTab === item.id;
                    return (
                      <motion.a
                        key={`${item.id}-${idx}`}
                        href={hrefFor(item.id)}
                        initial={{ opacity: 0, x: -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.25, delay: idx * 0.03 }}
                        onClick={(e) => handleLinkClick(e, item.id)}
                        className={`py-3 px-4 rounded-xl text-left text-sm font-sans font-medium transition-all ${
                          isActive
                            ? 'text-[#006AA7] bg-slate-100 font-bold border border-slate-200'
                            : 'text-slate-700 hover:text-[#0A1930] hover:bg-slate-50'
                        }`}
                      >
                        {item.label}
                      </motion.a>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-3">
                  {/* Mobile Language Selector Card */}
                  <div className="p-3 bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                    <span className="text-xs font-sans font-medium text-slate-700 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-[#006AA7]" />
                      <span>{language === 'en' ? `Language / ${second.word}` : `${second.word} / Language`}:</span>
                    </span>
                    <div className="flex items-center p-0.5 bg-slate-200 border border-slate-300">
                      <button
                        type="button"
                        onClick={() => setLanguage(secondLanguage)}
                        className={`flex items-center gap-1 px-3 py-1 text-xs font-mono-code font-bold transition-all ${
                          language === secondLanguage
                            ? 'bg-[#006AA7] text-white shadow-xs'
                            : 'text-slate-700 hover:text-[#0A1930]'
                        }`}
                      >
                        <span>{second.flag} {second.code}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setLanguage('en')}
                        className={`flex items-center gap-1 px-3 py-1 text-xs font-mono-code font-bold transition-all ${
                          language === 'en'
                            ? 'bg-[#0A1930] text-white shadow-xs'
                            : 'text-slate-700 hover:text-[#0A1930]'
                        }`}
                      >
                        <span>🇬🇧 EN</span>
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenRegister();
                    }}
                    className="w-full btn-pill-lime py-3.5 text-xs font-black flex items-center justify-center gap-2 shadow-md"
                  >
                    <span>{registerLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="p-3 bg-slate-50 border border-slate-200 text-[13px] font-mono-code text-slate-500 text-center">
                    {pickLang(nav.season, language)}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

    </>
  );
};
