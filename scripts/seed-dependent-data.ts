/**
 * JKLU CONNECT — Dependent Application Data Seeding Script
 * File: scripts/seed-dependent-data.ts
 * 
 * Populates realistic, synthetic dependent application records:
 *   1. Profile Skills for Student & Mentor
 *   2. Weekly Mentor Availabilities
 *   3. Opportunities (Full-Time, Internship, Pending Moderation)
 *   4. Job Applications
 *   5. Mentorship Requests & Scheduled Sessions
 * 
 * Invariants:
 *   - Uses verified synthetic personas from provision-local-personas.ts
 *   - Idempotent and repeatable (ON CONFLICT clauses)
 *   - Strictly synthetic test data; zero real university records
 */

import { execSync } from 'child_process';
import { PERSONAS } from './provision-local-personas';

const DOCKER_BIN = 'C:\\Users\\techs\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin\\docker.exe';

function executePsql(sql: string): string {
  const cmd = `& "${DOCKER_BIN}" exec -i supabase_db_Alumini psql -U postgres -d postgres -t -A`;
  return execSync(cmd, { shell: 'powershell.exe', input: sql }).toString().trim();
}

export const DEPENDENT_FIXTURES = {
  opportunities: {
    cloudTech: 'c0000000-0000-4000-c000-000000000001',
    edTechIntern: 'c0000000-0000-4000-c000-000000000002',
    fintechAPM: 'c0000000-0000-4000-c000-000000000003',
  },
  application: 'd0000000-0000-4000-d000-000000000001',
  mentorshipRequest: 'e0000000-0000-4000-e000-000000000001',
  mentorshipSession: 'e0000000-0000-4000-e000-000000000002',
};

async function seedProfileSkills() {
  console.log('\n[1/5] Seeding Profile Skills...');
  const student = PERSONAS.student;
  const alumni = PERSONAS.alumni;

  const sql = `
-- Skills for Alumni Mentor Vikramaditya
INSERT INTO public.profile_skills (user_id, skill_id)
VALUES
  ('${alumni.id}', '70000000-0000-4000-a000-000000000001'), -- TypeScript
  ('${alumni.id}', '70000000-0000-4000-a000-000000000002'), -- React
  ('${alumni.id}', '70000000-0000-4000-a000-000000000003'), -- PostgreSQL
  ('${alumni.id}', '70000000-0000-4000-a000-000000000004'), -- Cloud Architecture & AWS
  ('${alumni.id}', '70000000-0000-4000-a000-000000000005')  -- System Design
ON CONFLICT (user_id, skill_id) DO NOTHING;

-- Skills for Student Aarav Sharma
INSERT INTO public.profile_skills (user_id, skill_id)
VALUES
  ('${student.id}', '70000000-0000-4000-a000-000000000001'), -- TypeScript
  ('${student.id}', '70000000-0000-4000-a000-000000000002'), -- React
  ('${student.id}', '70000000-0000-4000-a000-000000000006')  -- Python
ON CONFLICT (user_id, skill_id) DO NOTHING;
`;
  executePsql(sql);
  console.log('  -> Profile skills populated for Mentor and Student.');
}

async function seedMentorAvailabilities() {
  console.log('\n[2/5] Seeding Mentor Availabilities...');
  const alumni = PERSONAS.alumni;

  const sql = `
INSERT INTO public.mentor_availabilities (id, mentor_id, day_of_week, start_time, end_time, is_active)
VALUES
  ('b1000000-0000-4000-b100-000000000001', '${alumni.mentorProfileId}', 3, '14:00:00', '17:00:00', TRUE), -- Wednesday
  ('b1000000-0000-4000-b100-000000000002', '${alumni.mentorProfileId}', 6, '10:00:00', '13:00:00', TRUE)  -- Saturday
ON CONFLICT (id) DO UPDATE SET
  day_of_week = EXCLUDED.day_of_week,
  start_time = EXCLUDED.start_time,
  end_time = EXCLUDED.end_time,
  is_active = EXCLUDED.is_active;
`;
  executePsql(sql);
  console.log('  -> Mentor recurring weekly availability slots provisioned.');
}

async function seedOpportunities() {
  console.log('\n[3/5] Seeding Opportunities...');
  const alumni = PERSONAS.alumni;
  const admin = PERSONAS.admin;
  const opps = DEPENDENT_FIXTURES.opportunities;

  const sql = `
SET session_replication_role = 'replica';

-- 1. Full-Time Software Engineer at CloudTech (Approved & Published)
INSERT INTO public.opportunities (
  id, creator_id, title, organization, location, opportunity_type,
  description, requirements, application_deadline, referral_available, max_referral_slots,
  status, approved_by_admin_id, approved_at
) VALUES (
  '${opps.cloudTech}',
  '${alumni.id}',
  'Software Engineer - Distributed Systems',
  'CloudTech Innovations',
  'Bengaluru (Hybrid)',
  'FULL_TIME',
  'Build high-throughput distributed database engines and real-time event streaming platforms.',
  'Strong fundamentals in TypeScript, Go or Java, and distributed systems architecture.',
  CURRENT_DATE + 30,
  TRUE,
  5,
  'APPROVED_PUBLISHED',
  '${admin.id}',
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  organization = EXCLUDED.organization,
  status = EXCLUDED.status,
  approved_by_admin_id = EXCLUDED.approved_by_admin_id,
  approved_at = EXCLUDED.approved_at;

-- 2. Frontend Engineering Intern at EdTech Labs (Approved & Published)
INSERT INTO public.opportunities (
  id, creator_id, title, organization, location, opportunity_type,
  description, requirements, application_deadline, referral_available, max_referral_slots,
  status, approved_by_admin_id, approved_at
) VALUES (
  '${opps.edTechIntern}',
  '${alumni.id}',
  'Frontend Engineering Intern (Winter 2026)',
  'EdTech Labs',
  'Jaipur / Remote',
  'INTERNSHIP',
  'Collaborate with our product design team to build responsive educational UI components in React.',
  'Proficiency with modern React, Tailwind CSS, TypeScript, and state management.',
  CURRENT_DATE + 45,
  TRUE,
  3,
  'APPROVED_PUBLISHED',
  '${admin.id}',
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  organization = EXCLUDED.organization,
  status = EXCLUDED.status,
  approved_by_admin_id = EXCLUDED.approved_by_admin_id,
  approved_at = EXCLUDED.approved_at;

-- 3. Associate Product Manager at Innovation Dynamics (Pending Approval)
INSERT INTO public.opportunities (
  id, creator_id, title, organization, location, opportunity_type,
  description, requirements, application_deadline, referral_available, max_referral_slots,
  status
) VALUES (
  '${opps.fintechAPM}',
  '${alumni.id}',
  'Associate Product Manager',
  'Innovation Dynamics',
  'Gurugram',
  'FULL_TIME',
  'Lead product discovery, roadmapping, and user testing for next-generation fintech products.',
  'Demonstrated analytical abilities, user research experience, and product mindset.',
  CURRENT_DATE + 20,
  FALSE,
  0,
  'PENDING_APPROVAL'
) ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  organization = EXCLUDED.organization,
  status = EXCLUDED.status;

SET session_replication_role = 'origin';
`;
  executePsql(sql);
  console.log('  -> Opportunities created (2 Published, 1 Pending Moderation).');
}

async function seedJobApplications() {
  console.log('\n[4/5] Seeding Job Applications...');
  const student = PERSONAS.student;
  const alumni = PERSONAS.alumni;
  const opps = DEPENDENT_FIXTURES.opportunities;
  const appId = DEPENDENT_FIXTURES.application;

  const sql = `
SET session_replication_role = 'replica';
INSERT INTO public.job_applications (
  id, opportunity_id, applicant_id, reviewer_id, resume_storage_path, cover_note, status
) VALUES (
  '${appId}',
  '${opps.edTechIntern}',
  '${student.id}',
  '${alumni.id}',
  'synthetic/resumes/aarav_sharma_resume.pdf',
  'Excited to apply for the Frontend Engineering Intern position! I have extensive React experience building college portals.',
  'SUBMITTED'
) ON CONFLICT (id) DO UPDATE SET
  opportunity_id = EXCLUDED.opportunity_id,
  applicant_id = EXCLUDED.applicant_id,
  reviewer_id = EXCLUDED.reviewer_id,
  status = EXCLUDED.status;
SET session_replication_role = 'origin';
`;
  executePsql(sql);
  console.log('  -> Job application provisioned for Student Aarav.');
}

async function seedMentorshipWorkflows() {
  console.log('\n[5/5] Seeding Mentorship Request, Completed Session & Feedback...');
  const student = PERSONAS.student;
  const alumni = PERSONAS.alumni;
  const reqId = DEPENDENT_FIXTURES.mentorshipRequest;
  const sessId = DEPENDENT_FIXTURES.mentorshipSession;

  const sql = `
SET session_replication_role = 'replica';

-- 1. Completed Mentorship Request
INSERT INTO public.mentorship_requests (
  id, student_id, mentor_id, topic, goals, proposed_duration_weeks, status, responded_at, mentor_response_note
) VALUES (
  '${reqId}',
  '${student.id}',
  '${alumni.mentorProfileId}',
  'Software Engineering & Career Roadmapping',
  'Prepare for campus placement season and review distributed systems fundamentals.',
  4,
  'COMPLETED',
  NOW() - INTERVAL '10 days',
  'Looking forward to our sessions Aarav! Let us connect on Wednesday.'
) ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  mentor_response_note = EXCLUDED.mentor_response_note;

-- 2. Completed Past Mentorship Session (45 minutes)
INSERT INTO public.mentorship_sessions (
  id, mentorship_request_id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, meeting_link, status
) VALUES (
  '${sessId}',
  '${reqId}',
  '${alumni.mentorProfileId}',
  '${student.id}',
  NOW() - INTERVAL '7 days',
  NOW() - INTERVAL '7 days' + INTERVAL '45 minutes',
  'https://meet.google.com/jklu-mentorship-demo',
  'COMPLETED'
) ON CONFLICT (id) DO UPDATE SET
  scheduled_start_at = EXCLUDED.scheduled_start_at,
  scheduled_end_at = EXCLUDED.scheduled_end_at,
  meeting_link = EXCLUDED.meeting_link,
  status = EXCLUDED.status;

-- 3. Student Session Feedback (5-star rating)
INSERT INTO public.session_feedback (
  id, session_id, student_id, mentor_id, rating, feedback_text, is_public, submitted_at
) VALUES (
  'e1000000-0000-4000-e100-000000000001',
  '${sessId}',
  '${student.id}',
  '${alumni.mentorProfileId}',
  5,
  'Vikramaditya was extremely helpful! He thoroughly reviewed my resume and gave actionable advice on distributed systems.',
  TRUE,
  NOW() - INTERVAL '6 days'
) ON CONFLICT (session_id) DO UPDATE SET
  rating = EXCLUDED.rating,
  feedback_text = EXCLUDED.feedback_text,
  is_public = EXCLUDED.is_public;

SET session_replication_role = 'origin';
`;
  executePsql(sql);
  console.log('  -> Mentorship request, completed session, and 5-star feedback provisioned.');
}

async function verifyDependentData() {
  console.log('\n=== VERIFYING DEPENDENT DATA IN DATABASE ===');

  const oppCount = executePsql('SELECT count(*) FROM public.opportunities;');
  const appCount = executePsql('SELECT count(*) FROM public.job_applications;');
  const reqCount = executePsql('SELECT count(*) FROM public.mentorship_requests;');
  const sessCount = executePsql('SELECT count(*) FROM public.mentorship_sessions;');
  const skillCount = executePsql('SELECT count(*) FROM public.profile_skills;');
  const availCount = executePsql('SELECT count(*) FROM public.mentor_availabilities;');

  console.log(`Opportunities in DB: ${oppCount}`);
  console.log(`Job Applications in DB: ${appCount}`);
  console.log(`Mentorship Requests in DB: ${reqCount}`);
  console.log(`Mentorship Sessions in DB: ${sessCount}`);
  console.log(`Profile Skills in DB: ${skillCount}`);
  console.log(`Mentor Availabilities in DB: ${availCount}`);

  if (parseInt(oppCount) < 3 || parseInt(appCount) < 1 || parseInt(sessCount) < 1) {
    throw new Error('Dependent fixtures count check failed!');
  }
}

async function main() {
  console.log('================================================================');
  console.log('JKLU CONNECT — Dependent Application Data Seeder');
  console.log('================================================================');

  try {
    await seedProfileSkills();
    await seedMentorAvailabilities();
    await seedOpportunities();
    await seedJobApplications();
    await seedMentorshipWorkflows();
    await verifyDependentData();

    console.log('\n[SUCCESS] All dependent application records seeded successfully.');
    process.exit(0);
  } catch (err) {
    console.error('\n[ERROR] Seeding failed:', err);
    process.exit(1);
  }
}

import { fileURLToPath } from 'url';

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main();
}
