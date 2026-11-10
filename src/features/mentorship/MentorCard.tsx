import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Clock, Users, ArrowRight, ShieldCheck } from 'lucide-react';
import { StarRating } from './StarRating';
import { supabase } from '../../lib/supabase';
import type { MentorProfile } from '../../types/mentorship';

interface MentorCardProps {
  mentor: MentorProfile;
  onViewDetails: (mentor: MentorProfile) => void;
  onRequestMentorship: (mentor: MentorProfile) => void;
}

export const MentorCard: React.FC<MentorCardProps> = ({
  mentor,
  onViewDetails,
  onRequestMentorship,
}) => {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (mentor.user?.avatar_storage_path) {
      supabase.storage
        .from('profile-avatars')
        .createSignedUrl(mentor.user.avatar_storage_path, 900)
        .then(({ data }) => {
          if (active && data?.signedUrl) setAvatarUrl(data.signedUrl);
        });
    }
    return () => {
      active = false;
    };
  }, [mentor.user?.avatar_storage_path]);

  const hasReviews = mentor.total_reviews > 0;
  const isAvailable = mentor.is_accepting_mentees;

  return (
    <Card hover variant="default" className="flex flex-col h-full border border-slate-200 shadow-xs hover:shadow-md transition-all">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="w-12 h-12 rounded-full border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center flex-shrink-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={mentor.user?.full_name || 'Alumni Mentor'}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-[#FF6600]/10 text-[#FF6600] font-heading font-bold text-sm flex items-center justify-center">
                {(mentor.user?.full_name || 'M').charAt(0)}
              </div>
            )}
          </div>

          <div className="flex flex-col items-end gap-1">
            <Badge
              variant={isAvailable ? 'success' : 'neutral'}
              size="sm"
            >
              {isAvailable ? 'Accepting Mentees' : 'Not Accepting'}
            </Badge>

            <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium">
              <Users className="w-3 h-3 text-slate-400" />
              <span>Cap: {mentor.max_active_mentees}</span>
            </div>
          </div>
        </div>

        <CardTitle className="mt-2 text-base font-heading text-slate-900 truncate">
          {mentor.user?.full_name || 'Alumni Mentor'}
        </CardTitle>

        <CardDescription className="text-xs text-slate-600 line-clamp-2 min-h-[32px]">
          {mentor.user?.headline || 'JKLU Alumni Mentor & Industry Practitioner'}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 mt-auto pt-0 text-xs">
        {/* Rating Section: "New Mentor - No Reviews Yet" or star rating */}
        <div className="flex items-center gap-2 pt-1">
          {hasReviews ? (
            <div className="flex items-center gap-1.5">
              <StarRating rating={mentor.average_rating} size="sm" />
              <span className="font-semibold text-slate-900 text-xs">
                {mentor.average_rating.toFixed(1)}
              </span>
              <span className="text-slate-400 text-[11px]">
                ({mentor.total_reviews} review{mentor.total_reviews === 1 ? '' : 's'})
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span className="italic">New Mentor &bull; No Reviews Yet</span>
            </div>
          )}
        </div>

        {/* Timezone */}
        <div className="flex items-center gap-1.5 text-slate-400 font-mono text-[11px]">
          <Clock className="w-3 h-3" />
          <span>{mentor.user?.timezone || 'Asia/Kolkata'}</span>
        </div>

        {/* Mentorship Topics */}
        <div className="flex flex-wrap gap-1 min-h-[26px]">
          {mentor.mentorship_topics.slice(0, 3).map((topic, idx) => (
            <span
              key={idx}
              className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#0099FF]/10 text-[#0099FF] border border-[#0099FF]/20 truncate max-w-[140px]"
            >
              {topic}
            </span>
          ))}
          {mentor.mentorship_topics.length > 3 && (
            <span className="px-1.5 py-0.5 rounded text-[10px] text-slate-400 bg-slate-50">
              +{mentor.mentorship_topics.length - 3} more
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onViewDetails(mentor)}
            className="text-xs"
          >
            Profile
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!isAvailable}
            onClick={() => onRequestMentorship(mentor)}
            className="text-xs bg-[#FF6600] hover:bg-[#e65c00] text-white"
          >
            <span>Request</span>
            <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
