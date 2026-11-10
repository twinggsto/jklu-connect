import React, { useState, useMemo } from 'react';
import { useNotifications } from '@/hooks/useNotifications';
import { NotificationItem } from './NotificationItem';
import { NotificationCategory } from '@/types/notifications';
import { 
  Bell, 
  CheckCheck, 
  Filter, 
  Search, 
  BellOff, 
  Loader2, 
  RefreshCw 
} from 'lucide-react';
import { cn } from '@/lib/utils';

export const NotificationsPage: React.FC = () => {
  const {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refresh,
  } = useNotifications();

  const [selectedCategory, setSelectedCategory] = useState<NotificationCategory | 'ALL'>('ALL');
  const [unreadOnly, setUnreadOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      // Category filter
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) {
        return false;
      }
      // Unread filter
      if (unreadOnly && item.is_read) {
        return false;
      }
      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesBody = item.body.toLowerCase().includes(q);
        if (!matchesTitle && !matchesBody) return false;
      }
      return true;
    });
  }, [notifications, selectedCategory, unreadOnly, searchQuery]);

  const categories: Array<{ id: NotificationCategory | 'ALL'; label: string }> = [
    { id: 'ALL', label: 'All Categories' },
    { id: 'NETWORKING', label: 'Networking' },
    { id: 'MENTORSHIP', label: 'Mentorship' },
    { id: 'CAREERS', label: 'Careers & Referrals' },
    { id: 'VERIFICATION', label: 'Verification' },
    { id: 'SYSTEM', label: 'System' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF6600] to-[#FF8533] text-white shadow-md">
              <Bell className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-heading text-xl font-bold text-slate-900">
                Notification Center
              </h1>
              <p className="text-xs text-slate-500">
                Manage your real-time alerts, invitations, and system updates
              </p>
            </div>
          </div>

          {/* Action Header Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors shadow-xs"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', refreshing && 'animate-spin')} />
              <span>Refresh</span>
            </button>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllAsRead()}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 transition-colors shadow-xs"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark All Read</span>
              </button>
            )}
          </div>
        </div>

        {/* Metrics Overview Ribbon */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              Total Notifications
            </p>
            <p className="mt-1 font-heading text-xl font-bold text-slate-900">
              {notifications.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <p className="text-[11px] font-medium text-[#FF6600] uppercase tracking-wider">
              Unread
            </p>
            <p className="mt-1 font-heading text-xl font-bold text-[#FF6600]">
              {unreadCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <p className="text-[11px] font-medium text-emerald-600 uppercase tracking-wider">
              Read
            </p>
            <p className="mt-1 font-heading text-xl font-bold text-emerald-700">
              {Math.max(0, notifications.length - unreadCount)}
            </p>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notification contents..."
                className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-[#FF6600] focus:outline-hidden"
              />
            </div>

            {/* Unread Toggle */}
            <button
              type="button"
              onClick={() => setUnreadOnly((prev) => !prev)}
              className={cn(
                'flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors shrink-0',
                unreadOnly
                  ? 'border-[#FF6600] bg-orange-50 text-[#FF6600]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              )}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Unread Only</span>
              {unreadCount > 0 && (
                <span className="ml-1 rounded-full bg-[#FF6600] px-1.5 py-0.2 text-[10px] text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                  selectedCategory === cat.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Notifications Card List */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {loading && notifications.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center gap-2 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-[#FF6600]" />
              <p className="text-xs">Loading notifications...</p>
            </div>
          ) : error ? (
            <div className="p-6 text-center">
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-md p-3 max-w-md mx-auto">
                {error}
              </p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center p-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <BellOff className="w-7 h-7" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-800">
                {unreadOnly
                  ? 'No unread notifications'
                  : searchQuery || selectedCategory !== 'ALL'
                  ? 'No matching notifications found'
                  : 'Your notification center is empty'}
              </h3>
              <p className="mt-1 text-xs text-slate-400 max-w-xs">
                {unreadOnly
                  ? "You have addressed all pending alerts. Great job staying up to date!"
                  : searchQuery || selectedCategory !== 'ALL'
                  ? 'Try adjusting your search query or filter category.'
                  : 'New networking requests, mentorship bookings, and opportunity updates will be delivered here.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredNotifications.map((item) => (
                <NotificationItem
                  key={item.id}
                  notification={item}
                  onMarkAsRead={markAsRead}
                  onDelete={deleteNotification}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
