import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import {
  Clock,
  UserPlus,
  CheckCircle2,
  Hourglass,
  Lock,
  Mail,
  ArrowRight,
} from 'lucide-react';
import type { DirectoryProfile } from '../../types/networking';
import { useAuth } from '../../hooks/useAuth';

interface MentorCardProps {
  profile: DirectoryProfile;
  onViewProfile: (profile: DirectoryProfile) => void;
  onConnectClick: (profile: DirectoryProfile) => void;
  resolveAvatarUrl: (path: string | null) => Promise<string | null>;
}

export const MentorCard: React.FC<MentorCardProps> = ({
  profile,
  onViewProfile,
  onConnectClick,
  resolveAvatarUrl,
}) => {
  const { profile: currentProfile } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const isStudentViewingAdmin = currentProfile?.role === 'STUDENT' && profile.role === 'ADMIN';

  useEffect(() => {
    let active = true;
    if (profile.avatar_storage_path) {
      resolveAvatarUrl(profile.avatar_storage_path).then(url => {
        if (active && url) setAvatarUrl(url);
      });
    }
    return () => {
      active = false;
    };
  }, [profile.avatar_storage_path, resolveAvatarUrl]);

  const displayedSkills = profile.skills.slice(0, 3);
  const remainingCount = profile.skills.length - displayedSkills.length;

  return (
    <Card hover variant="default" className="flex flex-col h-full bg-white border border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="w-12 h-12 rounded-full border border-zinc-200 bg-zinc-100 overflow-hidden flex items-center justify-center flex-shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt={profile.full_name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-orange-50 text-[#D94E28] font-heading font-bold text-sm flex items-center justify-center">
                {profile.full_name.charAt(0)}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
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
          </div>
        </div>

        <CardTitle className="mt-2 text-base font-heading font-semibold text-zinc-900 truncate">
          {profile.full_name}
        </CardTitle>

        <CardDescription className="text-xs text-zinc-600 line-clamp-2 min-h-[32px] font-sans">
          {profile.headline || 'JKLU CONNECT Platform Member'}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 mt-auto pt-0 text-xs">
        {/* Contact Privacy Vault Preview */}
        <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-100 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-zinc-500">
            <span className="flex items-center gap-1 font-medium">
              <Mail className="w-3 h-3 text-zinc-400" strokeWidth={1.75} />
              <span className="font-mono text-zinc-600">••••••@jklu.edu.in</span>
            </span>
            <span className="inline-flex items-center gap-0.5 text-[10px] text-zinc-400 font-mono">
              <Lock className="w-2.5 h-2.5" strokeWidth={1.75} />
              Vault
            </span>
          </div>
        </div>

        {/* Timezone & Technical Metadata */}
        <div className="flex items-center justify-between text-zinc-500 font-mono text-[11px]">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-zinc-400" strokeWidth={1.75} />
            <span>{profile.timezone}</span>
          </span>
          <span className="text-[10px] text-zinc-400 uppercase tracking-wider">
            Verified
          </span>
        </div>

        {/* Skills Tags */}
        <div className="flex flex-wrap gap-1 min-h-[26px]">
          {displayedSkills.map(s => (
            <span
              key={s.id}
              className="px-2 py-0.5 rounded text-[10px] font-medium bg-zinc-100 text-zinc-700 border border-zinc-200/80 truncate max-w-[120px]"
            >
              {s.name}
            </span>
          ))}
          {remainingCount > 0 && (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-zinc-50 text-zinc-400 border border-zinc-200/50">
              +{remainingCount}
            </span>
          )}
        </div>

        {/* Card Footer Actions */}
        <div className="pt-3 border-t border-zinc-100 flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onViewProfile(profile)}
            className="flex-1 text-xs border-zinc-200 text-zinc-700 hover:bg-zinc-50"
          >
            Profile
            <ArrowRight className="w-3 h-3 ml-1 text-zinc-400" strokeWidth={1.75} />
          </Button>

          {profile.connectionStatus === 'SELF' ? (
            <span className="text-[11px] font-medium text-zinc-400 px-3 py-1">You</span>
          ) : profile.connectionStatus === 'ACCEPTED' ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled
              className="text-xs text-emerald-700 border-emerald-300 bg-emerald-50/50"
            >
              <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" strokeWidth={1.75} />
              Connected
            </Button>
          ) : profile.connectionStatus === 'PENDING_SENT' ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled
              className="text-xs text-amber-700 border-amber-300 bg-amber-50/50"
            >
              <Hourglass className="w-3.5 h-3.5 mr-1 text-amber-600" strokeWidth={1.75} />
              Pending
            </Button>
          ) : isStudentViewingAdmin ? (
            <span
              className="text-[11px] font-sans font-medium text-zinc-400 italic px-2 py-1 text-center"
              title="Students cannot initiate connection requests with Administrators"
            >
              Admin (Restricted)
            </span>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => onConnectClick(profile)}
              className="text-xs"
            >
              <UserPlus className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
              Connect
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default MentorCard;
