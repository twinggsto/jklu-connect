import React, { useState, useEffect } from 'react';
import {
  X,
  Clock,
  Users,
  Calendar,
  MessageSquare,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { StarRating } from './StarRating';
import { useMentorship } from '../../hooks/useMentorship';
import type { MentorProfile, MentorAvailability, SessionFeedback } from '../../types/mentorship';

interface MentorDetailModalProps {
  mentorProfileId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onRequestMentorship: (mentor: MentorProfile) => void;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const MentorDetailModal: React.FC<MentorDetailModalProps> = ({
  mentorProfileId,
  isOpen,
  onClose,
  onRequestMentorship,
}) => {
  const { loadMentorDetails } = useMentorship();
  const [mentorData, setMentorData] = useState<MentorProfile | null>(null);
  const [availabilities, setAvailabilities] = useState<MentorAvailability[]>([]);
  const [reviews, setReviews] = useState<SessionFeedback[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && mentorProfileId) {
      setLoading(true);
      loadMentorDetails(mentorProfileId)
        .then(res => {
          setMentorData(res.mentor);
          setAvailabilities(res.availabilities);
          setReviews(res.reviews);
        })
        .catch(err => {
          console.error('Failed to load mentor details modal:', err);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [isOpen, mentorProfileId, loadMentorDetails]);

  if (!isOpen || !mentorProfileId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="font-heading font-bold text-lg text-slate-900">
              Mentor Profile & Schedule
            </h3>
            <p className="text-xs text-slate-500">
              Review mentorship topics, availability windows, and student feedback.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center space-y-3 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-[#FF6600]" />
              <p className="text-xs">Loading mentor details and calendar...</p>
            </div>
          ) : mentorData ? (
            <>
              {/* Header profile info */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-heading font-bold text-slate-900">
                      {mentorData.user?.full_name}
                    </h2>
                    <Badge
                      variant={mentorData.is_accepting_mentees ? 'success' : 'neutral'}
                      size="sm"
                    >
                      {mentorData.is_accepting_mentees ? 'Accepting Mentees' : 'Not Accepting'}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600">
                    {mentorData.user?.headline || 'JKLU Alumni Mentor'}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-slate-500 font-mono pt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {mentorData.user?.timezone || 'Asia/Kolkata'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      Max Mentees: {mentorData.max_active_mentees}
                    </span>
                  </div>
                </div>

                {/* Rating badge */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col items-center justify-center min-w-[120px]">
                  {mentorData.total_reviews > 0 ? (
                    <>
                      <span className="text-2xl font-heading font-bold text-slate-900">
                        {mentorData.average_rating.toFixed(1)}
                      </span>
                      <StarRating rating={mentorData.average_rating} size="sm" />
                      <span className="text-[10px] text-slate-400 mt-0.5">
                        {mentorData.total_reviews} review{mentorData.total_reviews === 1 ? '' : 's'}
                      </span>
                    </>
                  ) : (
                    <div className="text-center py-1">
                      <ShieldCheck className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
                      <span className="text-[11px] text-slate-500 italic block">
                        New Mentor
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        No reviews yet
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Custom intro or Bio */}
              {(mentorData.custom_intro || mentorData.user?.bio) && (
                <div className="space-y-1.5 text-xs text-slate-700">
                  <h4 className="font-heading font-semibold text-slate-900 uppercase tracking-wider text-[11px]">
                    About My Mentorship
                  </h4>
                  <p className="leading-relaxed whitespace-pre-line bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    {mentorData.custom_intro || mentorData.user?.bio}
                  </p>
                </div>
              )}

              {/* Mentorship Focus Topics */}
              <div className="space-y-2">
                <h4 className="font-heading font-semibold text-slate-900 uppercase tracking-wider text-[11px]">
                  Mentorship Topics & Focus Areas
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {mentorData.mentorship_topics.map((t, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[#0099FF]/10 text-[#0099FF] border border-[#0099FF]/20"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Profile Skills */}
              {mentorData.user?.skills && mentorData.user.skills.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-heading font-semibold text-slate-900 uppercase tracking-wider text-[11px]">
                    Technical Skills & Focus Areas
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {mentorData.user.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg text-xs font-medium bg-zinc-100 text-zinc-700 border border-zinc-200"
                      >
                        {skill.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Recurring Weekly Availability Windows */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-slate-900">
                  <Calendar className="w-4 h-4 text-[#FF6600]" />
                  <h4 className="font-heading font-semibold uppercase tracking-wider text-[11px]">
                    Weekly Availability Schedule
                  </h4>
                  <span className="text-[11px] text-slate-400 font-normal">
                    (in {mentorData.user?.timezone || 'Asia/Kolkata'})
                  </span>
                </div>

                {availabilities.length === 0 ? (
                  <p className="text-xs text-slate-500 italic bg-slate-50 p-3 rounded-lg border border-slate-200">
                    No recurring availability windows published yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {availabilities.map(av => (
                      <div
                        key={av.id}
                        className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between"
                      >
                        <span className="font-medium text-slate-800">
                          {DAY_NAMES[av.day_of_week]}
                        </span>
                        <span className="font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                          {av.start_time.slice(0, 5)} - {av.end_time.slice(0, 5)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Student Feedback Reviews */}
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-amber-500" />
                    <h4 className="font-heading font-semibold text-slate-900 uppercase tracking-wider text-[11px]">
                      Student Reviews ({reviews.length})
                    </h4>
                  </div>
                </div>

                {reviews.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">
                    No public reviews submitted yet. Be the first student to review after completing a mentorship session!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {reviews.map(rev => (
                      <div
                        key={rev.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800">
                            {rev.student_name}
                          </span>
                          <StarRating rating={rev.rating} size="sm" />
                        </div>
                        {rev.feedback_text && (
                          <p className="text-slate-600 italic text-[11px]">
                            &ldquo;{rev.feedback_text}&rdquo;
                          </p>
                        )}
                        <span className="text-[10px] text-slate-400 font-mono block">
                          {new Date(rev.submitted_at).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-3 bg-slate-50">
          <Button variant="outline" size="sm" onClick={onClose} className="text-xs">
            Close
          </Button>

          {mentorData && (
            <Button
              variant="primary"
              size="sm"
              disabled={!mentorData.is_accepting_mentees}
              onClick={() => {
                onClose();
                onRequestMentorship(mentorData);
              }}
              className="text-xs bg-[#FF6600] hover:bg-[#e65c00] text-white"
            >
              Request Mentorship
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
