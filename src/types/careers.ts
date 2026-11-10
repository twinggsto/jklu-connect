// ============================================================================
// JKLU CONNECT — Milestone 5 (M5): Careers & Referrals Types
// File: src/types/careers.ts
// ============================================================================

export type OpportunityType =
  | 'INTERNSHIP'
  | 'FULL_TIME'
  | 'PART_TIME'
  | 'RESEARCH_PROJECT'
  | 'CO_OP';

export type OpportunityStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED_PUBLISHED'
  | 'CHANGES_REQUESTED'
  | 'REJECTED'
  | 'CLOSED'
  | 'EXPIRED';

export type JobApplicationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'SHORTLISTED'
  | 'DECLINED'
  | 'WITHDRAWN'
  | 'CLOSED_EXPIRED';

export type ReferralStatus =
  | 'REQUESTED'
  | 'REVIEWING'
  | 'ACCEPTED'
  | 'SUBMITTED_TO_EMPLOYER'
  | 'EMPLOYER_ACCEPTED'
  | 'HIRED'
  | 'DECLINED'
  | 'WITHDRAWN'
  | 'REJECTED_BY_EMPLOYER'
  | 'EXPIRED';

export interface OpportunityCreator {
  id: string;
  full_name: string;
  email: string;
  role: string;
  headline?: string;
  avatar_url?: string;
  avatar_storage_path?: string;
}

export interface Opportunity {
  id: string;
  creator_id: string;
  title: string;
  organization: string;
  location: string;
  opportunity_type: OpportunityType;
  description: string;
  requirements: string;
  application_deadline: string;
  external_apply_url?: string | null;
  referral_available: boolean;
  max_referral_slots: number;
  status: OpportunityStatus;
  rejection_reason?: string | null;
  approved_by_admin_id?: string | null;
  approved_at?: string | null;
  created_at: string;
  updated_at: string;
  creator?: OpportunityCreator;
  active_referrals_count?: number;
}

export interface JobApplication {
  id: string;
  opportunity_id: string;
  applicant_id: string;
  reviewer_id?: string | null;
  resume_storage_path: string;
  cover_note?: string | null;
  status: JobApplicationStatus;
  reviewed_at?: string | null;
  created_at: string;
  updated_at: string;
  opportunity?: Opportunity;
  applicant?: {
    id: string;
    full_name: string;
    email: string;
    role: string;
  };
}

export interface ReferralInternalNote {
  id: string;
  referral_id: string;
  author_id: string;
  note_text: string;
  created_at: string;
}

export interface ReferralStatusHistoryItem {
  id: string;
  referral_id: string;
  previous_status: ReferralStatus | null;
  new_status: ReferralStatus;
  changed_by_user_id: string;
  notes?: string | null;
  changed_at: string;
}

export interface ReferralRequest {
  id: string;
  opportunity_id: string;
  student_id: string;
  alumni_id: string;
  resume_storage_path: string;
  statement_of_purpose: string;
  status: ReferralStatus;
  public_response_note?: string | null;
  responded_at?: string | null;
  created_at: string;
  updated_at: string;
  opportunity?: Opportunity;
  student?: {
    id: string;
    full_name: string;
    email: string;
  };
  alumni?: {
    id: string;
    full_name: string;
    email: string;
  };
  internal_notes?: ReferralInternalNote[];
  history?: ReferralStatusHistoryItem[];
}
