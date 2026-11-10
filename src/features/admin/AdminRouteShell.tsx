import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  GraduationCap,
  Briefcase,
  School,
  FileText,
  Calendar,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../hooks/useAuth';
import { AdminOverviewDashboard } from './AdminOverviewDashboard';
import { UserManagementTable } from './UserManagementTable';
import { AlumniVerificationManagement } from './AlumniVerificationManagement';
import { OpportunityModerationQueue } from '../careers/OpportunityModerationQueue';
import { InstitutionalRosterManagement } from './InstitutionalRosterManagement';
import { AdminMentorshipOversight } from './AdminMentorshipOversight';
import { AuditLogViewer } from './AuditLogViewer';

export type AdminModuleTab =
  | 'OVERVIEW'
  | 'USERS'
  | 'VERIFICATIONS'
  | 'OPPORTUNITIES'
  | 'INSTITUTIONAL'
  | 'MENTORSHIP'
  | 'AUDIT';

export const AdminRouteShell: React.FC = () => {
  const { profile, aalLevel } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab')?.toLowerCase();

  const getInitialTab = (): AdminModuleTab => {
    switch (urlTab) {
      case 'users':
        return 'USERS';
      case 'verifications':
        return 'VERIFICATIONS';
      case 'opportunities':
      case 'moderation':
        return 'OPPORTUNITIES';
      case 'institutional':
      case 'roster':
        return 'INSTITUTIONAL';
      case 'mentorship':
        return 'MENTORSHIP';
      case 'audit':
        return 'AUDIT';
      case 'overview':
      default:
        return 'OVERVIEW';
    }
  };

  const [activeTab, setActiveTab] = useState<AdminModuleTab>(getInitialTab);

  useEffect(() => {
    if (urlTab) {
      setActiveTab(getInitialTab());
    }
  }, [urlTab]);

  const handleTabChange = (tab: AdminModuleTab) => {
    setActiveTab(tab);
    const tabParam = tab.toLowerCase();
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('tab', tabParam);
      return next;
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="mono" size="sm" className="bg-zinc-100 text-zinc-800">
              Governance Console
            </Badge>
            <Badge variant="mono" size="sm" className="bg-emerald-50 text-emerald-800 border-emerald-300">
              <ShieldCheck className="w-3 h-3 mr-1 text-emerald-600" strokeWidth={1.75} />
              AAL2 Verified
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-zinc-900 tracking-tight">
            Institutional Governance & Oversight Console
          </h1>
          <p className="text-sm text-zinc-500 mt-1 font-sans">
            Centralized platform oversight, user lifecycle controls, credential verification, and immutable audit logs.
          </p>
        </div>
      </div>

      {/* Compact Professional MFA Status */}
      <div className="px-4 py-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between shadow-[0_1px_2px_rgba(15,23,42,0.02)] font-sans">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" strokeWidth={1.75} />
          <span className="font-semibold">Administrator session secured · MFA verified</span>
          <span className="text-emerald-700 hidden sm:inline">• Logged in as {profile?.full_name}</span>
        </div>
        <Badge variant="mono" size="sm" className="bg-emerald-100 text-emerald-800 border-emerald-300 font-mono text-[10px]">
          {aalLevel || 'AAL2'}
        </Badge>
      </div>

      {/* Main Tab Navigation — Smooth horizontal scroll on mobile, flex on desktop */}
      <div className="flex items-center gap-1.5 border-b border-zinc-200/80 pb-3 overflow-x-auto scrollbar-none font-sans">
        <button
          onClick={() => handleTabChange('OVERVIEW')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap flex-shrink-0 ${
            activeTab === 'OVERVIEW'
              ? 'bg-zinc-900 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" strokeWidth={1.75} />
          Platform Overview
        </button>

        <button
          onClick={() => handleTabChange('USERS')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap flex-shrink-0 ${
            activeTab === 'USERS'
              ? 'bg-zinc-900 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <Users className="w-4 h-4" strokeWidth={1.75} />
          User Management
        </button>

        <button
          onClick={() => handleTabChange('VERIFICATIONS')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap flex-shrink-0 ${
            activeTab === 'VERIFICATIONS'
              ? 'bg-zinc-900 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <GraduationCap className="w-4 h-4" strokeWidth={1.75} />
          Alumni Verifications
        </button>

        <button
          onClick={() => handleTabChange('OPPORTUNITIES')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap flex-shrink-0 ${
            activeTab === 'OPPORTUNITIES'
              ? 'bg-zinc-900 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <Briefcase className="w-4 h-4" strokeWidth={1.75} />
          Opportunity Moderation
        </button>

        <button
          onClick={() => handleTabChange('INSTITUTIONAL')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap flex-shrink-0 ${
            activeTab === 'INSTITUTIONAL'
              ? 'bg-zinc-900 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <School className="w-4 h-4" strokeWidth={1.75} />
          Institutional Roster
        </button>

        <button
          onClick={() => handleTabChange('MENTORSHIP')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap flex-shrink-0 ${
            activeTab === 'MENTORSHIP'
              ? 'bg-zinc-900 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <Calendar className="w-4 h-4" strokeWidth={1.75} />
          Mentorship Oversight
        </button>

        <button
          onClick={() => handleTabChange('AUDIT')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap flex-shrink-0 ${
            activeTab === 'AUDIT'
              ? 'bg-zinc-900 text-white shadow-sm'
              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <FileText className="w-4 h-4" strokeWidth={1.75} />
          Audit Trail
        </button>
      </div>

      {/* Tab Panels */}
      <div>
        {activeTab === 'OVERVIEW' && (
          <AdminOverviewDashboard onNavigateTab={handleTabChange} />
        )}

        {activeTab === 'USERS' && (
          <UserManagementTable />
        )}

        {activeTab === 'VERIFICATIONS' && (
          <AlumniVerificationManagement />
        )}

        {activeTab === 'OPPORTUNITIES' && (
          <OpportunityModerationQueue />
        )}

        {activeTab === 'INSTITUTIONAL' && (
          <InstitutionalRosterManagement />
        )}

        {activeTab === 'MENTORSHIP' && (
          <AdminMentorshipOversight />
        )}

        {activeTab === 'AUDIT' && (
          <AuditLogViewer />
        )}
      </div>
    </div>
  );
};

export default AdminRouteShell;
