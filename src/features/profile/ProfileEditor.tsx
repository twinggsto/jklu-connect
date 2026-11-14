import React, { useState, useEffect } from 'react';
import {
  User,
  Camera,
  Briefcase,
  Globe,
  Linkedin,
  Github,
  Phone,
  Clock,
  AlertCircle,
  Sparkles,
  Eye,
  EyeOff,
  Building,
  GraduationCap,
  FolderGit2,
  Trophy,
  HeartHandshake,
  MapPin,
  Lock,
  Share2,
  Loader2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Textarea';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

interface SkillOption {
  id: string;
  name: string;
}

interface ProfileEditorProps {
  onCancel?: () => void;
  onSaved?: () => void;
}

export const ProfileEditor: React.FC<ProfileEditorProps> = ({ onCancel, onSaved }) => {
  const { user, profile, studentEnrolment, alumniVerification, updateProfile, refreshProfile } = useAuth();

  // Basic Profile State
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [phoneNumber, setPhoneNumber] = useState(profile?.phone_number || '');
  const [currentCity, setCurrentCity] = useState(profile?.current_city || '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile?.linkedin_url || '');
  const [githubUrl, setGithubUrl] = useState(profile?.github_url || '');
  const [portfolioUrl, setPortfolioUrl] = useState(profile?.portfolio_url || '');
  const [timezone, setTimezone] = useState(profile?.timezone || 'Asia/Kolkata');
  const [directoryConsent, setDirectoryConsent] = useState(profile?.directory_visibility_consent || false);
  const [contactSharingDefault, setContactSharingDefault] = useState(profile?.contact_sharing_default || false);

  // Role-Specific Profile State
  const [company, setCompany] = useState(profile?.company || '');
  const [degree, setDegree] = useState(profile?.degree || '');
  const [projects, setProjects] = useState(profile?.projects || '');
  const [experience, setExperience] = useState(profile?.experience || '');
  const [achievements, setAchievements] = useState(profile?.achievements || '');
  const [mentorshipInterests, setMentorshipInterests] = useState(profile?.mentorship_interests || '');

  // Avatar state
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  // Skills state
  const [availableSkills, setAvailableSkills] = useState<SkillOption[]>([]);
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const role = profile?.role || 'STUDENT';

  // Strictly scoped own-profile load: Query solely auth.uid()
  useEffect(() => {
    async function loadOwnProfileData() {
      if (!user) return;
      setLoadingInitial(true);

      try {
        // 1. Authoritative own-profile query scoped to user.id
        const { data: myData, error: myErr } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .single();

        if (myData && !myErr) {
          setFullName(myData.full_name || '');
          setHeadline(myData.headline || '');
          setBio(myData.bio || '');
          setPhoneNumber(myData.phone_number || '');
          setCurrentCity(myData.current_city || '');
          setLinkedinUrl(myData.linkedin_url || '');
          setGithubUrl(myData.github_url || '');
          setPortfolioUrl(myData.portfolio_url || '');
          setTimezone(myData.timezone || 'Asia/Kolkata');
          setDirectoryConsent(myData.directory_visibility_consent || false);
          setContactSharingDefault(myData.contact_sharing_default || false);
          setCompany(myData.company || '');
          setDegree(myData.degree || '');
          setProjects(myData.projects || '');
          setExperience(myData.experience || '');
          setAchievements(myData.achievements || '');
          setMentorshipInterests(myData.mentorship_interests || '');
        }

        // 2. Load available skills
        const { data: allSkills } = await supabase
          .from('skills')
          .select('id, name')
          .order('name');

        if (allSkills) {
          setAvailableSkills(allSkills);
        }

        // 3. Load user's own skills scoped by user.id
        const { data: userSkills } = await supabase
          .from('profile_skills')
          .select('skill_id')
          .eq('user_id', user.id);

        if (userSkills) {
          setSelectedSkillIds(userSkills.map(s => s.skill_id));
        }
      } catch (err) {
        console.warn('Profile load notice:', err);
      } finally {
        setLoadingInitial(false);
      }
    }

    loadOwnProfileData();
  }, [user]);

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 512000) {
      setError('Profile avatar must not exceed 500 KB.');
      return;
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setError('Only JPEG, PNG, or WebP images are permitted for avatars.');
      return;
    }

    setError(null);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleToggleSkill = (skillId: string) => {
    setSelectedSkillIds(prev =>
      prev.includes(skillId) ? prev.filter(id => id !== skillId) : [...prev, skillId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    setError(null);

    try {
      let avatarStoragePath = profile?.avatar_storage_path;

      // 1. Upload avatar if changed
      if (avatarFile) {
        const ext = avatarFile.name.split('.').pop() || 'png';
        const path = `${user.id}/avatar_${Date.now()}.${ext}`;

        const { error: uploadErr } = await supabase.storage
          .from('profile-avatars')
          .upload(path, avatarFile, {
            contentType: avatarFile.type,
            upsert: true,
          });

        if (uploadErr) {
          throw new Error(`Failed to upload avatar: ${uploadErr.message}`);
        }
        avatarStoragePath = path;
      }

      // 2. Update user profile row
      await updateProfile({
        full_name: fullName.trim(),
        headline: headline.trim() || null,
        bio: bio.trim() || null,
        phone_number: phoneNumber.trim() || null,
        current_city: currentCity.trim() || null,
        linkedin_url: linkedinUrl.trim() || null,
        github_url: githubUrl.trim() || null,
        portfolio_url: portfolioUrl.trim() || null,
        timezone,
        directory_visibility_consent: directoryConsent,
        contact_sharing_default: contactSharingDefault,
        avatar_storage_path: avatarStoragePath,
        // Role-specific fields
        company: company.trim() || null,
        degree: degree.trim() || null,
        projects: projects.trim() || null,
        experience: experience.trim() || null,
        achievements: achievements.trim() || null,
        mentorship_interests: mentorshipInterests.trim() || null,
      });

      // 3. Update skills in profile_skills
      const { data: currentSkills } = await supabase
        .from('profile_skills')
        .select('skill_id')
        .eq('user_id', user.id);

      const currentIds = (currentSkills || []).map(s => s.skill_id);
      const toRemove = currentIds.filter(id => !selectedSkillIds.includes(id));
      const toAdd = selectedSkillIds.filter(id => !currentIds.includes(id));

      if (toRemove.length > 0) {
        await supabase
          .from('profile_skills')
          .delete()
          .eq('user_id', user.id)
          .in('skill_id', toRemove);
      }

      if (toAdd.length > 0) {
        const rowsToInsert = toAdd.map(skillId => ({
          user_id: user.id,
          skill_id: skillId,
        }));
        await supabase.from('profile_skills').insert(rowsToInsert);
      }

      await refreshProfile();
      toast.success('Profile updated successfully!');
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save profile changes.');
      toast.error('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loadingInitial) {
    return (
      <div className="p-12 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#994073]" />
        Loading your profile...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 font-sans text-xs">
      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" strokeWidth={1.75} />
          <span>{error}</span>
        </div>
      )}

      {/* Avatar Section */}
      <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl bg-zinc-50 border border-zinc-200/80">
        <div className="relative group">
          <div className="w-20 h-20 rounded-full bg-zinc-200 overflow-hidden flex items-center justify-center border-2 border-zinc-300">
            {avatarPreview ? (
              <img src={avatarPreview} alt="Avatar preview" className="w-full h-full object-cover" />
            ) : profile?.avatar_storage_path ? (
              <div className="w-full h-full bg-[#D94E28]/10 text-[#D94E28] font-heading font-bold text-2xl flex items-center justify-center">
                {profile.full_name?.charAt(0) || 'U'}
              </div>
            ) : (
              <User className="w-10 h-10 text-zinc-400" strokeWidth={1.75} />
            )}
          </div>
          <label
            htmlFor="avatar-upload"
            className="absolute bottom-0 right-0 p-1.5 rounded-full bg-zinc-800 text-white cursor-pointer hover:bg-zinc-900 transition-colors shadow-md"
            title="Upload photo (max 500 KB)"
          >
            <Camera className="w-3.5 h-3.5" strokeWidth={1.75} />
            <input
              id="avatar-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarSelect}
              className="sr-only"
            />
          </label>
        </div>

        <div className="text-center sm:text-left text-xs space-y-1">
          <div className="font-semibold text-zinc-800">Profile Photo</div>
          <p className="text-zinc-500">
            JPEG, PNG, or WebP. Capped strictly at 500 KB.
          </p>
          {avatarFile && (
            <p className="text-emerald-700 font-medium">
              Ready to upload: {avatarFile.name} ({(avatarFile.size / 1024).toFixed(0)} KB)
            </p>
          )}
        </div>
      </div>

      {/* Role-Specific Non-Editable Institutional Verification Information */}
      {role === 'STUDENT' && studentEnrolment && (
        <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2">
          <div className="flex items-center gap-2 text-sky-900 font-semibold">
            <Lock className="w-4 h-4 text-sky-600" />
            <span>Verified Institutional Academic Details (Official Registrar Record)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
            <div className="bg-white p-2.5 rounded-lg border border-sky-100">
              <span className="text-[10px] text-zinc-500 uppercase block font-mono">Academic Institute / Programme</span>
              <strong className="text-zinc-900">{studentEnrolment.academic_programmes?.name || 'IET'}</strong>
            </div>
            <div className="bg-white p-2.5 rounded-lg border border-sky-100">
              <span className="text-[10px] text-zinc-500 uppercase block font-mono">Roll Number</span>
              <strong className="text-zinc-900 font-mono">{studentEnrolment.roll_number}</strong>
            </div>
            <div className="bg-white p-2.5 rounded-lg border border-sky-100">
              <span className="text-[10px] text-zinc-500 uppercase block font-mono">Current Semester</span>
              <strong className="text-zinc-900">Semester {studentEnrolment.current_semester}</strong>
            </div>
          </div>
          <p className="text-[11px] text-sky-800">
            Official academic enrollments and roll numbers are governed by university administration and cannot be modified directly.
          </p>
        </div>
      )}

      {role === 'ALUMNI' && alumniVerification && (
        <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200 space-y-2">
          <div className="flex items-center gap-2 text-purple-900 font-semibold">
            <Lock className="w-4 h-4 text-purple-600" />
            <span>Verified Graduation Credential (Official Alumni Office Record)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
            <div className="bg-white p-2.5 rounded-lg border border-purple-100">
              <span className="text-[10px] text-zinc-500 uppercase block font-mono">Degree Programme</span>
              <strong className="text-zinc-900">{alumniVerification.academic_programmes?.name || 'IET'}</strong>
            </div>
            <div className="bg-white p-2.5 rounded-lg border border-purple-100">
              <span className="text-[10px] text-zinc-500 uppercase block font-mono">Graduation Year</span>
              <strong className="text-zinc-900 font-mono">Class of {alumniVerification.claimed_graduation_year}</strong>
            </div>
            <div className="bg-white p-2.5 rounded-lg border border-purple-100">
              <span className="text-[10px] text-zinc-500 uppercase block font-mono">Alumni Roll Number</span>
              <strong className="text-zinc-900 font-mono">{alumniVerification.claimed_roll_number}</strong>
            </div>
          </div>
          <p className="text-[11px] text-purple-800">
            Verified graduation status is preserved in university archives and protected against profile overwriting.
          </p>
        </div>
      )}

      {/* Basic Profile Identity Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1 font-mono">
            Full Name
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
            <input
              type="text"
              required
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] text-zinc-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1 font-mono">
            {role === 'ALUMNI' ? 'Current Designation' : role === 'STUDENT' ? 'Academic Headline' : 'Administrative Title'}
          </label>
          <div className="relative">
            <Briefcase className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
            <input
              type="text"
              value={headline}
              onChange={e => setHeadline(e.target.value)}
              placeholder={role === 'ALUMNI' ? 'e.g. Senior Software Engineer' : 'e.g. B.Tech CSE Student | AI Enthusiast'}
              className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] text-zinc-900"
            />
          </div>
        </div>
      </div>

      {/* Alumni-Specific Professional Fields */}
      {role === 'ALUMNI' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-zinc-50 border border-zinc-200">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1 font-mono flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-[#D94E28]" />
              Current Company / Organization
            </label>
            <input
              type="text"
              value={company}
              onChange={e => setCompany(e.target.value)}
              placeholder="e.g. Google, Microsoft, Startup, etc."
              className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] bg-white text-zinc-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1 font-mono flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-[#0036A1]" />
              Additional Degree / Specialization
            </label>
            <input
              type="text"
              value={degree}
              onChange={e => setDegree(e.target.value)}
              placeholder="e.g. M.S. Computer Science, MBA"
              className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] bg-white text-zinc-900"
            />
          </div>
        </div>
      )}

      {/* About Section */}
      <div>
        <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1 font-mono">
          About & Biography
        </label>
        <Textarea
          value={bio}
          onChange={e => setBio(e.target.value)}
          placeholder="Brief overview of your background, interests, and aspirations..."
          minHeight={84}
          maxHeight={180}
        />
      </div>

      {/* Student-Specific Role Form Sections */}
      {role === 'STUDENT' && (
        <div className="space-y-4 border-t border-zinc-100 pt-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1 font-mono flex items-center gap-1.5">
              <FolderGit2 className="w-3.5 h-3.5 text-[#D94E28]" />
              Projects & Portfolios
            </label>
            <Textarea
              value={projects}
              onChange={e => setProjects(e.target.value)}
              placeholder="Highlight key academic or personal software, design, or business projects..."
              minHeight={70}
              maxHeight={160}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1 font-mono flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-zinc-500" />
              Internship & Hands-on Experience
            </label>
            <Textarea
              value={experience}
              onChange={e => setExperience(e.target.value)}
              placeholder="Summer internships, hackathon participation, research assistantships..."
              minHeight={70}
              maxHeight={160}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1 font-mono flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-600" />
              Achievements & Extracurriculars
            </label>
            <Textarea
              value={achievements}
              onChange={e => setAchievements(e.target.value)}
              placeholder="Scholarships, club leadership, competition awards, academic milestones..."
              minHeight={70}
              maxHeight={160}
            />
          </div>
        </div>
      )}

      {/* Alumni-Specific Role Form Sections */}
      {role === 'ALUMNI' && (
        <div className="space-y-4 border-t border-zinc-100 pt-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1 font-mono flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-[#D94E28]" />
              Professional Work Experience
            </label>
            <Textarea
              value={experience}
              onChange={e => setExperience(e.target.value)}
              placeholder="Career history, key responsibilities, leadership roles, and technical domains..."
              minHeight={70}
              maxHeight={160}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1 font-mono flex items-center gap-1.5">
              <HeartHandshake className="w-3.5 h-3.5 text-emerald-600" />
              Mentorship Interests & Areas of Guidance
            </label>
            <Textarea
              value={mentorshipInterests}
              onChange={e => setMentorshipInterests(e.target.value)}
              placeholder="Topics you are eager to mentor students on: Career navigation, resume reviews, interview prep, system architecture..."
              minHeight={70}
              maxHeight={160}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1 font-mono flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-600" />
              Key Achievements & Industry Recognition
            </label>
            <Textarea
              value={achievements}
              onChange={e => setAchievements(e.target.value)}
              placeholder="Publications, patents, corporate awards, keynote speaking, notable contributions..."
              minHeight={70}
              maxHeight={160}
            />
          </div>
        </div>
      )}

      {/* Contact & Social Links */}
      <div className="border-t border-zinc-100 pt-4 space-y-3">
        <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider font-mono">
          Contact & Location Details
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase mb-1 font-mono">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
              <input
                type="tel"
                value={phoneNumber}
                onChange={e => setPhoneNumber(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] text-zinc-900 font-mono"
              />
            </div>
            <p className="text-[10px] text-zinc-500 mt-0.5">
              Protected by bilateral connection consent.
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase mb-1 font-mono">
              Current City / Location
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
              <input
                type="text"
                value={currentCity}
                onChange={e => setCurrentCity(e.target.value)}
                placeholder="e.g. Jaipur, Bengaluru, San Francisco"
                className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] text-zinc-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase mb-1 font-mono">
              Timezone
            </label>
            <div className="relative">
              <Clock className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
              <select
                value={timezone}
                onChange={e => setTimezone(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] bg-white text-zinc-900 font-mono"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Social Links Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase mb-1 font-mono">
              LinkedIn Profile
            </label>
            <div className="relative">
              <Linkedin className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
              <input
                type="url"
                value={linkedinUrl}
                onChange={e => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] text-zinc-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase mb-1 font-mono">
              GitHub Profile
            </label>
            <div className="relative">
              <Github className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
              <input
                type="url"
                value={githubUrl}
                onChange={e => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] text-zinc-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase mb-1 font-mono">
              Portfolio / Website
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
              <input
                type="url"
                value={portfolioUrl}
                onChange={e => setPortfolioUrl(e.target.value)}
                placeholder="https://mywebsite.com"
                className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] text-zinc-900"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Skills Selection (for Students & Alumni) */}
      {role !== 'ADMIN' && (
        <div className="border-t border-zinc-100 pt-4">
          <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-2 flex items-center gap-1.5 font-mono">
            <Sparkles className="w-4 h-4 text-[#D94E28]" strokeWidth={1.75} />
            Skills & Technical Domains
          </label>
          <div className="flex flex-wrap gap-2">
            {availableSkills.map(skill => {
              const isSelected = selectedSkillIds.includes(skill.id);
              return (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => handleToggleSkill(skill.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                    isSelected
                      ? 'bg-[#D94E28] text-white shadow-xs'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  {skill.name} {isSelected ? '✓' : '+'}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Privacy & Consent Controls */}
      <div className="border-t border-zinc-100 pt-4 space-y-3">
        <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider font-mono">
          Privacy & Visibility Preferences
        </h4>

        {/* Directory Visibility Consent */}
        <div className="p-3.5 rounded-xl border border-zinc-200 bg-zinc-50/70 space-y-2">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={directoryConsent}
              onChange={e => setDirectoryConsent(e.target.checked)}
              className="mt-1 w-4 h-4 text-[#D94E28] border-zinc-300 rounded focus:ring-[#D94E28]"
            />
            <div className="text-xs text-zinc-800 space-y-0.5">
              <span className="font-semibold block flex items-center gap-1.5">
                {directoryConsent ? (
                  <>
                    <Eye className="w-3.5 h-3.5 text-emerald-600" />
                    Opted In to Directory Discovery
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5 text-zinc-500" />
                    Profile Hidden from Public Directory
                  </>
                )}
              </span>
              <p className="text-zinc-600">
                Grant consent to appear in searches. Your private email and phone number are never exposed in public searches.
              </p>
            </div>
          </label>
        </div>

        {/* Contact Sharing Default */}
        <div className="p-3.5 rounded-xl border border-zinc-200 bg-zinc-50/70 space-y-2">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={contactSharingDefault}
              onChange={e => setContactSharingDefault(e.target.checked)}
              className="mt-1 w-4 h-4 text-[#D94E28] border-zinc-300 rounded focus:ring-[#D94E28]"
            />
            <div className="text-xs text-zinc-800 space-y-0.5">
              <span className="font-semibold block flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-[#0036A1]" />
                Automatic Contact Sharing with Accepted Connections
              </span>
              <p className="text-zinc-600">
                Automatically share your verified email address with peers once a mutual connection request is accepted.
              </p>
            </div>
          </label>
        </div>
      </div>

      {/* Footer Buttons */}
      <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-200">
        {onCancel && (
          <Button type="button" variant="outline" size="sm" disabled={saving} onClick={onCancel} className="text-xs">
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" size="sm" isLoading={saving} className="text-xs bg-[#D94E28] hover:bg-[#b83e1e] text-white">
          Save Profile Changes
        </Button>
      </div>
    </form>
  );
};
