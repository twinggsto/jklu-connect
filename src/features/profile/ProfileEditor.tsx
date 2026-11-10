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
  const { user, profile, updateProfile, refreshProfile } = useAuth();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [phoneNumber, setPhoneNumber] = useState(profile?.phone_number || '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile?.linkedin_url || '');
  const [githubUrl, setGithubUrl] = useState(profile?.github_url || '');
  const [portfolioUrl, setPortfolioUrl] = useState(profile?.portfolio_url || '');
  const [timezone, setTimezone] = useState(profile?.timezone || 'Asia/Kolkata');
  const [directoryConsent, setDirectoryConsent] = useState(profile?.directory_visibility_consent || false);

  // Avatar state
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  // Skills state
  const [availableSkills, setAvailableSkills] = useState<SkillOption[]>([]);
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadSkillsAndCurrent() {
      if (!user) return;

      // 1. Load all available skills
      const { data: allSkills } = await supabase
        .from('skills')
        .select('id, name')
        .order('name');

      if (allSkills) {
        setAvailableSkills(allSkills);
      }

      // 2. Load current user's skills
      const { data: userSkills } = await supabase
        .from('profile_skills')
        .select('skill_id')
        .eq('user_id', user.id);

      if (userSkills) {
        setSelectedSkillIds(userSkills.map(s => s.skill_id));
      }
    }

    loadSkillsAndCurrent();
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
        linkedin_url: linkedinUrl.trim() || null,
        github_url: githubUrl.trim() || null,
        portfolio_url: portfolioUrl.trim() || null,
        timezone,
        directory_visibility_consent: directoryConsent,
        avatar_storage_path: avatarStoragePath,
      });

      // 3. Update skills in profile_skills
      // Delete removed skills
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
          <div className="font-semibold text-zinc-800">Profile Avatar</div>
          <p className="text-zinc-500">
            JPEG, PNG, or WebP. Capped strictly at 500 KB per Free Quota Storage Architecture (ADR-005).
          </p>
          {avatarFile && (
            <p className="text-emerald-700 font-medium">
              Ready to upload: {avatarFile.name} ({(avatarFile.size / 1024).toFixed(0)} KB)
            </p>
          )}
        </div>
      </div>

      {/* Basic Profile Fields */}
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
            Headline / Designation
          </label>
          <div className="relative">
            <Briefcase className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
            <input
              type="text"
              value={headline}
              onChange={e => setHeadline(e.target.value)}
              placeholder="e.g. Software Engineer @ CloudTech | IET '20"
              className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] text-zinc-900"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1 font-mono">
          Biography & Background
        </label>
        <div className="relative">
          <Textarea
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="Brief bio, research interests, career milestones, or mentorship focus..."
            minHeight={84}
            maxHeight={220}
          />
        </div>
      </div>

      {/* Contact & Social Links */}
      <div className="border-t border-zinc-100 pt-4 space-y-3">
        <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider font-mono">
          Contact & Professional Profiles
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase mb-1 font-mono">
              Phone Number (Private by default)
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
              <input
                type="tel"
                value={phoneNumber}
                onChange={e => setPhoneNumber(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] text-zinc-900 font-mono"
              />
            </div>
            <p className="text-[10px] text-zinc-500 mt-0.5 font-sans">
              Only shared upon bilateral connection consent (ADR-003).
            </p>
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
                className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] bg-white text-zinc-900 font-mono"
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase mb-1 font-mono">
              LinkedIn URL
            </label>
            <div className="relative">
              <Linkedin className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
              <input
                type="url"
                value={linkedinUrl}
                onChange={e => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] text-zinc-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase mb-1 font-mono">
              GitHub URL
            </label>
            <div className="relative">
              <Github className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
              <input
                type="url"
                value={githubUrl}
                onChange={e => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] text-zinc-900"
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
                className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] text-zinc-900"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Skills Selection */}
      <div className="border-t border-zinc-100 pt-4">
        <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-2 flex items-center gap-1.5 font-mono">
          <Sparkles className="w-4 h-4 text-[#D94E28]" strokeWidth={1.75} />
          Technical & Industry Skills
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

      {/* Directory Visibility Consent (Privacy Architecture ADR-003) */}
      <div className="border-t border-zinc-100 pt-4">
        <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/70 space-y-2">
          <div className="flex items-start gap-3">
            <input
              id="directory-consent"
              type="checkbox"
              checked={directoryConsent}
              onChange={e => setDirectoryConsent(e.target.checked)}
              className="mt-1 w-4 h-4 text-[#D94E28] border-zinc-300 rounded focus:ring-[#D94E28]"
            />
            <label htmlFor="directory-consent" className="text-xs text-zinc-800">
              <span className="font-semibold block mb-0.5 flex items-center gap-1.5">
                {directoryConsent ? (
                  <>
                    <Eye className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.75} />
                    Opt In to Alumni Directory Discovery
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5 text-zinc-500" strokeWidth={1.75} />
                    Keep Profile Private (Hidden from Directory)
                  </>
                )}
              </span>
              <span className="text-zinc-600">
                By checking this box, you grant affirmative consent to publish your headline, bio, skills, and avatar in the searchable <code className="font-mono bg-white px-1 py-0.5 rounded border border-zinc-200">profile_directory_view</code>. Your email address and phone number remain completely private and hidden from the directory.
              </span>
            </label>
          </div>
          <p className="text-[10px] text-zinc-500 ml-7 font-sans">
            Per PRD Section 4.3 & ADR-003, directory visibility defaults strictly to <code className="font-mono font-bold">FALSE</code> until affirmative consent is explicitly granted.
          </p>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex items-center justify-end gap-3 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" size="sm" disabled={saving} onClick={onCancel} className="text-xs">
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" size="sm" isLoading={saving} className="text-xs">
          Save Changes
        </Button>
      </div>
    </form>
  );
};
