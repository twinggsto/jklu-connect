// ============================================================================
// JKLU CONNECT — Milestone 5 (M5): Careers & Referrals State Hook
// File: src/hooks/useCareers.ts
// ============================================================================

import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import {
  Opportunity,
  OpportunityType,
  OpportunityStatus,
  JobApplication,
  JobApplicationStatus,
  ReferralRequest,
  ReferralStatus,
  ReferralInternalNote,
  ReferralStatusHistoryItem,
} from '../types/careers';

export const useCareers = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --------------------------------------------------------------------------
  // Storage Helper: Upload Resume & Get Signed URL
  // --------------------------------------------------------------------------
  const uploadResume = useCallback(
    async (file: File): Promise<string> => {
      if (!user) throw new Error('Authentication required to upload resume');

      // 1. Enforce 2 MB size limit
      const MAX_SIZE = 2 * 1024 * 1024;
      if (file.size > MAX_SIZE) {
        throw new Error('Resume file exceeds the 2 MB maximum size limit.');
      }

      // 2. Enforce PDF MIME type
      if (file.type !== 'application/pdf') {
        throw new Error('Only PDF documents (.pdf) are accepted.');
      }

      const fileExt = 'pdf';
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('application-resumes')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Failed to upload resume: ${uploadError.message}`);
      }

      return filePath;
    },
    [user]
  );

  const getResumeDownloadUrl = useCallback(
    async (resumeStoragePath: string): Promise<string> => {
      // Strip 'application-resumes/' prefix if present
      const cleanPath = resumeStoragePath.replace(/^application-resumes\//, '');
      const { data, error } = await supabase.storage
        .from('application-resumes')
        .createSignedUrl(cleanPath, 900); // 15-minute TTL

      if (error || !data?.signedUrl) {
        throw new Error(`Could not generate secure download link: ${error?.message || 'Unknown error'}`);
      }
      return data.signedUrl;
    },
    []
  );

  // --------------------------------------------------------------------------
  // Opportunity Discovery & Listing
  // --------------------------------------------------------------------------
  const loadPublishedOpportunities = useCallback(
    async (filters?: { search?: string; type?: string; location?: string }): Promise<Opportunity[]> => {
      setLoading(true);
      setError(null);
      try {
        let query = supabase
          .from('opportunities')
          .select(`
            *,
            creator:users!opportunities_creator_id_fkey(id, full_name, email, role, headline, avatar_storage_path)
          `)
          .eq('status', 'APPROVED_PUBLISHED')
          .order('created_at', { ascending: false });

        if (filters?.type && filters.type !== 'ALL') {
          query = query.eq('opportunity_type', filters.type as OpportunityType);
        }

        if (filters?.location && filters.location.trim().length > 0) {
          query = query.ilike('location', `%${filters.location.trim()}%`);
        }

        if (filters?.search && filters.search.trim().length > 0) {
          const s = filters.search.trim();
          query = query.or(`title.ilike.%${s}%,organization.ilike.%${s}%,description.ilike.%${s}%,requirements.ilike.%${s}%`);
        }

        const { data, error: queryErr } = await query;
        if (queryErr) throw queryErr;

        return (data || []) as unknown as Opportunity[];
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to load opportunities';
        setError(msg);
        return [];
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const loadMyCreatedOpportunities = useCallback(async (): Promise<Opportunity[]> => {
    if (!user) return [];
    setLoading(true);
    setError(null);
    try {
      const { data, error: queryErr } = await supabase
        .from('opportunities')
        .select('*')
        .eq('creator_id', user.id)
        .order('created_at', { ascending: false });

      if (queryErr) throw queryErr;
      return (data || []) as Opportunity[];
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load your posted opportunities';
      setError(msg);
      return [];
    } finally {
      setLoading(false);
    }
  }, [user]);

  const loadPendingOpportunities = useCallback(async (): Promise<Opportunity[]> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: queryErr } = await supabase
        .from('opportunities')
        .select(`
          *,
          creator:users!opportunities_creator_id_fkey(id, full_name, email, role, headline, avatar_storage_path)
        `)
        .in('status', ['PENDING_APPROVAL', 'CHANGES_REQUESTED'])
        .order('created_at', { ascending: false });

      if (queryErr) throw queryErr;
      return (data || []) as unknown as Opportunity[];
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load pending moderation opportunities';
      setError(msg);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // --------------------------------------------------------------------------
  // Opportunity Creator & Moderation Operations
  // --------------------------------------------------------------------------
  const createOpportunity = useCallback(
    async (payload: {
      title: string;
      organization: string;
      location: string;
      opportunity_type: OpportunityType;
      description: string;
      requirements: string;
      application_deadline: string;
      external_apply_url?: string;
      referral_available: boolean;
      max_referral_slots: number;
    }): Promise<Opportunity> => {
      if (!user) throw new Error('Authentication required');
      setLoading(true);
      setError(null);
      try {
        const { data, error: insertErr } = await supabase
          .from('opportunities')
          .insert({
            creator_id: user.id,
            title: payload.title.trim(),
            organization: payload.organization.trim(),
            location: payload.location.trim(),
            opportunity_type: payload.opportunity_type,
            description: payload.description.trim(),
            requirements: payload.requirements.trim(),
            application_deadline: payload.application_deadline,
            external_apply_url: payload.external_apply_url?.trim() || null,
            referral_available: payload.referral_available,
            max_referral_slots: payload.max_referral_slots,
            status: 'PENDING_APPROVAL',
          })
          .select()
          .single();

        if (insertErr) throw insertErr;
        return data as Opportunity;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to submit opportunity';
        setError(msg);
        throw new Error(msg);
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  const updateOpportunity = useCallback(
    async (
      opportunityId: string,
      payload: Partial<{
        title: string;
        organization: string;
        location: string;
        opportunity_type: OpportunityType;
        description: string;
        requirements: string;
        application_deadline: string;
        external_apply_url?: string;
        referral_available: boolean;
        max_referral_slots: number;
      }>
    ): Promise<Opportunity> => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: updateErr } = await supabase
          .from('opportunities')
          .update(payload)
          .eq('id', opportunityId)
          .select()
          .single();

        if (updateErr) throw updateErr;
        return data as Opportunity;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to update opportunity';
        setError(msg);
        throw new Error(msg);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const resubmitOpportunity = useCallback(
    async (opportunityId: string): Promise<Opportunity> => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: rpcErr } = await supabase.rpc('resubmit_opportunity', {
          p_opportunity_id: opportunityId,
        });

        if (rpcErr) throw rpcErr;
        return (data as unknown) as Opportunity;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to resubmit opportunity';
        setError(msg);
        throw new Error(msg);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const closeOpportunity = useCallback(
    async (opportunityId: string): Promise<Opportunity> => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: updateErr } = await supabase
          .from('opportunities')
          .update({ status: 'CLOSED' })
          .eq('id', opportunityId)
          .select()
          .single();

        if (updateErr) throw updateErr;
        return data as Opportunity;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to close opportunity';
        setError(msg);
        throw new Error(msg);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const moderateOpportunity = useCallback(
    async (
      opportunityId: string,
      decision: OpportunityStatus,
      moderationNotes?: string
    ): Promise<Opportunity> => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: rpcErr } = await supabase.rpc('moderate_opportunity', {
          p_opportunity_id: opportunityId,
          p_decision: decision,
          p_moderation_notes: moderationNotes?.trim() || undefined,
        });

        if (rpcErr) throw rpcErr;
        return (data as unknown) as Opportunity;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to moderate opportunity';
        setError(msg);
        throw new Error(msg);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // --------------------------------------------------------------------------
  // Direct Job Applications Workflow
  // --------------------------------------------------------------------------
  const loadMyApplications = useCallback(async (): Promise<JobApplication[]> => {
    if (!user) return [];
    setLoading(true);
    setError(null);
    try {
      const { data, error: queryErr } = await supabase
        .from('job_applications')
        .select(`
          *,
          opportunity:opportunities(id, title, organization, location, opportunity_type, status, application_deadline)
        `)
        .eq('applicant_id', user.id)
        .order('created_at', { ascending: false });

      if (queryErr) throw queryErr;
      return (data || []) as unknown as JobApplication[];
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load your applications';
      setError(msg);
      return [];
    } finally {
      setLoading(false);
    }
  }, [user]);

  const loadApplicationsForOpportunity = useCallback(
    async (opportunityId: string): Promise<JobApplication[]> => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: queryErr } = await supabase
          .from('job_applications')
          .select(`
            *,
            applicant:users!job_applications_applicant_id_fkey(id, full_name, email, role)
          `)
          .eq('opportunity_id', opportunityId)
          .order('created_at', { ascending: false });

        if (queryErr) throw queryErr;
        return (data || []) as unknown as JobApplication[];
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to load applications for opportunity';
        setError(msg);
        return [];
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const applyForJob = useCallback(
    async (
      opportunityId: string,
      resumeFile: File,
      coverNote?: string
    ): Promise<JobApplication> => {
      if (!user) throw new Error('Authentication required');
      setLoading(true);
      setError(null);
      try {
        // 1. Upload private resume
        const resumeStoragePath = await uploadResume(resumeFile);

        // 2. Insert application record
        const { data, error: insertErr } = await supabase
          .from('job_applications')
          .insert({
            opportunity_id: opportunityId,
            applicant_id: user.id,
            resume_storage_path: resumeStoragePath,
            cover_note: coverNote?.trim() || null,
            status: 'SUBMITTED',
          })
          .select()
          .single();

        if (insertErr) throw insertErr;
        return data as JobApplication;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to submit application';
        setError(msg);
        throw new Error(msg);
      } finally {
        setLoading(false);
      }
    },
    [user, uploadResume]
  );

  const withdrawApplication = useCallback(
    async (applicationId: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const { error: updateErr } = await supabase
          .from('job_applications')
          .update({ status: 'WITHDRAWN' })
          .eq('id', applicationId);

        if (updateErr) throw updateErr;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to withdraw application';
        setError(msg);
        throw new Error(msg);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const updateApplicationStatus = useCallback(
    async (applicationId: string, newStatus: JobApplicationStatus): Promise<JobApplication> => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: updateErr } = await supabase
          .from('job_applications')
          .update({
            status: newStatus,
            reviewed_at: new Date().toISOString(),
          })
          .eq('id', applicationId)
          .select()
          .single();

        if (updateErr) throw updateErr;
        return data as JobApplication;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to update application status';
        setError(msg);
        throw new Error(msg);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // --------------------------------------------------------------------------
  // Referral Requests Workflow (Independent of Applications)
  // --------------------------------------------------------------------------
  const loadMyReferralRequests = useCallback(async (): Promise<ReferralRequest[]> => {
    if (!user) return [];
    setLoading(true);
    setError(null);
    try {
      const { data, error: queryErr } = await supabase
        .from('referral_requests')
        .select(`
          *,
          opportunity:opportunities(id, title, organization, location, opportunity_type, status, application_deadline),
          alumni:users!referral_requests_alumni_id_fkey(id, full_name, email)
        `)
        .eq('student_id', user.id)
        .order('created_at', { ascending: false });

      if (queryErr) throw queryErr;
      return (data || []) as unknown as ReferralRequest[];
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load your referral requests';
      setError(msg);
      return [];
    } finally {
      setLoading(false);
    }
  }, [user]);

  const loadIncomingReferrals = useCallback(async (): Promise<ReferralRequest[]> => {
    if (!user) return [];
    setLoading(true);
    setError(null);
    try {
      const { data, error: queryErr } = await supabase
        .from('referral_requests')
        .select(`
          *,
          opportunity:opportunities(id, title, organization, location, opportunity_type, status, application_deadline),
          student:users!referral_requests_student_id_fkey(id, full_name, email)
        `)
        .eq('alumni_id', user.id)
        .order('created_at', { ascending: false });

      if (queryErr) throw queryErr;
      return (data || []) as unknown as ReferralRequest[];
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load incoming referral requests';
      setError(msg);
      return [];
    } finally {
      setLoading(false);
    }
  }, [user]);

  const requestReferral = useCallback(
    async (
      opportunityId: string,
      alumniId: string,
      resumeFile: File,
      statementOfPurpose: string
    ): Promise<ReferralRequest> => {
      if (!user) throw new Error('Authentication required');
      setLoading(true);
      setError(null);
      try {
        // 1. Upload private resume
        const resumeStoragePath = await uploadResume(resumeFile);

        // 2. Call request_job_referral RPC
        const { data, error: rpcErr } = await supabase.rpc('request_job_referral', {
          p_opportunity_id: opportunityId,
          p_alumni_id: alumniId,
          p_resume_storage_path: resumeStoragePath,
          p_statement_of_purpose: statementOfPurpose.trim(),
        });

        if (rpcErr) throw rpcErr;
        return (data as unknown) as ReferralRequest;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to submit referral request';
        setError(msg);
        throw new Error(msg);
      } finally {
        setLoading(false);
      }
    },
    [user, uploadResume]
  );

  const updateReferralStatus = useCallback(
    async (
      referralId: string,
      newStatus: ReferralStatus,
      notes?: string
    ): Promise<ReferralRequest> => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: rpcErr } = await supabase.rpc('update_referral_status', {
          p_referral_id: referralId,
          p_new_status: newStatus,
          p_notes: notes?.trim() || undefined,
        });

        if (rpcErr) throw rpcErr;
        return (data as unknown) as ReferralRequest;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to update referral status';
        setError(msg);
        throw new Error(msg);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const withdrawReferral = useCallback(
    async (referralId: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const { error: updateErr } = await supabase
          .from('referral_requests')
          .update({ status: 'WITHDRAWN' })
          .eq('id', referralId);

        if (updateErr) throw updateErr;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to withdraw referral request';
        setError(msg);
        throw new Error(msg);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const loadReferralHistory = useCallback(
    async (referralId: string): Promise<ReferralStatusHistoryItem[]> => {
      try {
        const { data, error: queryErr } = await supabase
          .from('referral_status_history')
          .select('*')
          .eq('referral_id', referralId)
          .order('changed_at', { ascending: true });

        if (queryErr) throw queryErr;
        return (data || []) as ReferralStatusHistoryItem[];
      } catch (err: unknown) {
        console.error('Failed to load referral history:', err);
        return [];
      }
    },
    []
  );

  const loadReferralInternalNotes = useCallback(
    async (referralId: string): Promise<ReferralInternalNote[]> => {
      try {
        const { data, error: queryErr } = await supabase
          .from('referral_internal_notes')
          .select('*')
          .eq('referral_id', referralId)
          .order('created_at', { ascending: false });

        if (queryErr) throw queryErr;
        return (data || []) as ReferralInternalNote[];
      } catch (err: unknown) {
        console.error('Failed to load internal notes:', err);
        return [];
      }
    },
    []
  );

  const addReferralInternalNote = useCallback(
    async (referralId: string, noteText: string): Promise<ReferralInternalNote> => {
      if (!user) throw new Error('Authentication required');
      try {
        const { data, error: insertErr } = await supabase
          .from('referral_internal_notes')
          .insert({
            referral_id: referralId,
            author_id: user.id,
            note_text: noteText.trim(),
          })
          .select()
          .single();

        if (insertErr) throw insertErr;
        return data as ReferralInternalNote;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to add internal note';
        throw new Error(msg);
      }
    },
    [user]
  );

  return {
    loading,
    error,
    uploadResume,
    getResumeDownloadUrl,
    loadPublishedOpportunities,
    loadMyCreatedOpportunities,
    loadPendingOpportunities,
    createOpportunity,
    updateOpportunity,
    resubmitOpportunity,
    closeOpportunity,
    moderateOpportunity,
    loadMyApplications,
    loadApplicationsForOpportunity,
    applyForJob,
    withdrawApplication,
    updateApplicationStatus,
    loadMyReferralRequests,
    loadIncomingReferrals,
    requestReferral,
    updateReferralStatus,
    withdrawReferral,
    loadReferralHistory,
    loadReferralInternalNotes,
    addReferralInternalNote,
  };
};
