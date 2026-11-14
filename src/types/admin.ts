import type { Database } from './database.types';

export type UserRole = Database['public']['Enums']['user_role'];
export type AccountStatus = Database['public']['Enums']['account_status'];
export type VerificationStatus = Database['public']['Enums']['verification_status'];
export type LifecycleEventType = Database['public']['Enums']['lifecycle_event_type'];

export interface AdminDashboardMetrics {
  total_users: number;
  student_count: number;
  alumni_count: number;
  admin_count: number;
  active_users: number;
  suspended_users: number;
  pending_verifications: number;
  pending_alumni_verifications?: number;
  pending_student_enrolments?: number;
  pending_email_verifications?: number;
  pending_opportunities: number;
  total_opportunities: number;
  total_applications: number;
  total_referrals: number;
  total_sessions: number;
  total_audit_events: number;
}

export interface AdminUserListItem {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  account_status: AccountStatus;
  is_active: boolean;
  avatar_storage_path: string | null;
  headline: string | null;
  phone_number: string | null;
  created_at: string;
  updated_at: string;
  student_enrolments?: {
    roll_number: string;
    official_email: string | null;
    is_institutionally_verified: boolean;
    current_semester: number;
    academic_programmes?: {
      name: string;
      code: string;
    } | null;
  }[];
  alumni_verifications?: {
    claimed_roll_number: string;
    claimed_graduation_year: number;
    verification_status: VerificationStatus;
  } | null;
}

export interface AdminUserDetails extends AdminUserListItem {
  bio: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  portfolio_url: string | null;
  timezone: string;
  email_verified_at?: string | null;
  matching_roster_records?: {
    id: string;
    roll_number: string;
    official_email: string | null;
    is_institutionally_verified: boolean;
    current_semester: number;
    user_id: string | null;
    verification_source?: 'ROSTER' | 'MANUAL_ADMIN';
    verification_reason?: string | null;
    academic_programmes?: {
      id: string;
      name: string;
      code: string;
    } | null;
  }[];
  directory_visibility_consent?: boolean;
  location_visibility_consent?: boolean;
  current_city?: string | null;
  connections_count?: number;
  mentorship_count?: number;
  applications_count?: number;
  mentor_profile?: {
    is_active: boolean;
    max_mentees: number;
    bio?: string;
    topics?: string[];
  } | null;
  lifecycle_events: {
    id: string;
    event_type: LifecycleEventType | null;
    previous_status: AccountStatus | null;
    new_status: AccountStatus | null;
    trigger_reason: string | null;
    created_at: string;
    actor_id: string | null;
  }[];
}

export interface PendingVerificationItem {
  id: string;
  user_id: string;
  document_storage_path: string;
  document_sha256: string;
  claimed_roll_number: string;
  claimed_graduation_year: number;
  verification_status: VerificationStatus;
  rejection_reason?: string | null;
  reviewed_at?: string | null;
  created_at: string;
  user?: {
    id: string;
    full_name: string;
    email: string;
    account_status: AccountStatus;
  };
  programme?: {
    id: string;
    name: string;
    code: string;
  };
}

export interface InstitutionalEnrolmentItem {
  id: string;
  user_id: string | null;
  official_email: string | null;
  roll_number: string;
  current_semester: number;
  enrolment_status: string;
  is_institutionally_verified: boolean;
  verification_source?: 'ROSTER' | 'MANUAL_ADMIN';
  verification_reason?: string | null;
  verified_at: string | null;
  created_at: string;
  academic_programmes?: {
    id: string;
    name: string;
    code: string;
  } | null;
  academic_cohorts?: {
    id: string;
    cohort_label: string;
    admission_year: number;
  } | null;
  user?: {
    full_name: string;
    email: string;
  } | null;
}

export interface AcademicInstitute {
  id: string;
  code: string;
  name: string;
}

export interface AcademicProgramme {
  id: string;
  institute_id: string;
  code: string;
  name: string;
  degree_level?: string;
  duration_semesters: number;
  verification_status: string;
}

export interface AcademicCohort {
  id: string;
  programme_id: string;
  cohort_label: string;
  admission_year: number;
  expected_graduation_year?: number;
}

export interface AcademicHierarchyBatchAnalytics {
  cohort_id: string;
  admission_year: number;
  expected_graduation_year: number;
  cohort_label: string;
  programme_id: string;
  programme_code: string;
  programme_name: string;
  duration_semesters: number;
  institute_id: string;
  institute_code: string;
  institute_name: string;
  registered_students: number;
  verified_students: number;
  pending_students: number;
  rejected_or_suspended_students: number;
  unlinked_roster_count: number;
  active_alumni: number;
  pending_alumni: number;
  total_unique_members: number;
}

export interface BatchMember {
  user_id: string | null;
  role: 'STUDENT' | 'ALUMNI';
  full_name: string | null;
  email: string | null;
  roll_number: string;
  programme_id: string;
  programme_code: string;
  programme_name: string;
  institute_code: string;
  cohort_id: string | null;
  admission_year: number | null;
  graduation_year: number | null;
  current_semester: number | null;
  status: string;
  is_verified: boolean;
  verification_source: string | null;
  account_status: AccountStatus | null;
  avatar_storage_path: string | null;
  created_at: string;
}

export interface NextRollNumberResponse {
  programme_id: string;
  programme_code: string;
  programme_name: string;
  admission_year: number;
  prefix: string;
  next_sequence: number;
  suggested_roll_number: string;
}

export interface AllocateRollNumberResponse {
  success: boolean;
  roll_number: string;
  programme_id: string;
  admission_year: number;
  sequence: number;
}

export interface AdministrativeAuditLogItem {
  id: string;
  actor_id: string | null;
  action_type: string;
  target_entity: string;
  target_id: string | null;
  metadata: Record<string, unknown> | null;
  ip_address: unknown;
  user_agent: string | null;
  created_at: string;
  actor?: {
    full_name: string;
    email: string;
  } | null;
  target_user?: {
    id: string;
    full_name: string;
    email: string;
    role?: string;
  } | null;
}
