import type { User, Session } from '@supabase/supabase-js';
import type { Database } from './database.types';

export type UserRole = Database['public']['Enums']['user_role'];
export type AccountStatus = Database['public']['Enums']['account_status'];
export type VerificationStatus = Database['public']['Enums']['verification_status'];

export type UserProfile = Database['public']['Tables']['users']['Row'] & {
  current_city?: string | null;
  location_visibility_consent?: boolean | null;
  company?: string | null;
  degree?: string | null;
  projects?: string | null;
  experience?: string | null;
  achievements?: string | null;
  mentorship_interests?: string | null;
};

export type StudentEnrolment = Database['public']['Tables']['student_enrolments']['Row'] & {
  academic_programmes?: Database['public']['Tables']['academic_programmes']['Row'] | null;
  academic_cohorts?: Database['public']['Tables']['academic_cohorts']['Row'] | null;
};

export type AlumniVerification = Database['public']['Tables']['alumni_verifications']['Row'] & {
  academic_programmes?: Database['public']['Tables']['academic_programmes']['Row'] | null;
};

export type AalLevel = 'aal1' | 'aal2' | null;

export interface AuthState {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  studentEnrolment: StudentEnrolment | null;
  alumniVerification: AlumniVerification | null;
  aalLevel: AalLevel;
  nextAalLevel: AalLevel;
  isLoading: boolean;
  error: string | null;
}
