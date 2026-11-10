import React, { useEffect, useState } from 'react';
import {
  Users,
  GraduationCap,
  Calendar,
  ShieldCheck,
  Clock,
  ArrowRight,
  TrendingUp,
  FileCheck,
  Loader2,
  RefreshCw,
  Briefcase,
  School,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAdmin } from '../../hooks/useAdmin';
import type { AdminDashboardMetrics, AdministrativeAuditLogItem } from '../../types/admin';

interface AdminOverviewDashboardProps {
  onNavigateTab: (tab: 'USERS' | 'VERIFICATIONS' | 'OPPORTUNITIES' | 'INSTITUTIONAL' | 'MENTORSHIP' | 'AUDIT') => void;
}

export const AdminOverviewDashboard: React.FC<AdminOverviewDashboardProps> = ({ onNavigateTab }) => {
  const { fetchMetrics, fetchAuditLogs } = useAdmin();
  const [metrics, setMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [recentLogs, setRecentLogs] = useState<AdministrativeAuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const [m, logs] = await Promise.all([
      fetchMetrics(),
      fetchAuditLogs({ limit: 5 }),
    ]);
    if (m) setMetrics(m);
    setRecentLogs(logs);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [fetchMetrics, fetchAuditLogs]);

  if (loading && !metrics) {
    return (
      <div className="p-12 text-center text-zinc-500 text-sm flex items-center justify-center gap-2 font-sans">
        <Loader2 className="w-5 h-5 animate-spin text-[#994073]" />
        Aggregating platform metrics from database...
      </div>
    );
  }

  return (
    <div className="space-y-8 font-sans">
      {/* Metrics Row 1: Core Population */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="default" className="border-l-4 border-l-[#994073] shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Total Registered Users</p>
                <p className="text-2xl font-bold font-heading font-mono text-zinc-900 mt-1">{metrics?.total_users ?? 0}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-[#994073]">
                <Users className="w-5 h-5" strokeWidth={1.75} />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-zinc-500">
              <span className="font-semibold text-emerald-600">{metrics?.active_users ?? 0} active</span>
              <span>•</span>
              <span className="font-semibold text-rose-600">{metrics?.suspended_users ?? 0} suspended</span>
            </div>
          </CardContent>
        </Card>

        <Card variant="default" className="border-l-4 border-l-blue-500 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Active Students</p>
                <p className="text-2xl font-bold font-heading font-mono text-zinc-900 mt-1">{metrics?.student_count ?? 0}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                <GraduationCap className="w-5 h-5" strokeWidth={1.75} />
              </div>
            </div>
            <div className="mt-3 text-xs text-zinc-500">
              {(metrics?.pending_student_enrolments ?? 0) > 0 ? (
                <span className="text-amber-700 font-semibold">{metrics?.pending_student_enrolments} pending enrolment review</span>
              ) : (
                'All enrolled accounts verified'
              )}
            </div>
          </CardContent>
        </Card>

        <Card variant="default" className="border-l-4 border-l-amber-500 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Active Alumni</p>
                <p className="text-2xl font-bold font-heading font-mono text-zinc-900 mt-1">{metrics?.alumni_count ?? 0}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                <FileCheck className="w-5 h-5" strokeWidth={1.75} />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs">
              <span className="font-semibold text-amber-700">{metrics?.pending_alumni_verifications ?? 0} degree verifications pending</span>
            </div>
          </CardContent>
        </Card>

        <Card variant="default" className="border-l-4 border-l-emerald-500 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Administrators</p>
                <p className="text-2xl font-bold font-heading font-mono text-zinc-900 mt-1">{metrics?.admin_count ?? 0}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
              </div>
            </div>
            <div className="mt-3 text-xs text-emerald-700 font-medium">
              MFA AAL2 Cryptographic Protection
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Metrics Row 2: Operational Governance Workflows */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="default" className="shadow-sm bg-white border-zinc-200/80">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-500 font-medium">Pending Verifications</p>
              <p className="text-xl font-bold font-mono text-zinc-900 mt-0.5">{metrics?.pending_verifications ?? 0}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigateTab('VERIFICATIONS')}
              className="text-xs text-[#994073]"
            >
              Review <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </CardContent>
        </Card>

        <Card variant="default" className="shadow-sm bg-white border-zinc-200/80">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-500 font-medium">Pending Opportunity Reviews</p>
              <p className="text-xl font-bold font-mono text-zinc-900 mt-0.5">{metrics?.pending_opportunities ?? 0}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigateTab('OPPORTUNITIES')}
              className="text-xs text-[#994073]"
            >
              Moderate <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </CardContent>
        </Card>

        <Card variant="default" className="shadow-sm bg-white border-zinc-200/80">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-500 font-medium">Mentorship Activity History</p>
              <p className="text-xl font-bold font-mono text-zinc-900 mt-0.5">{metrics?.total_sessions ?? 0}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigateTab('MENTORSHIP')}
              className="text-xs text-[#994073]"
            >
              Oversight <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </CardContent>
        </Card>

        <Card variant="default" className="shadow-sm bg-white border-zinc-200/80">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-500 font-medium">Immutable Audit Trail</p>
              <p className="text-xl font-bold font-mono text-zinc-900 mt-0.5">{metrics?.total_audit_events ?? 0}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigateTab('AUDIT')}
              className="text-xs text-[#994073]"
            >
              Inspect <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Account Status Breakdown & Quick Action Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Status Breakdown */}
        <Card variant="default" className="lg:col-span-2 shadow-sm bg-white border-zinc-200/80">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#994073]" />
                  Institutional Identity & Lifecycle Distribution
                </CardTitle>
                <CardDescription>Live account status breakdown from database records</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl">
                <div className="text-xs text-emerald-700 font-medium">Active Accounts</div>
                <div className="text-xl font-bold font-mono text-emerald-900 mt-1">{metrics?.active_users ?? 0}</div>
                <div className="text-[10px] text-emerald-600 mt-0.5">Full verified access</div>
              </div>

              <div className="p-3 bg-amber-50/70 border border-amber-100 rounded-xl">
                <div className="text-xs text-amber-700 font-medium">Pending Reviews</div>
                <div className="text-xl font-bold font-mono text-amber-900 mt-1">{metrics?.pending_verifications ?? 0}</div>
                <div className="text-[10px] text-amber-600 mt-0.5">Enrolment & alumni</div>
              </div>

              <div className="p-3 bg-rose-50/70 border border-rose-100 rounded-xl">
                <div className="text-xs text-rose-700 font-medium">Suspended</div>
                <div className="text-xl font-bold font-mono text-rose-900 mt-1">{metrics?.suspended_users ?? 0}</div>
                <div className="text-[10px] text-rose-600 mt-0.5">Access suspended</div>
              </div>

              <div className="p-3 bg-purple-50/70 border border-purple-100 rounded-xl">
                <div className="text-xs text-purple-700 font-medium">Audit Events</div>
                <div className="text-xl font-bold font-mono text-purple-900 mt-1">{metrics?.total_audit_events ?? 0}</div>
                <div className="text-[10px] text-purple-600 mt-0.5">Forensic activity log</div>
              </div>
            </div>

            {/* Platform Compliance Status */}
            <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 text-xs text-zinc-600 space-y-1.5">
              <div className="font-semibold text-zinc-800 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Operational Compliance Status
              </div>
              <p className="leading-relaxed">
                All platform operations enforce Row Level Security with Multi-Factor Authentication. Administrative governance controls ensure data integrity, verifiable audit trails, and strict separation between participant and oversight roles.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Quick Platform Shortcuts (Admin Role) */}
        <Card variant="default" className="shadow-sm bg-white border-zinc-200/80">
          <CardHeader>
            <CardTitle className="text-base font-heading font-semibold text-zinc-900">
              Governance Shortcuts
            </CardTitle>
            <CardDescription className="text-xs text-zinc-500">
              Direct access to administrative oversight tools
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <button
              onClick={() => onNavigateTab('USERS')}
              className="w-full text-left p-2.5 rounded-lg border border-zinc-200 hover:border-purple-300 hover:bg-purple-50/50 transition-colors flex items-center justify-between group"
            >
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-zinc-500 group-hover:text-[#994073]" />
                <span className="text-xs font-semibold text-zinc-800 group-hover:text-[#994073]">User Management</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-[#994073]" />
            </button>

            <button
              onClick={() => onNavigateTab('VERIFICATIONS')}
              className="w-full text-left p-2.5 rounded-lg border border-zinc-200 hover:border-purple-300 hover:bg-purple-50/50 transition-colors flex items-center justify-between group"
            >
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-zinc-500 group-hover:text-[#994073]" />
                <span className="text-xs font-semibold text-zinc-800 group-hover:text-[#994073]">Alumni Verification Queue</span>
              </div>
              <Badge variant="warning" size="sm">{metrics?.pending_alumni_verifications ?? 0}</Badge>
            </button>

            <button
              onClick={() => onNavigateTab('INSTITUTIONAL')}
              className="w-full text-left p-2.5 rounded-lg border border-zinc-200 hover:border-purple-300 hover:bg-purple-50/50 transition-colors flex items-center justify-between group"
            >
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-zinc-500 group-hover:text-[#994073]" />
                <span className="text-xs font-semibold text-zinc-800 group-hover:text-[#994073]">Student Roster Import</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-[#994073]" />
            </button>

            <button
              onClick={() => onNavigateTab('OPPORTUNITIES')}
              className="w-full text-left p-2.5 rounded-lg border border-zinc-200 hover:border-purple-300 hover:bg-purple-50/50 transition-colors flex items-center justify-between group"
            >
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-zinc-500 group-hover:text-[#994073]" />
                <span className="text-xs font-semibold text-zinc-800 group-hover:text-[#994073]">Opportunity Moderation</span>
              </div>
              <Badge variant="blue" size="sm">{metrics?.pending_opportunities ?? 0}</Badge>
            </button>

            <button
              onClick={() => onNavigateTab('INSTITUTIONAL')}
              className="w-full text-left p-2.5 rounded-lg border border-zinc-200 hover:border-purple-300 hover:bg-purple-50/50 transition-colors flex items-center justify-between group"
            >
              <div className="flex items-center gap-2">
                <School className="w-4 h-4 text-zinc-500 group-hover:text-[#994073]" />
                <span className="text-xs font-semibold text-zinc-800 group-hover:text-[#994073]">Institutional Roster</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-[#994073]" />
            </button>

            <button
              onClick={() => onNavigateTab('MENTORSHIP')}
              className="w-full text-left p-2.5 rounded-lg border border-zinc-200 hover:border-purple-300 hover:bg-purple-50/50 transition-colors flex items-center justify-between group"
            >
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-zinc-500 group-hover:text-[#994073]" />
                <span className="text-xs font-semibold text-zinc-800 group-hover:text-[#994073]">Mentorship Oversight & History</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-[#994073]" />
            </button>

            <button
              onClick={() => onNavigateTab('AUDIT')}
              className="w-full text-left p-2.5 rounded-lg border border-zinc-200 hover:border-purple-300 hover:bg-purple-50/50 transition-colors flex items-center justify-between group"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-zinc-500 group-hover:text-[#994073]" />
                <span className="text-xs font-semibold text-zinc-800 group-hover:text-[#994073]">Audit Trail</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-[#994073]" />
            </button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Administrative Activity Feed */}
      <Card variant="default" className="shadow-sm bg-white border-zinc-200/80">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#994073]" />
              <CardTitle className="text-base">Recent Governance Activity</CardTitle>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigateTab('AUDIT')}
              className="text-xs"
            >
              View Full Audit Trail <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>
          <CardDescription>
            Chronological forensic audit events recorded in database
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentLogs.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-500">
              No administrative activity logged yet.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {recentLogs.map((log) => (
                <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-start sm:items-center gap-2.5">
                    <Badge variant="purple" size="sm" className="font-mono text-[10px]">
                      {log.action_type}
                    </Badge>
                    <span className="text-zinc-800 font-medium">
                      {log.actor?.full_name || 'System Operator'}
                    </span>
                    <span className="text-zinc-400">•</span>
                    <span className="text-zinc-500 font-mono">
                      Target: {log.target_entity} ({log.target_id?.substring(0, 8) || 'N/A'})
                    </span>
                  </div>
                  <div className="text-zinc-400 font-mono text-[11px]">
                    {new Date(log.created_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
