import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type {
  MentorProfile,
  MentorAvailability,
  MentorshipRequest,
  MentorshipSession,
  SessionFeedback,
  AvailableBookingSlot,
} from '../types/mentorship';

function getTimezoneOffsetString(date: Date, timeZone: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'longOffset',
    });
    const parts = formatter.formatToParts(date);
    const tzPart = parts.find(p => p.type === 'timeZoneName');
    if (tzPart && tzPart.value.startsWith('GMT')) {
      const offset = tzPart.value.replace('GMT', '');
      return offset || '+00:00';
    }
  } catch {}
  return '+05:30'; // fallback default for JKLU campus
}

export function useMentorship() {
  const { user, profile } = useAuth();

  const [mentors, setMentors] = useState<MentorProfile[]>([]);
  const [myMentorProfile, setMyMentorProfile] = useState<MentorProfile | null>(null);
  const [availabilities, setAvailabilities] = useState<MentorAvailability[]>([]);
  const [requests, setRequests] = useState<MentorshipRequest[]>([]);
  const [sessions, setSessions] = useState<MentorshipSession[]>([]);

  // Granular loading states
  const [mentorsLoading, setMentorsLoading] = useState(false);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(false);

  // Granular error states
  const [mentorsError, setMentorsError] = useState<string | null>(null);
  const [requestsError, setRequestsError] = useState<string | null>(null);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  // References for stable non-looping lifecycle
  const isMountedRef = useRef(true);
  const myMentorProfileRef = useRef<MentorProfile | null>(null);
  const debounceTimerRef = useRef<any>(null);

  // Aggregate loading & error for backward compatibility
  const loading = mentorsLoading || requestsLoading || sessionsLoading;
  const error = mentorsError || requestsError || sessionsError;

  // --------------------------------------------------------------------------
  // 1. Load Caller's Own Mentor Profile & Availabilities (if Alumni)
  // --------------------------------------------------------------------------
  const loadMyMentorProfile = useCallback(async (): Promise<MentorProfile | null> => {
    if (!user) return null;
    try {
      const { data, error: fetchErr } = await supabase
        .from('mentor_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (fetchErr) throw fetchErr;

      if (data) {
        const mp: MentorProfile = {
          id: data.id,
          user_id: data.user_id,
          is_accepting_mentees: data.is_accepting_mentees,
          max_active_mentees: data.max_active_mentees,
          mentorship_topics: data.mentorship_topics || [],
          custom_intro: data.custom_intro,
          average_rating: Number(data.average_rating) || 5.0,
          total_reviews: Number(data.total_reviews) || 0,
          created_at: data.created_at,
          updated_at: data.updated_at,
        };

        if (isMountedRef.current) {
          myMentorProfileRef.current = mp;
          setMyMentorProfile(prev => {
            if (prev && prev.id === mp.id && prev.updated_at === mp.updated_at) return prev;
            return mp;
          });
        }

        // Fetch availabilities
        const { data: avData } = await supabase
          .from('mentor_availabilities')
          .select('*')
          .eq('mentor_id', mp.id)
          .order('day_of_week');

        if (isMountedRef.current) {
          setAvailabilities((avData || []) as MentorAvailability[]);
        }
        return mp;
      }
      return null;
    } catch (err: any) {
      console.error('Failed to load my mentor profile:', err);
      return null;
    }
  }, [user]);

  // --------------------------------------------------------------------------
  // 2. Load Eligible Mentors for Discovery
  // --------------------------------------------------------------------------
  const loadMentors = useCallback(async (filters?: { topicFilter?: string; searchQuery?: string }) => {
    if (!user) return;
    setMentorsLoading(true);
    setMentorsError(null);

    try {
      const query = supabase
        .from('mentor_profiles')
        .select(`
          id,
          user_id,
          is_accepting_mentees,
          max_active_mentees,
          mentorship_topics,
          custom_intro,
          average_rating,
          total_reviews,
          created_at,
          updated_at,
          user:users (
            id,
            full_name,
            headline,
            bio,
            avatar_storage_path,
            timezone,
            linkedin_url,
            github_url,
            portfolio_url
          )
        `);

      const { data, error: fetchErr } = await query;
      if (fetchErr) throw fetchErr;

      const userIds = (data || []).map((r: any) => r.user_id);
      const userDetailsMap: Record<string, any> = {};
      const userSkillsMap: Record<string, string[]> = {};

      if (userIds.length > 0) {
        const [dirRes, skillsRes] = await Promise.all([
          supabase
            .from('profile_directory_view')
            .select('id, full_name, headline, bio, avatar_storage_path, timezone, linkedin_url, github_url, portfolio_url')
            .in('id', userIds),
          supabase
            .from('profile_skills')
            .select('user_id, skill:skills(name)')
            .in('user_id', userIds),
        ]);

        if (dirRes.data) {
          dirRes.data.forEach((du: any) => {
            userDetailsMap[du.id] = du;
          });
        }

        if (skillsRes.data) {
          skillsRes.data.forEach((ps: any) => {
            const skillName = ps.skill?.name;
            if (skillName) {
              if (!userSkillsMap[ps.user_id]) userSkillsMap[ps.user_id] = [];
              userSkillsMap[ps.user_id].push(skillName);
            }
          });
        }
      }

      let result: MentorProfile[] = (data || []).map((row: any) => {
        const u = userDetailsMap[row.user_id] || row.user || {};
        return {
          id: row.id,
          user_id: row.user_id,
          is_accepting_mentees: row.is_accepting_mentees,
          max_active_mentees: row.max_active_mentees,
          mentorship_topics: row.mentorship_topics || [],
          custom_intro: row.custom_intro,
          average_rating: Number(row.average_rating) || 5.0,
          total_reviews: Number(row.total_reviews) || 0,
          created_at: row.created_at,
          updated_at: row.updated_at,
          user: {
            id: row.user_id,
            full_name: u.full_name || 'Alumni Mentor',
            headline: u.headline || '',
            bio: u.bio || '',
            avatar_storage_path: u.avatar_storage_path || null,
            timezone: u.timezone || 'Asia/Kolkata',
            linkedin_url: u.linkedin_url || null,
            github_url: u.github_url || null,
            portfolio_url: u.portfolio_url || null,
            skills: (userSkillsMap[row.user_id] || []).map(s => ({ id: s, name: s })),
          },
        };
      });

      if (filters?.topicFilter && filters.topicFilter.trim().length > 0) {
        const tf = filters.topicFilter.toLowerCase().trim();
        result = result.filter(m => {
          const topicMatch = m.mentorship_topics.some(t => {
            const tl = t.toLowerCase();
            return tl === tf || tl.includes(tf) || tf.includes(tl);
          });
          const skillMatch = (userSkillsMap[m.user_id] || []).some(s => {
            const sl = s.toLowerCase();
            return sl === tf || sl.includes(tf) || tf.includes(sl);
          });
          return topicMatch || skillMatch;
        });
      }

      if (filters?.searchQuery && filters.searchQuery.trim().length > 0) {
        const q = filters.searchQuery.toLowerCase().trim();
        result = result.filter(m => {
          const nameMatch = m.user?.full_name?.toLowerCase().includes(q);
          const headlineMatch = m.user?.headline?.toLowerCase().includes(q);
          const bioMatch = m.user?.bio?.toLowerCase().includes(q);
          const topicMatch = m.mentorship_topics.some(t => t.toLowerCase().includes(q));
          const skillMatch = (userSkillsMap[m.user_id] || []).some(s => s.toLowerCase().includes(q));
          return nameMatch || headlineMatch || bioMatch || topicMatch || skillMatch;
        });
      }

      if (isMountedRef.current) {
        setMentors(result);
      }
    } catch (err: any) {
      console.error('Failed to load mentors:', err);
      if (isMountedRef.current) {
        setMentorsError(err.message || 'Failed to load mentors');
      }
    } finally {
      if (isMountedRef.current) {
        setMentorsLoading(false);
      }
    }
  }, [user]);

  // --------------------------------------------------------------------------
  // 3. Load Requests (Sent by Student or Received by Mentor)
  // --------------------------------------------------------------------------
  const loadRequests = useCallback(async () => {
    if (!user) return;
    setRequestsLoading(true);
    setRequestsError(null);

    try {
      let mentorProfileId = myMentorProfileRef.current?.id;
      if (profile?.role === 'ALUMNI' && !mentorProfileId) {
        const mp = await loadMyMentorProfile();
        mentorProfileId = mp?.id;
      }

      let query = supabase
        .from('mentorship_requests')
        .select(`
          *,
          student:users!mentorship_requests_student_id_fkey (
            id,
            full_name,
            headline,
            avatar_storage_path,
            timezone
          ),
          mentor:mentor_profiles!mentorship_requests_mentor_id_fkey (
            id,
            user_id,
            user:users (
              id,
              full_name,
              headline,
              avatar_storage_path,
              timezone
            )
          )
        `)
        .order('created_at', { ascending: false });

      if (profile?.role === 'STUDENT') {
        query = query.eq('student_id', user.id);
      } else if (profile?.role === 'ALUMNI') {
        if (mentorProfileId) {
          query = query.eq('mentor_id', mentorProfileId);
        } else {
          // If alumni has no mentor profile yet, requests list is empty
          if (isMountedRef.current) {
            setRequests([]);
            setRequestsLoading(false);
          }
          return;
        }
      }

      const { data, error: fetchErr } = await query;
      if (fetchErr) throw fetchErr;

      const formatted: MentorshipRequest[] = (data || []).map((row: any) => ({
        id: row.id,
        student_id: row.student_id,
        mentor_id: row.mentor_id,
        topic: row.topic,
        goals: row.goals,
        proposed_duration_weeks: row.proposed_duration_weeks,
        status: row.status,
        mentor_response_note: row.mentor_response_note,
        created_at: row.created_at,
        responded_at: row.responded_at,
        student: row.student,
        mentor: row.mentor ? {
          id: row.mentor.id,
          user_id: row.mentor.user_id,
          full_name: row.mentor.user?.full_name || 'Alumni Mentor',
          headline: row.mentor.user?.headline,
          avatar_storage_path: row.mentor.user?.avatar_storage_path,
          timezone: row.mentor.user?.timezone || 'Asia/Kolkata',
        } : undefined,
      }));

      if (isMountedRef.current) {
        setRequests(formatted);
      }
    } catch (err: any) {
      console.error('Failed to load mentorship requests:', err);
      if (isMountedRef.current) {
        setRequestsError(err.message || 'Failed to synchronize mentorship requests');
      }
    } finally {
      if (isMountedRef.current) {
        setRequestsLoading(false);
      }
    }
  }, [user, profile?.role, loadMyMentorProfile]);

  // --------------------------------------------------------------------------
  // 4. Load Sessions (Upcoming, Completed, Cancelled)
  // --------------------------------------------------------------------------
  const loadSessions = useCallback(async () => {
    if (!user) return;
    setSessionsLoading(true);
    setSessionsError(null);

    try {
      let mentorProfileId = myMentorProfileRef.current?.id;
      if (profile?.role === 'ALUMNI' && !mentorProfileId) {
        const mp = await loadMyMentorProfile();
        mentorProfileId = mp?.id;
      }

      let query = supabase
        .from('mentorship_sessions')
        .select(`
          *,
          student:users!mentorship_sessions_student_id_fkey (
            id,
            full_name,
            headline,
            avatar_storage_path,
            timezone
          ),
          mentor:mentor_profiles!mentorship_sessions_mentor_id_fkey (
            id,
            user_id,
            user:users (
              id,
              full_name,
              headline,
              avatar_storage_path,
              timezone
            )
          ),
          feedback:session_feedback (*)
        `)
        .order('scheduled_start_at', { ascending: false });

      if (profile?.role === 'STUDENT') {
        query = query.eq('student_id', user.id);
      } else if (profile?.role === 'ALUMNI') {
        if (mentorProfileId) {
          query = query.eq('mentor_id', mentorProfileId);
        } else {
          // If alumni has no mentor profile yet, sessions list is empty
          if (isMountedRef.current) {
            setSessions([]);
            setSessionsLoading(false);
          }
          return;
        }
      }

      const { data, error: fetchErr } = await query;
      if (fetchErr) throw fetchErr;

      const formatted: MentorshipSession[] = (data || []).map((row: any) => ({
        id: row.id,
        mentorship_request_id: row.mentorship_request_id,
        mentor_id: row.mentor_id,
        student_id: row.student_id,
        scheduled_start_at: row.scheduled_start_at,
        scheduled_end_at: row.scheduled_end_at,
        meeting_link: row.meeting_link,
        status: row.status,
        cancellation_reason: row.cancellation_reason,
        completed_at: row.completed_at,
        completed_by: row.completed_by,
        created_at: row.created_at,
        updated_at: row.updated_at,
        student: row.student,
        mentor: row.mentor ? {
          id: row.mentor.id,
          user_id: row.mentor.user_id,
          full_name: row.mentor.user?.full_name || 'Alumni Mentor',
          headline: row.mentor.user?.headline,
          avatar_storage_path: row.mentor.user?.avatar_storage_path,
          timezone: row.mentor.user?.timezone || 'Asia/Kolkata',
        } : undefined,
        feedback: Array.isArray(row.feedback) && row.feedback.length > 0 ? row.feedback[0] : null,
      }));

      if (isMountedRef.current) {
        setSessions(formatted);
      }
    } catch (err: any) {
      console.error('Failed to load mentorship sessions:', err);
      if (isMountedRef.current) {
        setSessionsError(err.message || 'Failed to synchronize mentorship sessions');
      }
    } finally {
      if (isMountedRef.current) {
        setSessionsLoading(false);
      }
    }
  }, [user, profile?.role, loadMyMentorProfile]);

  // --------------------------------------------------------------------------
  // 5. Load Mentor Profile & Reviews (for Modal)
  // --------------------------------------------------------------------------
  const loadMentorDetails = useCallback(async (mentorProfileId: string) => {
    try {
      const [profileRes, availRes, feedbackRes] = await Promise.all([
        supabase
          .from('mentor_profiles')
          .select(`
            *,
            user:users (
              id,
              full_name,
              headline,
              bio,
              avatar_storage_path,
              timezone,
              linkedin_url,
              github_url,
              portfolio_url
            )
          `)
          .eq('id', mentorProfileId)
          .single(),
        supabase
          .from('mentor_availabilities')
          .select('*')
          .eq('mentor_id', mentorProfileId)
          .eq('is_active', true)
          .order('day_of_week'),
        supabase
          .from('session_feedback')
          .select(`
            *,
            student:users!session_feedback_student_id_fkey (full_name)
          `)
          .eq('mentor_id', mentorProfileId)
          .eq('is_public', true)
          .order('submitted_at', { ascending: false }),
      ]);

      if (profileRes.error) throw profileRes.error;

      const profileData = profileRes.data;
      const reviews = (feedbackRes.data || []).map((fb: any) => ({
        ...fb,
        student_name: fb.student?.full_name || 'JKLU Student',
      }));

      let skills: Array<{ id: string; name: string }> = [];
      let dirUser: any = null;
      if (profileData.user_id) {
        const [psRes, dirRes] = await Promise.all([
          supabase
            .from('profile_skills')
            .select('skill:skills(id, name)')
            .eq('user_id', profileData.user_id),
          supabase
            .from('profile_directory_view')
            .select('id, full_name, headline, bio, avatar_storage_path, timezone, linkedin_url, github_url, portfolio_url')
            .eq('id', profileData.user_id)
            .maybeSingle(),
        ]);
        if (psRes.data) {
          skills = psRes.data.map((ps: any) => ps.skill).filter(Boolean);
        }
        if (dirRes.data) {
          dirUser = dirRes.data;
        }
      }

      const mergedUser = {
        id: profileData.user_id,
        full_name: dirUser?.full_name || profileData.user?.full_name || 'Alumni Mentor',
        headline: dirUser?.headline || profileData.user?.headline || '',
        bio: dirUser?.bio || profileData.user?.bio || '',
        avatar_storage_path: dirUser?.avatar_storage_path || profileData.user?.avatar_storage_path || null,
        timezone: dirUser?.timezone || profileData.user?.timezone || 'Asia/Kolkata',
        linkedin_url: dirUser?.linkedin_url || profileData.user?.linkedin_url || null,
        github_url: dirUser?.github_url || profileData.user?.github_url || null,
        portfolio_url: dirUser?.portfolio_url || profileData.user?.portfolio_url || null,
        skills,
      };

      return {
        mentor: {
          id: profileData.id,
          user_id: profileData.user_id,
          is_accepting_mentees: profileData.is_accepting_mentees,
          max_active_mentees: profileData.max_active_mentees,
          mentorship_topics: profileData.mentorship_topics || [],
          custom_intro: profileData.custom_intro,
          average_rating: Number(profileData.average_rating) || 5.0,
          total_reviews: Number(profileData.total_reviews) || 0,
          created_at: profileData.created_at,
          updated_at: profileData.updated_at,
          user: mergedUser,
        } as MentorProfile,
        availabilities: (availRes.data || []) as MentorAvailability[],
        reviews: reviews as SessionFeedback[],
      };
    } catch (err: any) {
      console.error('Failed to load mentor details:', err);
      throw err;
    }
  }, []);

  // --------------------------------------------------------------------------
  // 6. Update Mentor Profile Settings
  // --------------------------------------------------------------------------
  const updateMentorProfile = useCallback(async (params: {
    is_accepting_mentees?: boolean;
    max_active_mentees?: number;
    mentorship_topics?: string[];
    custom_intro?: string | null;
  }) => {
    if (!user || !myMentorProfileRef.current) throw new Error('Mentor profile not loaded');

    const { error: updErr } = await supabase
      .from('mentor_profiles')
      .update({
        is_accepting_mentees: params.is_accepting_mentees ?? myMentorProfileRef.current.is_accepting_mentees,
        max_active_mentees: params.max_active_mentees ?? myMentorProfileRef.current.max_active_mentees,
        mentorship_topics: params.mentorship_topics ?? myMentorProfileRef.current.mentorship_topics,
        custom_intro: params.custom_intro !== undefined ? params.custom_intro : myMentorProfileRef.current.custom_intro,
      })
      .eq('id', myMentorProfileRef.current.id);

    if (updErr) throw updErr;
    await loadMyMentorProfile();
  }, [user, loadMyMentorProfile]);

  // --------------------------------------------------------------------------
  // 7. Add / Update / Delete Availability Slot
  // --------------------------------------------------------------------------
  const saveAvailabilitySlot = useCallback(async (slot: {
    day_of_week: number;
    start_time: string;
    end_time: string;
    is_active?: boolean;
  }) => {
    if (!myMentorProfileRef.current) throw new Error('Mentor profile not found');

    const { error: insErr } = await supabase
      .from('mentor_availabilities')
      .insert({
        mentor_id: myMentorProfileRef.current.id,
        day_of_week: slot.day_of_week,
        start_time: slot.start_time,
        end_time: slot.end_time,
        is_active: slot.is_active ?? true,
      });

    if (insErr) throw insErr;
    await loadMyMentorProfile();
  }, [loadMyMentorProfile]);

  const deleteAvailabilitySlot = useCallback(async (availabilityId: string) => {
    const { error: delErr } = await supabase
      .from('mentor_availabilities')
      .delete()
      .eq('id', availabilityId);

    if (delErr) throw delErr;
    await loadMyMentorProfile();
  }, [loadMyMentorProfile]);

  // --------------------------------------------------------------------------
  // 8. Mentorship Request Actions
  // --------------------------------------------------------------------------
  const submitMentorshipRequest = useCallback(async (params: {
    mentor_id: string;
    topic: string;
    goals: string;
    proposed_duration_weeks: number;
  }) => {
    if (!user) throw new Error('Must be signed in to submit request');

    const { data, error: insErr } = await supabase
      .from('mentorship_requests')
      .insert({
        student_id: user.id,
        mentor_id: params.mentor_id,
        topic: params.topic.trim(),
        goals: params.goals.trim(),
        proposed_duration_weeks: params.proposed_duration_weeks,
        status: 'PENDING',
      })
      .select()
      .single();

    if (insErr) throw insErr;
    await loadRequests();
    return data;
  }, [user, loadRequests]);

  const respondToMentorshipRequest = useCallback(async (
    requestId: string,
    status: 'ACCEPTED' | 'DECLINED' | 'ALTERNATIVE_PROPOSED',
    note?: string
  ) => {
    const { error: updErr } = await supabase
      .from('mentorship_requests')
      .update({
        status,
        mentor_response_note: note?.trim() || null,
        responded_at: new Date().toISOString(),
      })
      .eq('id', requestId);

    if (updErr) throw updErr;
    await loadRequests();
  }, [loadRequests]);

  const cancelMentorshipRequest = useCallback(async (requestId: string) => {
    const { error: cancelErr } = await supabase
      .from('mentorship_requests')
      .update({ status: 'CANCELLED' })
      .eq('id', requestId);

    if (cancelErr) throw cancelErr;
    await loadRequests();
  }, [loadRequests]);

  // --------------------------------------------------------------------------
  // 9. Timezone-Aware Slot Generator
  // --------------------------------------------------------------------------
  const getAvailableSlots = useCallback(async (
    mentorProfileId: string,
    targetDateStr: string
  ): Promise<AvailableBookingSlot[]> => {
    try {
      const [availRes, mentorUserRes, sessionsRes] = await Promise.all([
        supabase
          .from('mentor_availabilities')
          .select('*')
          .eq('mentor_id', mentorProfileId)
          .eq('is_active', true),
        supabase
          .from('mentor_profiles')
          .select('user:users(timezone)')
          .eq('id', mentorProfileId)
          .single(),
        supabase
          .from('mentorship_sessions')
          .select('scheduled_start_at, scheduled_end_at, status')
          .eq('mentor_id', mentorProfileId)
          .in('status', ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS']),
      ]);

      if (availRes.error) throw availRes.error;
      const availabilities = availRes.data || [];
      const mentorTz = (mentorUserRes.data?.user as any)?.timezone || 'Asia/Kolkata';
      const existingSessions = sessionsRes.data || [];

      const targetDate = new Date(targetDateStr + 'T00:00:00Z');
      const dayOfWeek = targetDate.getUTCDay();

      const matchingWindows = availabilities.filter(a => a.day_of_week === dayOfWeek);
      if (matchingWindows.length === 0) return [];

      const availableSlots: AvailableBookingSlot[] = [];
      const nowMs = Date.now();
      const minAdvanceMs = 24 * 60 * 60 * 1000;

      for (const window of matchingWindows) {
        const [startH, startM] = window.start_time.split(':').map(Number);
        const [endH, endM] = window.end_time.split(':').map(Number);

        const windowStartMinutes = startH * 60 + startM;
        const windowEndMinutes = endH * 60 + endM;

        for (let m = windowStartMinutes; m + 45 <= windowEndMinutes; m += 60) {
          const slotStartH = Math.floor(m / 60);
          const slotStartM = m % 60;
          const slotEndH = Math.floor((m + 45) / 60);
          const slotEndM = (m + 45) % 60;

          const pad = (n: number) => n.toString().padStart(2, '0');
          const timeStartStr = `${pad(slotStartH)}:${pad(slotStartM)}:00`;
          const timeEndStr = `${pad(slotEndH)}:${pad(slotEndM)}:00`;

          const tzOffset = getTimezoneOffsetString(targetDate, mentorTz);
          const startIso = `${targetDateStr}T${timeStartStr}${tzOffset}`;
          const endIso = `${targetDateStr}T${timeEndStr}${tzOffset}`;

          const slotStartMs = new Date(startIso).getTime();
          const slotEndMs = new Date(endIso).getTime();

          if (slotStartMs - nowMs < minAdvanceMs) {
            continue;
          }

          const slotEndWithBufferMs = slotEndMs + 15 * 60 * 1000;
          const hasCollision = existingSessions.some(s => {
            const bookedStart = new Date(s.scheduled_start_at).getTime();
            const bookedEndWithBuffer = new Date(s.scheduled_end_at).getTime() + 15 * 60 * 1000;
            return slotStartMs < bookedEndWithBuffer && slotEndWithBufferMs > bookedStart;
          });

          if (!hasCollision) {
            availableSlots.push({
              startIso,
              endIso,
              displayTime: `${pad(slotStartH)}:${pad(slotStartM)} - ${pad(slotEndH)}:${pad(slotEndM)} (${mentorTz})`,
              displayDate: targetDate.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                timeZone: 'UTC',
              }),
              dayOfWeek,
            });
          }
        }
      }

      return availableSlots;
    } catch (err: any) {
      console.error('Failed to compute available slots:', err);
      return [];
    }
  }, []);

  // --------------------------------------------------------------------------
  // 10. Session Operations
  // --------------------------------------------------------------------------
  const bookSession = useCallback(async (requestId: string, sessionStartIso: string) => {
    const { data, error: rpcErr } = await supabase.rpc('book_mentorship_session', {
      p_request_id: requestId,
      p_session_start: sessionStartIso,
    });

    if (rpcErr) throw rpcErr;
    await Promise.all([loadSessions(), loadRequests()]);
    return data;
  }, [loadSessions, loadRequests]);

  const confirmSession = useCallback(async (sessionId: string) => {
    const { error: rpcErr } = await supabase.rpc('confirm_mentorship_session', {
      p_session_id: sessionId,
    });

    if (rpcErr) throw rpcErr;
    await loadSessions();
  }, [loadSessions]);

  const completeSession = useCallback(async (sessionId: string) => {
    const { error: rpcErr } = await supabase.rpc('complete_mentorship_session', {
      p_session_id: sessionId,
    });

    if (rpcErr) throw rpcErr;
    await loadSessions();
  }, [loadSessions]);

  const cancelSession = useCallback(async (sessionId: string, reason: string) => {
    const { error: rpcErr } = await supabase.rpc('cancel_mentorship_session', {
      p_session_id: sessionId,
      p_reason: reason.trim(),
    });

    if (rpcErr) throw rpcErr;
    await loadSessions();
  }, [loadSessions]);

  const updateMeetingLink = useCallback(async (sessionId: string, meetingLink: string) => {
    const { error: updErr } = await supabase
      .from('mentorship_sessions')
      .update({ meeting_link: meetingLink.trim() })
      .eq('id', sessionId);

    if (updErr) throw updErr;
    await loadSessions();
  }, [loadSessions]);

  const getMeetingAccess = useCallback(async (sessionId: string) => {
    const { data, error: rpcErr } = await (supabase.rpc as any)('get_session_meeting_access', {
      p_session_id: sessionId,
    });

    if (rpcErr) throw rpcErr;
    await loadSessions();
    return data as {
      session_id: string;
      meeting_link: string;
      status: string;
      scheduled_start_at: string;
      scheduled_end_at: string;
      server_time: string;
    };
  }, [loadSessions]);

  const submitFeedback = useCallback(async (params: {
    session_id: string;
    mentor_id?: string;
    rating: number;
    communication_rating?: number;
    helpfulness_rating?: number;
    relevance_rating?: number;
    feedback_text?: string;
    suggestions?: string;
    is_public?: boolean;
  }) => {
    if (!user) throw new Error('Must be signed in to submit feedback');

    const { data, error: rpcErr } = await (supabase.rpc as any)('submit_mentorship_feedback', {
      p_session_id: params.session_id,
      p_rating: params.rating,
      p_communication_rating: params.communication_rating ?? null,
      p_helpfulness_rating: params.helpfulness_rating ?? null,
      p_relevance_rating: params.relevance_rating ?? null,
      p_feedback_text: params.feedback_text?.trim() || null,
      p_suggestions: params.suggestions?.trim() || null,
      p_is_public: params.is_public ?? false,
    });

    if (rpcErr) throw rpcErr;
    await loadSessions();
    return data;
  }, [user, loadSessions]);

  // --------------------------------------------------------------------------
  // 11. Initial Load & Realtime Lifecycle (Zero Invalidation Loops)
  // --------------------------------------------------------------------------
  useEffect(() => {
    isMountedRef.current = true;
    if (!user) return;

    // Execute initial load once per authenticated user
    const init = async () => {
      if (profile?.role === 'ALUMNI') {
        await loadMyMentorProfile();
      }
      await Promise.all([loadRequests(), loadSessions()]);
    };
    init();

    // Supabase Realtime channel subscription with instance isolation
    const channelId = Math.random().toString(36).substring(2, 9);
    const channelName = `mentorship-sync:${user.id}:${channelId}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mentorship_sessions' },
        () => {
          if (!isMountedRef.current) return;
          clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = setTimeout(() => {
            if (isMountedRef.current) {
              loadSessions();
            }
          }, 400);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mentorship_requests' },
        () => {
          if (!isMountedRef.current) return;
          clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = setTimeout(() => {
            if (isMountedRef.current) {
              loadRequests();
            }
          }, 400);
        }
      );

    channel.subscribe((status) => {
      if (status === 'CHANNEL_ERROR') {
        console.warn(`[Realtime] Failed to connect to channel ${channelName}`);
      }
    });

    return () => {
      isMountedRef.current = false;
      clearTimeout(debounceTimerRef.current);
      supabase.removeChannel(channel);
    };
  }, [user?.id, profile?.role]);

  return {
    mentors,
    myMentorProfile,
    availabilities,
    requests,
    sessions,
    // Granular states
    mentorsLoading,
    requestsLoading,
    sessionsLoading,
    mentorsError,
    requestsError,
    sessionsError,
    // Aggregate states for compatibility
    loading,
    error,
    // Actions & loaders
    loadMentors,
    loadMentorDetails,
    loadMyMentorProfile,
    updateMentorProfile,
    saveAvailabilitySlot,
    deleteAvailabilitySlot,
    submitMentorshipRequest,
    respondToMentorshipRequest,
    cancelMentorshipRequest,
    loadRequests,
    loadSessions,
    getAvailableSlots,
    bookSession,
    confirmSession,
    completeSession,
    cancelSession,
    updateMeetingLink,
    getMeetingAccess,
    submitFeedback,
    // Explicit retries
    retrySessions: loadSessions,
    retryRequests: loadRequests,
    retryMentors: loadMentors,
  };
}
