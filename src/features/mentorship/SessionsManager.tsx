import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Video,
  CheckCircle2,
  XCircle,
  Star,
  Edit2,
  Loader2,
  MessageSquare,
  ThumbsUp,
  Compass,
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
    getMeetingAccess,
    updateMeetingLink,
    loadSessions,
  } = useMentorship();

  const [activeTab, setActiveTab] = useState<'upcoming' | 'completed' | 'cancelled'>('upcoming');
  const [feedbackSession, setFeedbackSession] = useState<MentorshipSession | null>(null);
  const [cancelSessionTarget, setCancelSessionTarget] = useState<MentorshipSession | null>(null);
  const [editingMeetingLinkId, setEditingMeetingLinkId] = useState<string | null>(null);
  const [meetingLinkValue, setMeetingLinkValue] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState<number>(Date.now());

  // Periodically refresh current time every 10 seconds for precise join button activation
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const isStudent = profile?.role === 'STUDENT';

  // Active / Upcoming sessions include SCHEDULED, CONFIRMED, IN_PROGRESS, and AWAITING_COMPLETION
  const upcomingSessions = sessions.filter(s =>
    ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'AWAITING_COMPLETION'].includes(s.status)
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

  const handleJoin = async (sessionId: string) => {
    setActionLoading(true);
    try {
      const access = await getMeetingAccess(sessionId);
      if (access?.meeting_link) {
        window.open(access.meeting_link, '_blank', 'noopener,noreferrer');
        toast.success('Joining session meeting...');
      } else {
        toast.error('No video meeting link has been provided yet by the mentor.');
      }
    } catch (err: any) {
      console.error('Join error:', err);
      toast.error(err?.message || 'Cannot join session at this time.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleComplete = async (sessionId: string) => {
    setActionLoading(true);
    try {
      await completeSession(sessionId);
      toast.success('Session marked as completed! You can now view it under Completed Sessions.');
    } catch (err: any) {
      console.error('Failed to complete session:', err);
      toast.error(err?.message || 'Cannot mark completed before scheduled end time.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveMeetingLink = async (sessionId: string) => {
    if (!meetingLinkValue.trim()) {
      toast.error('Please enter a valid meeting link.');
      return;
    }
    setActionLoading(true);
    try {
      await updateMeetingLink(sessionId, meetingLinkValue.trim());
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
    <div className="space-y-6 text-xs font-sans">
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
          <span>Active & Upcoming</span>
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
                <h4 className="font-semibold text-slate-800 text-sm">No Active or Scheduled Sessions</h4>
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
                const startTime = sessionStart.getTime();
                const endTime = sessionEnd.getTime();

                const isBeforeStart = currentTime < startTime;
                const isInWindow = currentTime >= startTime && currentTime < endTime;
                const isPastEnd = currentTime >= endTime;

                // Format start/end times in Asia/Kolkata
                const startTimeStr = sessionStart.toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                  timeZone: 'Asia/Kolkata',
                });
                const endTimeStr = sessionEnd.toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                  timeZone: 'Asia/Kolkata',
                });
                const dateStr = sessionStart.toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  timeZone: 'Asia/Kolkata',
                });

                // Compute display status
                const displayStatus = isPastEnd
                  ? 'AWAITING COMPLETION'
                  : isInWindow
                  ? 'IN PROGRESS'
                  : session.status;

                return (
                  <Card key={session.id} variant="default" className="border-slate-200 shadow-xs">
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
                                displayStatus === 'IN PROGRESS'
                                  ? 'orange'
                                  : displayStatus === 'AWAITING COMPLETION'
                                  ? 'warning'
                                  : session.status === 'CONFIRMED'
                                  ? 'success'
                                  : 'blue'
                              }
                              size="sm"
                            >
                              {displayStatus}
                            </Badge>
                            <Badge variant="neutral" size="sm" className="font-mono text-[10px]">
                              45 mins
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-slate-600 font-mono text-xs">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-[#FF6600]" />
                              {dateStr}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              {startTimeStr} – {endTimeStr} (IST)
                            </span>
                          </div>
                        </div>

                        {/* Meeting Link & Join Action */}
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
                          ) : (
                            <div className="flex items-center gap-2">
                              {/* Mentor can add/edit video meeting link */}
                              {!isStudent && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setEditingMeetingLinkId(session.id);
                                    setMeetingLinkValue(session.meeting_link || '');
                                  }}
                                  className="text-[11px] text-slate-500 hover:text-slate-700 h-7 px-2"
                                >
                                  <Edit2 className="w-3 h-3 mr-1" />
                                  {session.meeting_link ? 'Edit Link' : 'Set Link'}
                                </Button>
                              )}

                              {/* Join Button Logic:
                                  1. Before Start: Disabled with "Starts at [Time]"
                                  2. During Session: Active "Join Session"
                                  3. After Session End: Disabled / Join Closed */}
                              {isBeforeStart ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled
                                  className="text-xs text-slate-400 border-slate-200 bg-slate-50 cursor-not-allowed"
                                  title={`Session starts at ${startTimeStr} (Asia/Kolkata). Early joining is prohibited.`}
                                >
                                  <Clock className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                                  Starts at {startTimeStr}
                                </Button>
                              ) : isInWindow ? (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  disabled={actionLoading}
                                  onClick={() => handleJoin(session.id)}
                                  className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs font-semibold animate-pulse"
                                >
                                  <Video className="w-3.5 h-3.5 mr-1.5" />
                                  Join Session
                                </Button>
                              ) : (
                                <Badge variant="neutral" size="sm" className="text-slate-400 font-mono">
                                  Join Window Closed
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Status / Awaiting Completion Banner */}
                      {isPastEnd && (
                        <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />
                            <span className="text-xs font-medium">
                              Scheduled session has concluded. Either participant can now mark the session completed.
                            </span>
                          </div>
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            disabled={actionLoading}
                            onClick={() => handleComplete(session.id)}
                            className="text-xs bg-[#D94E28] hover:bg-[#b83e1e] text-white font-semibold flex-shrink-0"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            Mark Session Completed
                          </Button>
                        </div>
                      )}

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

                          {/* Complete Session Button (Available after scheduled end time) */}
                          {!isPastEnd && (
                            <span className="text-[11px] text-slate-400 font-mono">
                              Completion unlocks at {endTimeStr}
                            </span>
                          )}
                        </div>

                        {/* Cancel Button (only allowed before session ends) */}
                        {!isPastEnd && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={actionLoading}
                            onClick={() => setCancelSessionTarget(session)}
                            className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
                          >
                            Cancel Booking
                          </Button>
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

      {/* Tab 2: Completed Sessions */}
      {activeTab === 'completed' && (
        <div className="space-y-4">
          {completedSessions.length === 0 ? (
            <Card variant="flat" className="py-12 text-center border border-slate-200">
              <CardContent className="flex flex-col items-center justify-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-slate-400" />
                <h4 className="font-semibold text-slate-800 text-sm">No Completed Sessions Yet</h4>
                <p className="text-slate-500 text-xs max-w-sm">
                  Sessions completed by either participant will be archived here with access to submitted ratings and feedback.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {completedSessions.map(session => {
                const partnerName = isStudent
                  ? session.mentor?.full_name || 'Alumni Mentor'
                  : session.student?.full_name || 'Student Mentee';
                const sessionStart = new Date(session.scheduled_start_at);
                const sessionDate = sessionStart.toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  timeZone: 'Asia/Kolkata',
                });

                return (
                  <Card key={session.id} variant="default" className="border-slate-200 shadow-xs">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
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

                        {/* Student Feedback Controls */}
                        {isStudent && (
                          <div>
                            {session.feedback ? (
                              <Badge variant="success" size="sm" className="flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Feedback Submitted</span>
                              </Badge>
                            ) : (
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={() => setFeedbackSession(session)}
                                className="text-xs bg-amber-500 hover:bg-amber-600 text-white font-semibold"
                              >
                                <Star className="w-3.5 h-3.5 mr-1.5 fill-white text-white" />
                                Give Feedback
                              </Button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Submitted Feedback Details Display */}
                      {session.feedback && (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 mt-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-800">
                                Overall Rating:
                              </span>
                              <StarRating rating={session.feedback.rating} size="sm" />
                              <span className="font-mono text-xs font-semibold text-slate-700">
                                ({session.feedback.rating}/5)
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">
                              Submitted {new Date(session.feedback.submitted_at).toLocaleDateString()}
                            </span>
                          </div>

                          {/* Sub-ratings */}
                          {(session.feedback.communication_rating ||
                            session.feedback.helpfulness_rating ||
                            session.feedback.relevance_rating) && (
                            <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 pt-1">
                              {session.feedback.communication_rating && (
                                <span className="flex items-center gap-1">
                                  <MessageSquare className="w-3 h-3 text-blue-600" />
                                  Communication: <strong>{session.feedback.communication_rating}/5</strong>
                                </span>
                              )}
                              {session.feedback.helpfulness_rating && (
                                <span className="flex items-center gap-1">
                                  <ThumbsUp className="w-3 h-3 text-emerald-600" />
                                  Helpfulness: <strong>{session.feedback.helpfulness_rating}/5</strong>
                                </span>
                              )}
                              {session.feedback.relevance_rating && (
                                <span className="flex items-center gap-1">
                                  <Compass className="w-3 h-3 text-purple-600" />
                                  Relevance: <strong>{session.feedback.relevance_rating}/5</strong>
                                </span>
                              )}
                            </div>
                          )}

                          {/* Written Feedback Text */}
                          {session.feedback.feedback_text && (
                            <div className="text-xs text-slate-700 pt-1">
                              <p className="italic bg-white p-2.5 rounded-lg border border-slate-100 text-slate-800">
                                &ldquo;{session.feedback.feedback_text}&rdquo;
                              </p>
                            </div>
                          )}

                          {/* Suggestions */}
                          {session.feedback.suggestions && (
                            <div className="text-[11px] text-slate-600 pt-0.5">
                              <strong className="text-slate-700">Suggestions:</strong> {session.feedback.suggestions}
                            </div>
                          )}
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
