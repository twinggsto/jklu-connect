import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type {
  AdminDashboardMetrics,
  AdminUserListItem,
  AdminUserDetails,
  PendingVerificationItem,
  InstitutionalEnrolmentItem,
  AdministrativeAuditLogItem,
  AcademicInstitute,
  AcademicProgramme,
  AcademicCohort,
  AcademicHierarchyBatchAnalytics,
  BatchMember,
  NextRollNumberResponse,
  AllocateRollNumberResponse,
  UserRole,
  AccountStatus,
} from '../types/admin';

export interface AdminErrorDiagnostic {
  message: string;
  details?: string;
  code?: string;
  correlationId: string;
}

export function extractAdminError(err: unknown, defaultMessage: string): AdminErrorDiagnostic {
  const correlationId = 'ERR-' + Math.random().toString(36).substring(2, 9).toUpperCase();
  console.error(`[AdminAction][${correlationId}] Backend error:`, err);

  if (!err) {
    return { message: defaultMessage, correlationId };
  }

  const pgErr = err as any;
  const rawMessage: string = pgErr.message || (err instanceof Error ? err.message : String(err));
  const code: string = pgErr.code || '';
  const details: string = pgErr.details || '';
  const hint: string = pgErr.hint || '';

  // Friendly human mappings for recognised database exceptions
  if (rawMessage.includes('UNAUTHORIZED') || rawMessage.includes('Administrator role with AAL2 MFA') || code === '42501') {
    return {
      message: 'Administrator MFA verification (AAL2) required. Please complete your MFA challenge before verifying students.',
      code,
      details,
      correlationId,
    };
  }
  if (rawMessage.includes('EMAIL_NOT_CONFIRMED') || code === 'P0003') {
    return {
      message: 'Student institutional email is not confirmed. Email verification must complete before enrollment approval.',
      code,
      details,
      correlationId,
    };
  }
  if (rawMessage.includes('DUPLICATE_ROLL_NUMBER') || code === '23505' || rawMessage.includes('uq_active_student_enrolment')) {
    return {
      message: 'Roll number is already assigned to another student account. Each student must have a unique roll number.',
      code,
      details,
      correlationId,
    };
  }
  if (rawMessage.includes('NO_ROSTER_MATCH') || code === 'P0004') {
    return {
      message: 'No matching roster record found. The student could not be matched with the uploaded institutional roster.',
      code,
      details,
      correlationId,
    };
  }
  if (rawMessage.includes('REASON_REQUIRED')) {
    return {
      message: 'A documented administrative reason of at least 5 characters is required.',
      code,
      details,
      correlationId,
    };
  }
  if (rawMessage.includes('STUDENT_NOT_FOUND') || code === 'P0002') {
    return {
      message: 'Student user record could not be found.',
      code,
      details,
      correlationId,
    };
  }
  if (rawMessage.includes('INVALID_PROGRAMME')) {
    return {
      message: 'Selected academic programme is invalid or not found in the institution catalog.',
      code,
      details,
      correlationId,
    };
  }
  if (rawMessage.includes('ROLL_NUMBER_REQUIRED')) {
    return {
      message: 'Roll number is required for manual student verification.',
      code,
      details,
      correlationId,
    };
  }

  return {
    message: rawMessage || defaultMessage,
    code,
    details: details || hint,
    correlationId,
  };
}

export const useAdmin = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch aggregated real-time dashboard metrics from PostgreSQL RPC
   */
  const fetchMetrics = useCallback(async (): Promise<AdminDashboardMetrics | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: rpcErr } = await supabase.rpc('get_admin_dashboard_metrics');
      if (rpcErr) throw rpcErr;
      return data as unknown as AdminDashboardMetrics;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch dashboard metrics';
      setError(msg);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fetch users list with multi-dimensional filtering
   */
  const fetchUsers = useCallback(async (params?: {
    search?: string;
    role?: UserRole | 'ALL';
    status?: AccountStatus | 'PENDING' | 'ALL';
  }): Promise<AdminUserListItem[]> => {
    setLoading(true);
    setError(null);
    try {
      let query = supabase
        .from('users')
        .select(`
          id,
          email,
          full_name,
          role,
          account_status,
          is_active,
          avatar_storage_path,
          headline,
          phone_number,
          created_at,
          updated_at
        `)
        .order('created_at', { ascending: false });

      if (params?.role && params.role !== 'ALL') {
        query = query.eq('role', params.role);
      }

      if (params?.status && params.status !== 'ALL') {
        if (params.status === 'PENDING') {
          query = query.in('account_status', [
            'PENDING_ENROLMENT_VERIFICATION',
            'PENDING_ALUMNI_VERIFICATION',
            'PENDING_EMAIL_VERIFICATION'
          ]);
        } else {
          query = query.eq('account_status', params.status);
        }
      }

      if (params?.search && params.search.trim()) {
        const s = params.search.trim();
        query = query.or(`full_name.ilike.%${s}%,email.ilike.%${s}%`);
      }

      const { data: users, error: qErr } = await query;
      if (qErr) throw qErr;
      if (!users || users.length === 0) return [];

      const userIds = users.map(u => u.id);

      // Fetch student enrolments & alumni verifications in parallel
      const [enrolRes, verifRes] = await Promise.all([
        supabase
          .from('student_enrolments')
          .select('user_id, roll_number, official_email, is_institutionally_verified, current_semester, academic_programmes(name, code)')
          .in('user_id', userIds),
        supabase
          .from('alumni_verifications')
          .select('user_id, claimed_roll_number, claimed_graduation_year, verification_status')
          .in('user_id', userIds),
      ]);

      const enrolMap = new Map();
      (enrolRes.data || []).forEach((e: any) => {
        if (!e.user_id) return;
        const list = enrolMap.get(e.user_id) || [];
        list.push({
          ...e,
          academic_programmes: Array.isArray(e.academic_programmes)
            ? e.academic_programmes[0] || null
            : e.academic_programmes || null,
        });
        enrolMap.set(e.user_id, list);
      });

      const verifMap = new Map();
      (verifRes.data || []).forEach((v: any) => {
        if (v.user_id) verifMap.set(v.user_id, v);
      });

      return users.map((u: any) => ({
        ...u,
        student_enrolments: enrolMap.get(u.id) || [],
        alumni_verifications: verifMap.get(u.id) || null,
      })) as AdminUserListItem[];
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch users';
      setError(msg);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fetch full details for a single user including lifecycle transition history
   */
  const fetchUserDetails = useCallback(async (userId: string): Promise<AdminUserDetails | null> => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch user profile
      const { data: user, error: uErr } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (uErr) throw uErr;

      // 2. Fetch lifecycle events, student enrolment, alumni verification, connections, mentorship, applications, mentor profile, user_emails, matching roster in parallel
      const [
        lifecycleRes, 
        enrolRes, 
        verifRes, 
        connAsOneRes, 
        connAsTwoRes,
        menteeReqRes,
        menteeSessRes,
        appRes,
        oppRes,
        mentorProfRes,
        userEmailsRes,
        rosterMatchRes
      ] = await Promise.all([
        supabase
          .from('lifecycle_transition_events')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('student_enrolments')
          .select('roll_number, official_email, is_institutionally_verified, current_semester, academic_programmes(name, code)')
          .eq('user_id', userId),
        supabase
          .from('alumni_verifications')
          .select('claimed_roll_number, claimed_graduation_year, verification_status')
          .eq('user_id', userId)
          .maybeSingle(),
        supabase.from('connections').select('id', { count: 'exact', head: true }).eq('user_one_id', userId),
        supabase.from('connections').select('id', { count: 'exact', head: true }).eq('user_two_id', userId),
        supabase.from('mentorship_requests').select('id', { count: 'exact', head: true }).eq('student_id', userId),
        supabase.from('mentorship_sessions').select('id', { count: 'exact', head: true }).eq('student_id', userId),
        supabase.from('job_applications').select('id', { count: 'exact', head: true }).eq('applicant_id', userId),
        supabase.from('opportunities').select('id', { count: 'exact', head: true }).eq('creator_id', userId),
        supabase
          .from('mentor_profiles')
          .select('id, is_accepting_mentees, max_active_mentees, custom_intro, mentorship_topics, average_rating, total_reviews')
          .eq('user_id', userId)
          .maybeSingle(),
        supabase
          .from('user_emails')
          .select('verified_at')
          .eq('user_id', userId)
          .eq('email', (user as any).email)
          .maybeSingle(),
        supabase
          .from('student_enrolments')
          .select('id, user_id, roll_number, official_email, is_institutionally_verified, current_semester, verification_source, verification_reason, academic_programmes(id, name, code)')
          .or(`user_id.eq.${userId},official_email.ilike.${(user as any).email}`),
      ]);

      let mentorReqCount = 0;
      let mentorSessCount = 0;
      if (mentorProfRes.data?.id) {
        const [mReqR, mSessR] = await Promise.all([
          supabase.from('mentorship_requests').select('id', { count: 'exact', head: true }).eq('mentor_id', mentorProfRes.data.id),
          supabase.from('mentorship_sessions').select('id', { count: 'exact', head: true }).eq('mentor_id', mentorProfRes.data.id),
        ]);
        mentorReqCount = mReqR.count || 0;
        mentorSessCount = mSessR.count || 0;
      }

      const mappedEnrolments = (enrolRes.data || []).map((se: any) => ({
        ...se,
        academic_programmes: Array.isArray(se.academic_programmes)
          ? se.academic_programmes[0] || null
          : se.academic_programmes || null,
      }));

      const mappedRoster = (rosterMatchRes.data || []).map((se: any) => ({
        ...se,
        academic_programmes: Array.isArray(se.academic_programmes)
          ? se.academic_programmes[0] || null
          : se.academic_programmes || null,
      }));

      const connectionsCount = (connAsOneRes.count || 0) + (connAsTwoRes.count || 0);
      const mentorshipCount = mentorReqCount + (menteeReqRes.count || 0) + mentorSessCount + (menteeSessRes.count || 0);
      const applicationsCount = (appRes.count || 0) + (oppRes.count || 0);

      const mentorProfile = mentorProfRes.data ? {
        is_active: (mentorProfRes.data as any).is_accepting_mentees,
        max_mentees: (mentorProfRes.data as any).max_active_mentees,
        bio: (mentorProfRes.data as any).custom_intro,
        topics: (mentorProfRes.data as any).mentorship_topics || [],
        average_rating: (mentorProfRes.data as any).average_rating,
        total_reviews: (mentorProfRes.data as any).total_reviews,
      } : null;

      return {
        ...user,
        email_verified_at: userEmailsRes.data?.verified_at || null,
        matching_roster_records: mappedRoster,
        student_enrolments: mappedEnrolments,
        alumni_verifications: verifRes.data || null,
        lifecycle_events: lifecycleRes.data || [],
        connections_count: connectionsCount,
        mentorship_count: mentorshipCount,
        applications_count: applicationsCount,
        mentor_profile: mentorProfile,
      } as unknown as AdminUserDetails;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch user details';
      setError(msg);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Suspend a user account with required documented reason
   */
  const suspendUser = useCallback(async (userId: string, reason: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_suspend_account', {
        p_user_id: userId,
        p_reason: reason.trim(),
      });
      if (rpcErr) throw rpcErr;
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to suspend account';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Reinstate a user account with required documented reason
   */
  const reinstateUser = useCallback(async (userId: string, reason: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_reinstate_account', {
        p_user_id: userId,
        p_reason: reason.trim(),
      });
      if (rpcErr) throw rpcErr;
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reinstate account';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fetch alumni verifications (queue or history)
   */
  const fetchVerifications = useCallback(async (filter: 'PENDING' | 'ALL' | 'APPROVED' | 'REJECTED' = 'PENDING'): Promise<PendingVerificationItem[]> => {
    setLoading(true);
    setError(null);
    try {
      let query = supabase
        .from('alumni_verifications')
        .select(`
          id,
          user_id,
          document_storage_path,
          document_sha256,
          claimed_roll_number,
          claimed_graduation_year,
          verification_status,
          rejection_reason,
          reviewed_at,
          created_at,
          academic_programmes (id, name, code)
        `)
        .order('created_at', { ascending: false });

      if (filter === 'PENDING') {
        query = query.in('verification_status', ['SUBMITTED', 'UNDER_REVIEW']);
      } else if (filter !== 'ALL') {
        query = query.eq('verification_status', filter);
      }

      const { data: verifData, error: vErr } = await query;
      if (vErr) throw vErr;

      if (!verifData || verifData.length === 0) return [];

      const userIds = verifData.map(v => v.user_id);
      const { data: usersData } = await supabase
        .from('users')
        .select('id, full_name, email, account_status')
        .in('id', userIds);

      const userMap = new Map((usersData || []).map(u => [u.id, u]));

      return verifData.map(v => {
        const prog = Array.isArray(v.academic_programmes)
          ? v.academic_programmes[0]
          : v.academic_programmes;

        return {
          id: v.id,
          user_id: v.user_id,
          document_storage_path: v.document_storage_path,
          document_sha256: v.document_sha256,
          claimed_roll_number: v.claimed_roll_number,
          claimed_graduation_year: v.claimed_graduation_year,
          verification_status: v.verification_status,
          rejection_reason: v.rejection_reason,
          reviewed_at: v.reviewed_at,
          created_at: v.created_at,
          user: userMap.get(v.user_id),
          programme: prog || undefined,
        };
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch verifications';
      setError(msg);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Approve an alumni verification via atomic RPC
   */
  const approveVerification = useCallback(async (verificationId: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { error: rpcErr } = await supabase.rpc('approve_alumni_verification', {
        p_verification_id: verificationId,
      });
      if (rpcErr) throw rpcErr;
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to approve verification';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Reject an alumni verification via atomic RPC with documented reason
   */
  const rejectVerification = useCallback(async (verificationId: string, reason: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { error: rpcErr } = await supabase.rpc('reject_alumni_verification', {
        p_verification_id: verificationId,
        p_reason: reason.trim(),
      });
      if (rpcErr) throw rpcErr;
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reject verification';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Manually verify, reject, or request correction on a pending Student Enrollment
   */
  const verifyStudentEnrolment = useCallback(async (params: {
    studentId: string;
    decision: 'APPROVE' | 'REJECT' | 'REQUEST_CORRECTION';
    reason: string;
    verificationSource?: 'ROSTER' | 'MANUAL_ADMIN';
    rollNumber?: string;
    programmeId?: string;
    semester?: number;
  }): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { error: rpcErr } = await (supabase.rpc as any)('admin_verify_student_enrolment', {
        p_student_id: params.studentId,
        p_decision: params.decision,
        p_reason: params.reason.trim(),
        p_roll_number: params.rollNumber?.trim() || null,
        p_programme_id: params.programmeId || null,
        p_semester: params.semester || null,
        p_verification_source: params.verificationSource || 'MANUAL_ADMIN',
      });
      if (rpcErr) throw rpcErr;
      return true;
    } catch (err: unknown) {
      const diag = extractAdminError(err, 'Failed to process student enrollment verification');
      setError(diag.message);
      const customErr = new Error(diag.message) as any;
      customErr.diagnostic = diag;
      throw customErr;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Generate 15-minute signed URL to inspect verification document
   */
  const getVerificationDocumentUrl = useCallback(async (storagePath: string): Promise<string> => {
    const { data, error: sErr } = await supabase.storage
      .from('verification-documents')
      .createSignedUrl(storagePath, 900); // 15 mins TTL
    if (sErr) throw sErr;
    if (!data?.signedUrl) throw new Error('Signed URL generation returned empty');
    return data.signedUrl;
  }, []);

  /**
   * Fetch institutional roster records
   */
  const fetchEnrolments = useCallback(async (params?: {
    search?: string;
    programmeId?: string;
  }): Promise<InstitutionalEnrolmentItem[]> => {
    setLoading(true);
    setError(null);
    try {
      let query = supabase
        .from('student_enrolments')
        .select(`
          id,
          user_id,
          official_email,
          roll_number,
          current_semester,
          enrolment_status,
          is_institutionally_verified,
          verified_at,
          created_at,
          academic_programmes (id, name, code),
          academic_cohorts:academic_cohorts!fk_student_enrolments_cohort (id, cohort_label, admission_year)
        `)
        .order('created_at', { ascending: false });

      if (params?.programmeId) {
        query = query.eq('programme_id', params.programmeId);
      }

      if (params?.search && params.search.trim()) {
        const s = params.search.trim();
        query = query.or(`roll_number.ilike.%${s}%,official_email.ilike.%${s}%`);
      }

      const { data, error: qErr } = await query;
      if (qErr) throw qErr;

      if (!data || data.length === 0) return [];

      const userIds = data.map(d => d.user_id).filter(Boolean) as string[];
      let userMap = new Map();
      if (userIds.length > 0) {
        const { data: users } = await supabase
          .from('users')
          .select('id, full_name, email')
          .in('id', userIds);
        userMap = new Map((users || []).map(u => [u.id, u]));
      }

      return data.map((row: any) => ({
        ...row,
        academic_programmes: Array.isArray(row.academic_programmes)
          ? row.academic_programmes[0]
          : row.academic_programmes,
        academic_cohorts: Array.isArray(row.academic_cohorts)
          ? row.academic_cohorts[0]
          : row.academic_cohorts,
        user: row.user_id ? userMap.get(row.user_id) : null,
      })) as InstitutionalEnrolmentItem[];
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch enrolments';
      setError(msg);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Create a new pre-enrolled student record in student_enrolments roster
   */
  const createEnrolment = useCallback(async (params: {
    official_email: string;
    roll_number: string;
    programme_id: string;
    cohort_id: string;
    current_semester: number;
  }): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const adminId = authData.user?.id;

      const { error: insErr } = await supabase
        .from('student_enrolments')
        .insert({
          official_email: params.official_email.trim().toLowerCase(),
          roll_number: params.roll_number.trim().toUpperCase(),
          programme_id: params.programme_id,
          cohort_id: params.cohort_id,
          current_semester: params.current_semester,
          is_institutionally_verified: true,
          verified_by_admin_id: adminId || null,
          verified_at: new Date().toISOString(),
          enrolment_status: 'ENROLLED',
        });

      if (insErr) throw insErr;
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create student roster record';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fetch academic reference hierarchy (institutes, programmes, cohorts)
   */
  const fetchAcademicReference = useCallback(async (): Promise<{
    institutes: AcademicInstitute[];
    programmes: AcademicProgramme[];
    cohorts: AcademicCohort[];
  }> => {
    try {
      const [instRes, progRes, cohortRes] = await Promise.all([
        supabase.from('academic_institutes').select('*').order('name'),
        supabase.from('academic_programmes').select('*').order('name'),
        supabase.from('academic_cohorts').select('*').order('admission_year', { ascending: false }),
      ]);

      return {
        institutes: (instRes.data || []) as unknown as AcademicInstitute[],
        programmes: (progRes.data || []) as unknown as AcademicProgramme[],
        cohorts: (cohortRes.data || []) as unknown as AcademicCohort[],
      };
    } catch (err: unknown) {
      console.error('Failed to load academic reference data:', err);
      return { institutes: [], programmes: [], cohorts: [] };
    }
  }, []);

  /**
   * Fetch administrative audit logs
   */
  const fetchAuditLogs = useCallback(async (params?: {
    search?: string;
    actionType?: string;
    targetEntity?: string;
    limit?: number;
  }): Promise<AdministrativeAuditLogItem[]> => {
    setLoading(true);
    setError(null);
    try {
      let query = supabase
        .from('administrative_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(params?.limit || 50);

      if (params?.actionType && params.actionType !== 'ALL') {
        query = query.eq('action_type', params.actionType);
      }

      if (params?.targetEntity && params.targetEntity !== 'ALL') {
        query = query.eq('target_entity', params.targetEntity);
      }

      const { data, error: qErr } = await query;
      if (qErr) throw qErr;

      if (!data || data.length === 0) return [];

      const actorIds = data.map(d => d.actor_id).filter(Boolean) as string[];
      let actorMap = new Map();
      if (actorIds.length > 0) {
        const { data: actors } = await supabase
          .from('users')
          .select('id, full_name, email')
          .in('id', actorIds);
        actorMap = new Map((actors || []).map(a => [a.id, a]));
      }

      // Resolve target user identities
      const directUserTargetIds = new Set<string>();
      const verifTargetIds: string[] = [];
      const enrolTargetIds: string[] = [];

      for (const row of data) {
        if (!row.target_id) continue;
        if (row.target_entity === 'users') {
          directUserTargetIds.add(row.target_id);
        } else if (row.target_entity === 'alumni_verifications') {
          verifTargetIds.push(row.target_id);
        } else if (row.target_entity === 'student_enrolments') {
          enrolTargetIds.push(row.target_id);
        }
      }

      const entityToUserIdMap = new Map<string, string>();

      if (verifTargetIds.length > 0) {
        const { data: verifs } = await supabase
          .from('alumni_verifications')
          .select('id, user_id')
          .in('id', verifTargetIds);
        (verifs || []).forEach(v => {
          if (v.user_id) {
            entityToUserIdMap.set(v.id, v.user_id);
            directUserTargetIds.add(v.user_id);
          }
        });
      }

      if (enrolTargetIds.length > 0) {
        const { data: enrols } = await supabase
          .from('student_enrolments')
          .select('id, user_id')
          .in('id', enrolTargetIds);
        (enrols || []).forEach(e => {
          if (e.user_id) {
            entityToUserIdMap.set(e.id, e.user_id);
            directUserTargetIds.add(e.user_id);
          }
        });
      }

      let userDetailsMap = new Map<string, { id: string; full_name: string; email: string; role?: string }>();
      const allUserIds = Array.from(directUserTargetIds);
      if (allUserIds.length > 0) {
        const { data: userRecords } = await supabase
          .from('users')
          .select('id, full_name, email, role')
          .in('id', allUserIds);
        userDetailsMap = new Map((userRecords || []).map(u => [u.id, u]));
      }

      let results: AdministrativeAuditLogItem[] = data.map(row => {
        let targetUser: { id: string; full_name: string; email: string; role?: string } | null = null;
        if (row.target_id) {
          if (row.target_entity === 'users') {
            targetUser = userDetailsMap.get(row.target_id) || null;
          } else {
            const mappedUserId = entityToUserIdMap.get(row.target_id);
            if (mappedUserId) {
              targetUser = userDetailsMap.get(mappedUserId) || null;
            }
          }
        }

        return {
          ...row,
          metadata: row.metadata as Record<string, unknown> | null,
          actor: row.actor_id ? actorMap.get(row.actor_id) : null,
          target_user: targetUser,
        };
      });

      if (params?.search && params.search.trim()) {
        const s = params.search.trim().toLowerCase();
        results = results.filter(item => 
          item.action_type.toLowerCase().includes(s) ||
          item.target_entity.toLowerCase().includes(s) ||
          (item.actor?.full_name && item.actor.full_name.toLowerCase().includes(s)) ||
          (item.actor?.email && item.actor.email.toLowerCase().includes(s)) ||
          (item.target_user?.full_name && item.target_user.full_name.toLowerCase().includes(s)) ||
          (item.target_user?.email && item.target_user.email.toLowerCase().includes(s)) ||
          (item.target_id && item.target_id.toLowerCase().includes(s))
        );
      }

      return results;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch audit logs';
      setError(msg);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fetch real-time academic hierarchy batch analytics
   */
  const fetchBatchAnalytics = useCallback(async (): Promise<AcademicHierarchyBatchAnalytics[]> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: rpcErr } = await supabase.rpc('admin_get_academic_hierarchy_batch_analytics');
      if (rpcErr) throw rpcErr;
      return (data || []) as unknown as AcademicHierarchyBatchAnalytics[];
    } catch (err: unknown) {
      const diag = extractAdminError(err, 'Failed to fetch academic hierarchy batch analytics');
      setError(diag.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fetch batch members (students and alumni) for a specific cohort / programme / batch
   */
  const fetchBatchMembers = useCallback(async (params?: {
    cohortId?: string;
    programmeId?: string;
    admissionYear?: number;
    role?: 'ALL' | 'STUDENT' | 'ALUMNI';
    search?: string;
  }): Promise<BatchMember[]> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: rpcErr } = await supabase.rpc('admin_get_batch_members', {
        p_cohort_id: params?.cohortId || null,
        p_programme_id: params?.programmeId || null,
        p_admission_year: params?.admissionYear || null,
        p_role: params?.role || 'ALL',
        p_search: params?.search?.trim() || '',
      });
      if (rpcErr) throw rpcErr;
      return (data || []) as unknown as BatchMember[];
    } catch (err: unknown) {
      const diag = extractAdminError(err, 'Failed to fetch batch members');
      setError(diag.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Preview the next sequence and suggested roll number for a programme and admission year
   */
  const getNextRollNumber = useCallback(async (
    programmeId: string,
    admissionYear: number
  ): Promise<NextRollNumberResponse | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: rpcErr } = await supabase.rpc('admin_get_next_roll_number', {
        p_programme_id: programmeId,
        p_admission_year: admissionYear,
      });
      if (rpcErr) throw rpcErr;
      return data as unknown as NextRollNumberResponse;
    } catch (err: unknown) {
      const diag = extractAdminError(err, 'Failed to compute next roll number');
      setError(diag.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Atomically allocate and reserve the next roll number in the sequence
   */
  const allocateNextRollNumber = useCallback(async (
    programmeId: string,
    admissionYear: number
  ): Promise<AllocateRollNumberResponse | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: rpcErr } = await supabase.rpc('admin_allocate_next_roll_number', {
        p_programme_id: programmeId,
        p_admission_year: admissionYear,
      });
      if (rpcErr) throw rpcErr;
      return data as unknown as AllocateRollNumberResponse;
    } catch (err: unknown) {
      const diag = extractAdminError(err, 'Failed to allocate roll number sequence');
      setError(diag.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    fetchMetrics,
    fetchUsers,
    fetchUserDetails,
    suspendUser,
    reinstateUser,
    fetchVerifications,
    approveVerification,
    rejectVerification,
    verifyStudentEnrolment,
    getVerificationDocumentUrl,
    fetchEnrolments,
    createEnrolment,
    fetchAcademicReference,
    fetchAuditLogs,
    fetchBatchAnalytics,
    fetchBatchMembers,
    getNextRollNumber,
    allocateNextRollNumber,
  };
};
