import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Video,
  CheckCircle2,
  XCircle,
  Star,
  Edit2,
  Loader2,
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { StarRating } from './StarRating';
import { SessionFeedbackModal } from './SessionFeedbackModal';
import { SessionCancelModal } from './SessionCancelModal';
import { useAuth } from '../../hooks/useAuth';
import { useMentorship } from '../../hooks/useMentorship';
import type { MentorshipSession } from '../../types/mentorship';
import { toast } from 'sonner';

export const SessionsManager: React.FC = () => {
  const { profile } = useAuth();
  const {
    sessions,
    sessionsLoading,
    sessionsError,
    confirmSession,
    completeSession,
    updateMeetingLink,
    loadSessions,
  } = useMentorship();

  const [activeTab, setActiveTab] = useState<'upcoming' | 'completed' | 'cancelled'>('upcoming');
  const [feedbackSession, setFeedbackSession] = useState<MentorshipSession | null>(null);
  const [cancelSessionTarget, setCancelSessionTarget] = useState<MentorshipSession | null>(null);
  const [editingMeetingLinkId, setEditingMeetingLinkId] = useState<string | null>(null);
  const [meetingLinkValue, setMeetingLinkValue] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const isStudent = profile?.role === 'STUDENT';

  const upcomingSessions = sessions.filter(s =>
    ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS'].includes(s.status)
  );
  const completedSessions = sessions.filter(s => s.status === 'COMPLETED');
  const cancelledSessions = sessions.filter(s =>
    ['CANCELLED_BY_STUDENT', 'CANCELLED_BY_MENTOR', 'NO_SHOW'].includes(s.status)
  );

  const handleConfirm = async (sessionId: string) => {
    setActionLoading(true);
    try {
      await confirmSession(sessionId);
      toast.success('Mentorship session confirmed. The student has been notified.');
    } catch (err: any) {
      console.error('Failed to confirm session:', err);
      toast.error(err?.message || 'Failed to confirm session.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleComplete = async (sessionId: string) => {
    setActionLoading(true);
    try {
      await completeSession(sessionId);
      toast.success('Session marked as completed!');
    } catch (err: any) {
      console.error('Failed to complete session:', err);
      toast.error(err?.message || 'Cannot mark completed before scheduled end time.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveMeetingLink = async (sessionId: string) => {
    setActionLoading(true);
    try {
      await updateMeetingLink(sessionId, meetingLinkValue);
      setEditingMeetingLinkId(null);
      toast.success('Meeting link saved.');
    } catch (err: any) {
      console.error('Failed to update meeting link:', err);
      toast.error(err?.message || 'Failed to update meeting link.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200 gap-2 sm:gap-6 overflow-x-auto pb-px">
        <button
          type="button"
          onClick={() => setActiveTab('upcoming')}
          className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
            activeTab === 'upcoming'
              ? 'border-[#0099FF] text-[#0099FF]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Upcoming Sessions</span>
          {upcomingSessions.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#0099FF] text-white">
              {upcomingSessions.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('completed')}
          className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
            activeTab === 'completed'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Completed ({completedSessions.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('cancelled')}
          className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
            activeTab === 'cancelled'
              ? 'border-rose-600 text-rose-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <XCircle className="w-4 h-4" />
          <span>Cancelled ({cancelledSessions.length})</span>
        </button>
      </div>

      {sessionsError && (
        <div className="flex items-center justify-between p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 text-xs">
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{sessionsError}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadSessions()}
            className="text-xs text-rose-800 border-rose-300 hover:bg-rose-100 h-7 px-2.5"
          >
            Retry
          </Button>
        </div>
      )}

      {sessionsLoading && (
        <div className="flex items-center gap-2 text-slate-500 py-1">
          <Loader2 className="w-4 h-4 animate-spin text-[#D94E28]" />
          <span>Synchronizing mentorship sessions...</span>
        </div>
      )}

      {/* Tab 1: Upcoming Sessions */}
      {activeTab === 'upcoming' && (
        <div className="space-y-4">
          {upcomingSessions.length === 0 ? (
            <Card variant="flat" className="py-12 text-center border border-slate-200">
              <CardContent className="flex flex-col items-center justify-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <Calendar className="w-5 h-5" />
                </div>
                <h4 className="font-semibold text-slate-800 text-sm">No Scheduled Sessions</h4>
                <p className="text-slate-500 text-xs max-w-sm">
                  Once a mentorship request is accepted and scheduled, your 45-minute video session details appear here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {upcomingSessions.map(session => {
                const partnerName = isStudent
                  ? session.mentor?.full_name || 'Alumni Mentor'
                  : session.student?.full_name || 'Student Mentee';
                const sessionStart = new Date(session.scheduled_start_at);
                const sessionEnd = new Date(session.scheduled_end_at);
                const isPastEnd = Date.now() >= sessionEnd.getTime();

                return (
                  <Card key={session.id} variant="default" className="border-slate-200">
                    <CardContent className="p-5 space-y-4">
                      {/* Top Row: Partner and Status */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-heading font-bold text-base text-slate-900">
                              {partnerName}
                            </span>
                            <Badge
                              variant={
                                session.status === 'CONFIRMED'
                                  ? 'success'
                                  : session.status === 'IN_PROGRESS'
                                  ? 'orange'
                                  : 'blue'
                              }
                              size="sm"
                            >
                              {session.status}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-slate-600 font-mono text-xs">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-[#FF6600]" />
                              {sessionStart.toLocaleDateString(undefined, {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              {sessionStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -{' '}
                              {sessionEnd.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (45m)
                            </span>
                          </div>
                        </div>

                        {/* Meeting Link */}
                        <div className="flex items-center gap-2">
                          {editingMeetingLinkId === session.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="url"
                                value={meetingLinkValue}
                                onChange={e => setMeetingLinkValue(e.target.value)}
                                placeholder="https://meet.google.com/..."
                                className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white w-48"
                              />
                              <Button
                                variant="primary"
                                size="sm"
                                disabled={actionLoading}
                                onClick={() => handleSaveMeetingLink(session.id)}
                                className="text-xs"
                              >
                                Save
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setEditingMeetingLinkId(null)}
                                className="text-xs"
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : session.meeting_link ? (
                            <a
                              href={session.meeting_link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0099FF] text-white hover:bg-[#007acc] transition-colors"
                            >
                              <Video className="w-3.5 h-3.5" />
                              Join Video Call
                            </a>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingMeetingLinkId(session.id);
                                setMeetingLinkValue('');
                              }}
                              className="text-xs text-slate-600"
                            >
                              <Edit2 className="w-3 h-3 mr-1" />
                              Add Video Link
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Action Bar */}
                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {/* Mentor can confirm scheduled session */}
                          {!isStudent && session.status === 'SCHEDULED' && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={actionLoading}
                              onClick={() => handleConfirm(session.id)}
                              className="text-xs text-emerald-700 hover:bg-emerald-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                              Confirm Session
                            </Button>
                          )}

                          {/* Complete Session (Available once scheduled end time has arrived) */}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!isPastEnd || actionLoading}
                            onClick={() => handleComplete(session.id)}
                            title={
                              isPastEnd
                                ? 'Mark session as completed'
                                : 'Session can only be completed after its scheduled end time'
                            }
                            className="text-xs text-slate-700 disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            {isPastEnd ? 'Complete Session' : 'Ends ' + sessionEnd.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </Button>
                        </div>

                        {/* Cancel Button */}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={actionLoading}
                          onClick={() => setCancelSessionTarget(session)}
                          className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                        >
                          Cancel Booking
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Completed Sessions */}
      {activeTab === 'completed' && (
        <div className="space-y-4">
          {completedSessions.length === 0 ? (
            <Card variant="flat" className="py-12 text-center border border-slate-200">
              <CardContent className="flex flex-col items-center justify-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-slate-400" />
                <h4 className="font-semibold text-slate-800 text-sm">No Completed Sessions Yet</h4>
                <p className="text-slate-500 text-xs max-w-sm">
                  Sessions you complete will be archived here with access to submitted feedback.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {completedSessions.map(session => {
                const partnerName = isStudent
                  ? session.mentor?.full_name || 'Alumni Mentor'
                  : session.student?.full_name || 'Student Mentee';
                const sessionDate = new Date(session.scheduled_start_at).toLocaleDateString();

                return (
                  <Card key={session.id} variant="default" className="border-slate-200">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-heading font-bold text-sm text-slate-900">
                              {partnerName}
                            </span>
                            <Badge variant="success" size="sm">
                              COMPLETED
                            </Badge>
                          </div>
                          <span className="text-[11px] text-slate-400 font-mono block">
                            Conducted on {sessionDate} (45 mins)
                          </span>
                        </div>

                        {/* Student Feedback Button or Display */}
                        {isStudent && (
                          <div>
                            {session.feedback ? (
                              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <span className="text-[11px] font-semibold text-slate-700">
                                    Your Rating:
                                  </span>
                                  <StarRating rating={session.feedback.rating} size="sm" />
                                </div>
                                {session.feedback.feedback_text && (
                                  <p className="text-[11px] text-slate-500 italic max-w-xs text-left">
                                    &ldquo;{session.feedback.feedback_text}&rdquo;
                                  </p>
                                )}
                              </div>
                            ) : (
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={() => setFeedbackSession(session)}
                                className="text-xs bg-amber-500 hover:bg-amber-600 text-white"
                              >
                                <Star className="w-3.5 h-3.5 mr-1.5" />
                                Leave Feedback
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Cancelled Sessions */}
      {activeTab === 'cancelled' && (
        <div className="space-y-4">
          {cancelledSessions.length === 0 ? (
            <Card variant="flat" className="py-12 text-center border border-slate-200">
              <CardContent className="flex flex-col items-center justify-center space-y-2">
                <XCircle className="w-8 h-8 text-slate-400" />
                <h4 className="font-semibold text-slate-800 text-sm">No Cancelled Sessions</h4>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {cancelledSessions.map(session => {
                const partnerName = isStudent
                  ? session.mentor?.full_name || 'Alumni Mentor'
                  : session.student?.full_name || 'Student Mentee';

                return (
                  <Card key={session.id} variant="default" className="border-slate-200">
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-bold text-slate-900">
                            {partnerName}
                          </span>
                          <Badge variant="neutral" size="sm">
                            {session.status}
                          </Badge>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date(session.scheduled_start_at).toLocaleDateString()}
                        </span>
                      </div>

                      {session.cancellation_reason && (
                        <div className="p-2.5 rounded-lg bg-rose-50/50 border border-rose-200 text-rose-800 text-[11px]">
                          <strong>Reason:</strong> {session.cancellation_reason}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Feedback Modal */}
      <SessionFeedbackModal
        session={feedbackSession}
        isOpen={!!feedbackSession}
        onClose={() => setFeedbackSession(null)}
        onSuccess={() => {
          setFeedbackSession(null);
          loadSessions();
        }}
      />

      {/* Cancel Modal */}
      <SessionCancelModal
        session={cancelSessionTarget}
        isOpen={!!cancelSessionTarget}
        onClose={() => setCancelSessionTarget(null)}
        onSuccess={() => {
          setCancelSessionTarget(null);
          loadSessions();
        }}
      />
    </div>
  );
};
