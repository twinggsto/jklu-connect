import React, { useState, useEffect } from 'react';
import { Search, X, Users, Sparkles, Loader2, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { MentorCard } from './MentorCard';
import { MentorDetailModal } from './MentorDetailModal';
import { MentorshipRequestModal } from './MentorshipRequestModal';
import { useMentorship } from '../../hooks/useMentorship';
import type { MentorProfile } from '../../types/mentorship';

export const MentorDiscovery: React.FC = () => {
  const { mentors, loading, error, loadMentors } = useMentorship();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  const [selectedMentorForDetails, setSelectedMentorForDetails] = useState<string | null>(null);
  const [selectedMentorForRequest, setSelectedMentorForRequest] = useState<MentorProfile | null>(null);
  const [requestSuccessBanner, setRequestSuccessBanner] = useState<string | null>(null);

  // Load mentors on mount or filter change
  useEffect(() => {
    loadMentors({
      searchQuery: searchQuery.trim() || undefined,
      topicFilter: selectedTopic || undefined,
    });
  }, [searchQuery, selectedTopic, loadMentors]);

  // Canonical domain topics aligned with IET, IM, and IOD taxonomy
  const CURATED_TOPICS = [
    'Backend Development',
    'Frontend Development',
    'AI and Machine Learning',
    'Cloud and DevOps',
    'Blockchain and Web3',
    'UI/UX and Interaction Design',
    'Product Strategy and Management',
  ];

  return (
    <div className="space-y-6">
      {/* Search and Filters Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          {/* Search Input */}
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search mentors by name, role, skills, or expertise..."
              className="w-full pl-9 pr-8 py-2 text-xs border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#FF6600] focus:border-[#FF6600] bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Results count */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 w-full sm:w-auto justify-end">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span>
              Showing <strong className="text-slate-900 font-semibold">{mentors.length}</strong> eligible mentor{mentors.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {/* Topic Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 text-xs">
          <span className="text-slate-400 text-[11px] font-medium mr-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#FF6600]" />
            Topics:
          </span>

          <button
            type="button"
            onClick={() => setSelectedTopic('')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              selectedTopic === ''
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Topics
          </button>

          {CURATED_TOPICS.map((topic, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSelectedTopic(selectedTopic === topic ? '' : topic)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                selectedTopic === topic
                  ? 'bg-[#0099FF] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Success alert */}
      {requestSuccessBanner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between animate-in fade-in">
          <span>{requestSuccessBanner}</span>
          <button
            type="button"
            onClick={() => setRequestSuccessBanner(null)}
            className="text-emerald-600 hover:text-emerald-800 font-bold"
          >
            &times;
          </button>
        </div>
      )}

      {/* Error alert */}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Mentors Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-[#FF6600]" />
          <p className="text-xs">Finding available alumni mentors...</p>
        </div>
      ) : mentors.length === 0 ? (
        <Card variant="flat" className="py-16 text-center border border-slate-200">
          <CardContent className="flex flex-col items-center justify-center space-y-3">
            <Users className="w-10 h-10 text-slate-300" />
            <h4 className="font-semibold text-slate-800 text-sm">No Mentors Found</h4>
            <p className="text-slate-500 text-xs max-w-md leading-relaxed">
              {selectedTopic
                ? `No mentors currently offer sessions in "${selectedTopic}". Explore available mentors in Cloud Architecture, System Design, or Software Engineering, or check back as alumni register new domains.`
                : searchQuery
                ? `No mentors match "${searchQuery}". Try searching for specific technical skills like TypeScript, PostgreSQL, or Cloud Architecture.`
                : 'No mentors are currently available. Check back soon as alumni mentors update their availability.'}
            </p>
            {(selectedTopic || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedTopic('');
                  setSearchQuery('');
                }}
                className="mt-2 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-xs"
              >
                Clear Filters & View All Mentors
              </button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {mentors.map(mentor => (
            <MentorCard
              key={mentor.id}
              mentor={mentor}
              onViewDetails={m => setSelectedMentorForDetails(m.id)}
              onRequestMentorship={m => setSelectedMentorForRequest(m)}
            />
          ))}
        </div>
      )}

      {/* Mentor Details Modal */}
      <MentorDetailModal
        mentorProfileId={selectedMentorForDetails}
        isOpen={!!selectedMentorForDetails}
        onClose={() => setSelectedMentorForDetails(null)}
        onRequestMentorship={m => setSelectedMentorForRequest(m)}
      />

      {/* Request Mentorship Modal */}
      <MentorshipRequestModal
        mentor={selectedMentorForRequest}
        isOpen={!!selectedMentorForRequest}
        onClose={() => setSelectedMentorForRequest(null)}
        onSuccess={() => {
          setRequestSuccessBanner(
            `Mentorship request submitted to ${selectedMentorForRequest?.user?.full_name}! You can track its status under 'Mentorship Requests'.`
          );
        }}
      />
    </div>
  );
};
