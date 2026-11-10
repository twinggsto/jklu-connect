import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Star,
  Eye,
  ShieldCheck,
  History,
  RefreshCw,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '../../components/ui/Sheet';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export interface MentorshipOversightItem {
  id: string;
  request_id: string | null;
  session_id: string | null;
  student_id: string;
  student_name: string;
  student_email: string;
  mentor_id: string;
  mentor_name: string;
  mentor_email: string;
  topic: string;
  goals: string | null;
  request_created_at: string | null;
  request_status: string | null;
  decision_by: string | null;
  responded_at: string | null;
  mentor_response_note: string | null;
  scheduled_start_at: string | null;
  scheduled_end_at: string | null;
  session_status: string | null;
  meeting_link: string | null;
  cancellation_reason: string | null;
  cancelled_by: string | null;
  feedback_rating: number | null;
  feedback_comments: string | null;
  feedback_submitted_at: string | null;
  created_at: string;
  history: Array<{
    previous_status: string;
    new_status: string;
    reason: string | null;
    changed_at: string;
    actor_name: string | null;
  }>;
}

export type OversightFilter =
  | 'ALL'
  | 'PENDING'
  | 'ACCEPTED'
  | 'DECLINED'
  | 'SCHEDULED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'FEEDBACK';

export const AdminMentorshipOversight: React.FC = () => {
  const [items, setItems] = useState<MentorshipOversightItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<OversightFilter>('ALL');
  const [selectedItem, setSelectedItem] = useState<MentorshipOversightItem | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase.rpc as any)('admin_get_mentorship_oversight');
      if (error) throw error;
      setItems((data as unknown as MentorshipOversightItem[]) || []);
    } catch (err: unknown) {
      toast.error('Failed to load mentorship oversight data: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredItems = items.filter((item) => {
    // Search query match
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = item.student_name?.toLowerCase().includes(q) || item.mentor_name?.toLowerCase().includes(q);
      const matchEmail = item.student_email?.toLowerCase().includes(q) || item.mentor_email?.toLowerCase().includes(q);
      const matchTopic = item.topic?.toLowerCase().includes(q);
      const matchId = item.id?.toLowerCase().includes(q) || item.request_id?.toLowerCase().includes(q) || item.session_id?.toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchTopic && !matchId) return false;
    }

    // Status filter match
    const effStatus = item.session_status || item.request_status || 'UNKNOWN';
    switch (filter) {
      case 'PENDING':
        return item.request_status === 'PENDING';
      case 'ACCEPTED':
        return item.request_status === 'ACCEPTED' || effStatus === 'CONFIRMED' || effStatus === 'SCHEDULED';
      case 'DECLINED':
        return item.request_status === 'DECLINED';
      case 'SCHEDULED':
        return effStatus === 'SCHEDULED' || effStatus === 'CONFIRMED';
      case 'COMPLETED':
        return effStatus === 'COMPLETED' || effStatus === 'FEEDBACK_SUBMITTED';
      case 'CANCELLED':
        return effStatus.includes('CANCELLED');
      case 'FEEDBACK':
        return item.feedback_rating !== null;
      case 'ALL':
      default:
        return true;
    }
  });

  const getStatusBadge = (item: MentorshipOversightItem) => {
    const status = item.session_status || item.request_status || 'UNKNOWN';
    switch (status) {
      case 'COMPLETED':
      case 'FEEDBACK_SUBMITTED':
        return <Badge variant="success" size="sm">Completed</Badge>;
      case 'CONFIRMED':
      case 'SCHEDULED':
        return <Badge variant="terracotta" size="sm">Scheduled</Badge>;
      case 'IN_PROGRESS':
        return <Badge variant="default" size="sm" className="bg-blue-50 text-blue-800 border-blue-200">In Progress</Badge>;
      case 'ACCEPTED':
        return <Badge variant="mono" size="sm">Request Accepted</Badge>;
      case 'PENDING':
        return <Badge variant="warning" size="sm">Pending Review</Badge>;
      case 'DECLINED':
      case 'CANCELLED':
      case 'CANCELLED_BY_STUDENT':
      case 'CANCELLED_BY_MENTOR':
        return <Badge variant="destructive" size="sm">{status.replace(/_/g, ' ')}</Badge>;
      default:
        return <Badge variant="default" size="sm">{status}</Badge>;
    }
  };

  const totalSessions = items.filter(i => i.session_id).length;
  const pendingRequests = items.filter(i => i.request_status === 'PENDING').length;
  const completedCount = items.filter(i => (i.session_status === 'COMPLETED' || i.session_status === 'FEEDBACK_SUBMITTED')).length;
  const ratedItems = items.filter(i => i.feedback_rating !== null);
  const avgRating = ratedItems.length > 0
    ? (ratedItems.reduce((acc, i) => acc + (i.feedback_rating || 0), 0) / ratedItems.length).toFixed(1)
    : 'N/A';

  return (
    <div className="space-y-6">
      {/* Header with Governance Boundary Banner */}
      <Card variant="default" className="shadow-sm border-zinc-200/80 bg-white">
        <CardHeader className="pb-3 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="mono" size="sm" className="bg-zinc-100 text-zinc-800">
                <ShieldCheck className="w-3 h-3 mr-1 text-emerald-600" />
                Read-Only Governance Oversight
              </Badge>
            </div>
            <CardTitle className="text-xl font-heading font-bold text-zinc-900 tracking-tight">
              Mentorship Oversight & Action History
            </CardTitle>
            <CardDescription className="text-xs text-zinc-500 font-sans mt-0.5">
              Auditable platform record of 1-on-1 mentorship requests, scheduling lifecycle, feedback ratings, and cancellation reasons.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="text-xs self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Feed
          </Button>
        </CardHeader>

        <CardContent className="p-6 space-y-6 font-sans">
          {/* Governance Notice */}
          <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-200/80 text-xs text-purple-950 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#994073] mt-0.5 flex-shrink-0" strokeWidth={1.75} />
            <div className="leading-relaxed">
              <strong>Institutional Boundary:</strong> Administration serves as an observer and governance authority. Mentorship request acceptance is determined solely by the assigned alumni mentor. Administrators cannot accept/decline requests, alter session status, or modify student feedback.
            </div>
          </div>

          {/* Governance Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 bg-zinc-50 border border-zinc-200/80 rounded-xl">
              <span className="text-[11px] font-semibold uppercase text-zinc-500">Tracked Interactions</span>
              <p className="text-2xl font-bold font-mono font-heading text-zinc-900 mt-1">{items.length}</p>
              <span className="text-[11px] text-zinc-400">{totalSessions} sessions scheduled</span>
            </div>

            <div className="p-3.5 bg-amber-50/70 border border-amber-200/80 rounded-xl">
              <span className="text-[11px] font-semibold uppercase text-amber-700">Pending Requests</span>
              <p className="text-2xl font-bold font-mono font-heading text-amber-900 mt-1">{pendingRequests}</p>
              <span className="text-[11px] text-amber-600">Awaiting mentor decision</span>
            </div>

            <div className="p-3.5 bg-emerald-50/70 border border-emerald-200/80 rounded-xl">
              <span className="text-[11px] font-semibold uppercase text-emerald-700">Completed Sessions</span>
              <p className="text-2xl font-bold font-mono font-heading text-emerald-900 mt-1">{completedCount}</p>
              <span className="text-[11px] text-emerald-600">Verified completions</span>
            </div>

            <div className="p-3.5 bg-sky-50/70 border border-sky-200/80 rounded-xl">
              <span className="text-[11px] font-semibold uppercase text-sky-700">Average Student Rating</span>
              <p className="text-2xl font-bold font-mono font-heading text-sky-900 mt-1 flex items-center gap-1">
                {avgRating} <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              </p>
              <span className="text-[11px] text-sky-600">{ratedItems.length} reviews submitted</span>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="space-y-3 pt-2 border-t border-zinc-100">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-3 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Search by student, alumni mentor, topic, or request/session ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-zinc-300 rounded-lg text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-[#994073]"
                />
              </div>
            </div>

            {/* Status Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-zinc-500 font-medium mr-1 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" /> Filter:
              </span>
              {(['ALL', 'PENDING', 'ACCEPTED', 'DECLINED', 'SCHEDULED', 'COMPLETED', 'CANCELLED', 'FEEDBACK'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    filter === f
                      ? 'bg-zinc-900 text-white shadow-sm'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  {f === 'ALL' ? `All (${items.length})` : f.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Oversight Table */}
          <div className="border border-zinc-200 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase font-mono text-[10px]">
                  <tr>
                    <th className="p-3">Interaction ID</th>
                    <th className="p-3">Mentee (Student)</th>
                    <th className="p-3">Mentor (Alumni)</th>
                    <th className="p-3">Topic Requested</th>
                    <th className="p-3">Lifecycle Status</th>
                    <th className="p-3">Scheduled Timing</th>
                    <th className="p-3">Feedback</th>
                    <th className="p-3 text-right">Inspection</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 bg-white">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-zinc-400 italic">
                        No mentorship records match the selected filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => (
                      <tr key={item.id} className="hover:bg-zinc-50/60 transition-colors">
                        <td className="p-3 font-mono text-[11px] text-zinc-500">
                          {item.session_id ? `SES-${item.session_id.substring(0, 8)}` : `REQ-${item.request_id?.substring(0, 8)}`}
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-zinc-900">{item.student_name || 'Student'}</div>
                          <div className="text-zinc-500 font-mono text-[11px]">{item.student_email}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-zinc-900">{item.mentor_name || 'Alumni Mentor'}</div>
                          <div className="text-zinc-500 font-mono text-[11px]">{item.mentor_email}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-medium text-zinc-800 line-clamp-1">{item.topic}</div>
                          {item.request_created_at && (
                            <span className="text-[10px] text-zinc-400">
                              Requested {new Date(item.request_created_at).toLocaleDateString()}
                            </span>
                          )}
                        </td>
                        <td className="p-3">{getStatusBadge(item)}</td>
                        <td className="p-3 text-zinc-600 font-mono text-[11px]">
                          {item.scheduled_start_at ? (
                            <div>
                              <div>{new Date(item.scheduled_start_at).toLocaleDateString()}</div>
                              <div className="text-zinc-400">
                                {new Date(item.scheduled_start_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (45m)
                              </div>
                            </div>
                          ) : (
                            <span className="text-zinc-400 italic">Not scheduled</span>
                          )}
                        </td>
                        <td className="p-3">
                          {item.feedback_rating ? (
                            <div className="flex items-center gap-1 font-semibold text-zinc-900">
                              <span>{item.feedback_rating}</span>
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            </div>
                          ) : (
                            <span className="text-zinc-400 text-[11px]">—</span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedItem(item)}
                            className="text-xs h-7 px-2.5 text-zinc-700"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1 text-zinc-500" /> Inspect
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Inspection Right-Side Sheet */}
      <Sheet open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
        <SheetContent side="right" className="flex flex-col h-full bg-white sm:max-w-md md:max-w-lg lg:max-w-xl p-0 font-sans">
          {selectedItem && (
            <>
              <SheetHeader className="p-6 border-b border-zinc-200/80 bg-zinc-50/60 space-y-2 flex-shrink-0">
                <div className="flex items-center gap-2">
                  <Badge variant="mono" size="sm" className="bg-zinc-900 text-white">
                    Governance Trace
                  </Badge>
                  {getStatusBadge(selectedItem)}
                </div>
                <SheetTitle className="text-lg font-heading font-semibold text-zinc-900">
                  {selectedItem.topic}
                </SheetTitle>
                <SheetDescription className="text-xs font-mono text-zinc-500">
                  Interaction ID: {selectedItem.id}
                </SheetDescription>
              </SheetHeader>

              <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
                {/* Participants */}
                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-zinc-50 border border-zinc-200">
                  <div>
                    <span className="text-[10px] font-semibold uppercase text-zinc-500 block mb-1">
                      Mentee (Student)
                    </span>
                    <strong className="text-zinc-900 block text-xs">{selectedItem.student_name}</strong>
                    <span className="font-mono text-zinc-600 block text-[11px]">{selectedItem.student_email}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold uppercase text-zinc-500 block mb-1">
                      Mentor (Alumni)
                    </span>
                    <strong className="text-zinc-900 block text-xs">{selectedItem.mentor_name}</strong>
                    <span className="font-mono text-zinc-600 block text-[11px]">{selectedItem.mentor_email}</span>
                  </div>
                </div>

                {/* Request Details */}
                <div className="space-y-2">
                  <h4 className="font-semibold text-zinc-800 uppercase tracking-wider text-[11px]">
                    Mentorship Request Specification
                  </h4>
                  <div className="p-3.5 rounded-xl border border-zinc-200 space-y-2 bg-white">
                    {selectedItem.goals && (
                      <div>
                        <span className="text-zinc-500 block text-[11px] font-medium">Student Learning Goals:</span>
                        <p className="text-zinc-800 mt-0.5 leading-relaxed">{selectedItem.goals}</p>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-100 text-[11px]">
                      <div>
                        <span className="text-zinc-400">Requested At:</span>{' '}
                        <span className="font-mono text-zinc-700">
                          {selectedItem.request_created_at ? new Date(selectedItem.request_created_at).toLocaleString() : 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-400">Decided By:</span>{' '}
                        <span className="font-semibold text-zinc-800">
                          {selectedItem.decision_by || 'Awaiting Mentor'}
                        </span>
                      </div>
                    </div>
                    {selectedItem.mentor_response_note && (
                      <div className="p-2.5 rounded-lg bg-orange-50 border border-orange-200 text-orange-950 text-[11px]">
                        <strong>Mentor Response Note:</strong> &quot;{selectedItem.mentor_response_note}&quot;
                      </div>
                    )}
                  </div>
                </div>

                {/* Session Scheduling Details */}
                {selectedItem.scheduled_start_at && (
                  <div className="space-y-2">
                    <h4 className="font-semibold text-zinc-800 uppercase tracking-wider text-[11px]">
                      Scheduled Video Session
                    </h4>
                    <div className="p-3.5 rounded-xl border border-zinc-200 space-y-2 bg-white text-[11px]">
                      <div className="flex justify-between py-1 border-b border-zinc-100">
                        <span className="text-zinc-500">Scheduled Window:</span>
                        <span className="font-mono font-semibold text-zinc-900">
                          {new Date(selectedItem.scheduled_start_at).toLocaleString()} &rarr;{' '}
                          {new Date(selectedItem.scheduled_end_at || '').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      {selectedItem.meeting_link && (
                        <div className="flex justify-between py-1 border-b border-zinc-100">
                          <span className="text-zinc-500">Meeting Room:</span>
                          <span className="font-mono text-blue-600 truncate max-w-[200px]">{selectedItem.meeting_link}</span>
                        </div>
                      )}
                      {selectedItem.cancellation_reason && (
                        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-950 text-[11px]">
                          <strong>Cancellation Reason:</strong> &quot;{selectedItem.cancellation_reason}&quot;
                          {selectedItem.cancelled_by && (
                            <span className="block mt-0.5 text-[10px] text-red-700">
                              Cancelled by: {selectedItem.cancelled_by}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Student Feedback */}
                {selectedItem.feedback_rating && (
                  <div className="space-y-2">
                    <h4 className="font-semibold text-zinc-800 uppercase tracking-wider text-[11px]">
                      Student Post-Session Feedback
                    </h4>
                    <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 space-y-2">
                      <div className="flex items-center gap-1 font-bold text-amber-900">
                        <span className="text-base">{selectedItem.feedback_rating} / 5</span>
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-4 h-4 ${
                                star <= (selectedItem.feedback_rating || 0)
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-zinc-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      {selectedItem.feedback_comments && (
                        <p className="text-zinc-800 leading-relaxed italic bg-white p-2.5 rounded-lg border border-amber-200">
                          &quot;{selectedItem.feedback_comments}&quot;
                        </p>
                      )}
                      {selectedItem.feedback_submitted_at && (
                        <span className="text-[10px] text-zinc-400 font-mono block">
                          Submitted: {new Date(selectedItem.feedback_submitted_at).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Append-Only Status Transition History */}
                <div className="space-y-2">
                  <h4 className="font-semibold text-zinc-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-zinc-500" />
                    Append-Only Status Transition Log
                  </h4>
                  {selectedItem.history.length === 0 ? (
                    <div className="text-zinc-400 italic p-3 bg-zinc-50 rounded-lg border border-zinc-200">
                      No subsequent status transitions recorded for this interaction.
                    </div>
                  ) : (
                    <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-100 overflow-hidden">
                      {selectedItem.history.map((h, i) => (
                        <div key={i} className="p-3 bg-white text-[11px] space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-zinc-900">
                              {h.previous_status} &rarr; <span className="text-[#994073]">{h.new_status}</span>
                            </span>
                            <span className="text-zinc-400 font-mono text-[10px]">
                              {new Date(h.changed_at).toLocaleString()}
                            </span>
                          </div>
                          {h.reason && <p className="text-zinc-600 italic">&quot;{h.reason}&quot;</p>}
                          {h.actor_name && (
                            <div className="text-[10px] text-zinc-400 font-mono">
                              Actor: {h.actor_name}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 bg-zinc-50 border-t border-zinc-200 flex justify-end">
                <Button variant="outline" size="sm" onClick={() => setSelectedItem(null)}>
                  Close Inspection
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};
