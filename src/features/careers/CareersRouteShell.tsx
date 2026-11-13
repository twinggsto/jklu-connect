// ============================================================================
// JKLU CONNECT — Careers & Referrals Route Shell
// File: src/features/careers/CareersRouteShell.tsx
// ============================================================================

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  Search,
  Plus,
  Send,
  UserCheck,
  FileText,
  Shield,
  Download,
  RefreshCw,
  Lock,
  Loader2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { Textarea } from '../../components/ui/Textarea';
import { useAuth } from '../../hooks/useAuth';
import { useCareers } from '../../hooks/useCareers';
import {
  Opportunity,
  JobApplication,
  JobApplicationStatus,
  ReferralRequest,
} from '../../types/careers';
import { OpportunityCard } from './OpportunityCard';
import { OpportunityDetailModal } from './OpportunityDetailModal';
import { OpportunityFormModal } from './OpportunityFormModal';
import { ApplicationSubmitModal } from './ApplicationSubmitModal';
import { ReferralRequestModal } from './ReferralRequestModal';
import { OpportunityModerationQueue } from './OpportunityModerationQueue';
import { toast } from 'sonner';

type ActiveTab = 'DISCOVER' | 'MY_APPLICATIONS' | 'MY_REFERRALS' | 'MY_POSTINGS' | 'APPLICATIONS_RECEIVED' | 'REFERRALS_RECEIVED' | 'MODERATION';

export const CareersRouteShell: React.FC = () => {
  const { profile } = useAuth();
  const {
    loadPublishedOpportunities,
    loadMyCreatedOpportunities,
    createOpportunity,
    updateOpportunity,
    resubmitOpportunity,
    closeOpportunity,
    loadMyApplications,
    loadApplicationsForOpportunity,
    applyForJob,
    withdrawApplication,
    updateApplicationStatus,
    loadMyReferralRequests,
    loadIncomingReferrals,
    requestReferral,
    updateReferralStatus,
    withdrawReferral,
    getResumeDownloadUrl,
    addReferralInternalNote,
  } = useCareers();

  const isStudent = profile?.role === 'STUDENT';
  const isAlumni = profile?.role === 'ALUMNI';
  const isAdmin = profile?.role === 'ADMIN';

  const [searchParams, setSearchParams] = useSearchParams();

  const resolveTabFromParam = useCallback((param: string | null): ActiveTab | null => {
    if (!param) return null;
    const p = param.toLowerCase();
    if (p === 'applications' || p === 'received_applications' || p === 'applications_received' || p === 'my_applications') {
      return isAlumni ? 'APPLICATIONS_RECEIVED' : isStudent ? 'MY_APPLICATIONS' : null;
    }
    if (p === 'referrals' || p === 'received_referrals' || p === 'referrals_received' || p === 'my_referrals') {
      return isAlumni ? 'REFERRALS_RECEIVED' : isStudent ? 'MY_REFERRALS' : null;
    }
    if (p === 'postings' || p === 'my_postings') {
      return isAlumni ? 'MY_POSTINGS' : null;
    }
    if (p === 'moderation' && isAdmin) {
      return 'MODERATION';
    }
    if (p === 'discover') {
      return 'DISCOVER';
    }
    return null;
  }, [isAlumni, isStudent, isAdmin]);

  // Navigation tab
  const [activeTab, setActiveTabState] = useState<ActiveTab>(() => {
    const resolved = resolveTabFromParam(searchParams.get('tab'));
    if (resolved) return resolved;
    return profile?.role === 'ADMIN' ? 'MODERATION' : 'DISCOVER';
  });

  useEffect(() => {
    const resolved = resolveTabFromParam(searchParams.get('tab'));
    if (resolved) {
      setActiveTabState(resolved);
    }
  }, [searchParams, resolveTabFromParam]);

  const setActiveTab = (tab: ActiveTab) => {
    setActiveTabState(tab);
    setSearchParams({ tab: tab.toLowerCase() }, { replace: true });
  };

  // Discover state
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loadingOpps, setLoadingOpps] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [locationFilter, setLocationFilter] = useState('');

  // Modals state
  const [selectedOppForDetail, setSelectedOppForDetail] = useState<Opportunity | null>(null);
  const [selectedOppForApply, setSelectedOppForApply] = useState<Opportunity | null>(null);
  const [selectedOppForReferral, setSelectedOppForReferral] = useState<Opportunity | null>(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState<Opportunity | null>(null);
  const [isResubmission, setIsResubmission] = useState(false);

  // Student applications & referrals state
  const [myApplications, setMyApplications] = useState<JobApplication[]>([]);
  const [myReferrals, setMyReferrals] = useState<ReferralRequest[]>([]);
  const [loadingUserData, setLoadingUserData] = useState(false);

  // Alumni state
  const [myPostings, setMyPostings] = useState<Opportunity[]>([]);
  const [incomingReferrals, setIncomingReferrals] = useState<ReferralRequest[]>([]);
  const [receivedApps, setReceivedApps] = useState<JobApplication[]>([]);

  // Internal Note Modal State
  const [noteReferralId, setNoteReferralId] = useState<string | null>(null);
  const [internalNoteText, setInternalNoteText] = useState('');

  // Load published opportunities
  const fetchPublishedOpps = useCallback(async () => {
    setLoadingOpps(true);
    try {
      const data = await loadPublishedOpportunities({
        search: searchQuery,
        type: typeFilter,
        location: locationFilter,
      });
      setOpportunities(data);
    } catch {
      toast.error('Failed to load opportunities');
    } finally {
      setLoadingOpps(false);
    }
  }, [loadPublishedOpportunities, searchQuery, typeFilter, locationFilter]);

  useEffect(() => {
    fetchPublishedOpps();
  }, [fetchPublishedOpps]);

  // Load Student data
  const fetchStudentData = useCallback(async () => {
    if (!isStudent) return;
    setLoadingUserData(true);
    try {
      const [apps, refs] = await Promise.all([
        loadMyApplications(),
        loadMyReferralRequests(),
      ]);
      setMyApplications(apps);
      setMyReferrals(refs);
    } catch {
      toast.error('Failed to load your career activities');
    } finally {
      setLoadingUserData(false);
    }
  }, [isStudent, loadMyApplications, loadMyReferralRequests]);

  // Load Alumni data
  const fetchAlumniData = useCallback(async () => {
    if (!isAlumni && !isAdmin) return;
    setLoadingUserData(true);
    try {
      const [postings, refs] = await Promise.all([
        loadMyCreatedOpportunities(),
        loadIncomingReferrals(),
      ]);
      setMyPostings(postings);
      setIncomingReferrals(refs);

      // Load received apps for all postings
      const appPromises = postings.map(p => loadApplicationsForOpportunity(p.id));
      const appsNested = await Promise.all(appPromises);
      setReceivedApps(appsNested.flat());
    } catch {
      toast.error('Failed to load alumni postings and requests');
    } finally {
      setLoadingUserData(false);
    }
  }, [isAlumni, isAdmin, loadMyCreatedOpportunities, loadIncomingReferrals, loadApplicationsForOpportunity]);

  useEffect(() => {
    if (isStudent) {
      fetchStudentData();
    } else if (isAlumni) {
      fetchAlumniData();
    }
  }, [isStudent, isAlumni, activeTab, fetchStudentData, fetchAlumniData]);

  // Resume download handler
  const handleDownloadResume = async (path: string) => {
    try {
      const url = await getResumeDownloadUrl(path);
      window.open(url, '_blank');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not download resume';
      toast.error(msg);
    }
  };

  // Withdraw Application
  const handleWithdrawApp = async (id: string) => {
    if (!confirm('Are you sure you want to withdraw this application? This action cannot be undone.')) return;
    try {
      await withdrawApplication(id);
      toast.success('Application withdrawn successfully');
      fetchStudentData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Withdrawal failed';
      toast.error(msg);
    }
  };

  // Withdraw Referral
  const handleWithdrawRef = async (id: string) => {
    if (!confirm('Are you sure you want to withdraw this referral request?')) return;
    try {
      await withdrawReferral(id);
      toast.success('Referral request withdrawn successfully');
      fetchStudentData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Withdrawal failed';
      toast.error(msg);
    }
  };

  // Resubmit Opportunity (Contract 20)
  const handleResubmit = async (opp: Opportunity) => {
    try {
      await resubmitOpportunity(opp.id);
      toast.success('Opportunity resubmitted for admin review!');
      fetchAlumniData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Resubmission failed';
      toast.error(msg);
    }
  };

  // Close Opportunity
  const handleClosePosting = async (id: string) => {
    if (!confirm('Are you sure you want to close this posting? It will no longer appear on the discovery board.')) return;
    try {
      await closeOpportunity(id);
      toast.success('Opportunity marked as closed.');
      fetchAlumniData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Action failed';
      toast.error(msg);
    }
  };

  // Add Internal Note
  const handleSaveInternalNote = async () => {
    if (!noteReferralId || !internalNoteText.trim()) return;
    try {
      await addReferralInternalNote(noteReferralId, internalNoteText.trim());
      toast.success('Private internal note saved.');
      setNoteReferralId(null);
      setInternalNoteText('');
      fetchAlumniData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save note';
      toast.error(msg);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Badge variant="blue" size="sm">Campus Placement & Alumni Network</Badge>
            {isAlumni && <Badge variant="purple" size="sm">Alumni Recruiter</Badge>}
            {isAdmin && <Badge variant="orange" size="sm">AAL2 Moderation</Badge>}
          </div>
          <h1 className="text-3xl font-heading font-bold text-slate-900">
            Career Opportunities & Referrals
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Discover verified jobs, submit direct applications, and leverage alumni referral endorsements.
          </p>
        </div>

        {isAlumni && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingOpp(null);
              setIsResubmission(false);
              setIsFormModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Post New Opportunity
          </Button>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-2 scrollbar-none">
        {isAdmin ? (
          <>
            <button
              onClick={() => setActiveTab('MODERATION')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'MODERATION'
                  ? 'bg-purple-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Opportunity Moderation Queue
            </button>
            <button
              onClick={() => setActiveTab('DISCOVER')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'DISCOVER'
                  ? 'bg-purple-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              Published Opportunities Oversight
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setActiveTab('DISCOVER')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'DISCOVER'
                  ? 'bg-[#D94E28] text-white shadow-sm'
                  : 'text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              Discover Opportunities
            </button>

            {isStudent && (
              <>
                <button
                  onClick={() => setActiveTab('MY_APPLICATIONS')}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    activeTab === 'MY_APPLICATIONS'
                      ? 'bg-[#D94E28] text-white shadow-sm'
                      : 'text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  My Applications ({myApplications.length})
                </button>
                <button
                  onClick={() => setActiveTab('MY_REFERRALS')}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    activeTab === 'MY_REFERRALS'
                      ? 'bg-[#D94E28] text-white shadow-sm'
                      : 'text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  My Referrals ({myReferrals.length})
                </button>
              </>
            )}

            {isAlumni && (
              <>
                <button
                  onClick={() => setActiveTab('MY_POSTINGS')}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    activeTab === 'MY_POSTINGS'
                      ? 'bg-[#D94E28] text-white shadow-sm'
                      : 'text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  My Postings ({myPostings.length})
                </button>
                <button
                  onClick={() => setActiveTab('APPLICATIONS_RECEIVED')}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    activeTab === 'APPLICATIONS_RECEIVED'
                      ? 'bg-[#D94E28] text-white shadow-sm'
                      : 'text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  Applications Received ({receivedApps.length})
                </button>
                <button
                  onClick={() => setActiveTab('REFERRALS_RECEIVED')}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    activeTab === 'REFERRALS_RECEIVED'
                      ? 'bg-[#D94E28] text-white shadow-sm'
                      : 'text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  Referrals Received ({incomingReferrals.length})
                </button>
              </>
            )}
          </>
        )}
      </div>

      {/* TAB 1: DISCOVER OPPORTUNITIES */}
      {activeTab === 'DISCOVER' && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search job title, company, or skills..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 w-full md:w-40"
              >
                <option value="ALL">All Types</option>
                <option value="FULL_TIME">Full-Time</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="CO_OP">Co-Op</option>
                <option value="PART_TIME">Part-Time</option>
                <option value="RESEARCH_PROJECT">Research Project</option>
              </select>

              <input
                type="text"
                placeholder="Filter Location..."
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="h-9 px-3 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500 w-full md:w-36"
              />
            </div>
          </div>

          {/* Opportunities Grid */}
          {loadingOpps ? (
            <div className="flex items-center justify-center p-12 bg-white rounded-xl border border-slate-200">
              <Loader2 className="w-6 h-6 animate-spin text-[#D94E28]" />
            </div>
          ) : opportunities.length === 0 ? (
            <div className="text-center p-12 bg-white rounded-xl border border-slate-200 space-y-3">
              <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-semibold text-slate-800">No Opportunities Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No published job listings match your current search and filter criteria.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {opportunities.map((opp) => (
                <OpportunityCard
                  key={opp.id}
                  opportunity={opp}
                  onViewDetails={setSelectedOppForDetail}
                  onApplyDirectly={setSelectedOppForApply}
                  onRequestReferral={setSelectedOppForReferral}
                  isStudent={isStudent}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STUDENT MY APPLICATIONS */}
      {activeTab === 'MY_APPLICATIONS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Direct Job Applications</h2>
              <p className="text-xs text-slate-500">Track status and review submissions made directly to opportunities.</p>
            </div>
            <Button variant="outline" size="sm" onClick={fetchStudentData} disabled={loadingUserData}>
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loadingUserData ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {myApplications.length === 0 ? (
            <div className="text-center p-12 bg-white rounded-xl border border-slate-200 space-y-2">
              <Send className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-600">You haven't applied to any opportunities yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {myApplications.map((app) => (
                <Card key={app.id} variant="default" className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            app.status === 'SHORTLISTED'
                              ? 'success'
                              : app.status === 'DECLINED'
                              ? 'warning'
                              : app.status === 'WITHDRAWN'
                              ? 'default'
                              : 'blue'
                          }
                          size="sm"
                        >
                          {app.status.replace('_', ' ')}
                        </Badge>
                        <span className="text-xs font-semibold text-slate-800">
                          {app.opportunity?.title}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {app.opportunity?.organization} • Applied on {new Date(app.created_at).toLocaleDateString()}
                      </p>
                      {app.cover_note && (
                        <p className="text-xs text-slate-600 italic bg-slate-50 p-2 rounded border border-slate-100">
                          "{app.cover_note}"
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownloadResume(app.resume_storage_path)}
                      >
                        <Download className="w-3.5 h-3.5 mr-1" />
                        My Resume
                      </Button>
                      {['SUBMITTED', 'UNDER_REVIEW'].includes(app.status) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleWithdrawApp(app.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          Withdraw
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: STUDENT MY REFERRALS */}
      {activeTab === 'MY_REFERRALS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Alumni Referral Requests</h2>
              <p className="text-xs text-slate-500">
                Track referral endorsements from JKLU alumni.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={fetchStudentData} disabled={loadingUserData}>
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loadingUserData ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {myReferrals.length === 0 ? (
            <div className="text-center p-12 bg-white rounded-xl border border-slate-200 space-y-2">
              <UserCheck className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-600">You haven't requested any alumni referrals yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {myReferrals.map((ref) => {
                const isPermanentLocked = ['EMPLOYER_ACCEPTED', 'HIRED'].includes(ref.status);
                return (
                  <Card key={ref.id} variant="default" className="p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              ref.status === 'HIRED'
                                ? 'success'
                                : ref.status === 'EMPLOYER_ACCEPTED'
                                ? 'success'
                                : ref.status === 'DECLINED' || ref.status === 'REJECTED_BY_EMPLOYER'
                                ? 'warning'
                                : ref.status === 'WITHDRAWN'
                                ? 'default'
                                : 'purple'
                            }
                            size="sm"
                          >
                            {ref.status.replace(/_/g, ' ')}
                          </Badge>
                          {isPermanentLocked && (
                            <Badge variant="success" size="sm" className="flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              Permanent Lock
                            </Badge>
                          )}
                          <span className="text-xs font-semibold text-slate-800">
                            {ref.opportunity?.title} ({ref.opportunity?.organization})
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          Referred by Alumnus: <strong>{ref.alumni?.full_name}</strong> • Requested on {new Date(ref.created_at).toLocaleDateString()}
                        </p>
                        {ref.public_response_note && (
                          <div className="bg-emerald-50 border border-emerald-100 rounded p-2 text-xs text-emerald-900 mt-1">
                            <span className="font-bold text-[10px] uppercase">Alumnus Response:</span>
                            <p>{ref.public_response_note}</p>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadResume(ref.resume_storage_path)}
                        >
                          <Download className="w-3.5 h-3.5 mr-1" />
                          Resume
                        </Button>
                        {!isPermanentLocked && !['DECLINED', 'WITHDRAWN', 'REJECTED_BY_EMPLOYER', 'EXPIRED'].includes(ref.status) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleWithdrawRef(ref.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            Withdraw
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ALUMNI MY POSTINGS */}
      {activeTab === 'MY_POSTINGS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">My Posted Opportunities</h2>
              <p className="text-xs text-slate-500">Manage, edit, resubmit, or close positions you have shared.</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingOpp(null);
                setIsResubmission(false);
                setIsFormModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Post Opportunity
            </Button>
          </div>

          {myPostings.length === 0 ? (
            <div className="text-center p-12 bg-white rounded-xl border border-slate-200 space-y-2">
              <Briefcase className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-600">You haven't posted any career opportunities yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {myPostings.map((opp) => (
                <Card key={opp.id} variant="default" className="p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            opp.status === 'APPROVED_PUBLISHED'
                              ? 'success'
                              : opp.status === 'CHANGES_REQUESTED'
                              ? 'orange'
                              : opp.status === 'REJECTED'
                              ? 'warning'
                              : opp.status === 'CLOSED'
                              ? 'default'
                              : 'blue'
                          }
                          size="sm"
                        >
                          {opp.status.replace('_', ' ')}
                        </Badge>
                        <Badge variant="default" size="sm">{opp.opportunity_type.replace('_', ' ')}</Badge>
                        <span className="text-xs text-slate-400">Deadline: {opp.application_deadline}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{opp.title}</h3>
                      <p className="text-xs text-slate-500">{opp.organization} • {opp.location}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {opp.status === 'CHANGES_REQUESTED' && (
                        <>
                          <Button
                            variant="primary"
                            size="sm"
                            className="bg-amber-600 hover:bg-amber-700"
                            onClick={() => {
                              setEditingOpp(opp);
                              setIsResubmission(true);
                              setIsFormModalOpen(true);
                            }}
                          >
                            Edit & Resubmit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleResubmit(opp)}
                          >
                            Quick Resubmit
                          </Button>
                        </>
                      )}

                      {opp.status === 'APPROVED_PUBLISHED' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleClosePosting(opp.id)}
                          className="text-slate-600 hover:text-red-600"
                        >
                          Mark Filled / Closed
                        </Button>
                      )}
                    </div>
                  </div>

                  {opp.rejection_reason && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
                      <span className="font-bold uppercase text-[10px]">Admin Moderation Feedback:</span>
                      <p className="mt-0.5">{opp.rejection_reason}</p>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: ALUMNI APPLICATIONS RECEIVED */}
      {activeTab === 'APPLICATIONS_RECEIVED' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Applications Received</h2>
              <p className="text-xs text-slate-500">Review candidates who applied directly to your postings.</p>
            </div>
            <Button variant="outline" size="sm" onClick={fetchAlumniData} disabled={loadingUserData}>
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loadingUserData ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {receivedApps.length === 0 ? (
            <div className="text-center p-12 bg-white rounded-xl border border-slate-200 space-y-2">
              <Send className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-600">No applications received yet for your opportunities.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {receivedApps.map((app) => (
                <Card key={app.id} variant="default" className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            app.status === 'SHORTLISTED'
                              ? 'success'
                              : app.status === 'DECLINED'
                              ? 'warning'
                              : 'blue'
                          }
                          size="sm"
                        >
                          {app.status.replace('_', ' ')}
                        </Badge>
                        <h4 className="text-sm font-bold text-slate-900">{app.applicant?.full_name}</h4>
                        <span className="text-xs text-slate-400">({app.applicant?.email})</span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Applied for: <strong>{myPostings.find(p => p.id === app.opportunity_id)?.title || 'Your Opportunity'}</strong>
                      </p>
                      {app.cover_note && (
                        <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-100">
                          {app.cover_note}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownloadResume(app.resume_storage_path)}
                      >
                        <Download className="w-3.5 h-3.5 mr-1" />
                        Download CV
                      </Button>

                      {app.status !== 'WITHDRAWN' && (
                        <select
                          value={app.status}
                          onChange={async (e) => {
                            try {
                              await updateApplicationStatus(app.id, e.target.value as JobApplicationStatus);
                              toast.success('Applicant status updated.');
                              fetchAlumniData();
                            } catch {
                              toast.error('Failed to update status');
                            }
                          }}
                          className="h-8 px-2 text-xs border border-slate-300 rounded bg-white"
                        >
                          <option value="SUBMITTED">Submitted</option>
                          <option value="UNDER_REVIEW">Under Review</option>
                          <option value="SHORTLISTED">Shortlisted</option>
                          <option value="DECLINED">Declined</option>
                        </select>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: ALUMNI REFERRALS RECEIVED */}
      {activeTab === 'REFERRALS_RECEIVED' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Incoming Referral Requests</h2>
              <p className="text-xs text-slate-500">Review, endorse, or advance students seeking your internal referral.</p>
            </div>
            <Button variant="outline" size="sm" onClick={fetchAlumniData} disabled={loadingUserData}>
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loadingUserData ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {incomingReferrals.length === 0 ? (
            <div className="text-center p-12 bg-white rounded-xl border border-slate-200 space-y-2">
              <UserCheck className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-600">No referral requests currently awaiting your decision.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {incomingReferrals.map((ref) => {
                const isLocked = ['EMPLOYER_ACCEPTED', 'HIRED'].includes(ref.status);
                return (
                  <Card key={ref.id} variant="default" className="p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              ref.status === 'HIRED' || ref.status === 'EMPLOYER_ACCEPTED'
                                ? 'success'
                                : ref.status === 'DECLINED' || ref.status === 'REJECTED_BY_EMPLOYER'
                                ? 'warning'
                                : 'purple'
                            }
                            size="sm"
                          >
                            {ref.status.replace(/_/g, ' ')}
                          </Badge>
                          {isLocked && (
                            <Badge variant="success" size="sm" className="flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              Permanent Lock
                            </Badge>
                          )}
                          <h4 className="text-sm font-bold text-slate-900">{ref.student?.full_name}</h4>
                          <span className="text-xs text-slate-400">({ref.student?.email})</span>
                        </div>
                        <p className="text-xs text-slate-500">
                          Target Opportunity: <strong>{ref.opportunity?.title}</strong> ({ref.opportunity?.organization})
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadResume(ref.resume_storage_path)}
                        >
                          <Download className="w-3.5 h-3.5 mr-1" />
                          Resume
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setNoteReferralId(ref.id);
                            setInternalNoteText('');
                          }}
                        >
                          + Private Note
                        </Button>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs text-slate-700">
                      <span className="font-bold text-slate-900 block mb-1">Statement of Purpose:</span>
                      <p>{ref.statement_of_purpose}</p>
                    </div>

                    {/* Progression Workflow Actions */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 justify-end">
                      {ref.status === 'REQUESTED' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:bg-red-50"
                            onClick={async () => {
                              try {
                                await updateReferralStatus(ref.id, 'DECLINED', 'Position requirements not aligned.');
                                toast.success('Referral request declined.');
                                fetchAlumniData();
                              } catch (err: unknown) {
                                toast.error((err as Error).message);
                              }
                            }}
                          >
                            Decline
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={async () => {
                              try {
                                await updateReferralStatus(ref.id, 'REVIEWING', 'Candidate profile under initial review.');
                                toast.success('Moved to reviewing status.');
                                fetchAlumniData();
                              } catch (err: unknown) {
                                toast.error((err as Error).message);
                              }
                            }}
                          >
                            Mark Reviewing
                          </Button>
                        </>
                      )}

                      {ref.status === 'REVIEWING' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:bg-red-50"
                            onClick={async () => {
                              try {
                                await updateReferralStatus(ref.id, 'DECLINED', 'Candidate does not meet requirements.');
                                toast.success('Referral declined.');
                                fetchAlumniData();
                              } catch (err: unknown) {
                                toast.error((err as Error).message);
                              }
                            }}
                          >
                            Decline
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700"
                            onClick={async () => {
                              try {
                                await updateReferralStatus(ref.id, 'ACCEPTED', 'Referral endorsed. Proceeding to submit internally.');
                                toast.success('Referral endorsed and accepted!');
                                fetchAlumniData();
                              } catch (err: unknown) {
                                toast.error((err as Error).message);
                              }
                            }}
                          >
                            Accept & Endorse
                          </Button>
                        </>
                      )}

                      {ref.status === 'ACCEPTED' && (
                        <Button
                          variant="primary"
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700"
                          onClick={async () => {
                            try {
                              await updateReferralStatus(ref.id, 'SUBMITTED_TO_EMPLOYER', 'Resume submitted into company portal.');
                              toast.success('Referral lodged with employer!');
                              fetchAlumniData();
                            } catch (err: unknown) {
                              toast.error((err as Error).message);
                            }
                          }}
                        >
                          Submit to Employer Portal
                        </Button>
                      )}

                      {ref.status === 'SUBMITTED_TO_EMPLOYER' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:bg-red-50"
                            onClick={async () => {
                              try {
                                await updateReferralStatus(ref.id, 'REJECTED_BY_EMPLOYER', 'Employer opted for other candidates.');
                                toast.success('Recorded employer rejection.');
                                fetchAlumniData();
                              } catch (err: unknown) {
                                toast.error((err as Error).message);
                              }
                            }}
                          >
                            Rejected by Employer
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700"
                            onClick={async () => {
                              try {
                                await updateReferralStatus(ref.id, 'EMPLOYER_ACCEPTED', 'Candidate passed employer screening.');
                                toast.success('Employer accepted candidate!');
                                fetchAlumniData();
                              } catch (err: unknown) {
                                toast.error((err as Error).message);
                              }
                            }}
                          >
                            Employer Accepted Candidate
                          </Button>
                        </>
                      )}

                      {ref.status === 'EMPLOYER_ACCEPTED' && (
                        <Button
                          variant="primary"
                          size="sm"
                          className="bg-purple-600 hover:bg-purple-700"
                          onClick={async () => {
                            try {
                              await updateReferralStatus(ref.id, 'HIRED', 'Candidate successfully hired!');
                              toast.success('Candidate successfully hired! Permanent referral lock engaged.');
                              fetchAlumniData();
                            } catch (err: unknown) {
                              toast.error((err as Error).message);
                            }
                          }}
                        >
                          Record Candidate Hired (Permanent Lock)
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 7: ADMIN MODERATION */}
      {activeTab === 'MODERATION' && isAdmin && (
        <OpportunityModerationQueue />
      )}

      {/* Modals */}
      <OpportunityDetailModal
        isOpen={Boolean(selectedOppForDetail)}
        onClose={() => setSelectedOppForDetail(null)}
        opportunity={selectedOppForDetail}
        onApplyDirectly={(opp) => {
          setSelectedOppForDetail(null);
          setSelectedOppForApply(opp);
        }}
        onRequestReferral={(opp) => {
          setSelectedOppForDetail(null);
          setSelectedOppForReferral(opp);
        }}
        isStudent={isStudent}
      />

      <OpportunityFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingOpp(null);
          setIsResubmission(false);
        }}
        onSubmit={async (formData) => {
          if (editingOpp) {
            await updateOpportunity(editingOpp.id, formData);
            if (isResubmission) {
              await resubmitOpportunity(editingOpp.id);
              toast.success('Opportunity revised and resubmitted successfully!');
            } else {
              toast.success('Opportunity updated successfully.');
            }
          } else {
            await createOpportunity(formData);
            toast.success('Opportunity submitted for Admin moderation!');
          }
          fetchAlumniData();
          fetchPublishedOpps();
        }}
        initialData={editingOpp}
        isResubmission={isResubmission}
      />

      <ApplicationSubmitModal
        isOpen={Boolean(selectedOppForApply)}
        onClose={() => setSelectedOppForApply(null)}
        opportunity={selectedOppForApply}
        onSubmit={async (oppId, file, coverNote) => {
          await applyForJob(oppId, file, coverNote);
          fetchStudentData();
        }}
      />

      <ReferralRequestModal
        isOpen={Boolean(selectedOppForReferral)}
        onClose={() => setSelectedOppForReferral(null)}
        opportunity={selectedOppForReferral}
        onSubmit={async (oppId, alumniId, file, statement) => {
          await requestReferral(oppId, alumniId, file, statement);
          fetchStudentData();
        }}
      />

      {/* Internal Note Modal */}
      {noteReferralId && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Add Private Reviewer Note</h3>
            <p className="text-xs text-slate-500">
              Internal notes are confidential to the alumni reviewer and campus placement administrators. Students cannot view these notes.
            </p>
            <Textarea
              placeholder="e.g. Spoke to engineering manager; interview scheduled for next Thursday..."
              value={internalNoteText}
              onChange={(e) => setInternalNoteText(e.target.value)}
              minHeight={90}
              maxHeight={200}
            />
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="ghost" size="sm" onClick={() => setNoteReferralId(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveInternalNote} disabled={!internalNoteText.trim()}>
                Save Private Note
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CareersRouteShell;
