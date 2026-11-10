import React, { useState } from 'react';
import { X, Send, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Textarea';
import { useMentorship } from '../../hooks/useMentorship';
import type { MentorProfile } from '../../types/mentorship';

interface MentorshipRequestModalProps {
  mentor: MentorProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const MentorshipRequestModal: React.FC<MentorshipRequestModalProps> = ({
  mentor,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { submitMentorshipRequest } = useMentorship();

  const [topic, setTopic] = useState('');
  const [goals, setGoals] = useState('');
  const [durationWeeks, setDurationWeeks] = useState(4);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !mentor) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setErrorMsg('Please enter a mentorship topic.');
      return;
    }
    if (!goals.trim()) {
      setErrorMsg('Please describe your learning goals and expectations.');
      return;
    }
    if (durationWeeks < 2 || durationWeeks > 12) {
      setErrorMsg('Proposed duration must be between 2 and 12 weeks.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      await submitMentorshipRequest({
        mentor_id: mentor.id,
        topic: topic.trim(),
        goals: goals.trim(),
        proposed_duration_weeks: durationWeeks,
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Request submission error:', err);
      if (err.code === '23505' || err.message?.includes('uq_pending_mentorship_req')) {
        setErrorMsg('You already have a pending or active mentorship request with this mentor.');
      } else if (err.message?.includes('MENTOR_NOT_ACCEPTING')) {
        setErrorMsg('This mentor is currently not accepting new mentees.');
      } else {
        setErrorMsg(err.message || 'Failed to submit mentorship request.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="font-heading font-bold text-base text-slate-900">
              Request Mentorship
            </h3>
            <p className="text-xs text-slate-500">
              Connect with {mentor.user?.full_name} for 1-on-1 career guidance.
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

          {/* Quick Topic Chips from Mentor */}
          {mentor.mentorship_topics.length > 0 && (
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700">
                Mentor&apos;s Focus Topics (click to select):
              </label>
              <div className="flex flex-wrap gap-1">
                {mentor.mentorship_topics.map((t, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setTopic(t)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                      topic === t
                        ? 'bg-[#0099FF] text-white border-[#0099FF]'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Topic Input */}
          <div className="space-y-1">
            <label className="text-slate-700 font-semibold">
              Topic / Primary Focus Area *
            </label>
            <input
              type="text"
              maxLength={150}
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder="e.g. Distributed Systems Architecture & Interview Prep"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#FF6600] focus:border-[#FF6600]"
              required
            />
          </div>

          {/* Goals & Expectations */}
          <div className="space-y-1">
            <label className="text-slate-700 font-semibold">
              Goals & Expectations *
            </label>
            <Textarea
              value={goals}
              onChange={e => setGoals(e.target.value)}
              placeholder="Describe your background, what projects you are building, and what specific advice or milestones you hope to accomplish during this mentorship."
              minHeight={96}
              maxHeight={220}
              required
            />
          </div>

          {/* Proposed Duration */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-slate-700 font-semibold">
                Proposed Mentorship Duration:
              </label>
              <span className="font-mono font-bold text-[#FF6600]">
                {durationWeeks} weeks
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={12}
              step={1}
              value={durationWeeks}
              onChange={e => setDurationWeeks(Number(e.target.value))}
              className="w-full accent-[#FF6600]"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>2 weeks</span>
              <span>4 weeks</span>
              <span>8 weeks</span>
              <span>12 weeks</span>
            </div>
          </div>

          {/* Rule Reminder */}
          <p className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
            <strong>Policy:</strong> When your mentor accepts, you will be invited to select an exact 45-minute calendar slot inside their published weekly availability window.
          </p>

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
                  Sending Request...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5 mr-1.5" />
                  Submit Request
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
