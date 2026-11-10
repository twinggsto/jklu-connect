import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Calendar,
  Briefcase,
  ArrowRight,
  GraduationCap,
  Sparkles,
  CheckCircle2,
  Clock,
  Shield,
  FileCheck,
  Compass,
  Send,
  UserPlus,
  Inbox,
  PlusCircle,
  FileSpreadsheet,
  School,
  FileText,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';

export const DashboardRouteShell: React.FC = () => {
  const { profile, studentEnrolment, alumniVerification } = useAuth();
  const [metrics, setMetrics] = useState({
    upcomingSessions: 0,
    pendingRequests: 0,
    alumniCount: 0,
    activeOpportunities: 0,
  });

  useEffect(() => {
    async function loadMetrics() {
      if (!profile) return;

      // 1. Directory count from profile_directory_view
      const { count: dirCount } = await supabase
        .from('profile_directory_view')
        .select('*', { count: 'exact', head: true });

      // 2. Active opportunities count
      const { count: oppsCount } = await supabase
        .from('opportunities')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'APPROVED_PUBLISHED');

      // 3. Upcoming sessions count
      let sessionsCount = 0;
      try {
        if (profile.role === 'STUDENT') {
          const { count, error } = await supabase
            .from('mentorship_sessions')
            .select('*', { count: 'exact', head: true })
            .eq('student_id', profile.id)
            .in('status', ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS']);
          if (!error && count !== null) {
            sessionsCount = count;
          }
        } else if (profile.role === 'ALUMNI') {
          // Resolve mentor_profile id from users.id
          const { data: mp } = await supabase
            .from('mentor_profiles')
            .select('id')
            .eq('user_id', profile.id)
            .maybeSingle();

          if (mp?.id) {
            const { count, error } = await supabase
              .from('mentorship_sessions')
              .select('*', { count: 'exact', head: true })
              .eq('mentor_id', mp.id)
              .in('status', ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS']);
            if (!error && count !== null) {
              sessionsCount = count;
            }
          }
        }
      } catch (sessErr) {
        console.error('Failed to load upcoming sessions count:', sessErr);
      }

      setMetrics({
        upcomingSessions: sessionsCount,
        pendingRequests: 0,
        alumniCount: dirCount || 0,
        activeOpportunities: oppsCount || 0,
      });
    }

    loadMetrics();
  }, [profile]);

  if (!profile) return null;

  const isPendingVerification =
    profile.account_status === 'PENDING_ALUMNI_VERIFICATION' ||
    profile.account_status === 'PENDING_ENROLMENT_VERIFICATION' ||
    profile.account_status === 'PENDING_EMAIL_VERIFICATION';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge
              variant={
                profile.role === 'ADMIN'
                  ? 'mono'
                  : profile.role === 'ALUMNI'
                  ? 'terracotta'
                  : 'secondary'
              }
              size="sm"
            >
              {profile.role} Portal
            </Badge>
            <Badge
              variant={profile.account_status === 'ACTIVE' ? 'success' : 'warning'}
              size="sm"
            >
              Status: {profile.account_status}
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-zinc-900 tracking-tight">
            Welcome back, {profile.full_name}
          </h1>
          <p className="text-sm text-zinc-500 mt-1 font-sans">
            {profile.headline || 'JKLU CONNECT Platform Member'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/profile">
            <Button variant="outline" size="sm" className="text-xs">
              View Profile
            </Button>
          </Link>
          {profile.role === 'STUDENT' ? (
            <Link to="/directory">
              <Button variant="primary" size="sm" className="text-xs shadow-tactile-primary">
                Browse Mentors
              </Button>
            </Link>
          ) : profile.role === 'ALUMNI' ? (
            <Link to="/careers">
              <Button variant="primary" size="sm" className="text-xs shadow-tactile-primary">
                Post Opportunity
              </Button>
            </Link>
          ) : (
            <Link to="/admin">
              <Button variant="primary" size="sm" className="text-xs shadow-tactile-primary">
                Admin Console
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Pending Account Notice Card */}
      {isPendingVerification && (
        <Card variant="default" className="border-amber-200 bg-amber-50/70 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2 text-amber-900 font-semibold text-xs">
              <Clock className="w-4 h-4 text-amber-600" strokeWidth={1.75} />
              Account Verification in Progress
            </div>
          </CardHeader>
          <CardContent className="text-xs text-amber-800 space-y-2 font-sans pt-0">
            {profile.account_status === 'PENDING_ALUMNI_VERIFICATION' && (
              <p>
                Your submitted degree verification document is under review by the University Alumni Office. You can view and edit your profile, but public directory discovery, mentor scheduling, and referral creation will unlock once an Administrator verifies your submission.
              </p>
            )}
            {profile.account_status === 'PENDING_ENROLMENT_VERIFICATION' && (
              <p>
                Your email is confirmed, but your academic enrolment record has not yet been linked to the official registrar roster. An administrator will verify your institutional record shortly.
              </p>
            )}
            {profile.account_status === 'PENDING_EMAIL_VERIFICATION' && (
              <p>
                Please verify your institutional email inbox. A confirmation link has been sent to your registered address.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="default" className="bg-white border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs uppercase font-semibold text-zinc-500 tracking-wider">
              Upcoming Sessions
            </CardTitle>
            <Calendar className="w-4 h-4 text-[#D94E28]" strokeWidth={1.75} />
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-2xl font-bold font-heading font-mono text-zinc-900">
              {metrics.upcomingSessions}
            </div>
            <p className="text-xs text-zinc-500 mt-1 font-sans">Confirmed mentorship bookings</p>
          </CardContent>
        </Card>

        <Card variant="default" className="bg-white border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs uppercase font-semibold text-zinc-500 tracking-wider">
              Directory Network
            </CardTitle>
            <Users className="w-4 h-4 text-zinc-500" strokeWidth={1.75} />
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-2xl font-bold font-heading font-mono text-zinc-900">
              {metrics.alumniCount}
            </div>
            <p className="text-xs text-zinc-500 mt-1 font-sans">Discoverable alumni & mentors</p>
          </CardContent>
        </Card>

        <Card variant="default" className="bg-white border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs uppercase font-semibold text-zinc-500 tracking-wider">
              Active Opportunities
            </CardTitle>
            <Briefcase className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-2xl font-bold font-heading font-mono text-zinc-900">
              {metrics.activeOpportunities}
            </div>
            <p className="text-xs text-zinc-500 mt-1 font-sans">Approved jobs & internships</p>
          </CardContent>
        </Card>

        <Card variant="default" className="bg-white border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs uppercase font-semibold text-zinc-500 tracking-wider">
              Role & Clearance
            </CardTitle>
            <Shield className="w-4 h-4 text-zinc-500" strokeWidth={1.75} />
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-xl font-bold font-heading text-zinc-900 truncate">
              {profile.role}
            </div>
            <p className="text-xs text-zinc-500 mt-1 font-sans">
              {profile.directory_visibility_consent ? 'Directory Visible' : 'Private Profile'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Role Details & Quick Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card variant="default" className="bg-white border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <CardHeader className="pb-3 border-b border-zinc-100">
            <CardTitle className="text-base font-heading font-semibold text-zinc-900 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#D94E28]" strokeWidth={1.75} />
              Academic Status & Credential Linkage
            </CardTitle>
            <CardDescription className="text-xs text-zinc-500 font-sans">
              Verified against institutional databases and registrar records
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs font-sans pt-4">
            {profile.role === 'STUDENT' ? (
              studentEnrolment ? (
                <div className="space-y-2">
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Academic Category:</span>
                    <span className="font-semibold text-zinc-900">
                      {studentEnrolment.academic_programmes?.name || 'Institute of Engineering & Technology (IET)'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Cohort:</span>
                    <span className="font-semibold text-zinc-900 font-mono">
                      {studentEnrolment.academic_cohorts?.cohort_label || 'IET_2022'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Roll Number:</span>
                    <span className="font-mono font-bold text-zinc-900 bg-zinc-100 px-1 py-0.5 rounded">
                      {studentEnrolment.roll_number}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-zinc-500">Enrolment Verification:</span>
                    <span className="font-semibold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.75} />
                      Verified Institutional Student
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 py-1">
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Academic Status:</span>
                    <span className="font-semibold text-amber-700">
                      Enrollment verification pending
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 leading-relaxed font-sans">
                    Your institutional email (<span className="font-mono text-zinc-700">@jklu.edu.in</span>) is confirmed. Your academic record is awaiting administrator linkage to the registrar roster.
                  </p>
                </div>
              )
            ) : profile.role === 'ALUMNI' ? (
              alumniVerification ? (
                <div className="space-y-2">
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Academic Category:</span>
                    <span className="font-semibold text-zinc-900">
                      {alumniVerification.academic_programmes?.name || 'Institute of Engineering & Technology (IET)'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Graduation Year:</span>
                    <span className="font-semibold text-zinc-900 font-mono">
                      Class of {alumniVerification.claimed_graduation_year}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Roll Number:</span>
                    <span className="font-mono font-bold text-zinc-900 bg-zinc-100 px-1 py-0.5 rounded">
                      {alumniVerification.claimed_roll_number}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-zinc-500">Degree Verification:</span>
                    <span className="font-semibold text-emerald-700">
                      {alumniVerification.verification_status === 'APPROVED' ? 'Verified Active' : 'Under Review'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 py-1">
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Degree Verification:</span>
                    <span className="font-semibold text-purple-700">
                      Verification Under Review
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 leading-relaxed font-sans">
                    Your degree verification document has been submitted and is awaiting administrative vetting.
                  </p>
                </div>
              )
            ) : (
              <p className="text-zinc-500">Administrative Governance Staff Member</p>
            )}
          </CardContent>
        </Card>

        {/* Role-Specific Quick Platform Shortcuts (Priority 2) */}
        <Card variant="default" className="bg-white border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <CardHeader className="pb-3 border-b border-zinc-100">
            <CardTitle className="text-base font-heading font-semibold text-zinc-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D94E28]" strokeWidth={1.75} />
              Quick Platform Shortcuts
            </CardTitle>
            <CardDescription className="text-xs text-zinc-500 font-sans">
              Tailored collaboration and governance shortcuts for your role
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 pt-3 font-sans">
            {profile.role === 'STUDENT' && (
              <>
                <Link
                  to="/directory"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-[#D94E28] hover:bg-orange-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-[#D94E28]" strokeWidth={1.75} />
                    Browse Alumni Mentors
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/directory"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-blue-500 hover:bg-blue-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-600" strokeWidth={1.75} />
                    Explore Student & Alumni Directory
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/careers"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-emerald-500 hover:bg-emerald-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
                    View Career Opportunities
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/careers?tab=applications"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-purple-400 hover:bg-purple-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <Send className="w-4 h-4 text-purple-600" strokeWidth={1.75} />
                    My Applications & Referrals
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/requests"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-sky-500 hover:bg-sky-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-sky-600" strokeWidth={1.75} />
                    My Connection Requests
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/profile"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-zinc-600" strokeWidth={1.75} />
                    Edit My Profile
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>
              </>
            )}

            {profile.role === 'ALUMNI' && (
              <>
                <Link
                  to="/requests"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-[#D94E28] hover:bg-orange-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <Inbox className="w-4 h-4 text-[#D94E28]" strokeWidth={1.75} />
                    Incoming Mentorship Requests
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/sessions?tab=availability"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-amber-500 hover:bg-amber-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600" strokeWidth={1.75} />
                    Manage Mentorship Availability
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/sessions"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-purple-500 hover:bg-purple-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-purple-600" strokeWidth={1.75} />
                    My Mentorship Sessions
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/directory"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-blue-500 hover:bg-blue-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-600" strokeWidth={1.75} />
                    Alumni & Student Directory
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/careers"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-emerald-500 hover:bg-emerald-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <PlusCircle className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
                    Post an Opportunity
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/careers?tab=postings"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-emerald-700 hover:bg-emerald-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-emerald-700" strokeWidth={1.75} />
                    Manage My Opportunities and Referrals
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/profile"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-zinc-600" strokeWidth={1.75} />
                    Edit My Profile
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>
              </>
            )}

            {profile.role === 'ADMIN' && (
              <>
                <Link
                  to="/admin?tab=users"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-purple-400 hover:bg-purple-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-purple-600" strokeWidth={1.75} />
                    User Management
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/admin?tab=verifications"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-amber-400 hover:bg-amber-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-amber-600" strokeWidth={1.75} />
                    Alumni Verification Queue
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/admin?tab=roster&action=import"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
                    Student Roster Import
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/admin?tab=moderation"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-blue-400 hover:bg-blue-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-blue-600" strokeWidth={1.75} />
                    Opportunity Moderation
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/admin?tab=roster"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <School className="w-4 h-4 text-zinc-700" strokeWidth={1.75} />
                    Institutional Roster
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/admin?tab=mentorship"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-[#D94E28] hover:bg-orange-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#D94E28]" strokeWidth={1.75} />
                    Mentorship Oversight & History
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>

                <Link
                  to="/admin?tab=audit"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 hover:border-purple-400 hover:bg-purple-50/50 transition-colors text-xs font-semibold text-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-zinc-600" strokeWidth={1.75} />
                    Audit Trail
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                </Link>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardRouteShell;
