export type NotificationCategory = 'NETWORKING' | 'MENTORSHIP' | 'CAREERS' | 'VERIFICATION' | 'SYSTEM';

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  action_url: string | null;
  is_read: boolean;
  created_at: string;
  category: NotificationCategory;
}

export function deriveNotificationCategory(title: string, action_url: string | null): NotificationCategory {
  const lowerTitle = (title || '').toLowerCase();
  const url = (action_url || '').toLowerCase();

  if (url.startsWith('/network') || lowerTitle.includes('connection')) {
    return 'NETWORKING';
  }
  if (
    url.startsWith('/mentorship') ||
    url.startsWith('/sessions') ||
    lowerTitle.includes('mentorship') ||
    lowerTitle.includes('session')
  ) {
    return 'MENTORSHIP';
  }
  if (
    url.startsWith('/careers') ||
    lowerTitle.includes('opportunity') ||
    lowerTitle.includes('application') ||
    lowerTitle.includes('referral') ||
    lowerTitle.includes('hired') ||
    lowerTitle.includes('offer')
  ) {
    return 'CAREERS';
  }
  if (
    lowerTitle.includes('alumni verification') ||
    lowerTitle.includes('verification')
  ) {
    return 'VERIFICATION';
  }
  return 'SYSTEM';
}
