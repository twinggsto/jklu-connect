import fs from 'fs';
import path from 'path';

const catalog = JSON.parse(fs.readFileSync('C:\\Users\\techs\\.gemini\\antigravity\\scratch\\Alumini\\scripts\\db_catalog_summary.json', 'utf8'));

// Categorize entities into Modules A-G
const moduleAssignments = {
  // Module A: User & Identity Management
  users: { module: 'Module A: User & Identity Management', type: 'Strong Entity', chen: 'USERS' },
  user_emails: { module: 'Module A: User & Identity Management', type: 'Weak Entity', chen: 'USER_EMAILS' },
  domains: { module: 'Module A: User & Identity Management', type: 'Strong Entity', chen: 'DOMAINS' },
  skills: { module: 'Module A: User & Identity Management', type: 'Strong Entity', chen: 'SKILLS' },
  profile_skills: { module: 'Module A: User & Identity Management', type: 'Associative Entity', chen: 'PROFILE_SKILLS' },
  profile_directory_view: { module: 'Module A: User & Identity Management', type: 'Derived View', chen: 'PROFILE_DIRECTORY_VIEW' },

  // Module B: Academic Hierarchy & Enrollment
  academic_institutes: { module: 'Module B: Academic Hierarchy & Enrollment', type: 'Strong Entity', chen: 'ACADEMIC_INSTITUTES' },
  academic_programmes: { module: 'Module B: Academic Hierarchy & Enrollment', type: 'Strong Entity', chen: 'ACADEMIC_PROGRAMMES' },
  programme_versions: { module: 'Module B: Academic Hierarchy & Enrollment', type: 'Weak Entity', chen: 'PROGRAMME_VERSIONS' },
  academic_cohorts: { module: 'Module B: Academic Hierarchy & Enrollment', type: 'Strong Entity', chen: 'ACADEMIC_COHORTS' },
  student_enrolments: { module: 'Module B: Academic Hierarchy & Enrollment', type: 'Strong Entity', chen: 'STUDENT_ENROLMENTS' },
  alumni_verifications: { module: 'Module B: Academic Hierarchy & Enrollment', type: 'Strong Entity', chen: 'ALUMNI_VERIFICATIONS' },
  roll_number_sequences: { module: 'Module B: Academic Hierarchy & Enrollment', type: 'Strong Entity', chen: 'ROLL_NUMBER_SEQUENCES' },
  completion_import_batches: { module: 'Module B: Academic Hierarchy & Enrollment', type: 'Strong Entity', chen: 'COMPLETION_IMPORT_BATCHES' },
  completion_staged_records: { module: 'Module B: Academic Hierarchy & Enrollment', type: 'Weak Entity', chen: 'COMPLETION_STAGED_RECORDS' },
  completion_records: { module: 'Module B: Academic Hierarchy & Enrollment', type: 'Strong Entity', chen: 'COMPLETION_RECORDS' },

  // Module C: Connections & Networking
  connection_requests: { module: 'Module C: Connections & Networking', type: 'Strong Entity', chen: 'CONNECTION_REQUESTS' },
  connections: { module: 'Module C: Connections & Networking', type: 'Associative Entity', chen: 'CONNECTIONS' },
  contact_sharing_consents: { module: 'Module C: Connections & Networking', type: 'Associative Entity', chen: 'CONTACT_SHARING_CONSENTS' },
  user_blocks: { module: 'Module C: Connections & Networking', type: 'Associative Entity', chen: 'USER_BLOCKS' },

  // Module D: Mentorship System
  mentor_profiles: { module: 'Module D: Mentorship System', type: 'Strong Entity', chen: 'MENTOR_PROFILES' },
  mentor_availabilities: { module: 'Module D: Mentorship System', type: 'Weak Entity', chen: 'MENTOR_AVAILABILITIES' },
  mentorship_requests: { module: 'Module D: Mentorship System', type: 'Strong Entity', chen: 'MENTORSHIP_REQUESTS' },
  mentorship_sessions: { module: 'Module D: Mentorship System', type: 'Strong Entity', chen: 'MENTORSHIP_SESSIONS' },
  session_status_history: { module: 'Module D: Mentorship System', type: 'Weak Entity', chen: 'SESSION_STATUS_HISTORY' },

  // Module E: Session Feedback
  session_feedback: { module: 'Module E: Session Feedback', type: 'Weak / Associative Entity', chen: 'SESSION_FEEDBACK' },

  // Module F: Careers & Job Management
  opportunities: { module: 'Module F: Careers & Job Management', type: 'Strong Entity', chen: 'OPPORTUNITIES' },
  job_applications: { module: 'Module F: Careers & Job Management', type: 'Strong / Associative Entity', chen: 'JOB_APPLICATIONS' },
  referral_requests: { module: 'Module F: Careers & Job Management', type: 'Strong / Associative Entity', chen: 'REFERRAL_REQUESTS' },
  referral_internal_notes: { module: 'Module F: Careers & Job Management', type: 'Weak Entity', chen: 'REFERRAL_INTERNAL_NOTES' },
  referral_status_history: { module: 'Module F: Careers & Job Management', type: 'Weak Entity', chen: 'REFERRAL_STATUS_HISTORY' },

  // Module G: Notifications & Admin Governance
  notifications: { module: 'Module G: Notifications & Admin Governance', type: 'Strong Entity', chen: 'NOTIFICATIONS' },
  notification_outbox: { module: 'Module G: Notifications & Admin Governance', type: 'Weak Entity', chen: 'NOTIFICATION_OUTBOX' },
  lifecycle_transition_events: { module: 'Module G: Notifications & Admin Governance', type: 'Strong / Audit Entity', chen: 'LIFECYCLE_TRANSITION_EVENTS' },
  reports: { module: 'Module G: Notifications & Admin Governance', type: 'Strong Entity', chen: 'REPORTS' },
  moderation_actions: { module: 'Module G: Notifications & Admin Governance', type: 'Strong / Audit Entity', chen: 'MODERATION_ACTIONS' },
  administrative_audit_logs: { module: 'Module G: Notifications & Admin Governance', type: 'Strong / Audit Entity', chen: 'ADMINISTRATIVE_AUDIT_LOGS' }
};

console.log('Total categorized tables:', Object.keys(moduleAssignments).length);
fs.writeFileSync(path.resolve('scripts/module_assignments.json'), JSON.stringify(moduleAssignments, null, 2));
