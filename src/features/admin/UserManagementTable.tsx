import React, { useState, useEffect } from 'react';
import {
  Search,
  UserCheck,
  UserX,
  Eye,
  Loader2,
  AlertTriangle,
  History,
  GraduationCap,
  Users,
  Briefcase,
  Calendar,
  ShieldCheck,
  Globe,
  MapPin,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '../../components/ui/Table';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '../../components/ui/Sheet';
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
import { useAuth } from '../../hooks/useAuth';
import type { AdminUserListItem, AdminUserDetails, UserRole, AccountStatus } from '../../types/admin';
import { toast } from 'sonner';

export const UserManagementTable: React.FC = () => {
  const { user: currentAuthUser } = useAuth();
  const {
    fetchUsers,
    fetchUserDetails,
    suspendUser,
    reinstateUser,
    verifyStudentEnrolment,
    fetchAcademicReference,
  } = useAdmin();

  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<AccountStatus | 'PENDING' | 'ALL'>('ALL');

  // Academic programmes for manual student verification
  const [programmes, setProgrammes] = useState<{ id: string; name: string; code: string }[]>([]);

  // Modal states
  const [selectedUser, setSelectedUser] = useState<AdminUserDetails | null>(null);
  const [suspendModalTarget, setSuspendModalTarget] = useState<AdminUserListItem | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [suspendLoading, setSuspendLoading] = useState(false);

  const [reinstateModalTarget, setReinstateModalTarget] = useState<AdminUserListItem | null>(null);
  const [reinstateReason, setReinstateReason] = useState('');
  const [reinstateLoading, setReinstateLoading] = useState(false);

  // Student verification dialog state
  const [verifyTarget, setVerifyTarget] = useState<AdminUserDetails | null>(null);
  const [verifyDecision, setVerifyDecision] = useState<'APPROVE' | 'REJECT' | 'REQUEST_CORRECTION'>('APPROVE');
  const [verifyReason, setVerifyReason] = useState('');
  const [verifyRollNumber, setVerifyRollNumber] = useState('');
  const [verifyProgrammeId, setVerifyProgrammeId] = useState('');
  const [verifySemester, setVerifySemester] = useState(1);
  const [verificationMode, setVerificationMode] = useState<'ROSTER' | 'MANUAL_ADMIN'>('ROSTER');
  const [manualConfirmed, setManualConfirmed] = useState(false);
  const [verifyErrorDiag, setVerifyErrorDiag] = useState<{ message: string; code?: string; details?: string; correlationId: string } | null>(null);
  const [verifyLoading, setVerifyLoading] = useState(false);

  useEffect(() => {
    fetchAcademicReference().then((ref) => {
      if (ref.programmes) {
        setProgrammes(ref.programmes);
      }
    });
  }, [fetchAcademicReference]);

  const loadUsers = async () => {
    setLoading(true);
    const data = await fetchUsers({
      search,
      role: roleFilter,
      status: statusFilter,
    });
    setUsers(data);
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers();
  };

  const handleOpenDetails = async (userId: string) => {
    const details = await fetchUserDetails(userId);
    setSelectedUser(details);
  };

  const handleConfirmSuspend = async () => {
    if (!suspendModalTarget) return;
    if (suspendReason.trim().length < 5) {
      toast.error('Documented suspension reason must be at least 5 characters');
      return;
    }

    setSuspendLoading(true);
    try {
      await suspendUser(suspendModalTarget.id, suspendReason);
      toast.success(`Account for ${suspendModalTarget.full_name} has been suspended.`);
      setSuspendModalTarget(null);
      setSuspendReason('');
      await loadUsers();
      if (selectedUser?.id === suspendModalTarget.id) {
        handleOpenDetails(suspendModalTarget.id);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to suspend account');
    } finally {
      setSuspendLoading(false);
    }
  };

  const handleConfirmReinstate = async () => {
    if (!reinstateModalTarget) return;
    if (reinstateReason.trim().length < 5) {
      toast.error('Documented reinstatement reason must be at least 5 characters');
      return;
    }

    setReinstateLoading(true);
    try {
      await reinstateUser(reinstateModalTarget.id, reinstateReason);
      toast.success(`Account for ${reinstateModalTarget.full_name} has been reinstated.`);
      setReinstateModalTarget(null);
      setReinstateReason('');
      await loadUsers();
      if (selectedUser?.id === reinstateModalTarget.id) {
        handleOpenDetails(reinstateModalTarget.id);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to reinstate account');
    } finally {
      setReinstateLoading(false);
    }
  };

  const openStudentVerifyModal = (
    student: AdminUserDetails,
    decision: 'APPROVE' | 'REJECT' | 'REQUEST_CORRECTION'
  ) => {
    const matchedRoster = student.matching_roster_records?.[0];
    setVerifyTarget(student);
    setVerifyDecision(decision);
    setVerifyReason('');
    setVerifyErrorDiag(null);
    setManualConfirmed(false);

    if (matchedRoster) {
      setVerificationMode('ROSTER');
      setVerifyRollNumber(matchedRoster.roll_number || '');
      setVerifyProgrammeId(
        matchedRoster.academic_programmes?.id ||
          programmes[0]?.id ||
          '20000000-0000-4000-a000-000000000001'
      );
      setVerifySemester(matchedRoster.current_semester || 1);
    } else {
      setVerificationMode('MANUAL_ADMIN');
      setVerifyRollNumber(student.student_enrolments?.[0]?.roll_number || '');
      setVerifyProgrammeId(
        programmes[0]?.id || '20000000-0000-4000-a000-000000000001'
      );
      setVerifySemester(student.student_enrolments?.[0]?.current_semester || 1);
    }
  };

  const handleConfirmStudentVerify = async () => {
    if (!verifyTarget) return;
    if (verifyReason.trim().length < 5) {
      toast.error('Administrative reason must be at least 5 characters');
      return;
    }

    if (verifyDecision === 'APPROVE') {
      if (verificationMode === 'ROSTER') {
        const hasMatch = (verifyTarget.matching_roster_records && verifyTarget.matching_roster_records.length > 0);
        if (!hasMatch) {
          toast.error('No matching record in uploaded roster. Please select "Manual Verification" or upload a roster first.');
          return;
        }
      } else if (verificationMode === 'MANUAL_ADMIN') {
        if (!verifyRollNumber.trim()) {
          toast.error('Roll Number is mandatory for manual student verification.');
          return;
        }
        if (!manualConfirmed) {
          toast.error('Please check the confirmation box indicating independent verification of academic records.');
          return;
        }
      }
    }

    setVerifyLoading(true);
    setVerifyErrorDiag(null);
    try {
      await verifyStudentEnrolment({
        studentId: verifyTarget.id,
        decision: verifyDecision,
        reason: verifyReason.trim(),
        verificationSource: verificationMode,
        rollNumber: verifyRollNumber.trim() || undefined,
        programmeId: verifyProgrammeId || undefined,
        semester: verifySemester || 1,
      });

      const actionWord =
        verifyDecision === 'APPROVE'
          ? 'approved and activated'
          : verifyDecision === 'REJECT'
          ? 'rejected'
          : 'sent a correction request to';
      toast.success(`Successfully ${actionWord} ${verifyTarget.full_name}.`);
      setVerifyTarget(null);
      setVerifyReason('');
      setManualConfirmed(false);
      await loadUsers();
      if (selectedUser?.id === verifyTarget.id) {
        await handleOpenDetails(verifyTarget.id);
      }
    } catch (err: any) {
      const diag = err?.diagnostic;
      if (diag) {
        setVerifyErrorDiag(diag);
        toast.error(diag.message);
      } else {
        toast.error(err instanceof Error ? err.message : 'Verification action failed');
      }
    } finally {
      setVerifyLoading(false);
    }
  };

  const getRoleBadgeVariant = (role: UserRole) => {
    switch (role) {
      case 'ADMIN':
        return 'mono';
      case 'ALUMNI':
        return 'terracotta';
      case 'STUDENT':
        return 'secondary';
      default:
        return 'default';
    }
  };

  const getStatusBadgeVariant = (status: AccountStatus) => {
    switch (status) {
      case 'ACTIVE':
        return 'success';
      case 'SUSPENDED':
        return 'destructive';
      case 'PENDING_EMAIL_VERIFICATION':
      case 'PENDING_ENROLMENT_VERIFICATION':
      case 'PENDING_ALUMNI_VERIFICATION':
        return 'warning';
      case 'DEACTIVATED':
        return 'destructive';
      default:
        return 'default';
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <Card variant="default" className="bg-white border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <CardContent className="p-4 space-y-4">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-3 text-zinc-400" strokeWidth={1.75} />
              <input
                type="text"
                placeholder="Search users by full name or institutional email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-zinc-300 rounded-lg text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] transition-colors"
              />
            </div>
            <Button type="submit" variant="primary" size="sm" className="text-xs">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1 border-t border-zinc-100 text-xs">
            {/* Role Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-500 font-medium">Role:</span>
              {(['ALL', 'STUDENT', 'ALUMNI', 'ADMIN'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    roleFilter === r
                      ? 'bg-zinc-900 text-white shadow-sm'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-500 font-medium">Status:</span>
              {(['ALL', 'ACTIVE', 'PENDING', 'SUSPENDED'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    statusFilter === s
                      ? 'bg-zinc-900 text-white shadow-sm'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* High-Density Users Table */}
      <Card variant="default" className="shadow-[0_1px_2px_rgba(15,23,42,0.04)] border-zinc-200/80">
        <CardHeader className="pb-3 border-b border-zinc-100">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-heading font-semibold text-zinc-900">
                User Directory & Account Governance
              </CardTitle>
              <CardDescription className="text-xs text-zinc-500 font-sans">
                Governed identities with Row Level Security, role assignments, and lifecycle audit records
              </CardDescription>
            </div>
            <Badge variant="mono" size="sm" className="bg-zinc-100 text-zinc-800">
              {users.length} Records Found
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-zinc-500 text-xs flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#D94E28]" />
              Querying authorized user directory...
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center text-zinc-500 text-xs font-sans">
              No matching user accounts found for the selected criteria.
            </div>
          ) : (
            <>
              {/* Desktop High-Density Table View (md and above) */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User Identity</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Account Status</TableHead>
                      <TableHead>Academic / Roll</TableHead>
                      <TableHead>Registered</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((u) => {
                      const isSelf = currentAuthUser?.id === u.id;
                      const roll =
                        u.student_enrolments?.[0]?.roll_number ||
                        u.alumni_verifications?.claimed_roll_number ||
                        '—';

                      return (
                        <TableRow key={u.id}>
                          <TableCell className="py-3 px-4">
                            <div className="font-semibold text-zinc-900 text-xs">{u.full_name}</div>
                            <div className="text-zinc-500 font-mono text-[11px]">{u.email}</div>
                          </TableCell>
                          <TableCell className="py-3 px-4">
                            <Badge variant={getRoleBadgeVariant(u.role)} size="sm">
                              {u.role}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-3 px-4">
                            <Badge variant={getStatusBadgeVariant(u.account_status)} size="sm">
                              {u.account_status}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-3 px-4 font-mono text-zinc-700 text-xs">
                            {roll}
                          </TableCell>
                          <TableCell className="py-3 px-4 text-zinc-400 font-mono text-[11px]">
                            {new Date(u.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                            {u.role === 'STUDENT' && u.account_status === 'PENDING_ENROLMENT_VERIFICATION' && (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handleOpenDetails(u.id)}
                                className="text-xs h-7 px-2.5 bg-sky-600 hover:bg-sky-700 text-white"
                              >
                                <ShieldCheck className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
                                Verify Enrollment
                              </Button>
                            )}

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenDetails(u.id)}
                              className="text-xs h-7 px-2.5"
                            >
                              <Eye className="w-3.5 h-3.5 mr-1 text-zinc-400" strokeWidth={1.75} />
                              Details
                            </Button>

                            {u.account_status === 'SUSPENDED' ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setReinstateModalTarget(u)}
                                className="text-xs h-7 px-2.5 text-emerald-700 hover:bg-emerald-50 border-emerald-300"
                              >
                                <UserCheck className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
                                Reinstate
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isSelf}
                                onClick={() => setSuspendModalTarget(u)}
                                className="text-xs h-7 px-2.5 text-red-600 hover:bg-red-50 border-red-200"
                                title={isSelf ? 'Self-suspension prohibited' : 'Suspend account'}
                              >
                                <UserX className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
                                Suspend
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Deliberate Stacked Cards View (below md) */}
              <div className="block md:hidden divide-y divide-zinc-200">
                {users.map((u) => {
                  const isSelf = currentAuthUser?.id === u.id;
                  const roll =
                    u.student_enrolments?.[0]?.roll_number ||
                    u.alumni_verifications?.claimed_roll_number ||
                    '—';

                  return (
                    <div key={u.id} className="p-4 space-y-3 bg-white">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-zinc-900 text-sm truncate">{u.full_name}</div>
                          <div className="text-zinc-500 font-mono text-xs break-all mt-0.5">{u.email}</div>
                        </div>
                        <div className="flex flex-col items-end gap-1 flex-shrink-0">
                          <Badge variant={getRoleBadgeVariant(u.role)} size="sm">
                            {u.role}
                          </Badge>
                          <Badge variant={getStatusBadgeVariant(u.account_status)} size="sm">
                            {u.account_status}
                          </Badge>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs py-2 border-t border-b border-zinc-100 font-sans">
                        <div>
                          <span className="text-zinc-400 block text-[10px] uppercase font-mono">Academic / Roll</span>
                          <span className="font-mono text-zinc-800 font-semibold">{roll}</span>
                        </div>
                        <div>
                          <span className="text-zinc-400 block text-[10px] uppercase font-mono">Registered</span>
                          <span className="font-mono text-zinc-600">{new Date(u.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {u.role === 'STUDENT' && u.account_status === 'PENDING_ENROLMENT_VERIFICATION' && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleOpenDetails(u.id)}
                            className="w-full text-xs h-9 justify-center bg-sky-600 hover:bg-sky-700 text-white"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
                            Verify Student Enrollment
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenDetails(u.id)}
                          className="flex-1 text-xs h-9 justify-center"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1.5 text-zinc-500" strokeWidth={1.75} />
                          Details
                        </Button>

                        {u.account_status === 'SUSPENDED' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setReinstateModalTarget(u)}
                            className="flex-1 text-xs h-9 justify-center text-emerald-700 hover:bg-emerald-50 border-emerald-300"
                          >
                            <UserCheck className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
                            Reinstate
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isSelf}
                            onClick={() => setSuspendModalTarget(u)}
                            className="flex-1 text-xs h-9 justify-center text-red-600 hover:bg-red-50 border-red-200"
                            title={isSelf ? 'Self-suspension prohibited' : 'Suspend account'}
                          >
                            <UserX className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
                            Suspend
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* User Details Right-Side Sheet */}
      <Sheet open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <SheetContent side="right" className="flex flex-col h-full bg-white sm:max-w-md md:max-w-lg lg:max-w-xl p-0">
          {selectedUser && (
            <>
              <div className="p-6 border-b border-zinc-200/80 bg-zinc-50/50 space-y-2 flex-shrink-0">
                <div className="flex items-center gap-2">
                  <Badge variant={getRoleBadgeVariant(selectedUser.role)} size="sm">
                    {selectedUser.role}
                  </Badge>
                  <Badge variant={getStatusBadgeVariant(selectedUser.account_status)} size="sm">
                    {selectedUser.account_status}
                  </Badge>
                </div>
                <div>
                  <SheetTitle className="text-xl font-heading font-semibold text-zinc-900 tracking-tight">
                    {selectedUser.full_name}
                  </SheetTitle>
                  <SheetDescription className="font-mono text-xs text-zinc-500">
                    {selectedUser.email}
                  </SheetDescription>
                </div>
                <div className="text-[11px] font-mono text-zinc-400">
                  UUID: {selectedUser.id}
                </div>
              </div>

              <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs font-sans">
                {/* Student Verification Inspection & Actions (Priority 0) */}
                {selectedUser.role === 'STUDENT' && selectedUser.account_status === 'PENDING_ENROLMENT_VERIFICATION' && (
                  <div className="p-4 bg-amber-50/70 rounded-xl border border-amber-200/90 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-amber-950 flex items-center gap-1.5 text-sm">
                        <ShieldCheck className="w-4 h-4 text-amber-600" strokeWidth={1.75} />
                        Verify Student Enrollment
                      </div>
                      <Badge variant="warning" size="sm">PENDING ENROLMENT</Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-zinc-800 bg-white p-3 rounded-lg border border-amber-100">
                      <div>
                        <span className="text-zinc-500 block text-[10px] uppercase font-mono">Full Name</span>
                        <strong className="font-medium">{selectedUser.full_name}</strong>
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[10px] uppercase font-mono">Email Confirmation</span>
                        {selectedUser.email_verified_at || selectedUser.account_status === 'PENDING_ENROLMENT_VERIFICATION' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed (@jklu.edu.in)
                          </span>
                        ) : (
                          <span className="text-rose-600 font-semibold">Unconfirmed</span>
                        )}
                      </div>
                      <div className="sm:col-span-2">
                        <span className="text-zinc-500 block text-[10px] uppercase font-mono">Institutional Email</span>
                        <strong className="font-mono">{selectedUser.email}</strong>
                      </div>
                    </div>

                    {/* Matching Roster Records */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-amber-950">Registrar Roster Match Inspection:</div>
                      {selectedUser.matching_roster_records && selectedUser.matching_roster_records.length > 0 ? (
                        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900 space-y-1">
                          <div className="font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Matching Roster Record Found!
                          </div>
                          {selectedUser.matching_roster_records.map((rec) => (
                            <div key={rec.id} className="text-[11px] font-mono">
                              Roll: <strong>{rec.roll_number}</strong> | Prog: {rec.academic_programmes?.code || 'IET'} | Sem: {rec.current_semester}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-2.5 bg-white border border-amber-200 rounded-lg text-zinc-600 italic text-[11px]">
                          No pre-existing CSV roster record matches {selectedUser.email}. Manual verification &amp; roster linkage required.
                        </div>
                      )}
                    </div>

                    {/* Three Distinct Admin Actions */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => openStudentVerifyModal(selectedUser, 'APPROVE')}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        Approve Enrollment
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openStudentVerifyModal(selectedUser, 'REQUEST_CORRECTION')}
                        className="border-amber-300 text-amber-800 hover:bg-amber-100 text-xs"
                      >
                        Request Correction
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openStudentVerifyModal(selectedUser, 'REJECT')}
                        className="border-rose-300 text-rose-700 hover:bg-rose-50 text-xs"
                      >
                        Reject Enrollment
                      </Button>
                    </div>
                  </div>
                )}

                {/* Student Enrolment Info */}
                {selectedUser.role === 'STUDENT' && selectedUser.student_enrolments && selectedUser.student_enrolments.length > 0 && (
                  <div className="p-4 bg-sky-50/60 rounded-xl border border-sky-200/80 space-y-2">
                    <div className="font-semibold text-sky-950 flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-sky-700" strokeWidth={1.75} />
                      Student Enrolment Credential
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-zinc-700">
                      <div>
                        Roll Number: <strong className="font-mono">{selectedUser.student_enrolments[0].roll_number}</strong>
                      </div>
                      <div>
                        Semester: <strong className="font-mono">{selectedUser.student_enrolments[0].current_semester}</strong>
                      </div>
                      <div className="col-span-2">
                        Category: <strong>{selectedUser.student_enrolments[0].academic_programmes?.name || 'Institute of Engineering & Technology (IET)'}</strong>
                      </div>
                      <div className="col-span-2">
                        Status: <Badge variant="success" size="sm">Institutionally Confirmed</Badge>
                      </div>
                    </div>
                  </div>
                )}

                {/* Alumni Credentials */}
                {selectedUser.role === 'ALUMNI' && selectedUser.alumni_verifications && (
                  <div className="p-4 bg-orange-50/60 rounded-xl border border-orange-200/80 space-y-2">
                    <div className="font-semibold text-orange-950 flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-[#D94E28]" strokeWidth={1.75} />
                      Alumni Verification Credential
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-zinc-700">
                      <div>
                        Claimed Roll: <strong className="font-mono">{selectedUser.alumni_verifications.claimed_roll_number}</strong>
                      </div>
                      <div>
                        Graduation Year: <strong className="font-mono">{selectedUser.alumni_verifications.claimed_graduation_year}</strong>
                      </div>
                      <div className="col-span-2">
                        Verification Status: <Badge variant="warning" size="sm">{selectedUser.alumni_verifications.verification_status}</Badge>
                      </div>
                    </div>
                  </div>
                )}

                {/* Platform Engagement Metrics */}
                <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200/80 space-y-3">
                  <div className="font-semibold text-zinc-900 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
                      Platform Activity & Network Metrics
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono">Real-time DB Counts</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2.5 bg-white rounded-lg border border-zinc-200/70 text-center">
                      <div className="text-[10px] font-medium text-zinc-500 flex items-center justify-center gap-1">
                        <Users className="w-3 h-3 text-zinc-400" />
                        Connections
                      </div>
                      <div className="text-base font-bold text-zinc-900 font-heading mt-0.5">
                        {selectedUser.connections_count ?? 0}
                      </div>
                    </div>
                    <div className="p-2.5 bg-white rounded-lg border border-zinc-200/70 text-center">
                      <div className="text-[10px] font-medium text-zinc-500 flex items-center justify-center gap-1">
                        <Calendar className="w-3 h-3 text-zinc-400" />
                        Mentorships
                      </div>
                      <div className="text-base font-bold text-zinc-900 font-heading mt-0.5">
                        {selectedUser.mentorship_count ?? 0}
                      </div>
                    </div>
                    <div className="p-2.5 bg-white rounded-lg border border-zinc-200/70 text-center">
                      <div className="text-[10px] font-medium text-zinc-500 flex items-center justify-center gap-1">
                        <Briefcase className="w-3 h-3 text-zinc-400" />
                        Careers/Apps
                      </div>
                      <div className="text-base font-bold text-zinc-900 font-heading mt-0.5">
                        {selectedUser.applications_count ?? 0}
                      </div>
                    </div>
                  </div>

                  {/* Mentor Profile details if available */}
                  {selectedUser.mentor_profile && (
                    <div className="pt-2 border-t border-zinc-200/60 space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-zinc-700">Mentor Availability:</span>
                        <Badge variant={selectedUser.mentor_profile.is_active ? 'success' : 'secondary'} size="sm">
                          {selectedUser.mentor_profile.is_active ? 'Accepting Mentees' : 'Unavailable'}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-zinc-600">
                        <span>Capacity:</span>
                        <span className="font-medium font-mono">{selectedUser.mentor_profile.max_mentees} mentees max</span>
                      </div>
                      {selectedUser.mentor_profile.topics && selectedUser.mentor_profile.topics.length > 0 && (
                        <div>
                          <div className="text-zinc-500 mb-1">Topics:</div>
                          <div className="flex flex-wrap gap-1">
                            {selectedUser.mentor_profile.topics.map((t, idx) => (
                              <span key={idx} className="px-1.5 py-0.5 bg-zinc-200/70 text-zinc-700 rounded text-[10px]">
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Privacy & Governance Consents */}
                <div className="p-3 bg-zinc-50/80 rounded-xl border border-zinc-200/80 space-y-2">
                  <div className="font-semibold text-zinc-800 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-zinc-500" strokeWidth={1.75} />
                    Directory & Privacy Consents
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-zinc-600 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Directory Visibility:</span>
                      <strong className="text-zinc-800">{selectedUser.directory_visibility_consent !== false ? 'Public' : 'Hidden'}</strong>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-sky-600" />
                      <span>Globe Location:</span>
                      <strong className="text-zinc-800">{selectedUser.location_visibility_consent ? 'Visible' : 'Masked'}</strong>
                    </div>
                  </div>
                  {selectedUser.current_city && (
                    <div className="text-[11px] text-zinc-500">
                      City: <strong className="text-zinc-700">{selectedUser.current_city}</strong> · Timezone: <strong className="font-mono text-zinc-700">{selectedUser.timezone || 'Asia/Kolkata'}</strong>
                    </div>
                  )}
                </div>

                {/* Biography */}
                {selectedUser.bio && (
                  <div className="space-y-1">
                    <div className="font-semibold text-zinc-700">Biography:</div>
                    <p className="text-zinc-600 bg-zinc-50 p-3 rounded-lg border border-zinc-200 whitespace-pre-wrap">
                      {selectedUser.bio}
                    </p>
                  </div>
                )}

                {/* Lifecycle Transition History (Append-Only) */}
                <div className="space-y-2.5">
                  <div className="font-semibold text-zinc-800 flex items-center gap-1.5">
                    <History className="w-4 h-4 text-zinc-500" strokeWidth={1.75} />
                    Lifecycle Transition Audit Trail (Append-Only)
                  </div>
                  {selectedUser.lifecycle_events.length === 0 ? (
                    <div className="text-zinc-400 italic">No transition events recorded.</div>
                  ) : (
                    <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-100 overflow-hidden">
                      {selectedUser.lifecycle_events.map((ev) => (
                        <div key={ev.id} className="p-3 bg-white text-[11px] space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold text-zinc-900">{ev.event_type}</span>
                            <span className="text-zinc-400 font-mono">
                              {new Date(ev.created_at).toLocaleString()}
                            </span>
                          </div>
                          <div className="text-zinc-600">
                            Transition: <code className="font-mono bg-zinc-100 px-1 py-0.5 rounded">{ev.previous_status || 'NONE'}</code> &rarr;{' '}
                            <code className="font-mono bg-zinc-100 px-1 py-0.5 rounded">{ev.new_status}</code>
                          </div>
                          {ev.trigger_reason && (
                            <div className="text-zinc-500 italic">
                              Reason: &quot;{ev.trigger_reason}&quot;
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 bg-zinc-50 border-t border-zinc-200 flex justify-end">
                <Button variant="outline" size="sm" onClick={() => setSelectedUser(null)}>
                  Close
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Suspend Confirmation Dialog */}
      <Dialog open={!!suspendModalTarget} onOpenChange={(open) => !open && setSuspendModalTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-2">
              <AlertTriangle className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <DialogTitle className="text-center">Suspend User Account</DialogTitle>
            <DialogDescription className="text-center text-xs">
              Suspending revokes all database query access via Row Level Security (<code className="font-mono">account_status = &apos;SUSPENDED&apos;</code>).
            </DialogDescription>
          </DialogHeader>

          {suspendModalTarget && (
            <div className="space-y-3 mt-2 text-xs font-sans">
              <div className="p-3 bg-red-50/70 rounded-xl border border-red-200 text-red-950 space-y-0.5">
                <div>Target: <strong>{suspendModalTarget.full_name}</strong></div>
                <div className="font-mono text-red-700">{suspendModalTarget.email}</div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700">
                  Documented Reason (Mandatory &ge; 5 characters):
                </label>
                <Textarea
                  rows={3}
                  placeholder="e.g. Disciplinary suspension pending university conduct committee review..."
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                />
              </div>

              <DialogFooter className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSuspendModalTarget(null)}
                  disabled={suspendLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={suspendLoading || suspendReason.trim().length < 5}
                  isLoading={suspendLoading}
                  onClick={handleConfirmSuspend}
                >
                  Confirm Suspension
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reinstate Confirmation Dialog */}
      <Dialog open={!!reinstateModalTarget} onOpenChange={(open) => !open && setReinstateModalTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2">
              <UserCheck className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <DialogTitle className="text-center">Reinstate User Account</DialogTitle>
            <DialogDescription className="text-center text-xs">
              Reinstating restores active account status and RLS permissions (<code className="font-mono">account_status = &apos;ACTIVE&apos;</code>).
            </DialogDescription>
          </DialogHeader>

          {reinstateModalTarget && (
            <div className="space-y-3 mt-2 text-xs font-sans">
              <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 text-emerald-950 space-y-0.5">
                <div>Target: <strong>{reinstateModalTarget.full_name}</strong></div>
                <div className="font-mono text-emerald-700">{reinstateModalTarget.email}</div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700">
                  Documented Reason (Mandatory &ge; 5 characters):
                </label>
                <Textarea
                  rows={3}
                  placeholder="e.g. Conduct review completed and cleared by Dean of Students..."
                  value={reinstateReason}
                  onChange={(e) => setReinstateReason(e.target.value)}
                />
              </div>

              <DialogFooter className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setReinstateModalTarget(null)}
                  disabled={reinstateLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={reinstateLoading || reinstateReason.trim().length < 5}
                  isLoading={reinstateLoading}
                  onClick={handleConfirmReinstate}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  Confirm Reinstatement
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Verify Student Enrollment Decision Dialog */}
      <Dialog open={!!verifyTarget} onOpenChange={(open) => !open && setVerifyTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-2 ${
                verifyDecision === 'APPROVE'
                  ? 'bg-emerald-50 text-emerald-600'
                  : verifyDecision === 'REJECT'
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-amber-50 text-amber-600'
              }`}
            >
              <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <DialogTitle className="text-center">
              {verifyDecision === 'APPROVE'
                ? 'Approve Student Enrollment'
                : verifyDecision === 'REJECT'
                ? 'Reject Student Enrollment'
                : 'Request Enrollment Correction'}
            </DialogTitle>
            <DialogDescription className="text-center text-xs">
              {verifyDecision === 'APPROVE'
                ? 'Verify institutional enrollment, link to registrar roster, and activate account.'
                : verifyDecision === 'REJECT'
                ? 'Reject institutional enrollment and deactivate access.'
                : 'Send an actionable notification asking the student to correct their information.'}
            </DialogDescription>
          </DialogHeader>

          {verifyTarget && (
            <div className="space-y-3 mt-2 text-xs font-sans">
              {/* Student Identity & Email Status Header */}
              <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div>
                    Student: <strong>{verifyTarget.full_name}</strong>
                  </div>
                  {verifyTarget.email_verified_at ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Email Confirmed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      <AlertTriangle className="w-3 h-3 text-amber-600" />
                      Email Not Confirmed
                    </span>
                  )}
                </div>
                <div className="font-mono text-zinc-600">{verifyTarget.email}</div>
              </div>

              {/* Mode Selection & Details (Approval Mode) */}
              {verifyDecision === 'APPROVE' && (
                <div className="space-y-3">
                  {/* Two Verification Modes Toggle */}
                  <div className="flex rounded-lg border border-zinc-200 p-1 bg-zinc-100 gap-1">
                    <button
                      type="button"
                      onClick={() => setVerificationMode('ROSTER')}
                      className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium transition-all ${
                        verificationMode === 'ROSTER'
                          ? 'bg-white text-zinc-900 shadow-sm border border-zinc-200 font-semibold'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      Mode A: Official Roster Match
                    </button>
                    <button
                      type="button"
                      onClick={() => setVerificationMode('MANUAL_ADMIN')}
                      className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium transition-all ${
                        verificationMode === 'MANUAL_ADMIN'
                          ? 'bg-white text-zinc-900 shadow-sm border border-zinc-200 font-semibold'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      Mode B: Manual Verification
                    </button>
                  </div>

                  {/* MODE A: Official Uploaded Roster Match */}
                  {verificationMode === 'ROSTER' && (
                    <div className="space-y-2.5">
                      {verifyTarget.matching_roster_records && verifyTarget.matching_roster_records.length > 0 ? (
                        <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200 space-y-2">
                          <div className="flex items-center gap-1.5 text-blue-900 font-semibold text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                            Official Institutional Roster Record Found
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-[11px] text-zinc-700 bg-white/70 p-2.5 rounded-lg border border-blue-100">
                            <div>
                              <span className="text-zinc-500 block">Roll Number:</span>
                              <strong className="font-mono text-zinc-900">
                                {verifyTarget.matching_roster_records[0].roll_number}
                              </strong>
                            </div>
                            <div>
                              <span className="text-zinc-500 block">Semester:</span>
                              <strong className="font-mono text-zinc-900">
                                Semester {verifyTarget.matching_roster_records[0].current_semester}
                              </strong>
                            </div>
                            <div className="col-span-2">
                              <span className="text-zinc-500 block">Programme / Institute:</span>
                              <strong className="text-zinc-900">
                                {verifyTarget.matching_roster_records[0].academic_programmes?.code} —{' '}
                                {verifyTarget.matching_roster_records[0].academic_programmes?.name ||
                                  'Institute of Engineering & Technology'}
                              </strong>
                            </div>
                          </div>
                          <p className="text-[10px] text-blue-800">
                            Source: Official Registrar Roster. Approving will link this account to the pre-enrolled roster record.
                          </p>
                        </div>
                      ) : (
                        <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-2">
                          <div className="flex items-center gap-1.5 text-amber-900 font-semibold text-[11px]">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            No Matching Roster Record Found
                          </div>
                          <p className="text-[11px] text-amber-800 leading-relaxed">
                            No pre-enrolled roster record was found for{' '}
                            <code className="font-mono text-xs">{verifyTarget.email}</code>. You can switch to
                            <strong> Manual Verification</strong> to approve this student with independently checked academic details.
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setVerificationMode('MANUAL_ADMIN')}
                            className="w-full text-xs bg-white hover:bg-amber-100/50 text-amber-900 border-amber-300"
                          >
                            Switch to Mode B: Manual Verification
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* MODE B: Manual Academic Information Entry */}
                  {verificationMode === 'MANUAL_ADMIN' && (
                    <div className="space-y-2.5 p-3 bg-emerald-50/40 rounded-xl border border-emerald-200/70">
                      <div className="text-[11px] text-emerald-900 font-medium">
                        Manual verification allows independent approval when a student is not present in the roster. Verification source will be recorded as <code className="font-mono font-semibold">MANUAL_ADMIN</code>.
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-zinc-700 block mb-1">
                          Academic Institute / Programme:
                        </label>
                        <select
                          value={verifyProgrammeId}
                          onChange={(e) => setVerifyProgrammeId(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-600"
                        >
                          {programmes.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.code} — {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] font-semibold text-zinc-700 block mb-1">
                            Roll Number:
                          </label>
                          <input
                            type="text"
                            value={verifyRollNumber}
                            onChange={(e) => setVerifyRollNumber(e.target.value.toUpperCase())}
                            placeholder="e.g. 2024BTECH251"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-300 rounded-lg font-mono focus:outline-none focus:ring-1 focus:ring-emerald-600"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-zinc-700 block mb-1">
                            Semester:
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={verifySemester}
                            onChange={(e) => setVerifySemester(Number(e.target.value) || 1)}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-300 rounded-lg font-mono focus:outline-none focus:ring-1 focus:ring-emerald-600"
                          />
                        </div>
                      </div>

                      {/* Explicit Manual Verification Confirmation Checkbox */}
                      <label className="flex items-start gap-2 pt-1 text-[11px] text-zinc-800 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={manualConfirmed}
                          onChange={(e) => setManualConfirmed(e.target.checked)}
                          className="mt-0.5 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span>
                          <strong>I confirm:</strong> I have independently verified these academic details against authorized institutional records.
                        </span>
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* Detailed Error Diagnostic Banner */}
              {verifyErrorDiag && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-1">
                  <div className="flex items-center gap-1.5 text-rose-900 font-semibold text-xs">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>{verifyErrorDiag.message}</span>
                  </div>
                  <div className="text-[10px] text-rose-700 font-mono">
                    Reference ID: {verifyErrorDiag.correlationId}
                    {verifyErrorDiag.code ? ` • Code: ${verifyErrorDiag.code}` : ''}
                  </div>
                </div>
              )}

              {/* Administrative Reason */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700">
                  Administrative Reason / Message (Mandatory &ge; 5 characters):
                </label>
                <Textarea
                  rows={3}
                  placeholder={
                    verifyDecision === 'APPROVE'
                      ? 'e.g. Verified student enrollment against university registrar records...'
                      : verifyDecision === 'REJECT'
                      ? 'e.g. Institutional email does not correspond to a currently enrolled student...'
                      : 'e.g. Please update your roll number or verify your institute selection...'
                  }
                  value={verifyReason}
                  onChange={(e) => setVerifyReason(e.target.value)}
                />
              </div>

              <DialogFooter className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setVerifyTarget(null)}
                  disabled={verifyLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={
                    verifyLoading ||
                    verifyReason.trim().length < 5 ||
                    (verifyDecision === 'APPROVE' &&
                      verificationMode === 'ROSTER' &&
                      !(verifyTarget.matching_roster_records && verifyTarget.matching_roster_records.length > 0)) ||
                    (verifyDecision === 'APPROVE' &&
                      verificationMode === 'MANUAL_ADMIN' &&
                      (!manualConfirmed || !verifyRollNumber.trim()))
                  }
                  isLoading={verifyLoading}
                  onClick={handleConfirmStudentVerify}
                  className={
                    verifyDecision === 'APPROVE'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : verifyDecision === 'REJECT'
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-amber-600 hover:bg-amber-700 text-white'
                  }
                >
                  {verifyDecision === 'APPROVE'
                    ? 'Confirm Approval'
                    : verifyDecision === 'REJECT'
                    ? 'Confirm Rejection'
                    : 'Send Correction Request'}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UserManagementTable;
