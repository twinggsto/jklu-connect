import { useState, useCallback, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type {
  DirectoryProfile,
  ConnectionRequestItem,
  ConnectionItem,
  BlockedUserItem,
  UserContactDetails,
  SkillItem,
  UserRole,
} from '../types/networking';
import { toast } from 'sonner';

export interface FilterParams {
  searchQuery?: string;
  roleFilter?: string; // 'ALL' | 'STUDENT' | 'ALUMNI'
  skillFilter?: string;
}

export function useDirectory() {
  const { user, profile } = useAuth();
  const [profiles, setProfiles] = useState<DirectoryProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Networking state
  const [sentRequests, setSentRequests] = useState<ConnectionRequestItem[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<ConnectionRequestItem[]>([]);
  const [connections, setConnections] = useState<ConnectionItem[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserItem[]>([]);
  const [networkingLoading, setNetworkingLoading] = useState(false);

  // In-memory avatar URL cache
  const [avatarCache, setAvatarCache] = useState<Record<string, string>>({});

  const resolveAvatarUrl = useCallback(
    async (path: string | null): Promise<string | null> => {
      if (!path) return null;
      if (avatarCache[path]) return avatarCache[path];

      try {
        const { data } = await supabase.storage.from('profile-avatars').createSignedUrl(path, 3600);
        if (data?.signedUrl) {
          setAvatarCache(prev => ({ ...prev, [path]: data.signedUrl }));
          return data.signedUrl;
        }
      } catch {
        // Fallback gracefully
      }
      return null;
    },
    [avatarCache]
  );

  /**
   * Load public directory profiles from profile_directory_view
   */
  const loadProfiles = useCallback(
    async (filters: FilterParams = {}) => {
      if (!user) return;
      setLoading(true);
      setError(null);

      try {
        let query = supabase.from('profile_directory_view').select('*');

        if (filters.roleFilter && filters.roleFilter !== 'ALL') {
          query = query.eq('role', filters.roleFilter as UserRole);
        }

        const { data, error: fetchErr } = await query;
        if (fetchErr) throw fetchErr;

        // Fetch user's existing connection requests & connections to decorate status
        const [connReqsRes, connsRes] = await Promise.all([
          supabase
            .from('connection_requests')
            .select('id, sender_id, recipient_id, status')
            .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
            .eq('status', 'PENDING'),
          supabase
            .from('connections')
            .select('id, user_one_id, user_two_id')
            .or(`user_one_id.eq.${user.id},user_two_id.eq.${user.id}`),
        ]);

        const activeReqs = connReqsRes.data || [];
        const activeConns = connsRes.data || [];

        let items: DirectoryProfile[] = (data || []).map(row => {
          const rawSkills = Array.isArray(row.skills) ? (row.skills as unknown as SkillItem[]) : [];

          // Determine connection status
          let connectionStatus: DirectoryProfile['connectionStatus'] = 'NONE';
          let connectionRequestId: string | undefined;
          let connectionId: string | undefined;

          if (row.id === user.id) {
            connectionStatus = 'SELF';
          } else {
            // Check connected
            const conn = activeConns.find(
              c =>
                (c.user_one_id === user.id && c.user_two_id === row.id) ||
                (c.user_two_id === user.id && c.user_one_id === row.id)
            );
            if (conn) {
              connectionStatus = 'ACCEPTED';
              connectionId = conn.id;
            } else {
              // Check pending requests
              const sent = activeReqs.find(r => r.sender_id === user.id && r.recipient_id === row.id);
              if (sent) {
                connectionStatus = 'PENDING_SENT';
                connectionRequestId = sent.id;
              } else {
                const received = activeReqs.find(
                  r => r.recipient_id === user.id && r.sender_id === row.id
                );
                if (received) {
                  connectionStatus = 'PENDING_RECEIVED';
                  connectionRequestId = received.id;
                }
              }
            }
          }

          return {
            id: row.id,
            full_name: row.full_name,
            role: row.role,
            headline: row.headline,
            bio: row.bio,
            avatar_storage_path: row.avatar_storage_path,
            linkedin_url: row.linkedin_url,
            github_url: row.github_url,
            portfolio_url: row.portfolio_url,
            timezone: row.timezone,
            created_at: row.created_at,
            skills: rawSkills,
            connectionStatus,
            connectionRequestId,
            connectionId,
          };
        });

        // Client-side text search filter
        if (filters.searchQuery?.trim()) {
          const q = filters.searchQuery.toLowerCase().trim();
          items = items.filter(
            p =>
              p.full_name.toLowerCase().includes(q) ||
              (p.headline && p.headline.toLowerCase().includes(q)) ||
              (p.bio && p.bio.toLowerCase().includes(q)) ||
              p.skills.some(
                s => s.name.toLowerCase().includes(q) || (s.domain && s.domain.toLowerCase().includes(q))
              )
          );
        }

        // Filter by skill or domain taxonomy
        if (filters.skillFilter) {
          const filterLower = filters.skillFilter.toLowerCase().trim();
          items = items.filter(p =>
            p.skills.some(
              s =>
                s.name.toLowerCase() === filterLower ||
                (s.domain && s.domain.toLowerCase() === filterLower)
            )
          );
        }

        setProfiles(items);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load directory');
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  /**
   * Load detailed networking relationships (requests, connections, blocks)
   */
  const loadNetworkingData = useCallback(async () => {
    if (!user) return;
    setNetworkingLoading(true);

    try {
      // 1. Sent requests
      const { data: sentData } = await supabase
        .from('connection_requests')
        .select(`
          id,
          sender_id,
          recipient_id,
          personal_note,
          status,
          created_at,
          responded_at,
          recipient:users!connection_requests_recipient_id_fkey(id, full_name, headline, avatar_storage_path, role)
        `)
        .eq('sender_id', user.id)
        .order('created_at', { ascending: false });

      // 2. Received requests
      const { data: recvData } = await supabase
        .from('connection_requests')
        .select(`
          id,
          sender_id,
          recipient_id,
          personal_note,
          status,
          created_at,
          responded_at,
          sender:users!connection_requests_sender_id_fkey(id, full_name, headline, avatar_storage_path, role)
        `)
        .eq('recipient_id', user.id)
        .order('created_at', { ascending: false });

      // 3. Established connections
      const { data: connsData } = await supabase
        .from('connections')
        .select(`
          id,
          user_one_id,
          user_two_id,
          created_at,
          user_one:users!connections_user_one_id_fkey(id, full_name, headline, bio, avatar_storage_path, role),
          user_two:users!connections_user_two_id_fkey(id, full_name, headline, bio, avatar_storage_path, role)
        `)
        .or(`user_one_id.eq.${user.id},user_two_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      // 4. Blocked users
      const { data: blockData } = await supabase
        .from('user_blocks')
        .select(`
          id,
          blocked_id,
          created_at,
          blocked:users!user_blocks_blocked_id_fkey(id, full_name, headline, role)
        `)
        .eq('blocker_id', user.id)
        .order('created_at', { ascending: false });

      // Transform connections to pick partner
      const mappedConns: ConnectionItem[] = [];
      for (const c of connsData || []) {
        const partner = c.user_one_id === user.id ? c.user_two : c.user_one;
        if (partner) {
          const p = Array.isArray(partner) ? partner[0] : partner;
          mappedConns.push({
            id: c.id,
            user_one_id: c.user_one_id,
            user_two_id: c.user_two_id,
            created_at: c.created_at,
            partner: p as any,
          });
        }
      }

      setSentRequests((sentData as any) || []);
      setReceivedRequests((recvData as any) || []);
      setConnections(mappedConns);
      setBlockedUsers(
        (blockData || []).map(b => ({
          id: b.id,
          blocked_id: b.blocked_id,
          created_at: b.created_at,
          user: Array.isArray(b.blocked) ? (b.blocked[0] as any) : (b.blocked as any),
        }))
      );
    } catch (err: unknown) {
      console.warn('Failed to load networking data:', err);
    } finally {
      setNetworkingLoading(false);
    }
  }, [user]);

  /**
   * Send peer connection request (Contract 10)
   */
  const sendConnectionRequest = async (recipientId: string, personalNote?: string) => {
    if (!user) throw new Error('Not authenticated');

    // Strict business rule: Students cannot initiate connection requests with Administrators
    if (profile?.role === 'STUDENT') {
      const { data: recipientUser } = await supabase
        .from('profile_directory_view')
        .select('role')
        .eq('id', recipientId)
        .maybeSingle();

      if (recipientUser?.role === 'ADMIN') {
        throw new Error('Students are not permitted to initiate connection requests with Administrators.');
      }
    }

    const note = personalNote?.trim().slice(0, 300) || null;

    const { error: insErr } = await supabase.from('connection_requests').insert({
      sender_id: user.id,
      recipient_id: recipientId,
      personal_note: note,
      status: 'PENDING',
    });

    if (insErr) {
      if (insErr.code === '23505') {
        throw new Error('A pending connection request already exists with this member.');
      }
      throw insErr;
    }

    toast.success('Connection request sent!');
    await loadProfiles();
    await loadNetworkingData();
  };

  /**
   * Accept incoming connection request (Contract 10)
   */
  const acceptConnectionRequest = async (requestId: string) => {
    const { error: updErr } = await supabase
      .from('connection_requests')
      .update({ status: 'ACCEPTED' })
      .eq('id', requestId);

    if (updErr) throw updErr;

    toast.success('Connection request accepted!');
    await loadProfiles();
    await loadNetworkingData();
  };

  /**
   * Decline incoming connection request
   */
  const declineConnectionRequest = async (requestId: string) => {
    const { error: updErr } = await supabase
      .from('connection_requests')
      .update({ status: 'DECLINED' })
      .eq('id', requestId);

    if (updErr) throw updErr;

    toast.info('Connection request declined.');
    await loadProfiles();
    await loadNetworkingData();
  };

  /**
   * Cancel outgoing pending connection request
   */
  const cancelConnectionRequest = async (requestId: string) => {
    const { error: delErr } = await supabase
      .from('connection_requests')
      .delete()
      .eq('id', requestId)
      .eq('status', 'PENDING');

    if (delErr) throw delErr;

    toast.info('Connection request cancelled.');
    await loadProfiles();
    await loadNetworkingData();
  };

  /**
   * Remove existing connection
   */
  const removeConnection = async (connectionId: string) => {
    const { error: delErr } = await supabase.from('connections').delete().eq('id', connectionId);

    if (delErr) throw delErr;

    toast.info('Connection removed.');
    await loadProfiles();
    await loadNetworkingData();
  };

  /**
   * Unilateral user block (Contract 11 & ADR-003)
   */
  const blockUser = async (targetUserId: string) => {
    if (!user) return;

    const { error: blockErr } = await supabase.from('user_blocks').insert({
      blocker_id: user.id,
      blocked_id: targetUserId,
    });

    if (blockErr) {
      if (blockErr.code === '23505') {
        toast.info('User is already blocked.');
        return;
      }
      throw blockErr;
    }

    toast.success('User blocked. Profiles are now bidirectionally hidden.');
    await loadProfiles();
    await loadNetworkingData();
  };

  /**
   * Unblock user
   */
  const unblockUser = async (targetUserId: string) => {
    if (!user) return;

    const { error: unblockErr } = await supabase
      .from('user_blocks')
      .delete()
      .eq('blocker_id', user.id)
      .eq('blocked_id', targetUserId);

    if (unblockErr) throw unblockErr;

    toast.info('User unblocked.');
    await loadProfiles();
    await loadNetworkingData();
  };

  /**
   * Audited contact retrieval via RPC (Contract 12 & ADR-003)
   */
  const getContactDetails = async (targetUserId: string, auditReason?: string): Promise<UserContactDetails> => {
    const { data, error: rpcErr } = await supabase.rpc('get_user_contact_details', {
      target_user_id: targetUserId,
      audit_reason: auditReason || undefined,
    });

    if (rpcErr) throw rpcErr;
    if (!data || data.length === 0) {
      throw new Error('No contact details returned.');
    }

    return data[0] as UserContactDetails;
  };

  /**
   * Bilateral contact sharing consent (Contract 12)
   */
  const updateContactSharingConsent = async (
    granteeUserId: string,
    shareEmail: boolean,
    sharePhone: boolean
  ) => {
    if (!user) return;

    const { error: upsertErr } = await supabase.from('contact_sharing_consents').upsert(
      {
        grantor_user_id: user.id,
        grantee_user_id: granteeUserId,
        share_email: shareEmail,
        share_phone: sharePhone,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'grantor_user_id,grantee_user_id' }
    );

    if (upsertErr) throw upsertErr;
    toast.success('Contact sharing preferences updated.');
  };

  useEffect(() => {
    if (user && profile?.account_status === 'ACTIVE') {
      loadProfiles();
      loadNetworkingData();
    }
  }, [user, profile?.account_status, loadProfiles, loadNetworkingData]);

  return {
    profiles,
    loading,
    error,
    sentRequests,
    receivedRequests,
    connections,
    blockedUsers,
    networkingLoading,
    loadProfiles,
    loadNetworkingData,
    sendConnectionRequest,
    acceptConnectionRequest,
    declineConnectionRequest,
    cancelConnectionRequest,
    removeConnection,
    blockUser,
    unblockUser,
    getContactDetails,
    updateContactSharingConsent,
    resolveAvatarUrl,
  };
}
