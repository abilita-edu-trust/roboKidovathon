import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy,
  Flame,
  Search,
  CheckCircle2,
  Copy,
  Check,
  Image as ImageIcon,
  Building,
  Heart,
  X,
  Sparkles,
  ArrowLeft,
  AlertCircle
} from 'lucide-react';
import {
  PublicIdea,
  IdeaTrackFilter,
  TRACK_NAME,
  fetchApprovedIdeas,
  matchesTrack,
  voteForIdea,
  hasVotedLocally,
  canVote
} from '../lib/ideasService';
import { ideasClosed } from '../content/sections/innohack';

// The three filter tabs, the same as on the home page's voting section.
const TRACK_TABS: { id: IdeaTrackFilter; label: string }[] = [
  { id: 'all', label: 'All Ideas' },
  { id: 'kid', label: TRACK_NAME.kid },
  { id: 'young', label: TRACK_NAME.young },
];
const trackName = (idea: PublicIdea) => (idea.track ? TRACK_NAME[idea.track] : 'Innovation');
import { useSite } from '../context/SiteContext';
import { hasFutureInnohack } from '../content/innohackContext';

interface IdeasVotingPageProps {
  onNavigateHome: () => void;
  onNavigateSubmit: () => void;
  onNavigateAdmin?: () => void;
}

export const IdeasVotingPage: React.FC<IdeasVotingPageProps> = ({
  onNavigateHome,
  onNavigateSubmit,
  onNavigateAdmin,
}) => {
  const site = useSite();
  const [ideas, setIdeas] = useState<PublicIdea[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [track, setTrack] = useState<IdeaTrackFilter>('all');
  const [selectedSchool, setSelectedSchool] = useState('all');

  // Modal Pop-up State
  const [selectedIdea, setSelectedIdea] = useState<PublicIdea | null>(null);
  const [isVoting, setIsVoting] = useState(false);
  const [voteFeedback, setVoteFeedback] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Load ideas and check deep-link URL ?idea=...
  useEffect(() => {
    loadIdeas();
  }, []);

  const loadIdeas = async () => {
    setLoading(true);
    try {
      const data = await fetchApprovedIdeas(site.ideasFilter);
      setIdeas(data);

      // Deep link support: ?idea=VFI-IDEA-0001
      const params = new URLSearchParams(window.location.search);
      const deepIdeaId = params.get('idea');
      if (deepIdeaId && data.length > 0) {
        const found = data.find(
          (i) => i.public_id === deepIdeaId || i.id === deepIdeaId
        );
        if (found) {
          setSelectedIdea(found);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  // Distinct schools
  const schools = useMemo(() => {
    const set = new Set<string>();
    ideas.forEach((i) => {
      if (i.school_name) set.add(i.school_name);
    });
    return Array.from(set);
  }, [ideas]);

  // Top 10 Ideas automatically ranked by votes
  const top10Ideas = useMemo(() => {
    return [...ideas]
      .sort((a, b) => (b.votes_count || 0) - (a.votes_count || 0))
      .slice(0, 10);
  }, [ideas]);

  // Once no idea can be voted for (the city's vote has closed), the page shows the ideas with their final votes;
  // the idea buttons go once ideas can no longer be sent in.
  const votingOpen = ideas.length === 0 || ideas.some(canVote);
  const ideasOpen = !ideasClosed();

  // Filtered Ideas
  const filteredIdeas = useMemo(() => {
    return ideas.filter((item) => {
      if (!matchesTrack(item, track)) return false;
      if (selectedSchool !== 'all' && item.school_name !== selectedSchool) return false;

      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(query);
        const matchSchool = item.school_name.toLowerCase().includes(query);
        return matchTitle || matchSchool;
      }
      return true;
    });
  }, [ideas, track, selectedSchool, searchTerm]);

  // Handle Vote Action
  const handleVote = async (idea: PublicIdea) => {
    setIsVoting(true);
    setVoteFeedback(null);
    try {
      const res = await voteForIdea(idea.id);
      if (res.voted) {
        setVoteFeedback('Your vote has been recorded! Thank you for supporting this young innovator.');
        // Update local state vote count
        setIdeas((prev) =>
          prev.map((i) => (i.id === idea.id ? { ...i, votes_count: res.votes_count } : i))
        );
        if (selectedIdea && selectedIdea.id === idea.id) {
          setSelectedIdea({ ...selectedIdea, votes_count: res.votes_count });
        }
      } else {
        setVoteFeedback('You have already voted for this idea.');
      }
    } catch (err: any) {
      setVoteFeedback(err.message || 'Could not record vote');
    } finally {
      setIsVoting(false);
    }
  };

  const handleCopyIdeaLink = (idea: PublicIdea) => {
    const url = `${window.location.origin}${site.ideasPath}?idea=${idea.public_id}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="w-full min-h-screen bg-[#F8FAFC] text-[#0A1930] pt-24 pb-24 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Navigation & Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <button
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2 text-xs font-mono-code font-bold tracking-wider text-[#006AA7] uppercase hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>

          {ideasOpen && (
            <button
              onClick={onNavigateSubmit}
              className="py-2.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-headline font-black uppercase tracking-wider flex items-center gap-2 shadow-sm transition-all"
            >
              <span>+ Submit Your Idea</span>
            </button>
          )}
        </div>

        {/* Page Title & Mission */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 text-[13px] font-mono-code font-bold tracking-[0.2em] text-[#006AA7] uppercase mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#FFCD00]" />
            <span>{site.location ? `${site.hackLabel} ${site.cityName}`.toUpperCase() : 'VÄSTERÅS FUTURE INNOVATORS'} // PUBLIC VOTING ARENA</span>
          </div>
          <h1 className="font-headline font-black text-3xl sm:text-5xl uppercase tracking-tight text-[#0A1930]">
            {votingOpen ? 'View Ideas and Vote for the Best Idea' : 'Ideas of Young Minds'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-3 leading-relaxed">
            {!votingOpen
              ? 'Public voting has closed. These are the published ideas with their final votes.'
              : site.location && site.location.countrySlug !== 'sweden'
              ? `Explore innovative ideas created by students in ${site.cityName}. Read the problem each idea solves and vote for the top innovations!`
              : <>
                  Explore innovative ideas from Kid InnoHack and Young InnoHack participants.
                  Read the problem each idea solves and vote for the top innovations!
                </>}
          </p>
        </div>

        {/* ── SECTION 1: TOP 10 IDEAS LEADERBOARD (AUTOMATIC RANKING BY VOTES) ── */}
        <div className="bg-white border-2 border-[#0A1930] p-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-[#FFCD00]/20 text-[#0A1930]">
                <Trophy className="w-5 h-5 text-amber-500 fill-amber-500" />
              </div>
              <div>
                <h2 className="font-headline font-black text-lg sm:text-xl uppercase tracking-tight text-[#0A1930]">
                  Top 10 Ideas Leaderboard
                </h2>
                <span className="text-[13px] font-mono-code text-slate-500">
                  Automatically ranked by live votes across schools
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 bg-red-50 text-red-600 border border-red-200 text-xs font-mono-code font-bold uppercase">
              <Flame className="w-4 h-4 fill-red-500 animate-pulse" />
              <span>Trending Innovations</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {top10Ideas.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => setSelectedIdea(item)}
                className="p-3.5 border border-slate-200 hover:border-[#006AA7] hover:shadow-md transition-all cursor-pointer bg-slate-50/50 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`text-xs font-headline font-black px-2 py-0.5 ${
                        idx === 0
                          ? 'bg-amber-400 text-[#0A1930]'
                          : idx === 1
                          ? 'bg-slate-300 text-slate-800'
                          : idx === 2
                          ? 'bg-amber-700 text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <span className="text-xs font-mono-code font-bold text-emerald-600 flex items-center gap-1">
                      <Heart className="w-3 h-3 fill-emerald-600" />
                      {item.votes_count || 0}
                    </span>
                  </div>

                  <h3 className="font-headline font-bold text-xs line-clamp-2 text-[#0A1930] group-hover:text-[#006AA7] transition-colors">
                    {item.title}
                  </h3>
                  <div className="text-[13px] font-semibold text-[#006AA7] truncate mt-1">
                    {item.school_name}
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-200 flex items-center justify-between text-xs font-mono-code text-slate-500">
                  <span>{trackName(item)}</span>
                  <span className="text-[#006AA7] font-semibold group-hover:underline">
                    {canVote(item) ? 'View & Vote →' : 'View idea →'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── SECTION 2: SEARCH & FILTRATION TOOLBAR ── */}
        <div className="bg-white border border-slate-200 p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            {/* Search Input */}
            <div className="sm:col-span-3 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by idea title or school..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 focus:border-[#006AA7] text-xs sm:text-sm text-[#0A1930] focus:outline-none"
              />
            </div>

            {/* School Filter */}
            <div>
              <select
                value={selectedSchool}
                onChange={(e) => setSelectedSchool(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 text-xs sm:text-sm text-[#0A1930] focus:outline-none"
              >
                <option value="all">All Schools</option>
                {schools.map((sch) => (
                  <option key={sch} value={sch}>
                    {sch}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category Filter: All Ideas, Kid InnoHack, Young InnoHack (on the sites that run Future InnoHack) */}
          {hasFutureInnohack(site) && <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[13px] font-mono-code text-slate-500 uppercase mr-1">Category</span>
            {TRACK_TABS.map((tr) => (
              <button
                key={tr.id}
                type="button"
                aria-pressed={track === tr.id}
                onClick={() => setTrack(tr.id)}
                className={`py-1 px-3 uppercase text-[13px] font-bold border transition-colors ${
                  track === tr.id
                    ? 'bg-[#006AA7] text-white border-[#006AA7]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tr.label}
              </button>
            ))}
          </div>}

          {/* Admin Formats Review Shortcut */}
          {onNavigateAdmin && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-headline">
              <span className="text-[13px] font-mono-code text-slate-400">
                Official English Curation Active
              </span>
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="py-1 px-2.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-600 hover:text-[#006AA7] text-xs font-mono-code font-bold uppercase flex items-center gap-1 transition-colors"
              >
                <span>🛡️ Admin Formats Curation</span>
              </button>
            </div>
          )}
        </div>

        {/* ── SECTION 3: ALL APPROVED IDEAS GRID ── */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-headline font-bold text-lg uppercase tracking-tight text-[#0A1930]">
              Approved Submissions ({filteredIdeas.length})
            </h3>
            <span className="text-xs font-mono-code text-slate-500">
              {votingOpen ? 'Click any card to open idea details & cast your vote' : 'Click any card to read the idea'}
            </span>
          </div>

          {loading ? (
            <div className="py-16 text-center text-slate-500 font-mono-code text-sm">
              <span className="inline-block w-5 h-5 border-2 border-[#006AA7] border-t-transparent animate-spin mr-2" />
              Loading approved innovations...
            </div>
          ) : filteredIdeas.length === 0 ? (
            <div className="py-16 bg-white border border-slate-200 text-center p-8">
              <AlertCircle className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <div className="font-headline font-bold text-base text-slate-700 uppercase">
                No ideas found matching your filter
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Try resetting your filters or submit a new idea for your school.
              </p>
              {ideasOpen && (
                <button
                  onClick={onNavigateSubmit}
                  className="mt-4 py-2 px-4 bg-emerald-600 text-white text-xs font-headline font-bold uppercase tracking-wider"
                >
                  Submit New Idea
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredIdeas.map((idea) => {
                const voted = hasVotedLocally(idea.id);
                return (
                  <div
                    key={idea.id}
                    onClick={() => {
                      setSelectedIdea(idea);
                      setVoteFeedback(null);
                    }}
                    className="bg-white border border-slate-200 hover:border-[#006AA7] hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between group overflow-hidden"
                  >
                    {/* Media Thumbnail */}
                    <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                      {idea.image_url ? (
                        <img
                          src={idea.image_url}
                          alt={idea.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 p-4 text-center">
                          <ImageIcon className="w-10 h-10 mb-2 opacity-50" />
                          <span className="text-[13px] font-mono-code uppercase">
                            Concept Documentation
                          </span>
                        </div>
                      )}

                      {/* Category Badge */}
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-[#0A1930]/80 backdrop-blur-sm text-white text-xs font-mono-code font-bold uppercase tracking-wider">
                        {trackName(idea)}
                      </span>

                      {/* Vote Count Pill */}
                      <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 bg-white/95 backdrop-blur-sm shadow border border-slate-200 text-slate-800 text-xs font-headline font-black flex items-center gap-1.5">
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            voted ? 'text-red-500 fill-red-500' : 'text-slate-400'
                          }`}
                        />
                        <span>{idea.votes_count || 0} votes</span>
                      </div>
                    </div>

                    {/* Content Body */}
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-center justify-end text-xs font-mono-code text-slate-400 mb-1">
                          <span className="text-emerald-700 font-bold uppercase">Approved</span>
                        </div>

                        <h4 className="font-headline font-black text-base text-[#0A1930] group-hover:text-[#006AA7] transition-colors line-clamp-2">
                          {idea.title}
                        </h4>

                        {idea.problem && (
                          <p className="text-xs text-slate-600 line-clamp-2 font-light mt-1.5 leading-relaxed">
                            <span className="font-headline font-bold text-[#0A1930] uppercase tracking-wider text-[11px] mr-1">Problem</span>
                            {idea.problem}
                          </p>
                        )}
                        <p className="text-xs text-slate-600 line-clamp-3 font-light mt-1.5 leading-relaxed">
                          {idea.problem && (
                            <span className="font-headline font-bold text-[#0A1930] uppercase tracking-wider text-[11px] mr-1">Solution</span>
                          )}
                          {idea.solution || 'No description provided.'}
                        </p>
                      </div>

                      {/* Author & School Meta */}
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                        <div className="min-w-0 pr-2">
                          <div className="text-xs font-headline font-bold text-slate-800 truncate flex items-center gap-1">
                            <Building className="w-3.5 h-3.5 text-[#006AA7] shrink-0" />
                            <span>{idea.school_name}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── POP-UP MODAL: the public card only (no names, ages, grades or contact details) ── */}
        <AnimatePresence>
          {selectedIdea && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedIdea(null)}
                className="fixed inset-0 bg-[#0A1930]/80 backdrop-blur-sm -z-10"
              />

              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-2xl bg-white border-2 border-slate-300 shadow-2xl p-6 sm:p-8 my-6 text-[#0A1930] max-h-[90vh] overflow-y-auto"
              >
                {/* Close Button */}
                <button
                  onClick={() => setSelectedIdea(null)}
                  className="absolute top-4 right-4 p-2 text-slate-400 hover:text-[#0A1930] hover:bg-slate-100 transition-colors"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>

                {/* Specific Pop-up Banner Header as Requested */}
                <div className="mb-5 pb-4 border-b border-slate-200">
                  <div className="inline-flex items-center gap-1.5 text-xs font-mono-code font-bold tracking-widest text-emerald-700 uppercase mb-2">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                    <span>VERIFIED SCHOOL INNOVATION</span>
                  </div>

                  <h3 className="font-headline font-black text-2xl uppercase tracking-tight text-[#0A1930]">
                    {selectedIdea.title}
                  </h3>

                  {/* School and programme only: no names */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#006AA7]/10 border border-[#006AA7]/30 text-[#006AA7] text-xs sm:text-sm font-headline font-black uppercase tracking-wide">
                      <Building className="w-4 h-4 shrink-0 text-[#006AA7]" />
                      <span>School: {selectedIdea.school_name}</span>
                    </div>
                    <div className="inline-flex items-center px-3 py-1.5 bg-[#0A1930] text-white font-mono-code text-xs font-bold uppercase tracking-wider">
                      {trackName(selectedIdea)}
                    </div>
                  </div>

                  <div className="mt-3 p-3.5 bg-sky-50/70 border border-sky-200 text-xs sm:text-sm text-[#0A1930] space-y-1">
                    <p className="font-medium">
                      This idea was submitted from{' '}
                      <strong className="font-bold text-[#006AA7]">
                        {selectedIdea.school_name}
                      </strong>
                      .
                    </p>
                  </div>
                </div>

                {/* Problem, proposed solution and concept picture: the texts an organiser published */}
                <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed font-light mb-6">
                  {selectedIdea.problem && (
                    <div>
                      <h5 className="font-headline font-bold text-xs uppercase tracking-wider text-slate-900 mb-1">
                        Problem:
                      </h5>
                      <p className="whitespace-pre-line bg-slate-50 p-4 border border-slate-200">
                        {selectedIdea.problem}
                      </p>
                    </div>
                  )}

                  <div>
                    <h5 className="font-headline font-bold text-xs uppercase tracking-wider text-slate-900 mb-1">
                      Proposed Solution:
                    </h5>
                    <p className="whitespace-pre-line bg-slate-50 p-4 border border-slate-200">
                      {selectedIdea.solution || 'No written description available.'}
                    </p>
                  </div>

                  {selectedIdea.image_url && (
                    <div>
                      <h5 className="font-headline font-bold text-xs uppercase tracking-wider text-slate-900 mb-1 flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-[#006AA7]" />
                        <span>Concept Picture:</span>
                      </h5>
                      <div className="w-full max-h-72 border border-slate-200 overflow-hidden bg-slate-50 flex items-center justify-center">
                        <img
                          src={selectedIdea.image_url}
                          alt={selectedIdea.title}
                          className="max-h-72 w-full object-contain"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Vote Feedback Message */}
                {voteFeedback && (
                  <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono-code flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{voteFeedback}</span>
                  </div>
                )}

                {/* Action Row: THE ONLY BUTTON "Vote for the Idea" & Share Campaign */}
                <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center gap-3">
                  {/* Single Main Vote Button (User requirement: "There should be only one button: 'Vote for the Idea'") */}
                  {canVote(selectedIdea) ? (
                  <button
                    type="button"
                    disabled={isVoting || hasVotedLocally(selectedIdea.id)}
                    onClick={() => handleVote(selectedIdea)}
                    className={`flex-1 w-full py-4 px-6 text-white font-headline font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all active:scale-98 ${
                      hasVotedLocally(selectedIdea.id)
                        ? 'bg-slate-400 cursor-not-allowed'
                        : 'bg-[#006AA7] hover:bg-[#013A63]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${hasVotedLocally(selectedIdea.id) ? 'fill-white' : ''}`} />
                    <span>
                      {hasVotedLocally(selectedIdea.id)
                        ? `Voted (${selectedIdea.votes_count || 0})`
                        : `Vote for the Idea (${selectedIdea.votes_count || 0})`}
                    </span>
                  </button>
                  ) : (
                    <span className="flex-1 w-full py-4 px-6 bg-slate-100 text-slate-700 font-headline font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2">
                      <Heart className="w-4 h-4" aria-hidden />
                      {`Voting closed · ${selectedIdea.votes_count || 0} votes`}
                    </span>
                  )}

                  {/* Copy URL / Campaign Button (User requirement: "They can also copy the URL and directly make a campaign for that, like 'Vote for my idea'") */}
                  <button
                    type="button"
                    onClick={() => handleCopyIdeaLink(selectedIdea)}
                    className="w-full sm:w-auto py-4 px-5 bg-white border border-slate-300 hover:border-slate-400 text-slate-700 text-xs font-headline font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                    title="Copy direct shareable campaign URL"
                  >
                    {copiedLink ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4 text-slate-500" />
                    )}
                    <span>{copiedLink ? 'Link Copied!' : canVote(selectedIdea) ? 'Copy Campaign URL (Vote For My Idea)' : 'Copy link to this idea'}</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
