import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AppNotification, NotificationCategory } from '@/types/notifications';
import { 
  UserPlus, 
  Calendar, 
  Briefcase, 
  Award, 
  Bell, 
  Check, 
  Trash2, 
  ExternalLink 
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NotificationItemProps {
  notification: AppNotification;
  onMarkAsRead?: (id: string) => void;
  onDelete?: (id: string) => void;
  onNavigate?: () => void;
}

function getCategoryIcon(category: NotificationCategory) {
  switch (category) {
    case 'NETWORKING':
      return <UserPlus className="w-4 h-4 text-sky-600" />;
    case 'MENTORSHIP':
      return <Calendar className="w-4 h-4 text-purple-600" />;
    case 'CAREERS':
      return <Briefcase className="w-4 h-4 text-emerald-600" />;
    case 'VERIFICATION':
      return <Award className="w-4 h-4 text-amber-600" />;
    case 'SYSTEM':
    default:
      return <Bell className="w-4 h-4 text-slate-600" />;
  }
}

function getCategoryBg(category: NotificationCategory) {
  switch (category) {
    case 'NETWORKING':
      return 'bg-sky-50 border-sky-200';
    case 'MENTORSHIP':
      return 'bg-purple-50 border-purple-200';
    case 'CAREERS':
      return 'bg-emerald-50 border-emerald-200';
    case 'VERIFICATION':
      return 'bg-amber-50 border-amber-200';
    case 'SYSTEM':
    default:
      return 'bg-slate-100 border-slate-200';
  }
}

function formatRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;

    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return dateString;
  }
}

function resolveNotificationUrl(url?: string | null, title?: string): string {
  if (!url && !title) return '/dashboard';
  const trimmed = (url || '').trim();
  const lowerTitle = (title || '').toLowerCase();

  // If url already specifies an explicit ?tab= query param, honor it directly
  if (trimmed.includes('?tab=')) {
    if (trimmed.startsWith('/mentorship/sessions')) return trimmed.replace('/mentorship/sessions', '/sessions');
    if (trimmed.startsWith('/mentorship')) return trimmed.replace('/mentorship', '/sessions');
    if (trimmed.startsWith('/network')) return trimmed.replace('/network', '/requests');
    if (trimmed.startsWith('/careers/referrals')) return '/careers?tab=referrals';
    return trimmed;
  }

  // Deep link resolution based on path & title context (covers legacy notifications too)
  if (trimmed.startsWith('/network') || lowerTitle.includes('connection')) {
    return lowerTitle.includes('accepted') ? '/requests?tab=connections' : '/requests?tab=received';
  }
  if (trimmed.startsWith('/mentorship/sessions') || lowerTitle.includes('session')) {
    return '/sessions?tab=sessions';
  }
  if (trimmed.startsWith('/mentorship') || lowerTitle.includes('mentorship')) {
    return '/sessions?tab=requests';
  }
  if (trimmed.startsWith('/careers/referrals') || lowerTitle.includes('referral')) {
    return '/careers?tab=referrals';
  }
  if (trimmed === '/careers' && lowerTitle.includes('application')) {
    return '/careers?tab=applications';
  }
  if (lowerTitle.includes('enrollment') || lowerTitle.includes('enrolment') || lowerTitle.includes('verification')) {
    return trimmed || '/profile';
  }
  return trimmed || '/dashboard';
}

export const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  onMarkAsRead,
  onDelete,
  onNavigate,
}) => {
  const navigate = useNavigate();

  const handleClick = () => {
    if (!notification.is_read && onMarkAsRead) {
      onMarkAsRead(notification.id);
    }
    if (notification.action_url) {
      if (onNavigate) onNavigate();
      navigate(resolveNotificationUrl(notification.action_url, notification.title));
    }
  };

  return (
    <div
      onClick={handleClick}
      className={cn(
        'group relative flex items-start gap-3 p-3.5 transition-colors cursor-pointer border-b border-slate-100 last:border-b-0 hover:bg-slate-50',
        !notification.is_read ? 'bg-orange-50/40' : 'bg-white'
      )}
    >
      {/* Category Icon Badge */}
      <div
        className={cn(
          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
          getCategoryBg(notification.category)
        )}
      >
        {getCategoryIcon(notification.category)}
      </div>

      {/* Notification Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h4
            className={cn(
              'text-xs font-semibold leading-snug break-words',
              !notification.is_read ? 'text-slate-900 font-bold' : 'text-slate-700'
            )}
          >
            {notification.title}
          </h4>
          <span className="shrink-0 text-[10px] text-slate-400 whitespace-nowrap pt-0.5">
            {formatRelativeTime(notification.created_at)}
          </span>
        </div>

        <p className="mt-1 text-xs text-slate-600 break-words line-clamp-2 leading-relaxed">
          {notification.body}
        </p>

        {notification.action_url && (
          <div className="mt-2 flex items-center gap-1 text-[11px] font-medium text-[#0099FF] hover:underline">
            <span>View details</span>
            <ExternalLink className="w-3 h-3 shrink-0" />
          </div>
        )}
      </div>

      {/* Action Buttons & Read Indicator */}
      <div className="flex shrink-0 items-center gap-1 self-start pt-1 pl-1">
        {!notification.is_read ? (
          <>
            <span
              className="h-2 w-2 rounded-full bg-[#FF6600] shrink-0"
              title="Unread"
            />
            {onMarkAsRead && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onMarkAsRead(notification.id);
                }}
                className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                title="Mark as read"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
            )}
          </>
        ) : null}

        {onDelete && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(notification.id);
            }}
            className="rounded p-1 text-slate-400 opacity-0 group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-600 transition-opacity"
            title="Delete notification"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
