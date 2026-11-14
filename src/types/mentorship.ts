import type { Database } from './database.types';

export type MentorshipRequestStatus = Database['public']['Enums']['mentorship_request_status'];
export type SessionStatus = Database['public']['Enums']['session_status'] | 'AWAITING_COMPLETION';

export interface MentorProfile {
  id: string;
  user_id: string;
  is_accepting_mentees: boolean;
  max_active_mentees: number;
  mentorship_topics: string[];
  custom_intro: string | null;
  average_rating: number;
  total_reviews: number;
  created_at: string;
  updated_at: string;
  // Joined user details
  user?: {
    id: string;
    full_name: string;
    headline: string | null;
    bio: string | null;
    avatar_storage_path: string | null;
    timezone: string;
    linkedin_url: string | null;
    github_url: string | null;
    portfolio_url: string | null;
    skills?: Array<{ id: string; name: string }>;
  };
}

export interface MentorAvailability {
  id: string;
  mentor_id: string;
  day_of_week: number; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  start_time: string; // e.g. "14:00:00"
  end_time: string; // e.g. "17:00:00"
  is_active: boolean;
  created_at: string;
}

export interface MentorshipRequest {
  id: string;
  student_id: string;
  mentor_id: string;
  topic: string;
  goals: string;
  proposed_duration_weeks: number;
  status: MentorshipRequestStatus;
  mentor_response_note: string | null;
  created_at: string;
  responded_at: string | null;
  // Joined details
  student?: {
    id: string;
    full_name: string;
    headline: string | null;
    avatar_storage_path: string | null;
    timezone: string;
  };
  mentor?: {
    id: string;
    user_id: string;
    full_name: string;
    headline: string | null;
    avatar_storage_path: string | null;
    timezone: string;
  };
}

export interface MentorshipSession {
  id: string;
  mentorship_request_id: string | null;
  mentor_id: string;
  student_id: string;
  scheduled_start_at: string;
  scheduled_end_at: string;
  meeting_link: string | null;
  status: SessionStatus;
  cancellation_reason: string | null;
  completed_at?: string | null;
  completed_by?: string | null;
  created_at: string;
  updated_at: string;
  // Joined details
  student?: {
    id: string;
    full_name: string;
    headline: string | null;
    avatar_storage_path: string | null;
    timezone: string;
  };
  mentor?: {
    id: string;
    user_id: string;
    full_name: string;
    headline: string | null;
    avatar_storage_path: string | null;
    timezone: string;
  };
  feedback?: SessionFeedback | null;
}

export interface SessionFeedback {
  id: string;
  session_id: string;
  student_id: string;
  mentor_id: string;
  rating: number; // 1 to 5
  communication_rating?: number | null;
  helpfulness_rating?: number | null;
  relevance_rating?: number | null;
  feedback_text: string | null;
  suggestions?: string | null;
  is_public: boolean;
  submitted_at: string;
  student_name?: string;
}

export interface SessionStatusHistoryItem {
  id: string;
  session_id: string;
  previous_status: SessionStatus | null;
  new_status: SessionStatus;
  changed_by_user_id: string;
  reason: string | null;
  changed_at: string;
}

export interface AvailableBookingSlot {
  startIso: string;
  endIso: string;
  displayTime: string;
  displayDate: string;
  dayOfWeek: number;
}
