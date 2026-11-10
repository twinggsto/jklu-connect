import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { AppNotification, deriveNotificationCategory } from '@/types/notifications';
import { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  markAsRead: (id: string) => Promise<boolean>;
  markAllAsRead: () => Promise<boolean>;
  deleteNotification: (id: string) => Promise<boolean>;
  refresh: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef<boolean>(true);

  const fetchNotifications = useCallback(async () => {
    if (!user || profile?.account_status !== 'ACTIVE') {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      const { data, error: fetchErr } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(100);

      if (fetchErr) {
        throw fetchErr;
      }

      if (isMountedRef.current && data) {
        const mapped: AppNotification[] = data.map((item) => ({
          id: item.id,
          user_id: item.user_id,
          title: item.title,
          body: item.body,
          action_url: item.action_url,
          is_read: item.is_read,
          created_at: item.created_at,
          category: deriveNotificationCategory(item.title, item.action_url),
        }));

        setNotifications(mapped);
        setUnreadCount(mapped.filter((n) => !n.is_read).length);
        setError(null);
      }
    } catch (err: unknown) {
      if (isMountedRef.current) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch notifications';
        setError(msg);
      }
    }
  }, [user, profile?.account_status]);

  // Initial load
  useEffect(() => {
    isMountedRef.current = true;
    if (user && profile?.account_status === 'ACTIVE') {
      setLoading(true);
      fetchNotifications().finally(() => {
        if (isMountedRef.current) setLoading(false);
      });
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }

    return () => {
      isMountedRef.current = false;
    };
  }, [user, profile?.account_status, fetchNotifications]);

  // Realtime subscription + Fallback polling
  useEffect(() => {
    if (!user || profile?.account_status !== 'ACTIVE') return;

    // Supabase Realtime channel
    const channel = supabase
      .channel(`public:notifications:user_id=eq.${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload: RealtimePostgresChangesPayload<{
          id: string;
          user_id: string;
          title: string;
          body: string;
          action_url: string | null;
          is_read: boolean;
          created_at: string;
        }>) => {
          if (!isMountedRef.current) return;

          if (payload.eventType === 'INSERT') {
            const newRow = payload.new;
            const item: AppNotification = {
              id: newRow.id,
              user_id: newRow.user_id,
              title: newRow.title,
              body: newRow.body,
              action_url: newRow.action_url,
              is_read: newRow.is_read,
              created_at: newRow.created_at,
              category: deriveNotificationCategory(newRow.title, newRow.action_url),
            };

            setNotifications((prev) => {
              if (prev.some((n) => n.id === item.id)) return prev;
              return [item, ...prev];
            });
            if (!item.is_read) {
              setUnreadCount((c) => c + 1);
            }
          } else if (payload.eventType === 'UPDATE') {
            const updatedRow = payload.new;
            setNotifications((prev) =>
              prev.map((n) =>
                n.id === updatedRow.id
                  ? {
                      ...n,
                      is_read: updatedRow.is_read,
                    }
                  : n
              )
            );
            // Recount unread
            setNotifications((current) => {
              setUnreadCount(current.filter((n) => !n.is_read).length);
              return current;
            });
          } else if (payload.eventType === 'DELETE') {
            const oldRow = payload.old;
            if (oldRow && oldRow.id) {
              setNotifications((prev) => prev.filter((n) => n.id !== oldRow.id));
              setNotifications((current) => {
                setUnreadCount(current.filter((n) => !n.is_read).length);
                return current;
              });
            }
          }
        }
      )
      .subscribe();

    // 30s Polling fallback to guarantee continuous sync
    const interval = setInterval(() => {
      fetchNotifications();
    }, 30000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, [user, profile?.account_status, fetchNotifications]);

  const markAsRead = async (id: string): Promise<boolean> => {
    try {
      // Optimistic update
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      const { error: rpcErr } = await supabase.rpc('mark_notification_read', {
        p_notification_id: id,
      });

      if (rpcErr) {
        // Fallback to direct update if RPC fails
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('id', id);
      }
      return true;
    } catch {
      await fetchNotifications();
      return false;
    }
  };

  const markAllAsRead = async (): Promise<boolean> => {
    try {
      // Optimistic update
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);

      const { error: rpcErr } = await supabase.rpc('mark_all_notifications_read');
      if (rpcErr) {
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('user_id', user?.id || '')
          .eq('is_read', false);
      }
      return true;
    } catch {
      await fetchNotifications();
      return false;
    }
  };

  const deleteNotification = async (id: string): Promise<boolean> => {
    try {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setNotifications((current) => {
        setUnreadCount(current.filter((n) => !n.is_read).length);
        return current;
      });

      const { error: delErr } = await supabase
        .from('notifications')
        .delete()
        .eq('id', id);

      if (delErr) {
        throw delErr;
      }
      return true;
    } catch {
      await fetchNotifications();
      return false;
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        error,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        refresh: fetchNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
