import React, { useState, useEffect, useMemo } from 'react';
import {
  School,
  GraduationCap,
  Layers,
  Search,
  Download,
  Hash,
  CheckCircle2,
  Clock,
  Users,
  RefreshCw,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAdmin } from '../../hooks/useAdmin';
import type {
  AcademicHierarchyBatchAnalytics,
  BatchMember,
  AcademicInstitute,
  AcademicProgramme,
  AcademicCohort,
  NextRollNumberResponse,
} from '../../types/admin';
import { toast } from 'sonner';

export const AcademicHierarchyExplorer: React.FC = () => {
  const {
    fetchAcademicReference,
    fetchBatchAnalytics,
    fetchBatchMembers,
    getNextRollNumber,
    allocateNextRollNumber,
  } = useAdmin();

  // Reference data
  const [institutes, setInstitutes] = useState<AcademicInstitute[]>([]);
  const [programmes, setProgrammes] = useState<AcademicProgramme[]>([]);
  const [cohorts, setCohorts] = useState<AcademicCohort[]>([]);

  // Analytics & Batch Members
  const [batchAnalytics, setBatchAnalytics] = useState<AcademicHierarchyBatchAnalytics[]>([]);
  const [batchMembers, setBatchMembers] = useState<BatchMember[]>([]);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [loadingMembers, setLoadingMembers] = useState(false);

  // Filters
  const [selectedInstitute, setSelectedInstitute] = useState<string>('ALL');
  const [selectedProgramme, setSelectedProgramme] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedRole, setSelectedRole] = useState<'ALL' | 'STUDENT' | 'ALUMNI'>('ALL');
  const [selectedCohortId, setSelectedCohortId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Roll Allocator Modal/Drawer State
  const [showAllocator, setShowAllocator] = useState(false);
  const [allocatorProgrammeId, setAllocatorProgrammeId] = useState('');
  const [allocatorYear, setAllocatorYear] = useState<number>(new Date().getFullYear());
  const [allocatorPreview, setAllocatorPreview] = useState<NextRollNumberResponse | null>(null);
  const [allocating, setAllocating] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [allocatedSuccess, setAllocatedSuccess] = useState<string | null>(null);

  // Initial Load
  const loadInitialData = async () => {
    setLoadingAnalytics(true);
    try {
      const [refData, analyticsData] = await Promise.all([
        fetchAcademicReference(),
        fetchBatchAnalytics(),
      ]);

      setInstitutes(refData.institutes);
      setProgrammes(refData.programmes);
      setCohorts(refData.cohorts);
      setBatchAnalytics(analyticsData);

      if (refData.programmes.length > 0) {
        setAllocatorProgrammeId(refData.programmes[0].id);
      }
    } catch (err: unknown) {
      toast.error('Failed to load academic hierarchy data');
    } finally {
      setLoadingAnalytics(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Filtered Programmes based on Selected Institute
  const filteredProgrammes = useMemo(() => {
    if (selectedInstitute === 'ALL') return programmes;
    const inst = institutes.find((i) => i.code === selectedInstitute);
    if (!inst) return programmes;
    return programmes.filter((p) => p.institute_id === inst.id);
  }, [institutes, programmes, selectedInstitute]);

  // Unique Admission Years across Cohorts
  const admissionYears = useMemo(() => {
    const years = new Set<number>();
    cohorts.forEach((c) => years.add(c.admission_year));
    batchAnalytics.forEach((b) => years.add(b.admission_year));
    return Array.from(years).sort((a, b) => b - a);
  }, [cohorts, batchAnalytics]);

  // Filtered Cohorts Analytics
  const filteredAnalytics = useMemo(() => {
    return batchAnalytics.filter((item) => {
      if (selectedInstitute !== 'ALL' && item.institute_code !== selectedInstitute) return false;
      if (selectedProgramme !== 'ALL' && item.programme_id !== selectedProgramme) return false;
      if (selectedYear !== 'ALL' && item.admission_year !== parseInt(selectedYear, 10)) return false;
      return true;
    });
  }, [batchAnalytics, selectedInstitute, selectedProgramme, selectedYear]);

  // Aggregated KPI Totals across filtered cohort batches
  const kpiTotals = useMemo(() => {
    return filteredAnalytics.reduce(
      (acc, item) => {
        acc.registeredStudents += item.registered_students;
        acc.verifiedStudents += item.verified_students;
        acc.pendingStudents += item.pending_students;
        acc.activeAlumni += item.active_alumni;
        acc.totalUniqueMembers += item.total_unique_members;
        return acc;
      },
      {
        registeredStudents: 0,
        verifiedStudents: 0,
        pendingStudents: 0,
        activeAlumni: 0,
        totalUniqueMembers: 0,
      }
    );
  }, [filteredAnalytics]);

  // Fetch Batch Members when filters or search change
  const loadMembers = async () => {
    setLoadingMembers(true);
    try {
      const data = await fetchBatchMembers({
        cohortId: selectedCohortId || undefined,
        programmeId: selectedProgramme !== 'ALL' ? selectedProgramme : undefined,
        admissionYear: selectedYear !== 'ALL' ? parseInt(selectedYear, 10) : undefined,
        role: selectedRole,
        search: searchQuery,
      });
      setBatchMembers(data);
    } catch (err: unknown) {
      toast.error('Failed to load batch members');
    } finally {
      setLoadingMembers(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, [selectedCohortId, selectedProgramme, selectedYear, selectedRole]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadMembers();
  };

  // Roll Allocator Preview Handler
  const handlePreviewRoll = async (progId: string, year: number) => {
    if (!progId || !year) return;
    setLoadingPreview(true);
    setAllocatedSuccess(null);
    try {
      const preview = await getNextRollNumber(progId, year);
      setAllocatorPreview(preview);
    } catch (err: unknown) {
      toast.error('Failed to preview next roll number');
    } finally {
      setLoadingPreview(false);
    }
  };

  useEffect(() => {
    if (showAllocator && allocatorProgrammeId && allocatorYear) {
      handlePreviewRoll(allocatorProgrammeId, allocatorYear);
    }
  }, [showAllocator, allocatorProgrammeId, allocatorYear]);

  // Execute Roll Number Allocation
  const handleExecuteAllocation = async () => {
    if (!allocatorProgrammeId || !allocatorYear) return;
    setAllocating(true);
    try {
      const res = await allocateNextRollNumber(allocatorProgrammeId, allocatorYear);
      if (res && res.success) {
        setAllocatedSuccess(res.roll_number);
        toast.success(`Allocated roll number ${res.roll_number} successfully!`);
        // Refresh preview and analytics
        await handlePreviewRoll(allocatorProgrammeId, allocatorYear);
        const freshAnalytics = await fetchBatchAnalytics();
        setBatchAnalytics(freshAnalytics);
      }
    } catch (err: unknown) {
      toast.error('Failed to allocate roll number sequence');
    } finally {
      setAllocating(false);
    }
  };

  // Export Filtered Batch to CSV
  const handleExportCSV = () => {
    if (batchMembers.length === 0) {
      toast.error('No batch records to export.');
      return;
    }

    const headers = [
      'Role',
      'Roll Number',
      'Full Name',
      'Email',
      'Institute',
      'Programme Code',
      'Programme Name',
      'Admission Year',
      'Graduation Year',
      'Semester',
      'Verification Status',
      'Verified',
      'Verification Source',
      'Account Status',
      'Registered At',
    ];

    const rows = batchMembers.map((m) => [
      m.role,
      `"${m.roll_number || ''}"`,
      `"${m.full_name || ''}"`,
      `"${m.email || ''}"`,
      m.institute_code || '',
      m.programme_code || '',
      `"${m.programme_name || ''}"`,
      m.admission_year || '',
      m.graduation_year || '',
      m.current_semester || '',
      m.status || '',
      m.is_verified ? 'YES' : 'NO',
      m.verification_source || '',
      m.account_status || '',
      m.created_at || '',
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    link.setAttribute('href', url);
    link.setAttribute('download', `jklu_academic_hierarchy_batch_${timestamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(`Exported ${batchMembers.length} batch records to CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#994073]" />
            Academic Hierarchy & Batch Roster
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Institutional governance across Institutes (IET, IM, IOD), Programmes, Admission Cohorts, and Roll Allocations.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              loadInitialData();
              loadMembers();
            }}
            className="text-xs"
            disabled={loadingAnalytics || loadingMembers}
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loadingAnalytics ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowAllocator(true)}
            className="text-xs bg-[#994073] hover:bg-[#803360] text-white"
          >
            <Hash className="w-3.5 h-3.5 mr-1.5" />
            Roll Allocator
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={batchMembers.length === 0}
            className="text-xs border-slate-300 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-slate-600" />
            Export CSV ({batchMembers.length})
          </Button>
        </div>
      </div>

      {/* Hierarchy Filters Card */}
      <Card variant="default" className="shadow-sm border-slate-200">
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            {/* Institute Filter */}
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 flex items-center gap-1">
                <School className="w-3.5 h-3.5 text-[#994073]" /> Institute
              </label>
              <select
                value={selectedInstitute}
                onChange={(e) => {
                  setSelectedInstitute(e.target.value);
                  setSelectedProgramme('ALL');
                  setSelectedCohortId(null);
                }}
                className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
              >
                <option value="ALL">All Institutes (IET, IM, IOD)</option>
                {institutes.map((inst) => (
                  <option key={inst.id} value={inst.code}>
                    {inst.code} — {inst.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Programme Filter */}
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-blue-600" /> Programme
              </label>
              <select
                value={selectedProgramme}
                onChange={(e) => {
                  setSelectedProgramme(e.target.value);
                  setSelectedCohortId(null);
                }}
                className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
              >
                <option value="ALL">All Programmes</option>
                {filteredProgrammes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Admission Batch Year */}
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-purple-600" /> Admission Batch
              </label>
              <select
                value={selectedYear}
                onChange={(e) => {
                  setSelectedYear(e.target.value);
                  setSelectedCohortId(null);
                }}
                className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
              >
                <option value="ALL">All Admission Years</option>
                {admissionYears.map((yr) => (
                  <option key={yr} value={yr}>
                    Class of {yr + 4} (Batch {yr})
                  </option>
                ))}
              </select>
            </div>

            {/* Role Filter */}
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-slate-600" /> Member Role
              </label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as 'ALL' | 'STUDENT' | 'ALUMNI')}
                className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
              >
                <option value="ALL">All Members (Students & Alumni)</option>
                <option value="STUDENT">Enrolled Students Only</option>
                <option value="ALUMNI">Graduated Alumni Only</option>
              </select>
            </div>
          </div>

          {/* Active Cohort Selection Tag if any */}
          {selectedCohortId && (
            <div className="flex items-center gap-2 pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-500 font-medium">Focused Cohort:</span>
              <Badge variant="purple" size="sm" className="font-mono">
                {cohorts.find((c) => c.id === selectedCohortId)?.cohort_label || selectedCohortId}
              </Badge>
              <button
                onClick={() => setSelectedCohortId(null)}
                className="text-[11px] text-purple-700 hover:underline font-semibold"
              >
                Clear Focus
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Real-Time Aggregate KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card variant="default" className="shadow-sm border-slate-200">
          <CardContent className="p-3.5">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Total Unique
            </div>
            <div className="text-2xl font-bold font-mono text-slate-900 mt-1">
              {kpiTotals.totalUniqueMembers}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Students + Alumni</div>
          </CardContent>
        </Card>

        <Card variant="default" className="shadow-sm border-slate-200">
          <CardContent className="p-3.5">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Registered Students
            </div>
            <div className="text-2xl font-bold font-mono text-blue-700 mt-1">
              {kpiTotals.registeredStudents}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">In matched cohorts</div>
          </CardContent>
        </Card>

        <Card variant="default" className="shadow-sm border-slate-200">
          <CardContent className="p-3.5">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Verified Students
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-700 mt-1">
              {kpiTotals.verifiedStudents}
            </div>
            <div className="text-[11px] text-emerald-600 mt-0.5 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Enrolment confirmed
            </div>
          </CardContent>
        </Card>

        <Card variant="default" className="shadow-sm border-slate-200">
          <CardContent className="p-3.5">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Pending Students
            </div>
            <div className="text-2xl font-bold font-mono text-amber-700 mt-1">
              {kpiTotals.pendingStudents}
            </div>
            <div className="text-[11px] text-amber-600 mt-0.5 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Awaiting approval
            </div>
          </CardContent>
        </Card>

        <Card variant="default" className="shadow-sm border-slate-200">
          <CardContent className="p-3.5">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Active Alumni
            </div>
            <div className="text-2xl font-bold font-mono text-[#994073] mt-1">
              {kpiTotals.activeAlumni}
            </div>
            <div className="text-[11px] text-[#994073] mt-0.5 flex items-center gap-1">
              <GraduationCap className="w-3 h-3" /> Verified graduates
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cohort Batch Cards Grid */}
      <Card variant="default" className="shadow-sm border-slate-200">
        <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <School className="w-4 h-4 text-[#994073]" />
              Academic Cohort Batches ({filteredAnalytics.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Select any cohort card below to inspect its student enrolments and verified alumni.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-4">
          {loadingAnalytics ? (
            <div className="p-8 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-[#994073]" />
              Loading academic cohort metrics...
            </div>
          ) : filteredAnalytics.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              No academic cohorts matched the selected filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredAnalytics.map((cohort) => {
                const isSelected = selectedCohortId === cohort.cohort_id;
                return (
                  <div
                    key={cohort.cohort_id}
                    onClick={() => {
                      if (isSelected) {
                        setSelectedCohortId(null);
                      } else {
                        setSelectedCohortId(cohort.cohort_id);
                      }
                    }}
                    className={`cursor-pointer rounded-xl border p-4 transition-all duration-150 ${
                      isSelected
                        ? 'border-[#994073] bg-purple-50/50 shadow-sm ring-1 ring-[#994073]'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-xs text-slate-900">
                            {cohort.cohort_label}
                          </span>
                          <Badge variant="purple" size="sm">
                            {cohort.institute_code}
                          </Badge>
                          <Badge variant="blue" size="sm">
                            {cohort.programme_code}
                          </Badge>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          Admission {cohort.admission_year} • Grad {cohort.expected_graduation_year} ({cohort.duration_semesters} Sem)
                        </div>
                      </div>

                      <ChevronRight
                        className={`w-4 h-4 text-slate-400 transition-transform ${
                          isSelected ? 'rotate-90 text-[#994073]' : ''
                        }`}
                      />
                    </div>

                    {/* Counts Row */}
                    <div className="grid grid-cols-4 gap-2 mt-3 pt-3 border-t border-slate-100 text-center">
                      <div>
                        <div className="text-[10px] text-slate-500">Students</div>
                        <div className="text-xs font-bold font-mono text-slate-800">
                          {cohort.registered_students}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-emerald-600">Verified</div>
                        <div className="text-xs font-bold font-mono text-emerald-700">
                          {cohort.verified_students}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-amber-600">Pending</div>
                        <div className="text-xs font-bold font-mono text-amber-700">
                          {cohort.pending_students}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#994073]">Alumni</div>
                        <div className="text-xs font-bold font-mono text-[#994073]">
                          {cohort.active_alumni}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Member Roster for Filtered / Selected Cohort */}
      <Card variant="default" className="shadow-sm border-slate-200">
        <CardHeader className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-800" />
              Batch Members Roster ({batchMembers.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Direct institutional membership with verified roll numbers and academic statuses.
            </CardDescription>
          </div>

          {/* Quick Search inside members */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search name, roll, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
              />
            </div>
            <Button type="submit" variant="outline" size="sm" className="text-xs">
              Search
            </Button>
          </form>
        </CardHeader>
        <CardContent className="p-0">
          {loadingMembers ? (
            <div className="p-12 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-[#994073]" />
              Loading batch members...
            </div>
          ) : batchMembers.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-xs">
              No members found matching the specified cohort or filter criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                    <th className="py-3 px-4">Member</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Roll Number</th>
                    <th className="py-3 px-4">Institute / Programme</th>
                    <th className="py-3 px-4">Batch / Timeline</th>
                    <th className="py-3 px-4">Verification</th>
                    <th className="py-3 px-4">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {batchMembers.map((member, idx) => (
                    <tr key={member.user_id ? `${member.user_id}-${idx}` : `unlinked-${member.roll_number}-${idx}`} className="hover:bg-slate-50/70 transition-colors">
                      {/* Member Info */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {member.full_name || 'Roster Record (Unlinked)'}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {member.email || '—'}
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td className="py-3 px-4">
                        <Badge
                          variant={member.role === 'STUDENT' ? 'blue' : 'purple'}
                          size="sm"
                        >
                          {member.role}
                        </Badge>
                      </td>

                      {/* Roll Number */}
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                          {member.roll_number}
                        </span>
                      </td>

                      {/* Institute / Programme */}
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800">
                          {member.programme_code}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[160px]">
                          {member.institute_code} • {member.programme_name}
                        </div>
                      </td>

                      {/* Batch / Timeline */}
                      <td className="py-3 px-4">
                        <div className="text-slate-800">
                          {member.admission_year ? `Batch ${member.admission_year}` : '—'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {member.role === 'STUDENT'
                            ? member.current_semester
                              ? `Sem ${member.current_semester}`
                              : 'Sem pending'
                            : member.graduation_year
                            ? `Grad ${member.graduation_year}`
                            : 'Alumni'}
                        </div>
                      </td>

                      {/* Verification Status */}
                      <td className="py-3 px-4">
                        {member.is_verified ? (
                          <div className="flex items-center gap-1 text-emerald-700 font-medium text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                            Verified
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-amber-700 font-medium text-[11px]">
                            <Clock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                            {member.status || 'Pending'}
                          </div>
                        )}
                      </td>

                      {/* Source */}
                      <td className="py-3 px-4">
                        <span className="text-[10px] uppercase font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                          {member.verification_source || 'DATABASE'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Roll Number Allocator Modal */}
      {showAllocator && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Hash className="w-5 h-5 text-[#994073]" />
                <h3 className="font-heading font-bold text-base text-slate-900">
                  Institutional Roll Number Allocator
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowAllocator(false);
                  setAllocatedSuccess(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Atomically inspects existing student and alumni records and advances the institutional sequence for the given programme and admission batch according to university convention <span className="font-mono font-semibold">[Year][Prefix][PaddedSequence]</span>.
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Programme:</label>
                <select
                  value={allocatorProgrammeId}
                  onChange={(e) => setAllocatorProgrammeId(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
                >
                  {programmes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Admission Year:</label>
                <input
                  type="number"
                  min={2000}
                  max={2100}
                  value={allocatorYear}
                  onChange={(e) => setAllocatorYear(parseInt(e.target.value, 10))}
                  className="w-full p-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Sequence Preview Box */}
            <div className="p-4 bg-purple-50/70 rounded-xl border border-purple-200 text-xs space-y-2">
              <div className="font-semibold text-purple-900 flex items-center justify-between">
                <span>Sequence Reservation Preview:</span>
                {loadingPreview && <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-700" />}
              </div>

              {allocatorPreview ? (
                <div className="space-y-1 text-purple-950 font-mono text-[11px]">
                  <div>Programme Prefix: <span className="font-bold">{allocatorPreview.prefix}</span></div>
                  <div>Next Available Sequence: <span className="font-bold">{allocatorPreview.next_sequence}</span></div>
                  <div className="pt-1 border-t border-purple-200 text-xs">
                    Suggested Roll Number:{' '}
                    <span className="font-bold text-sm text-[#994073] bg-white px-2 py-0.5 rounded border border-purple-300">
                      {allocatorPreview.suggested_roll_number}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-slate-500 text-[11px]">Calculating next sequence...</div>
              )}
            </div>

            {allocatedSuccess && (
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>
                  Successfully reserved roll number <strong className="font-mono">{allocatedSuccess}</strong> in the institutional sequence registry with audit log!
                </span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowAllocator(false);
                  setAllocatedSuccess(null);
                }}
              >
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleExecuteAllocation}
                disabled={allocating || !allocatorPreview}
                className="bg-[#994073] hover:bg-[#803360] text-white text-xs"
              >
                {allocating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Allocating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                    Reserve Next Roll Number
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
