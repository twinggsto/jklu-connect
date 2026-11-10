import React, { useState } from 'react';
import { AlertTriangle, AlertCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Textarea';
import { useMentorship } from '../../hooks/useMentorship';
import type { MentorshipSession } from '../../types/mentorship';

interface SessionCancelModalProps {
  session: MentorshipSession | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const SessionCancelModal: React.FC<SessionCancelModalProps> = ({
  session,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { cancelSession } = useMentorship();

  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!session) return null;

  const sessionStartMs = new Date(session.scheduled_start_at).getTime();
  const nowMs = Date.now();
  const isWithin24h = sessionStartMs - nowMs < 24 * 60 * 60 * 1000;

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isWithin24h && (!reason.trim() || reason.trim().length < 5)) {
      setErrorMsg('A detailed reason (at least 5 characters) is required when cancelling within 24 hours of session start.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      await cancelSession(session.id, reason.trim() || 'Session cancelled by participant.');
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Cancellation error:', err);
      if (err.message?.includes('CANCELLATION_REASON_REQUIRED')) {
        setErrorMsg('Cancellation within 24 hours requires a detailed reason (at least 5 characters).');
      } else if (err.message?.includes('TERMINAL_SESSION_LOCKED')) {
        setErrorMsg('This session has already ended or been cancelled.');
      } else {
        setErrorMsg(err.message || 'Failed to cancel mentorship session.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-2">
            <AlertTriangle className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <DialogTitle className="text-center font-heading font-semibold text-zinc-900">
            Cancel Mentorship Session
          </DialogTitle>
          <DialogDescription className="text-center text-xs text-zinc-500 font-sans">
            Release booked slot and buffer back to platform calendar.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCancel} className="space-y-4 text-xs font-sans mt-2">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" strokeWidth={1.75} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Session Overview */}
          <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200/80 space-y-1">
            <span className="font-semibold text-zinc-800 block">
              Scheduled Start Time:
            </span>
            <span className="font-mono text-zinc-600 text-xs">
              {new Date(session.scheduled_start_at).toLocaleString()}
            </span>
          </div>

          {/* 24-hour notice banner */}
          {isWithin24h ? (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 space-y-1">
              <span className="font-semibold block">Notice: Late Cancellation (&lt; 24h)</span>
              <p className="text-[11px] leading-relaxed">
                This session begins in less than 24 hours. University policy requires a documented reason (&ge; 5 characters) for audit trail attribution.
              </p>
            </div>
          ) : (
            <p className="text-zinc-500 text-[11px]">
              Cancelling will release the calendar slot and 15-minute buffer for other members.
            </p>
          )}

          {/* Reason Input */}
          <div className="space-y-1">
            <label className="text-zinc-700 font-medium flex items-center justify-between">
              <span>Cancellation Reason {isWithin24h ? '*' : '(optional)'}:</span>
              {isWithin24h && (
                <span className="text-[10px] text-zinc-400 font-mono">
                  {reason.trim().length} / 5 chars min
                </span>
              )}
            </label>
            <Textarea
              rows={3}
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder={
                isWithin24h
                  ? 'Please provide a clear reason for cancelling on short notice...'
                  : 'Optional reason for cancellation...'
              }
              required={isWithin24h}
            />
          </div>

          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={submitting}
            >
              Keep Session
            </Button>
            <Button
              type="submit"
              variant="destructive"
              size="sm"
              disabled={submitting}
              isLoading={submitting}
            >
              Confirm Cancellation
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SessionCancelModal;
