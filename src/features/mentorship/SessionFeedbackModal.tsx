import React, { useState } from 'react';
import { X, Star, AlertCircle, Loader2 } from 'lucide-react';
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
  const [feedbackText, setFeedbackText] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !session) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      setErrorMsg('Please select a star rating from 1 to 5.');
      return;
    }

    if (isPublic && (!feedbackText.trim() || feedbackText.trim().length < 5)) {
      setErrorMsg('Reviews marked for public directory display must include at least 5 characters of feedback text.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      await submitFeedback({
        session_id: session.id,
        mentor_id: session.mentor_id,
        rating,
        feedback_text: feedbackText.trim() || undefined,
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
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="font-heading font-bold text-base text-slate-900">
              Mentorship Session Feedback
            </h3>
            <p className="text-xs text-slate-500">
              Review your completed session with {session.mentor?.full_name || 'Alumni Mentor'}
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 mt-0.5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Rating Stars Selector */}
          <div className="space-y-1.5 text-center py-2">
            <label className="text-slate-700 font-semibold block">
              How would you rate this mentorship session?
            </label>
            <div className="flex justify-center">
              <StarRating
                rating={rating}
                interactive
                onRatingChange={setRating}
                size="lg"
              />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">
              {rating === 5
                ? '5 - Outstanding Guidance'
                : rating === 4
                ? '4 - Very Helpful'
                : rating === 3
                ? '3 - Met Expectations'
                : rating === 2
                ? '2 - Needs Improvement'
                : '1 - Unsatisfactory'}
            </span>
          </div>

          {/* Feedback Text */}
          <div className="space-y-1">
            <label className="text-slate-700 font-semibold">
              Feedback & Takeaways:
            </label>
            <Textarea
              value={feedbackText}
              onChange={e => setFeedbackText(e.target.value)}
              placeholder="What insights or action items did you gain? What worked well?"
              minHeight={90}
              maxHeight={200}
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
                  Help other students by publishing your review on this mentor&apos;s profile. (Requires feedback text).
                </span>
              </div>
            </label>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2">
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
              className="text-xs bg-[#FF6600] hover:bg-[#e65c00] text-white"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                  Submitting Review...
                </>
              ) : (
                <>
                  <Star className="w-3.5 h-3.5 mr-1.5" />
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
