import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  School,
  Search,
  UserPlus,
  GraduationCap,
  Layers,
  CheckCircle,
  Loader2,
  X,
  Filter,
  FileSpreadsheet,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAdmin } from '../../hooks/useAdmin';
import { StudentCsvRosterImporter } from './StudentCsvRosterImporter';
import type {
  InstitutionalEnrolmentItem,
  AcademicInstitute,
  AcademicProgramme,
  AcademicCohort,
} from '../../types/admin';
import { toast } from 'sonner';

export const InstitutionalRosterManagement: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialAction = searchParams.get('action');

  const { fetchEnrolments, createEnrolment, fetchAcademicReference } = useAdmin();

  const [activeTab, setActiveTab] = useState<'ROSTER' | 'CSV_IMPORT' | 'HIERARCHY'>(
    initialAction === 'import' ? 'CSV_IMPORT' : 'ROSTER'
  );
  const [enrolments, setEnrolments] = useState<InstitutionalEnrolmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [programmeFilter, setProgrammeFilter] = useState<string>('ALL');

  // Academic Reference
  const [institutes, setInstitutes] = useState<AcademicInstitute[]>([]);
  const [programmes, setProgrammes] = useState<AcademicProgramme[]>([]);
  const [cohorts, setCohorts] = useState<AcademicCohort[]>([]);

  // Add Student Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newRollNumber, setNewRollNumber] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newProgrammeId, setNewProgrammeId] = useState('');
  const [newCohortId, setNewCohortId] = useState('');
  const [newSemester, setNewSemester] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);

  const loadReference = async () => {
    const ref = await fetchAcademicReference();
    setInstitutes(ref.institutes);
    setProgrammes(ref.programmes);
    setCohorts(ref.cohorts);
    if (ref.programmes.length > 0 && !newProgrammeId) {
      setNewProgrammeId(ref.programmes[0].id);
    }
    if (ref.cohorts.length > 0 && !newCohortId) {
      setNewCohortId(ref.cohorts[0].id);
    }
  };

  const loadEnrolments = async () => {
    setLoading(true);
    const data = await fetchEnrolments({
      search,
      programmeId: programmeFilter !== 'ALL' ? programmeFilter : undefined,
    });
    setEnrolments(data);
    setLoading(false);
  };

  useEffect(() => {
    loadReference();
  }, []);

  useEffect(() => {
    loadEnrolments();
  }, [programmeFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadEnrolments();
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRollNumber.trim() || !newEmail.trim() || !newProgrammeId || !newCohortId) {
      toast.error('All fields are required');
      return;
    }

    if (!newEmail.toLowerCase().endsWith('@jklu.edu.in')) {
      toast.error('Official email must belong to @jklu.edu.in domain');
      return;
    }

    setSubmitting(true);
    try {
      await createEnrolment({
        roll_number: newRollNumber,
        official_email: newEmail,
        programme_id: newProgrammeId,
        cohort_id: newCohortId,
        current_semester: newSemester,
      });
      toast.success('Pre-enrolled student roster record added successfully!');
      setShowAddModal(false);
      setNewRollNumber('');
      setNewEmail('');
      await loadEnrolments();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to create student roster record');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Subtab Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-2 gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            onClick={() => setActiveTab('ROSTER')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'ROSTER'
                ? 'bg-purple-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <School className="w-4 h-4" />
            Institutional Student Roster ({enrolments.length})
          </button>
          <button
            onClick={() => setActiveTab('CSV_IMPORT')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'CSV_IMPORT'
                ? 'bg-purple-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            Import Student CSV
          </button>
          <button
            onClick={() => setActiveTab('HIERARCHY')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'HIERARCHY'
                ? 'bg-purple-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-4 h-4" />
            Academic Hierarchy Reference
          </button>
        </div>

        {activeTab === 'ROSTER' && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowAddModal(true)}
            className="text-xs bg-[#994073] hover:bg-[#803360] flex-shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5 mr-1" />
            Pre-Enrol Student
          </Button>
        )}
      </div>

      {activeTab === 'CSV_IMPORT' && (
        <StudentCsvRosterImporter onImportSuccess={loadEnrolments} />
      )}

      {activeTab === 'ROSTER' ? (
        <>
          {/* Search & Filter */}
          <Card variant="default" className="shadow-sm">
            <CardContent className="p-4 space-y-4">
              <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search roster by roll number or institutional email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
                <Button type="submit" variant="primary" size="sm" className="text-xs bg-[#994073] hover:bg-[#803360]">
                  Search Roster
                </Button>
              </form>

              {/* Programme / Category Filter */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
                <span className="text-slate-500 font-medium flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5" /> Category:
                </span>
                <button
                  onClick={() => setProgrammeFilter('ALL')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    programmeFilter === 'ALL'
                      ? 'bg-purple-700 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  ALL
                </button>
                {programmes.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setProgrammeFilter(p.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      programmeFilter === p.id
                        ? 'bg-purple-700 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {p.code}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Roster Table */}
          <Card variant="default" className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Institutional Enrolment Roster</CardTitle>
              <CardDescription>
                Pre-verified students automatically match against this registry upon registering with their @jklu.edu.in email
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-12 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#994073]" />
                  Loading institutional enrolment roster...
                </div>
              ) : enrolments.length === 0 ? (
                <div className="p-12 text-center text-slate-500 text-xs">
                  No enrolment roster records found.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                        <th className="py-3 px-4">Roll Number</th>
                        <th className="py-3 px-4">Official Email</th>
                        <th className="py-3 px-4">Programme & Cohort</th>
                        <th className="py-3 px-4">Semester</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Linked User</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {enrolments.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">
                            {item.roll_number}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-600">
                            {item.official_email || '—'}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800">
                              {item.academic_programmes?.name || 'Programme'} ({item.academic_programmes?.code})
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Cohort: {item.academic_cohorts?.cohort_label || 'Standard'}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-700">
                            Sem {item.current_semester}
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant={item.is_institutionally_verified ? 'success' : 'warning'} size="sm">
                              {item.is_institutionally_verified ? 'Verified Roster' : 'Provisional'}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            {item.user ? (
                              <div>
                                <span className="font-semibold text-slate-900">{item.user.full_name}</span>
                                <div className="text-[11px] text-emerald-600 flex items-center gap-1">
                                  <CheckCircle className="w-3 h-3" /> Account Active
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">Unclaimed (Pending Signup)</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        /* Academic Reference Hierarchy View */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card variant="default" className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <School className="w-4 h-4 text-[#994073]" />
                Institutes ({institutes.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {institutes.map((inst) => (
                <div key={inst.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                  <div className="font-bold text-slate-900">{inst.name}</div>
                  <div className="text-slate-500 font-mono text-[11px]">Code: {inst.code}</div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card variant="default" className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-blue-600" />
                Programmes ({programmes.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {programmes.map((prog) => (
                <div key={prog.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{prog.name}</span>
                    <Badge variant="blue" size="sm">{prog.code}</Badge>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Duration: {prog.duration_semesters} Semesters • Degree: {prog.degree_level || 'Undergraduate'}
                  </div>
                  <Badge variant={prog.verification_status === 'INSTITUTIONALLY_VERIFIED' ? 'success' : 'warning'} size="sm">
                    {prog.verification_status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card variant="default" className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-600" />
                Cohorts ({cohorts.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {cohorts.map((c) => (
                <div key={c.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                  <div className="font-bold text-slate-900">{c.cohort_label}</div>
                  <div className="text-slate-500 font-mono text-[11px]">
                    Admission Year: {c.admission_year}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Add Pre-Enrolled Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-[#994073]" />
                <h3 className="font-heading font-bold text-base text-slate-900">
                  Pre-Enrol Student in Roster
                </h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Official Institutional Email:</label>
                <input
                  type="email"
                  required
                  placeholder="student.name@jklu.edu.in"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Student Roll Number:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2024IET050"
                  value={newRollNumber}
                  onChange={(e) => setNewRollNumber(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-lg text-xs font-mono uppercase focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Academic Category:</label>
                <select
                  value={newProgrammeId}
                  onChange={(e) => setNewProgrammeId(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
                >
                  {programmes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Cohort / Admission Year:</label>
                <select
                  value={newCohortId}
                  onChange={(e) => setNewCohortId(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
                >
                  {cohorts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.cohort_label} ({c.admission_year})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Initial Semester:</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={newSemester}
                  onChange={(e) => setNewSemester(parseInt(e.target.value, 10))}
                  className="w-full p-2.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-purple-50/70 rounded-xl border border-purple-200 text-[11px] text-purple-900">
                Institutional verification flag will be automatically asserted with current administrator attribution and timestamp.
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAddModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={submitting}
                  className="bg-[#994073] hover:bg-[#803360] text-white text-xs"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Add to Roster'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
