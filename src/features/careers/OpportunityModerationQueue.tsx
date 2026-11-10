// ============================================================================
// JKLU CONNECT — OpportunityModerationQueue Component
// File: src/features/careers/OpportunityModerationQueue.tsx
// ============================================================================

import React, { useState, useEffect } from 'react';
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Building,
  MapPin,
  Calendar,
  Loader2,
  RefreshCw,
  Eye,
  FileEdit,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/Dialog';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '../../components/ui/Sheet';
import { Textarea } from '../../components/ui/Textarea';
import { useAuth } from '../../hooks/useAuth';
import { useCareers } from '../../hooks/useCareers';
import { Opportunity } from '../../types/careers';
import { toast } from 'sonner';

export const OpportunityModerationQueue: React.FC = () => {
  const { user } = useAuth();
  const { loadPendingOpportunities, moderateOpportunity } = useCareers();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [previewOpp, setPreviewOpp] = useState<Opportunity | null>(null);

  // Moderation Dialog State
  const [actionType, setActionType] = useState<'REJECT' | 'CHANGES_REQUESTED' | null>(null);
  const [moderationNotes, setModerationNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const data = await loadPendingOpportunities();
      setOpportunities(data);
    } catch {
      toast.error('Failed to load opportunity moderation queue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  const handleApprove = async (opp: Opportunity) => {
    if (opp.creator_id === user?.id) {
      toast.error('Self-Approval Prohibited: You cannot approve your own opportunity.');
      return;
    }

    setActionLoading(true);
    try {
      await moderateOpportunity(opp.id, 'APPROVED_PUBLISHED');
      toast.success(`"${opp.title}" approved and published to the student career board!`);
      await fetchQueue();
      if (selectedOpp?.id === opp.id) setSelectedOpp(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Approval failed';
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!selectedOpp || !actionType) return;

    if (!moderationNotes.trim() || moderationNotes.trim().length < 5) {
      toast.error('Please provide a detailed justification (minimum 5 characters).');
      return;
    }

    setActionLoading(true);
    try {
      const decision = actionType === 'REJECT' ? 'REJECTED' : 'CHANGES_REQUESTED';
      await moderateOpportunity(selectedOpp.id, decision, moderationNotes.trim());
      toast.success(
        actionType === 'REJECT'
          ? 'Opportunity has been rejected.'
          : 'Changes requested. The publishing alumnus has been notified.'
      );
      setActionType(null);
      setModerationNotes('');
      await fetchQueue();
      setSelectedOpp(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Action failed';
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200/80 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="mono" size="sm" className="bg-emerald-50 text-emerald-800 border-emerald-300">
              AAL2 Protected
            </Badge>
            <Badge variant="terracotta" size="sm">{opportunities.length} Pending</Badge>
          </div>
          <h2 className="text-xl font-heading font-semibold text-zinc-900 tracking-tight">
            Opportunity Moderation Queue
          </h2>
          <p className="text-xs text-zinc-500 font-sans">
            Review alumni job and internship postings before campus publication.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={fetchQueue} disabled={loading} className="text-xs">
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          Refresh Queue
        </Button>
      </div>

      {/* Main List */}
      {loading ? (
        <div className="flex items-center justify-center p-12 bg-white rounded-xl border border-zinc-200/80">
          <Loader2 className="w-6 h-6 animate-spin text-[#D94E28]" />
        </div>
      ) : opportunities.length === 0 ? (
        <div className="text-center p-12 bg-white rounded-xl border border-zinc-200/80 space-y-3">
          <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto" strokeWidth={1.5} />
          <h3 className="text-sm font-semibold text-zinc-800 font-heading">All Caught Up!</h3>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto font-sans">
            There are currently no opportunities awaiting administrative moderation.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {opportunities.map((opp) => {
            const isCreator = opp.creator_id === user?.id;
            return (
              <Card key={opp.id} variant="default" className="overflow-hidden border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <CardHeader className="pb-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={opp.status === 'CHANGES_REQUESTED' ? 'warning' : 'terracotta'}
                          size="sm"
                        >
                          {opp.status}
                        </Badge>
                        <Badge variant="secondary" size="sm">
                          {opp.opportunity_type.replace('_', ' ')}
                        </Badge>
                        {opp.referral_available && (
                          <Badge variant="success" size="sm">
                            Referral Eligible
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-base font-heading font-semibold text-zinc-900">
                        {opp.title}
                      </CardTitle>
                      <CardDescription className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 font-sans">
                        <span className="flex items-center gap-1 font-medium text-zinc-700">
                          <Building className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                          {opp.organization}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                          {opp.location}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1 font-mono text-[11px]">
                          <Calendar className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                          Deadline: {opp.application_deadline}
                        </span>
                      </CardDescription>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPreviewOpp(opp)}
                        className="text-xs"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1 text-zinc-400" strokeWidth={1.75} />
                        Preview
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0 space-y-4">
                  <p className="text-xs text-zinc-600 line-clamp-2 font-sans">
                    {opp.description}
                  </p>

                  <div className="p-3 bg-zinc-50 rounded-lg border border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
                    <div className="text-zinc-600">
                      Posting Alumnus:{' '}
                      <strong className="text-zinc-900 font-medium">
                        {opp.creator?.full_name || 'Verified Alumnus'}
                      </strong>{' '}
                      ({opp.creator?.email || 'email-masked'})
                    </div>
                    {isCreator && (
                      <Badge variant="destructive" size="sm">
                        Self-Created (Approval Blocked)
                      </Badge>
                    )}
                  </div>

                  {opp.rejection_reason && (
                    <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-800">
                      <strong>Previous Notes:</strong> {opp.rejection_reason}
                    </div>
                  )}

                  {/* Actions Bar */}
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedOpp(opp);
                        setActionType('CHANGES_REQUESTED');
                        setModerationNotes(opp.rejection_reason || '');
                      }}
                      className="text-xs text-amber-700 hover:bg-amber-50 border-amber-300"
                    >
                      <FileEdit className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
                      Request Changes
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedOpp(opp);
                        setActionType('REJECT');
                        setModerationNotes('');
                      }}
                      className="text-xs text-red-600 hover:bg-red-50 border-red-200"
                    >
                      <XCircle className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
                      Reject
                    </Button>

                    <Button
                      variant="primary"
                      size="sm"
                      disabled={isCreator || actionLoading}
                      onClick={() => handleApprove(opp)}
                      className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                    >
                      <CheckCircle className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
                      Approve & Publish
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Moderation Justification Dialog */}
      <Dialog open={!!actionType} onOpenChange={(open) => !open && setActionType(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-2">
              <AlertTriangle className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <DialogTitle className="text-center font-heading font-semibold text-zinc-900">
              {actionType === 'REJECT' ? 'Reject Opportunity' : 'Request Changes'}
            </DialogTitle>
            <DialogDescription className="text-center text-xs text-zinc-500 font-sans">
              Provide documented feedback for the posting alumnus. This will be recorded in the audit trail.
            </DialogDescription>
          </DialogHeader>

          {selectedOpp && (
            <div className="space-y-3 mt-2 text-xs font-sans">
              <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 text-zinc-800 space-y-0.5">
                <div>Title: <strong>{selectedOpp.title}</strong></div>
                <div className="text-zinc-500">Company: {selectedOpp.organization}</div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700">
                  Moderator Notes & Reason (Mandatory &ge; 5 chars):
                </label>
                <Textarea
                  rows={3}
                  placeholder={
                    actionType === 'REJECT'
                      ? 'e.g. Ineligible role or missing official university recruitment authorization...'
                      : 'e.g. Please clarify stipend, working hours, and student eligibility criteria...'
                  }
                  value={moderationNotes}
                  onChange={(e) => setModerationNotes(e.target.value)}
                />
              </div>

              <DialogFooter className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setActionType(null)}
                  disabled={actionLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant={actionType === 'REJECT' ? 'destructive' : 'primary'}
                  size="sm"
                  disabled={actionLoading || moderationNotes.trim().length < 5}
                  isLoading={actionLoading}
                  onClick={handleConfirmAction}
                >
                  Confirm Decision
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Opportunity Preview Right-Side Sheet */}
      <Sheet open={!!previewOpp} onOpenChange={(open) => !open && setPreviewOpp(null)}>
        <SheetContent side="right" className="flex flex-col h-full bg-white sm:max-w-md md:max-w-lg lg:max-w-xl p-0">
          {previewOpp && (
            <>
              <div className="p-6 border-b border-zinc-200/80 bg-zinc-50/50 space-y-2 flex-shrink-0">
                <div className="flex items-center gap-2">
                  <Badge variant="terracotta" size="sm">{previewOpp.opportunity_type}</Badge>
                  {previewOpp.referral_available && (
                    <Badge variant="success" size="sm">Referral Eligible</Badge>
                  )}
                </div>
                <div>
                  <SheetTitle className="text-xl font-heading font-semibold text-zinc-900 tracking-tight">
                    {previewOpp.title}
                  </SheetTitle>
                  <SheetDescription className="text-xs text-zinc-500 font-sans">
                    {previewOpp.organization} • {previewOpp.location}
                  </SheetDescription>
                </div>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs font-sans">
                <div className="space-y-1">
                  <span className="font-semibold text-zinc-700 uppercase tracking-wider text-[11px]">
                    Description & Scope:
                  </span>
                  <p className="text-zinc-700 leading-relaxed whitespace-pre-wrap bg-zinc-50 p-3 rounded-lg border border-zinc-200">
                    {previewOpp.description}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 p-3 bg-zinc-50 rounded-lg border border-zinc-200 text-zinc-700">
                  <div>
                    Deadline: <strong className="font-mono">{previewOpp.application_deadline}</strong>
                  </div>
                  <div>
                    Creator ID: <span className="font-mono text-[10px]">{previewOpp.creator_id.substring(0, 12)}...</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-zinc-50 border-t border-zinc-200 flex justify-end">
                <Button variant="outline" size="sm" onClick={() => setPreviewOpp(null)}>
                  Close Preview
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default OpportunityModerationQueue;
