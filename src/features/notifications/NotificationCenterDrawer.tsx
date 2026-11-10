import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useNotifications } from '@/hooks/useNotifications';
import { NotificationItem } from './NotificationItem';
import { CheckCheck, X, Bell, BellOff, ArrowRight, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

interface NotificationCenterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationCenterDrawer: React.FC<NotificationCenterDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredNotifications = notifications.filter((item) => {
    if (activeTab === 'unread') return !item.is_read;
    return true;
  });

  const content = (
    <div className="relative z-[100]">
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[99] bg-zinc-950/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-out Drawer Panel */}
      <div
        role="dialog"
        aria-label="Notification center"
        aria-modal="true"
        className="fixed inset-y-0 right-0 z-[100] flex w-full max-w-full sm:w-[420px] flex-col bg-white shadow-2xl border-l border-zinc-200 animate-in slide-in-from-right duration-200 ease-out"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-zinc-200/90 px-4 py-3.5 bg-zinc-50/70 gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Bell className="w-4 h-4 text-zinc-700 shrink-0" strokeWidth={1.75} />
            <h3 className="font-heading text-sm font-semibold text-zinc-900 tracking-tight shrink-0">
              Notifications
            </h3>
            {unreadCount > 0 && (
              <Badge variant="mono" size="sm" className="bg-orange-50 text-[#D94E28] border-orange-200 shrink-0">
                {unreadCount} unread
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllAsRead()}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
                title="Mark all as read"
              >
                <CheckCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" strokeWidth={1.75} />
                <span className="hidden sm:inline">Mark all read</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition-colors focus:outline-none focus:ring-2 focus:ring-[#D94E28]/30"
              aria-label="Close notifications drawer"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex border-b border-zinc-100 bg-zinc-50/50 px-4 py-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={cn(
              'rounded-md px-3 py-1 text-xs font-medium transition-colors',
              activeTab === 'all'
                ? 'bg-white text-zinc-900 shadow-sm border border-zinc-200'
                : 'text-zinc-500 hover:text-zinc-800'
            )}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('unread')}
            className={cn(
              'rounded-md px-3 py-1 text-xs font-medium transition-colors',
              activeTab === 'unread'
                ? 'bg-white text-zinc-900 shadow-sm border border-zinc-200'
                : 'text-zinc-500 hover:text-zinc-800'
            )}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {/* Notification List Body */}
        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-zinc-100 overscroll-contain">
          {loading && notifications.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center gap-2 text-zinc-400">
              <Loader2 className="w-6 h-6 animate-spin text-[#D94E28]" />
              <p className="text-xs">Loading notifications...</p>
            </div>
          ) : error ? (
            <div className="p-4 text-center">
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-md p-2">
                {error}
              </p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center p-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
                <BellOff className="w-6 h-6" strokeWidth={1.75} />
              </div>
              <p className="mt-3 text-xs font-semibold text-zinc-700 font-heading">
                {activeTab === 'unread'
                  ? "You're all caught up!"
                  : 'No notifications yet'}
              </p>
              <p className="mt-1 text-[11px] text-zinc-400 max-w-[220px] font-sans">
                {activeTab === 'unread'
                  ? 'There are no unread notifications right now.'
                  : 'Activity updates and alerts will appear here.'}
              </p>
            </div>
          ) : (
            filteredNotifications.map((item) => (
              <NotificationItem
                key={item.id}
                notification={item}
                onMarkAsRead={markAsRead}
                onDelete={deleteNotification}
                onNavigate={onClose}
              />
            ))
          )}
        </div>

        {/* Drawer Footer */}
        <div className="border-t border-zinc-200 bg-zinc-50/70 p-3 text-center shrink-0">
          <Link
            to="/notifications"
            onClick={onClose}
            className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#D94E28] hover:text-[#C23E1A] transition-colors"
          >
            <span>Open Notification Center</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : null;
};

export default NotificationCenterDrawer;
