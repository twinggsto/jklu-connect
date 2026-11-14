import React, { useState } from 'react';
import { X, Star, AlertCircle, Loader2, MessageSquare, ThumbsUp, Compass } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Textarea';
import { StarRating } from './StarRating';
import { useMentorship } from '../../hooks/useMentorship';
import type { MentorshipSession } from '../../types/mentorship';

interface SessionFeedbackModalProps {
  session: MentorshipSession | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const SessionFeedbackModal: React.FC<SessionFeedbackModalProps> = ({
  session,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { submitFeedback } = useMentorship();

  const [rating, setRating] = useState(5);
  const [communicationRating, setCommunicationRating] = useState(5);
  const [helpfulnessRating, setHelpfulnessRating] = useState(5);
  const [relevanceRating, setRelevanceRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [suggestions, setSuggestions] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !session) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      setErrorMsg('Please select an overall star rating between 1 and 5.');
      return;
    }

    if (isPublic && (!feedbackText.trim() || feedbackText.trim().length < 5)) {
      setErrorMsg('Reviews marked for public directory display must include at least 5 characters of written feedback.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      await submitFeedback({
        session_id: session.id,
        mentor_id: session.mentor_id,
        rating,
        communication_rating: communicationRating,
        helpfulness_rating: helpfulnessRating,
        relevance_rating: relevanceRating,
        feedback_text: feedbackText.trim() || undefined,
        suggestions: suggestions.trim() || undefined,
        is_public: isPublic,
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Feedback submission error:', err);
      if (err.message?.includes('SESSION_NOT_COMPLETED')) {
        setErrorMsg('Feedback can only be submitted for COMPLETED sessions.');
      } else if (err.message?.includes('PUBLIC_FEEDBACK_TEXT_REQUIRED')) {
        setErrorMsg('Descriptive feedback text of at least 5 characters is required for public display.');
      } else {
        setErrorMsg(err.message || 'Failed to submit session feedback.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 flex-shrink-0">
          <div>
            <h3 className="font-heading font-bold text-base text-slate-900">
              How was your mentorship session?
            </h3>
            <p className="text-xs text-slate-500">
              Share your feedback for your completed 45-minute session with{' '}
              <strong className="text-slate-800">{session.mentor?.full_name || 'Alumni Mentor'}</strong>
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

        {/* Form Body (Scrollable) */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 mt-0.5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Primary Overall Rating */}
          <div className="space-y-1.5 text-center py-2 bg-amber-50/60 rounded-xl border border-amber-200/70 p-3">
            <label className="text-slate-800 font-bold block text-sm">
              Overall Session Rating
            </label>
            <div className="flex justify-center">
              <StarRating
                rating={rating}
                interactive
                onRatingChange={setRating}
                size="lg"
              />
            </div>
            <span className="text-xs font-semibold text-amber-900">
              {rating === 5
                ? '★★★★★ 5 - Outstanding Guidance'
                : rating === 4
                ? '★★★★☆ 4 - Very Helpful'
                : rating === 3
                ? '★★★☆☆ 3 - Met Expectations'
                : rating === 2
                ? '★★☆☆☆ 2 - Needs Improvement'
                : '★☆☆☆☆ 1 - Unsatisfactory'}
            </span>
          </div>

          {/* Sub-Ratings Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {/* Communication Quality */}
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1.5 text-center">
              <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-700">
                <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                <span>Communication</span>
              </div>
              <div className="flex justify-center">
                <StarRating
                  rating={communicationRating}
                  interactive
                  onRatingChange={setCommunicationRating}
                  size="sm"
                />
              </div>
              <span className="text-[10px] text-slate-500 font-mono">{communicationRating} / 5</span>
            </div>

            {/* Mentor Helpfulness */}
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1.5 text-center">
              <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-700">
                <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" />
                <span>Helpfulness</span>
              </div>
              <div className="flex justify-center">
                <StarRating
                  rating={helpfulnessRating}
                  interactive
                  onRatingChange={setHelpfulnessRating}
                  size="sm"
                />
              </div>
              <span className="text-[10px] text-slate-500 font-mono">{helpfulnessRating} / 5</span>
            </div>

            {/* Relevance of Advice */}
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1.5 text-center">
              <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-700">
                <Compass className="w-3.5 h-3.5 text-purple-600" />
                <span>Relevance</span>
              </div>
              <div className="flex justify-center">
                <StarRating
                  rating={relevanceRating}
                  interactive
                  onRatingChange={setRelevanceRating}
                  size="sm"
                />
              </div>
              <span className="text-[10px] text-slate-500 font-mono">{relevanceRating} / 5</span>
            </div>
          </div>

          {/* Written Feedback */}
          <div className="space-y-1 pt-1">
            <label className="text-slate-700 font-semibold block">
              Written Feedback:
            </label>
            <Textarea
              value={feedbackText}
              onChange={e => setFeedbackText(e.target.value)}
              placeholder="Share your experience with the mentor, key insights, and takeaways..."
              minHeight={75}
              maxHeight={160}
            />
          </div>

          {/* Optional Suggestions */}
          <div className="space-y-1">
            <label className="text-slate-700 font-semibold block">
              Suggestions for Future Sessions (Optional):
            </label>
            <Textarea
              value={suggestions}
              onChange={e => setSuggestions(e.target.value)}
              placeholder="Any specific topics you would like to follow up on or suggestions for improvement?"
              minHeight={60}
              maxHeight={120}
            />
          </div>

          {/* Public display checkbox */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={e => setIsPublic(e.target.checked)}
                className="w-4 h-4 text-[#FF6600] rounded-sm focus:ring-[#FF6600] mt-0.5"
              />
              <div className="text-slate-700">
                <span className="font-semibold block">Display on Mentor&apos;s Public Profile</span>
                <span className="text-[11px] text-slate-500 block">
                  Help other students by publishing your testimonial on this mentor&apos;s profile. (Requires at least 5 characters of written feedback).
                </span>
              </div>
            </label>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={submitting}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={submitting}
              className="text-xs bg-[#FF6600] hover:bg-[#e65c00] text-white font-semibold"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                  Submitting Feedback...
                </>
              ) : (
                <>
                  <Star className="w-3.5 h-3.5 mr-1.5 fill-white text-white" />
                  Submit Feedback
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
