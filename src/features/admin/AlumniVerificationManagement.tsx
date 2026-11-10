import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Loader2,
  FileCheck,
  History,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/Dialog';
import { Textarea } from '../../components/ui/Textarea';
import { useAdmin } from '../../hooks/useAdmin';
import type { PendingVerificationItem } from '../../types/admin';
import { toast } from 'sonner';

export const AlumniVerificationManagement: React.FC = () => {
  const {
    fetchVerifications,
    approveVerification,
    rejectVerification,
    getVerificationDocumentUrl,
  } = useAdmin();

  const [tab, setTab] = useState<'PENDING' | 'HISTORY'>('PENDING');
  const [verifications, setVerifications] = useState<PendingVerificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Reject modal state
  const [rejectModalItem, setRejectModalItem] = useState<PendingVerificationItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectSubmitting, setRejectSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const data = await fetchVerifications(tab === 'PENDING' ? 'PENDING' : 'ALL');
    setVerifications(data);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [tab]);

  const handleApprove = async (item: PendingVerificationItem) => {
    setActionLoading(item.id);
    try {
      await approveVerification(item.id);
      toast.success(`Alumni verification for ${item.user?.full_name || 'applicant'} approved successfully!`);
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to approve verification');
    } finally {
      setActionLoading(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectModalItem) return;
    if (rejectionReason.trim().length < 5) {
      toast.error('Documented rejection reason must be at least 5 characters');
      return;
    }

    setRejectSubmitting(true);
    try {
      await rejectVerification(rejectModalItem.id, rejectionReason);
      toast.success(`Alumni verification for ${rejectModalItem.user?.full_name || 'applicant'} rejected.`);
      setRejectModalItem(null);
      setRejectionReason('');
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to reject verification');
    } finally {
      setRejectSubmitting(false);
    }
  };

  const handleViewDoc = async (storagePath: string) => {
    try {
      const url = await getVerificationDocumentUrl(storagePath);
      window.open(url, '_blank');
    } catch (err: unknown) {
      toast.error('Unable to generate document signed URL: ' + (err instanceof Error ? err.message : ''));
    }
  };

  return (
    <div className="space-y-6">
      {/* Subtab Navigation */}
      <div className="flex items-center gap-2 border-b border-zinc-200/80 pb-2">
        <button
          onClick={() => setTab('PENDING')}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
            tab === 'PENDING'
              ? 'bg-zinc-900 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <GraduationCap className="w-4 h-4" strokeWidth={1.75} />
          Pending Verifications ({tab === 'PENDING' ? verifications.length : '...'})
        </button>
        <button
          onClick={() => setTab('HISTORY')}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
            tab === 'HISTORY'
              ? 'bg-zinc-900 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <History className="w-4 h-4" strokeWidth={1.75} />
          Verification Decision History
        </button>
      </div>

      {/* Main Queue Card */}
      <Card variant="default" className="shadow-[0_1px_2px_rgba(15,23,42,0.04)] border-zinc-200/80">
        <CardHeader className="pb-3 border-b border-zinc-100">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-heading font-semibold text-zinc-900 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#D94E28]" strokeWidth={1.75} />
                {tab === 'PENDING' ? 'Pending Alumni Verifications Queue' : 'Alumni Verification Decision History'}
              </CardTitle>
              <CardDescription className="text-xs text-zinc-500 font-sans">
                {tab === 'PENDING'
                  ? 'Review submitted credentials and ID documents. Approvals execute atomic RPC approve_alumni_verification.'
                  : 'Historical audit record of all alumni verification approvals and rejections.'}
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={loadData} disabled={loading} className="text-xs">
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="p-12 text-center text-zinc-500 text-xs flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#D94E28]" />
              Loading verification records...
            </div>
          ) : verifications.length === 0 ? (
            <div className="p-12 text-center text-zinc-500 text-xs space-y-1 font-sans">
              <FileCheck className="w-8 h-8 text-zinc-300 mx-auto mb-2" strokeWidth={1.5} />
              <div className="font-semibold text-zinc-700">No Records Found</div>
              <p>
                {tab === 'PENDING'
                  ? 'All submitted alumni applications have been reviewed.'
                  : 'No verification decisions recorded yet.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {verifications.map((item) => {
                const isPending = item.verification_status === 'SUBMITTED' || item.verification_status === 'UNDER_REVIEW';

                return (
                  <div
                    key={item.id}
                    className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 text-xs font-sans">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-semibold text-sm text-zinc-900">
                          {item.user?.full_name || 'Alumni Applicant'}
                        </span>
                        <Badge
                          variant={
                            item.verification_status === 'APPROVED'
                              ? 'success'
                              : item.verification_status === 'REJECTED'
                              ? 'destructive'
                              : 'terracotta'
                          }
                          size="sm"
                        >
                          {item.verification_status}
                        </Badge>
                      </div>

                      <div className="text-zinc-600">
                        Email: <strong className="font-mono text-zinc-800">{item.user?.email}</strong>
                      </div>

                      <div className="text-zinc-600">
                        Claimed: {item.programme?.name || 'Academic Degree'} ({item.claimed_graduation_year}) • Roll Number:{' '}
                        <code className="font-mono font-semibold text-zinc-900 bg-zinc-100 px-1 py-0.5 rounded">{item.claimed_roll_number}</code>
                      </div>

                      <div className="text-[10px] text-zinc-400 font-mono">
                        Doc Hash: {item.document_sha256.substring(0, 16)}... • Submitted:{' '}
                        {new Date(item.created_at).toLocaleString()}
                      </div>

                      {item.rejection_reason && (
                        <div className="p-2.5 bg-red-50 border border-red-200 rounded-md text-red-800 text-[11px] mt-1">
                          <strong>Rejection Reason:</strong> {item.rejection_reason}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDoc(item.document_storage_path)}
                        className="text-xs"
                      >
                        <ExternalLink className="w-3.5 h-3.5 mr-1 text-zinc-400" strokeWidth={1.75} />
                        Inspect Document
                      </Button>

                      {isPending && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setRejectModalItem(item)}
                            className="text-xs text-red-600 hover:bg-red-50 border-red-200"
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
                            Reject
                          </Button>

                          <Button
                            variant="primary"
                            size="sm"
                            disabled={actionLoading === item.id}
                            onClick={() => handleApprove(item)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs shadow-sm"
                          >
                            {actionLoading === item.id ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                                Approving...
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
                                Approve Alumni
                              </>
                            )}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reject Confirmation Dialog */}
      <Dialog open={!!rejectModalItem} onOpenChange={(open) => !open && setRejectModalItem(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-2">
              <XCircle className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <DialogTitle className="text-center font-heading font-semibold text-zinc-900">
              Reject Alumni Verification
            </DialogTitle>
            <DialogDescription className="text-center text-xs text-zinc-500 font-sans">
              Applicant will receive a notification with the documented justification.
            </DialogDescription>
          </DialogHeader>

          {rejectModalItem && (
            <div className="space-y-3 mt-2 text-xs font-sans">
              <div className="p-3 bg-red-50/70 rounded-xl border border-red-200 text-red-950 space-y-0.5">
                <div>Applicant: <strong>{rejectModalItem.user?.full_name}</strong></div>
                <div className="font-mono text-red-700">{rejectModalItem.user?.email}</div>
                <div className="font-mono text-[11px] text-zinc-500">Claimed Roll: {rejectModalItem.claimed_roll_number}</div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700">
                  Documented Reason (Mandatory &ge; 5 characters):
                </label>
                <Textarea
                  rows={3}
                  placeholder="e.g. Uploaded document does not show official university seal, or roll number mismatch..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
              </div>

              <DialogFooter className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setRejectModalItem(null)}
                  disabled={rejectSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={rejectSubmitting || rejectionReason.trim().length < 5}
                  isLoading={rejectSubmitting}
                  onClick={handleConfirmReject}
                >
                  Confirm Rejection
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AlumniVerificationManagement;
