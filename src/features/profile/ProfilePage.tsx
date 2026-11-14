import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Globe,
  Linkedin,
  Github,
  CheckCircle2,
  Sparkles,
  Edit3,
  Eye,
  EyeOff,
  Shield,
  Clock,
  Mail,
  MapPin,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../hooks/useAuth';
import { ProfileEditor } from './ProfileEditor';
import { supabase } from '../../lib/supabase';

interface UserSkill {
  id: string;
  name: string;
}

function formatAccountStatus(status: string): string {
  switch (status) {
    case 'ACTIVE':
      return 'Active';
    case 'PENDING_ENROLMENT_VERIFICATION':
      return 'Enrollment verification pending';
    case 'PENDING_ALUMNI_VERIFICATION':
      return 'Alumni verification pending';
    case 'PENDING_EMAIL_VERIFICATION':
      return 'Email verification pending';
    case 'SUSPENDED':
      return 'Suspended';
    case 'DEACTIVATED':
      return 'Deactivated';
    default:
      return status ? status.replace(/_/g, ' ') : 'Pending';
  }
}

function formatVerificationStatus(status: string): string {
  switch (status) {
    case 'APPROVED':
      return 'Verified Active';
    case 'SUBMITTED':
      return 'Submitted for Review';
    case 'UNDER_REVIEW':
      return 'Under Review';
    case 'REJECTED':
      return 'Verification Rejected';
    default:
      return status ? status.replace(/_/g, ' ') : 'Pending';
  }
}

export const ProfilePage: React.FC = () => {
  const { profile, studentEnrolment, alumniVerification } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [skills, setSkills] = useState<UserSkill[]>([]);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      if (!profile) return;

      // 1. Load user skills
      const { data: userSkills } = await supabase
        .from('profile_skills')
        .select(`
          skill_id,
          skills (id, name)
        `)
        .eq('user_id', profile.id);

      if (userSkills) {
        const loaded: UserSkill[] = [];
        for (const item of userSkills) {
          if (item.skills) {
            const s = Array.isArray(item.skills) ? item.skills[0] : item.skills;
            if (s) loaded.push({ id: s.id, name: s.name });
          }
        }
        setSkills(loaded);
      }

      // 2. Load signed URL for avatar if present
      if (profile.avatar_storage_path) {
        try {
          const { data: signedData } = await supabase.storage
            .from('profile-avatars')
            .createSignedUrl(profile.avatar_storage_path, 3600);

          if (signedData?.signedUrl) {
            setAvatarUrl(signedData.signedUrl);
          }
        } catch (err) {
          console.warn('Failed to generate avatar signed URL:', err);
        }
      } else {
        setAvatarUrl(null);
      }
    }

    loadData();
  }, [profile]);

  if (!profile) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
      {/* Profile Header Card */}
      <Card variant="default" className="shadow-[0_1px_3px_rgba(15,23,42,0.06)] border border-zinc-200/80 overflow-hidden bg-white font-sans">
        {/* 1. Profile Cover / Banner with High-Contrast Desktop Identity (Priority 5) */}
        <div className="relative h-32 sm:h-48 bg-gradient-to-r from-[#D94E28] via-[#994073] to-[#0036A1] overflow-hidden">
          {/* Subtle dark gradient overlay for text readability on desktop */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent sm:block hidden" />

          {/* Edit Profile Button */}
          <div className="absolute right-4 top-4 z-20">
            {!isEditing && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
                className="bg-white/95 hover:bg-white text-zinc-900 shadow-sm border-white/50 text-xs font-medium"
              >
                <Edit3 className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
                Edit Profile
              </Button>
            )}
          </div>

          {/* Desktop Banner Identity Stack (White text with strong contrast over banner) */}
          <div className="hidden sm:flex absolute bottom-5 left-6 right-6 items-end gap-5 z-10">
            {/* Avatar on Desktop */}
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full border-4 border-white bg-white overflow-hidden shadow-xl flex items-center justify-center flex-shrink-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt={profile.full_name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-orange-50 text-[#D94E28] font-heading font-extrabold text-3xl flex items-center justify-center">
                  {profile.full_name?.charAt(0) || 'U'}
                </div>
              )}
            </div>

            {/* Desktop Name, Badges & Headline in White */}
            <div className="flex-1 min-w-0 pb-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-white tracking-tight leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
                  {profile.full_name}
                </h1>
                <Badge
                  variant={
                    profile.role === 'ADMIN'
                      ? 'mono'
                      : profile.role === 'ALUMNI'
                      ? 'terracotta'
                      : 'secondary'
                  }
                  size="sm"
                  className="shadow-sm border-white/40"
                >
                  {profile.role}
                </Badge>
                <Badge
                  variant={profile.account_status === 'ACTIVE' ? 'success' : 'warning'}
                  size="sm"
                  className="shadow-sm"
                >
                  {formatAccountStatus(profile.account_status)}
                </Badge>
              </div>

              <p className="text-sm font-medium text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] line-clamp-1 max-w-2xl">
                {profile.headline || 'JKLU CONNECT Platform Member'}
              </p>
            </div>
          </div>
        </div>

        {/* 2. Header Body for Mobile & Additional Contact/Metadata */}
        <div className="px-6 pb-6 pt-3 sm:pt-4 relative">
          {/* Mobile Identity Layout (Clean dark text below banner on white card body) */}
          <div className="sm:hidden flex flex-col items-center text-center -mt-16 mb-4">
            <div className="w-24 h-24 rounded-full border-4 border-white bg-white overflow-hidden shadow-lg flex items-center justify-center mb-3">
              {avatarUrl ? (
                <img src={avatarUrl} alt={profile.full_name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-orange-50 text-[#D94E28] font-heading font-extrabold text-2xl flex items-center justify-center">
                  {profile.full_name?.charAt(0) || 'U'}
                </div>
              )}
            </div>

            <h1 className="text-xl font-heading font-bold text-zinc-900 tracking-tight">
              {profile.full_name}
            </h1>

            <div className="flex items-center gap-1.5 mt-1.5">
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
                {profile.role}
              </Badge>
              <Badge
                variant={profile.account_status === 'ACTIVE' ? 'success' : 'warning'}
                size="sm"
              >
                {formatAccountStatus(profile.account_status)}
              </Badge>
            </div>

            <p className="text-xs font-medium text-zinc-600 mt-2 max-w-sm">
              {profile.headline || 'JKLU CONNECT Platform Member'}
            </p>
          </div>

          {/* Contact, Location & Timezone Metadata (Clean bar across desktop & mobile) */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-zinc-500 pt-1 border-t sm:border-t-0 border-zinc-100">
            <span className="font-mono text-zinc-700 flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-zinc-400" />
              {profile.email}
            </span>
            <span className="flex items-center gap-1 text-zinc-600 font-mono">
              <Clock className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
              {profile.timezone}
            </span>
            {profile.current_city && (
              <span className="flex items-center gap-1 text-zinc-600">
                <MapPin className="w-3.5 h-3.5 text-[#D94E28]" strokeWidth={1.75} />
                {profile.current_city}
              </span>
            )}
          </div>

          {profile.role === 'STUDENT' && profile.account_status === 'PENDING_ENROLMENT_VERIFICATION' && (
            <div className="mt-5 p-4 rounded-xl border border-sky-200 bg-sky-50/70 text-sky-950 flex items-start gap-3">
              <Clock className="w-5 h-5 text-sky-600 mt-0.5 flex-shrink-0" strokeWidth={1.75} />
              <div className="text-xs space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="blue" size="sm">Institutional Email Confirmed</Badge>
                  <span className="font-semibold text-sm text-sky-950">Enrollment Verification Pending</span>
                </div>
                <p className="text-sky-800 leading-relaxed">
                  Your academic record is awaiting verification and registrar roster linkage by university administration. You can currently explore the platform in read-only onboarding preview mode.
                </p>
              </div>
            </div>
          )}

          {isEditing ? (
            <div className="mt-6 border-t border-zinc-100 pt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading font-bold text-lg text-zinc-900">Edit Profile</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditing(false)}
                  className="text-xs"
                >
                  Close Editor
                </Button>
              </div>
              <ProfileEditor
                onCancel={() => setIsEditing(false)}
                onSaved={() => setIsEditing(false)}
              />
            </div>
          ) : (
            <div className="space-y-6 mt-4">
              {/* Bio */}
              {profile.bio && (
                <div className="p-4 rounded-xl bg-zinc-50/70 border border-zinc-200/80">
                  <h4 className="text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1.5 font-mono">
                    About
                  </h4>
                  <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-line font-sans">
                    {profile.bio}
                  </p>
                </div>
              )}

              {/* Academic Details Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card variant="default" className="border-zinc-200/80 bg-white">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5 font-mono">
                      <GraduationCap className="w-4 h-4 text-[#D94E28]" strokeWidth={1.75} />
                      Academic Programme & Hierarchy
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs space-y-2 font-sans">
                    {profile.role === 'STUDENT' ? (
                      studentEnrolment ? (
                        <>
                          <div className="flex justify-between py-1 border-b border-zinc-100">
                            <span className="text-zinc-500">Academic Category:</span>
                            <span className="font-semibold text-zinc-900">
                              {studentEnrolment.academic_programmes?.name || 'Institute of Engineering & Technology (IET)'}
                            </span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-zinc-100">
                            <span className="text-zinc-500">Roll Number:</span>
                            <span className="font-mono font-bold text-zinc-900">
                              {studentEnrolment.roll_number}
                            </span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-zinc-100">
                            <span className="text-zinc-500">Current Semester:</span>
                            <span className="font-semibold text-zinc-900">
                              Semester {studentEnrolment.current_semester}
                            </span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-zinc-100">
                            <span className="text-zinc-500">Enrolment Status:</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                              {studentEnrolment.enrolment_status}
                            </span>
                          </div>
                          <div className="flex justify-between py-1">
                            <span className="text-zinc-500">Institutional Verification:</span>
                            <span className="font-semibold text-zinc-900">
                              {studentEnrolment.is_institutionally_verified ? 'Verified Active' : 'Pending Verification'}
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="space-y-2 py-1">
                          <div className="flex justify-between py-1 border-b border-zinc-100">
                            <span className="text-zinc-500">Academic Status:</span>
                            <span className="font-semibold text-amber-700">
                              Enrollment verification pending
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500 leading-relaxed font-sans">
                            Verified institutional student email (<span className="font-mono text-zinc-700">@jklu.edu.in</span>). Official academic registrar roster linkage is currently pending administrator verification.
                          </p>
                        </div>
                      )
                    ) : profile.role === 'ALUMNI' ? (
                      alumniVerification ? (
                        <>
                          <div className="flex justify-between py-1 border-b border-zinc-100">
                            <span className="text-zinc-500">Academic Category:</span>
                            <span className="font-semibold text-zinc-900">
                              {alumniVerification.academic_programmes?.name || 'Institute of Engineering & Technology (IET)'}
                            </span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-zinc-100">
                            <span className="text-zinc-500">Graduation Year:</span>
                            <span className="font-semibold text-zinc-900 font-mono">
                              Class of {alumniVerification.claimed_graduation_year}
                            </span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-zinc-100">
                            <span className="text-zinc-500">Roll Number:</span>
                            <span className="font-mono font-bold text-zinc-900">
                              {alumniVerification.claimed_roll_number}
                            </span>
                          </div>
                          <div className="flex justify-between py-1">
                            <span className="text-zinc-500">Verification Status:</span>
                            <span className="font-bold text-emerald-700">
                              {formatVerificationStatus(alumniVerification.verification_status)}
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="space-y-2 py-1">
                          <div className="flex justify-between py-1 border-b border-zinc-100">
                            <span className="text-zinc-500">Degree Verification:</span>
                            <span className="font-semibold text-purple-700">
                              Verification Under Review
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500 leading-relaxed font-sans">
                            Your submitted graduation credentials are being reviewed by the University Alumni Office.
                          </p>
                        </div>
                      )
                    ) : (
                      <p className="text-zinc-500 italic">Institutional Administrative Staff Account</p>
                    )}
                  </CardContent>
                </Card>

                {/* Directory Privacy & Consent Card */}
                <Card variant="default" className="border-zinc-200/80 bg-white">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5 font-mono">
                      <Shield className="w-4 h-4 text-[#0036A1]" strokeWidth={1.75} />
                      Directory Privacy & Consent
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs space-y-3 font-sans">
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/80">
                      <div className="flex items-center gap-2">
                        {profile.directory_visibility_consent ? (
                          <Eye className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
                        ) : (
                          <EyeOff className="w-4 h-4 text-zinc-500" strokeWidth={1.75} />
                        )}
                        <div>
                          <div className="font-semibold text-zinc-900">
                            {profile.directory_visibility_consent
                              ? 'Consented / Discoverable'
                              : 'Private / Hidden from Directory'}
                          </div>
                          <div className="text-[10px] text-zinc-500">
                            {profile.directory_visibility_consent
                              ? 'Visible in profile_directory_view searches'
                              : 'Opt-in required to appear in searches'}
                          </div>
                        </div>
                      </div>
                      <Badge
                        variant={profile.directory_visibility_consent ? 'success' : 'warning'}
                        size="sm"
                      >
                        {profile.directory_visibility_consent ? 'Opted In' : 'Private'}
                      </Badge>
                    </div>

                    <p className="text-[11px] text-zinc-600 leading-relaxed">
                      Private contact details (email and phone) are never shown in public directory queries. Contact is accessible solely upon bilateral mutual connection consent.
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Projects, Experience & Achievements Sections */}
              {(profile.projects || profile.experience || profile.achievements || profile.mentorship_interests) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {profile.projects && (
                    <div className="p-4 rounded-xl bg-zinc-50/70 border border-zinc-200/80 space-y-1">
                      <h4 className="text-xs font-bold text-zinc-700 uppercase tracking-wider font-mono flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#D94E28]" />
                        Projects & Portfolios
                      </h4>
                      <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-line">
                        {profile.projects}
                      </p>
                    </div>
                  )}

                  {profile.experience && (
                    <div className="p-4 rounded-xl bg-zinc-50/70 border border-zinc-200/80 space-y-1">
                      <h4 className="text-xs font-bold text-zinc-700 uppercase tracking-wider font-mono flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-[#0036A1]" />
                        Work & Hands-on Experience
                      </h4>
                      <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-line">
                        {profile.experience}
                      </p>
                    </div>
                  )}

                  {profile.mentorship_interests && (
                    <div className="p-4 rounded-xl bg-zinc-50/70 border border-zinc-200/80 space-y-1">
                      <h4 className="text-xs font-bold text-zinc-700 uppercase tracking-wider font-mono flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                        Mentorship Guidance & Focus Areas
                      </h4>
                      <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-line">
                        {profile.mentorship_interests}
                      </p>
                    </div>
                  )}

                  {profile.achievements && (
                    <div className="p-4 rounded-xl bg-zinc-50/70 border border-zinc-200/80 space-y-1">
                      <h4 className="text-xs font-bold text-zinc-700 uppercase tracking-wider font-mono flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                        Achievements & Recognition
                      </h4>
                      <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-line">
                        {profile.achievements}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Skills */}
              {skills.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-zinc-700 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                    <Sparkles className="w-4 h-4 text-[#D94E28]" strokeWidth={1.75} />
                    Skills & Domains
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((s) => (
                      <span
                        key={s.id}
                        className="px-3 py-1 rounded-md text-xs font-medium bg-zinc-100 text-zinc-800 border border-zinc-200/80"
                      >
                        {s.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Social Links */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {profile.linkedin_url && (
                  <a
                    href={profile.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-50 text-sky-800 hover:bg-sky-100 border border-sky-200 transition-colors"
                  >
                    <Linkedin className="w-3.5 h-3.5" strokeWidth={1.75} />
                    LinkedIn
                  </a>
                )}
                {profile.github_url && (
                  <a
                    href={profile.github_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-100 text-zinc-800 hover:bg-zinc-200 border border-zinc-300 transition-colors"
                  >
                    <Github className="w-3.5 h-3.5" strokeWidth={1.75} />
                    GitHub
                  </a>
                )}
                {profile.portfolio_url && (
                  <a
                    href={profile.portfolio_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                  >
                    <Globe className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Portfolio
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default ProfilePage;
