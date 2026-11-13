import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { getAuthRedirectUrl } from '../lib/authRedirect';
import { queryClient } from '../lib/queryClient';
import type {
  AuthState,
  UserProfile,
  StudentEnrolment,
  AlumniVerification,
  AalLevel,
} from '../types/auth';

interface SignUpStudentParams {
  email: string;
  password: string;
  fullName: string;
  institutionalCategory?: 'IET' | 'IM' | 'IOD';
}

interface SignUpAlumniParams {
  email: string;
  password: string;
  fullName: string;
  rollNumber: string;
  programmeId: string;
  graduationYear: number;
  documentFile: File;
}

interface AuthContextValue extends AuthState {
  signIn: (email: string, password: string) => Promise<{ requiresMfa: boolean; factorId?: string }>;
  signUpStudent: (params: SignUpStudentParams) => Promise<{ user: User | null; session: Session | null }>;
  signUpAlumni: (params: SignUpAlumniParams) => Promise<{ user: User | null }>;
  signOut: () => Promise<void>;
  challengeAndVerifyTotp: (code: string, factorId?: string) => Promise<boolean>;
  refreshProfile: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Calculates SHA-256 hex string for a given File using Web Crypto API
 */
async function computeFileSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    profile: null,
    studentEnrolment: null,
    alumniVerification: null,
    aalLevel: null,
    nextAalLevel: null,
    isLoading: true,
    error: null,
  });

  const fetchUserData = useCallback(async (user: User, currentSession: Session | null) => {
    try {
      // 1. Check AAL levels
      let aalLevel: AalLevel = null;
      let nextAalLevel: AalLevel = null;
      try {
        const aalRes = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aalRes.data) {
          aalLevel = (aalRes.data.currentLevel as AalLevel) || 'aal1';
          nextAalLevel = (aalRes.data.nextLevel as AalLevel) || aalLevel;
        }
      } catch {
        // Default to aal1 if MFA query fails
        aalLevel = 'aal1';
      }

      // 2. Query public.users
      const { data: profileData, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (profileError) {
        console.warn('Error fetching profile:', profileError.message);
      }

      let studentEnrolment: StudentEnrolment | null = null;
      let alumniVerification: AlumniVerification | null = null;

      if (profileData) {
        if (profileData.role === 'STUDENT') {
          // Fetch student enrolment with programme and cohort
          const { data: enrolmentData } = await supabase
            .from('student_enrolments')
            .select(`
              *,
              academic_programmes (*),
              academic_cohorts (*)
            `)
            .eq('user_id', user.id)
            .maybeSingle();

          if (enrolmentData) {
            studentEnrolment = enrolmentData as unknown as StudentEnrolment;
          }
        } else if (profileData.role === 'ALUMNI') {
          // Fetch alumni verification record
          const { data: verificationData } = await supabase
            .from('alumni_verifications')
            .select(`
              *,
              academic_programmes (*)
            `)
            .eq('user_id', user.id)
            .maybeSingle();

          if (verificationData) {
            alumniVerification = verificationData as unknown as AlumniVerification;
          }
        }
      }

      setState({
        user,
        session: currentSession,
        profile: profileData || null,
        studentEnrolment,
        alumniVerification,
        aalLevel,
        nextAalLevel,
        isLoading: false,
        error: null,
      });
    } catch (err: unknown) {
      console.error('Failed to load user profile:', err);
      setState(prev => ({
        ...prev,
        user,
        session: currentSession,
        isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to load user profile',
      }));
    }
  }, []);

  // Initial session restoration and listener
  useEffect(() => {
    let mounted = true;

    async function initSession() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!mounted) return;

        if (session?.user) {
          await fetchUserData(session.user, session);
        } else {
          setState({
            user: null,
            session: null,
            profile: null,
            studentEnrolment: null,
            alumniVerification: null,
            aalLevel: null,
            nextAalLevel: null,
            isLoading: false,
            error: null,
          });
        }
      } catch (err) {
        if (!mounted) return;
        setState(prev => ({ ...prev, isLoading: false, error: 'Session restoration failed' }));
      }
    }

    initSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT' || !newSession?.user) {
        setState({
          user: null,
          session: null,
          profile: null,
          studentEnrolment: null,
          alumniVerification: null,
          aalLevel: null,
          nextAalLevel: null,
          isLoading: false,
          error: null,
        });
      } else if (newSession?.user) {
        // Defer fetchUserData to avoid re-entrant deadlock with GoTrueClient _acquireLock during MFA verify
        setTimeout(() => {
          if (mounted) {
            fetchUserData(newSession.user, newSession);
          }
        }, 0);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchUserData]);

  const refreshProfile = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await fetchUserData(session.user, session);
    }
  }, [fetchUserData]);

  const signIn = async (email: string, password: string) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setState(prev => ({ ...prev, isLoading: false, error: error.message }));
      throw error;
    }

    // Check MFA requirement
    const aalRes = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    const currentLevel = aalRes.data?.currentLevel || 'aal1';
    const nextLevel = aalRes.data?.nextLevel || currentLevel;
    const requiresMfa = currentLevel === 'aal1' && nextLevel === 'aal2';

    let factorId: string | undefined;
    if (requiresMfa) {
      const factorsRes = await supabase.auth.mfa.listFactors();
      const totpFactor = factorsRes.data?.totp.find(f => f.status === 'verified');
      factorId = totpFactor?.id;
    }

    if (data.user && !requiresMfa) {
      await fetchUserData(data.user, data.session);
    } else if (data.user && requiresMfa) {
      // User is authenticated at AAL1, requires elevation to AAL2
      setState(prev => ({
        ...prev,
        user: data.user,
        session: data.session,
        aalLevel: 'aal1',
        nextAalLevel: 'aal2',
        isLoading: false,
      }));
    }

    return { requiresMfa, factorId };
  };

  const challengeAndVerifyTotp = async (code: string, factorId?: string): Promise<boolean> => {
    let targetFactorId = factorId;
    if (!targetFactorId) {
      const factorsRes = await supabase.auth.mfa.listFactors();
      const verifiedFactor = factorsRes.data?.totp.find(f => f.status === 'verified');
      if (!verifiedFactor) {
        throw new Error('No verified TOTP factor found on account.');
      }
      targetFactorId = verifiedFactor.id;
    }

    const challengeRes = await supabase.auth.mfa.challenge({ factorId: targetFactorId });
    if (challengeRes.error) throw challengeRes.error;

    const { data, error } = await supabase.auth.mfa.verify({
      factorId: targetFactorId,
      challengeId: challengeRes.data.id,
      code,
    });

    if (error) {
      throw error;
    }

    if (data.user) {
      const { data: { session } } = await supabase.auth.getSession();
      await fetchUserData(data.user, session);
      return true;
    }
    return false;
  };

  const signUpStudent = async ({ email, password, fullName, institutionalCategory }: SignUpStudentParams) => {
    // Institutional domain validation: strictly require exact official @jklu.edu.in domain
    const trimmedEmail = email.trim().toLowerCase();
    const parts = trimmedEmail.split('@');
    if (parts.length !== 2 || !parts[0] || parts[1] !== 'jklu.edu.in') {
      throw new Error('Student registration is strictly restricted to institutional @jklu.edu.in email addresses.');
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));
    const redirectUrl = getAuthRedirectUrl('/login?verified=true');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
          app_role: 'STUDENT',
          institutional_category: institutionalCategory || 'IET',
        },
      },
    });

    if (error) {
      setState(prev => ({ ...prev, isLoading: false, error: error.message }));
      throw error;
    }

    setState(prev => ({ ...prev, isLoading: false }));
    return data;
  };

  const signUpAlumni = async ({
    email,
    password,
    fullName,
    rollNumber,
    programmeId,
    graduationYear,
    documentFile,
  }: SignUpAlumniParams) => {
    if (!documentFile) {
      throw new Error('A verification document (Student ID or Degree certificate scan) is required.');
    }
    if (documentFile.size > 5 * 1024 * 1024) {
      throw new Error('Verification document file size must not exceed 5 MB.');
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    // 1. Calculate document SHA-256
    const docHash = await computeFileSha256(documentFile);

    // 2. Perform Supabase Auth signup
    const redirectUrl = getAuthRedirectUrl('/login?verified=true');
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
          app_role: 'ALUMNI',
        },
      },
    });

    if (authError || !authData.user) {
      setState(prev => ({ ...prev, isLoading: false, error: authError?.message || 'Registration failed' }));
      throw authError || new Error('Registration failed');
    }

    const userId = authData.user.id;
    const fileExt = documentFile.name.split('.').pop() || 'pdf';
    const filePath = `${userId}/${Date.now()}_document.${fileExt}`;

    // 3. Upload verification document to storage bucket
    const { error: uploadError } = await supabase.storage
      .from('verification-documents')
      .upload(filePath, documentFile, {
        contentType: documentFile.type || 'application/pdf',
        upsert: true,
      });

    if (uploadError) {
      console.error('Failed to upload verification document:', uploadError);
      // Even if upload failed due to session, document path record can be stored
    }

    // 4. Insert into alumni_verifications
    const { error: insertError } = await supabase
      .from('alumni_verifications')
      .insert({
        user_id: userId,
        document_storage_path: filePath,
        document_sha256: docHash,
        claimed_programme_id: programmeId,
        claimed_graduation_year: graduationYear,
        claimed_roll_number: rollNumber,
        verification_status: 'SUBMITTED',
      });

    if (insertError) {
      console.warn('Verification record insertion notice:', insertError.message);
    }

    setState(prev => ({ ...prev, isLoading: false }));
    return { user: authData.user };
  };

  const signOut = async () => {
    setState(prev => ({ ...prev, isLoading: true }));
    try {
      // Clear all active Realtime subscriptions and React Query caches to prevent session leaks
      await supabase.removeAllChannels();
      queryClient.clear();
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Error during sign out:', err);
    } finally {
      setState({
        user: null,
        session: null,
        profile: null,
        studentEnrolment: null,
        alumniVerification: null,
        aalLevel: null,
        nextAalLevel: null,
        isLoading: false,
        error: null,
      });
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!state.user) throw new Error('Not authenticated');

    // Strip protected system columns to prevent database trigger rejection
    const {
      id: _id,
      role: _role,
      account_status: _status,
      email: _email,
      is_active: _active,
      created_at: _created,
      updated_at: _updated,
      ...safeUpdates
    } = updates;

    const { error } = await (supabase
      .from('users') as any)
      .update({
        ...safeUpdates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', state.user.id);

    if (error) {
      throw error;
    }

    // Keep auth user_metadata in sync so stale metadata never reverts user edits
    if (updates.full_name) {
      try {
        await supabase.auth.updateUser({
          data: { full_name: updates.full_name.trim() },
        });
      } catch (authErr) {
        console.warn('Syncing auth metadata full_name notice:', authErr);
      }
    }

    queryClient.invalidateQueries();
    await refreshProfile();
  };

  const value: AuthContextValue = {
    ...state,
    signIn,
    signUpStudent,
    signUpAlumni,
    signOut,
    challengeAndVerifyTotp,
    refreshProfile,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
