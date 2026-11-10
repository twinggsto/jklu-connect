import React, { useState } from 'react';
import {
  Inbox,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { BookingModal } from './BookingModal';
import { useAuth } from '../../hooks/useAuth';
import { useMentorship } from '../../hooks/useMentorship';
import type { MentorshipRequest } from '../../types/mentorship';

export const MentorshipRequestsManager: React.FC = () => {
  const { profile } = useAuth();
  const {
    requests,
    requestsLoading,
    requestsError,
    respondToMentorshipRequest,
    cancelMentorshipRequest,
    loadRequests,
  } = useMentorship();

  const [activeTab, setActiveTab] = useState<'pending' | 'accepted' | 'history'>('pending');
  const [selectedRequestForBooking, setSelectedRequestForBooking] = useState<MentorshipRequest | null>(null);
  const [declineTargetId, setDeclineTargetId] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const isStudent = profile?.role === 'STUDENT';

  const pendingRequests = requests.filter(r => r.status === 'PENDING' || r.status === 'ALTERNATIVE_PROPOSED');
  const acceptedRequests = requests.filter(r => r.status === 'ACCEPTED');
  const historyRequests = requests.filter(r =>
    ['SCHEDULED', 'DECLINED', 'CANCELLED', 'EXPIRED', 'COMPLETED', 'FEEDBACK_SUBMITTED'].includes(r.status)
  );

  const handleAccept = async (requestId: string) => {
    setActionLoading(true);
    try {
      await respondToMentorshipRequest(requestId, 'ACCEPTED');
      await loadRequests();
    } catch (err) {
      console.error('Failed to accept request:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDecline = async (requestId: string) => {
    setActionLoading(true);
    try {
      await respondToMentorshipRequest(requestId, 'DECLINED', declineReason);
      setDeclineTargetId(null);
      setDeclineReason('');
      await loadRequests();
    } catch (err) {
      console.error('Failed to decline request:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async (requestId: string) => {
    setActionLoading(true);
    try {
      await cancelMentorshipRequest(requestId);
      await loadRequests();
    } catch (err) {
      console.error('Failed to cancel request:', err);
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
          onClick={() => setActiveTab('pending')}
          className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
            activeTab === 'pending'
              ? 'border-[#FF6600] text-[#FF6600]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Inbox className="w-4 h-4" />
          <span>Pending & Proposals</span>
          {pendingRequests.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#FF6600] text-white">
              {pendingRequests.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('accepted')}
          className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
            activeTab === 'accepted'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Accepted & Ready to Book</span>
          {acceptedRequests.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
              {acceptedRequests.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
            activeTab === 'history'
              ? 'border-slate-700 text-slate-800'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>History ({historyRequests.length})</span>
        </button>
      </div>

      {requestsError && (
        <div className="flex items-center justify-between p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 text-xs">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{requestsError}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadRequests()}
            className="text-xs text-rose-800 border-rose-300 hover:bg-rose-100 h-7 px-2.5"
          >
            Retry
          </Button>
        </div>
      )}

      {requestsLoading && (
        <div className="flex items-center gap-2 text-slate-500 py-1">
          <Loader2 className="w-4 h-4 animate-spin text-[#D94E28]" />
          <span>Synchronizing mentorship requests...</span>
        </div>
      )}

      {/* Tab 1: Pending Requests */}
      {activeTab === 'pending' && (
        <div className="space-y-4">
          {pendingRequests.length === 0 ? (
            <Card variant="flat" className="py-12 text-center border border-slate-200">
              <CardContent className="flex flex-col items-center justify-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <Inbox className="w-5 h-5" />
                </div>
                <h4 className="font-semibold text-slate-800 text-sm">No Pending Requests</h4>
                <p className="text-slate-500 text-xs max-w-sm">
                  {isStudent
                    ? 'Explore discoverable alumni mentors to request 1-on-1 career guidance.'
                    : 'You have answered all incoming mentorship requests.'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {pendingRequests.map(req => (
                <Card key={req.id} variant="default" className="border-slate-200">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-bold text-sm text-slate-900">
                            {isStudent ? req.mentor?.full_name : req.student?.full_name}
                          </span>
                          <Badge variant="warning" size="sm">
                            {req.status}
                          </Badge>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {req.proposed_duration_weeks} Weeks
                          </span>
                        </div>
                        <h5 className="font-semibold text-slate-800 text-xs">
                          Topic: {req.topic}
                        </h5>
                        <p className="text-slate-600 text-[11px] leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                          {req.goals}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          Submitted: {new Date(req.created_at).toLocaleDateString()}
                        </p>
                      </div>

                      {/* Mentor Response Actions */}
                      {!isStudent && req.status === 'PENDING' && (
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={actionLoading}
                            onClick={() => setDeclineTargetId(req.id)}
                            className="text-xs text-rose-600 hover:text-rose-700"
                          >
                            Decline
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={actionLoading}
                            onClick={() => handleAccept(req.id)}
                            className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            Accept Request
                          </Button>
                        </div>
                      )}

                      {/* Student Cancel Option */}
                      {isStudent && req.status === 'PENDING' && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={actionLoading}
                          onClick={() => handleCancel(req.id)}
                          className="text-xs text-rose-600 hover:text-rose-700 self-start"
                        >
                          Cancel Request
                        </Button>
                      )}
                    </div>

                    {/* Decline Reason Inline Prompt */}
                    {declineTargetId === req.id && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-2 mt-2">
                        <span className="font-semibold text-rose-900 block">
                          Reason for declining (optional):
                        </span>
                        <input
                          type="text"
                          value={declineReason}
                          onChange={e => setDeclineReason(e.target.value)}
                          placeholder="e.g. Schedule currently full, please reapply next month"
                          className="w-full px-2.5 py-1.5 text-xs border border-rose-300 rounded-lg bg-white"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDeclineTargetId(null)}
                            className="text-xs"
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleDecline(req.id)}
                            className="text-xs bg-rose-600 hover:bg-rose-700 text-white"
                          >
                            Confirm Decline
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Accepted & Ready to Book */}
      {activeTab === 'accepted' && (
        <div className="space-y-4">
          {acceptedRequests.length === 0 ? (
            <Card variant="flat" className="py-12 text-center border border-slate-200">
              <CardContent className="flex flex-col items-center justify-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <h4 className="font-semibold text-slate-800 text-sm">No Pending Bookings</h4>
                <p className="text-slate-500 text-xs max-w-sm">
                  Accepted requests that are awaiting slot booking appear here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {acceptedRequests.map(req => (
                <Card key={req.id} variant="default" className="border-emerald-200 bg-emerald-50/20">
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-sm text-slate-900">
                          {isStudent ? req.mentor?.full_name : req.student?.full_name}
                        </span>
                        <Badge variant="success" size="sm">
                          ACCEPTED
                        </Badge>
                      </div>
                      <p className="font-medium text-slate-800">
                        Topic: {req.topic}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {isStudent
                          ? 'Your mentor accepted your request! Select an available 45-minute calendar slot.'
                          : 'You accepted this request. Waiting for the student to select a session slot.'}
                      </p>
                    </div>

                    {isStudent && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => setSelectedRequestForBooking(req)}
                        className="text-xs bg-[#FF6600] hover:bg-[#e65c00] text-white flex-shrink-0"
                      >
                        <Calendar className="w-3.5 h-3.5 mr-1.5" />
                        Schedule 45-Min Session
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: History */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {historyRequests.length === 0 ? (
            <Card variant="flat" className="py-12 text-center border border-slate-200">
              <CardContent className="flex flex-col items-center justify-center space-y-2">
                <Clock className="w-8 h-8 text-slate-400" />
                <h4 className="font-semibold text-slate-800 text-sm">No Request History</h4>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {historyRequests.map(req => (
                <Card key={req.id} variant="default" className="border-slate-200">
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-slate-900">
                          {isStudent ? req.mentor?.full_name : req.student?.full_name}
                        </span>
                        <Badge
                          variant={
                            req.status === 'SCHEDULED' || req.status === 'COMPLETED'
                              ? 'success'
                              : 'neutral'
                          }
                          size="sm"
                        >
                          {req.status}
                        </Badge>
                      </div>
                      <p className="text-slate-600">
                        Topic: {req.topic}
                      </p>
                      {req.mentor_response_note && (
                        <p className="text-slate-500 italic text-[11px]">
                          Note: &ldquo;{req.mentor_response_note}&rdquo;
                        </p>
                      )}
                    </div>

                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(req.created_at).toLocaleDateString()}
                    </span>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Booking Modal */}
      <BookingModal
        request={selectedRequestForBooking}
        isOpen={!!selectedRequestForBooking}
        onClose={() => setSelectedRequestForBooking(null)}
        onSuccess={() => {
          setSelectedRequestForBooking(null);
          loadRequests();
        }}
      />
    </div>
  );
};
