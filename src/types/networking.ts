import type { Database } from './database.types';

export type UserRole = Database['public']['Enums']['user_role'];
export type ConnectionRequestStatus = Database['public']['Enums']['connection_request_status'];

export interface SkillItem {
  id: string;
  name: string;
  domain?: string;
}

export interface DirectoryProfile {
  id: string;
  full_name: string;
  role: UserRole;
  headline: string | null;
  bio: string | null;
  avatar_storage_path: string | null;
  avatar_url?: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  portfolio_url: string | null;
  timezone: string;
  created_at: string;
  skills: SkillItem[];
  connectionStatus?: 'NONE' | 'PENDING_SENT' | 'PENDING_RECEIVED' | 'ACCEPTED' | 'SELF';
  connectionRequestId?: string;
  connectionId?: string;
}

export interface ConnectionRequestItem {
  id: string;
  sender_id: string;
  recipient_id: string;
  personal_note: string | null;
  status: ConnectionRequestStatus;
  created_at: string;
  responded_at: string | null;
  sender?: {
    id: string;
    full_name: string;
    headline: string | null;
    avatar_storage_path: string | null;
    role: UserRole;
  };
  recipient?: {
    id: string;
    full_name: string;
    headline: string | null;
    avatar_storage_path: string | null;
    role: UserRole;
  };
}

export interface ConnectionItem {
  id: string;
  user_one_id: string;
  user_two_id: string;
  created_at: string;
  partner: {
    id: string;
    full_name: string;
    headline: string | null;
    bio: string | null;
    avatar_storage_path: string | null;
    role: UserRole;
  };
  contactSharing?: {
    share_email: boolean;
    share_phone: boolean;
  };
}

export interface BlockedUserItem {
  id: string;
  blocked_id: string;
  created_at: string;
  user: {
    id: string;
    full_name: string;
    headline: string | null;
    role: UserRole;
  };
}

export interface UserContactDetails {
  user_id: string;
  full_name: string;
  email: string | null;
  phone_number: string | null;
  access_granted_reason: string;
}
