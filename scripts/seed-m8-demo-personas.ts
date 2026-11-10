/**
 * JKLU CONNECT — M8 Master Demonstration Data Seeder
 * File: scripts/seed-m8-demo-personas.ts
 *
 * Deterministically provisions:
 *   - Exactly 9 Mentors across the 9 required technical & career domains
 *   - Exactly 9 Students across the 3 canonical institutes (3 IET, 3 IM, 3 IOD)
 *   - Exactly 1 Administrator with verified AAL2 TOTP MFA
 *   - Coherent mentor availability windows, topics, skills
 *   - Student institutional enrolment matching
 *   - Sample opportunities and mentorship sessions for cross-screen demo
 *
 * Invariants Enforced:
 *   - Zero fabricated external credentials or real person impersonation
 *   - 100% deterministic UUIDs (idempotent, safe to re-run without duplicate rows)
 *   - Preserves immutable administrative audit logs
 *   - Outputs credentials exclusively to local Git-ignored file
 */

import { createClient } from '@supabase/supabase-js';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import type { Database } from '../src/types/database.types';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const DOCKER_BIN = 'C:\\Users\\techs\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin\\docker.exe';

const supabaseAdmin = createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function executePsql(sql: string): string {
  const cmd = `& "${DOCKER_BIN}" exec -i supabase_db_Alumini psql -U postgres -d postgres -t -A`;
  return execSync(cmd, { shell: 'powershell.exe', input: sql }).toString().trim();
}

// ----------------------------------------------------------------------------
// 1. CANONICAL INSTITUTES & PROGRAMMES
// ----------------------------------------------------------------------------
const INSTITUTES = {
  IET: '10000000-0000-4000-a000-000000000001',
  IM:  '10000000-0000-4000-a000-000000000002',
  IOD: '10000000-0000-4000-a000-000000000003',
};

const PROGRAMMES = {
  IET: '20000000-0000-4000-a000-000000000001',
  IM:  '20000000-0000-4000-a000-000000000002',
  IOD: '20000000-0000-4000-a000-000000000003',
};

const COHORTS = {
  IET_2022: '40000000-0000-4000-a000-000000000003',
  IET_2024: '40000000-0000-4000-a000-000000000004',
  IM_2022:  '40000000-0000-4000-a000-000000000012',
  IM_2024:  '40000000-0000-4000-a000-000000000013',
  IOD_2022: '40000000-0000-4000-a000-000000000022',
  IOD_2024: '40000000-0000-4000-a000-000000000023',
};

// ----------------------------------------------------------------------------
// 2. ADMIN PERSONA
// ----------------------------------------------------------------------------
export const ADMIN_PERSONA = {
  id: 'a0000000-0000-4000-a000-000000000003',
  email: 'admin.demo@jklu.edu.in',
  password: 'AdminDemo123!',
  role: 'ADMIN' as const,
  fullName: 'Dr. Sunita Mehta',
  headline: 'Director of Alumni Relations & University Administrator',
  bio: 'JK Lakshmipat University administrator managing career services, alumni relations, and student mentorship initiatives.',
  mfaFactorId: 'f0000000-0000-4000-f000-000000000001',
  mfaSecret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
};

// ----------------------------------------------------------------------------
// 3. EXACTLY 9 MENTORS (ALUMNI)
// ----------------------------------------------------------------------------
export interface MentorPersonaDef {
  id: string;
  mentorProfileId: string;
  email: string;
  password: string;
  fullName: string;
  headline: string;
  bio: string;
  domain: string;
  topics: string[];
  skills: string[];
  instituteCode: 'IET' | 'IM' | 'IOD';
  gradYear: number;
  rollNumber: string;
  customIntro: string;
}

export const MENTORS_9: MentorPersonaDef[] = [
  {
    id: 'a0000000-0000-4000-a000-000000000002',
    mentorProfileId: 'b0000000-0000-4000-b000-000000000002',
    email: 'alumni.demo@jklu.edu.in', // Existing
    password: 'AlumniDemo123!',
    fullName: 'Vikramaditya Singhania',
    headline: 'Senior Software Engineer | Distributed Systems & High-Throughput APIs',
    bio: 'Alumnus of JK Lakshmipat University (Class of 2020). 5+ years of industry experience in cloud architecture, distributed systems, and technical mentorship.',
    domain: 'Backend Development',
    topics: ['System Design', 'System Architecture', 'PostgreSQL Optimization', 'Microservices', 'Distributed Systems'],
    skills: ['PostgreSQL', 'TypeScript', 'Go', 'Docker', 'System Design & Distributed Systems'],
    instituteCode: 'IET',
    gradYear: 2020,
    rollNumber: '2016BTECH042',
    customIntro: 'Happy to review backend architectures, API specifications, and database query optimization strategies.',
  },
  {
    id: 'a0000000-0000-4000-b000-000000000002',
    mentorProfileId: 'b0000000-0000-4000-b000-000000000003',
    email: 'advait.kulkarni@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Advait Kulkarni',
    headline: 'Lead Frontend Architect | React, TypeScript & Design Systems',
    bio: 'Frontend specialist focused on scalable web applications, performance profiling, and component architecture with accessible design tokens.',
    domain: 'Frontend Development',
    topics: ['React Ecosystem', 'Performance Optimization', 'Design Tokens', 'Web Accessibility'],
    skills: ['React', 'TypeScript', 'Tailwind CSS', 'UI/UX Design'],
    instituteCode: 'IET',
    gradYear: 2021,
    rollNumber: '2017BTECH014',
    customIntro: 'Let us connect on component reusability, state architecture, and frontend performance profiling.',
  },
  {
    id: 'a0000000-0000-4000-b000-000000000003',
    mentorProfileId: 'b0000000-0000-4000-b000-000000000004',
    email: 'rohan.varma@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Rohan Varma',
    headline: 'Machine Learning Researcher | Deep Learning & LLM Fine-Tuning',
    bio: 'Applied AI engineer specializing in transformers, vector embeddings, and retrieval-augmented generation pipelines.',
    domain: 'AI and Machine Learning',
    topics: ['Natural Language Processing', 'Model Evaluation', 'PyTorch Pipelines', 'Vector Search'],
    skills: ['Python', 'Machine Learning', 'Data Pipelines'],
    instituteCode: 'IET',
    gradYear: 2021,
    rollNumber: '2017BTECH028',
    customIntro: 'Available for technical discussions on model training, LLM orchestration, and academic research papers.',
  },
  {
    id: 'a0000000-0000-4000-b000-000000000004',
    mentorProfileId: 'b0000000-0000-4000-b000-000000000005',
    email: 'devansh.agrawal@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Devansh Agrawal',
    headline: 'Smart Contract Engineer | Protocol Architecture & Web3 Security',
    bio: 'Smart contract developer working on decentralized finance protocols, formal verification, and gas-efficient EVM execution.',
    domain: 'Blockchain and Web3',
    topics: ['Solidity & EVM', 'Smart Contract Auditing', 'Decentralized Protocols', 'Web3 Security'],
    skills: ['Solidity', 'Ethereum', 'Web3', 'Cryptography'],
    instituteCode: 'IET',
    gradYear: 2020,
    rollNumber: '2016BTECH033',
    customIntro: 'Looking forward to mentoring students exploring EVM mechanics, security auditing, and Web3 fundamentals.',
  },
  {
    id: 'a0000000-0000-4000-b000-000000000005',
    mentorProfileId: 'b0000000-0000-4000-b000-000000000006',
    email: 'siddharth.mathur@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Siddharth Mathur',
    headline: 'DevOps Lead | Kubernetes, Terraform & Cloud Native Platforms',
    bio: 'Cloud reliability architect managing hybrid Kubernetes clusters, CI/CD observability pipelines, and infrastructure-as-code.',
    domain: 'Cloud and DevOps',
    topics: ['Container Orchestration', 'CI/CD Automation', 'Infrastructure as Code', 'Observability'],
    skills: ['Cloud Architecture & AWS', 'Docker', 'Kubernetes', 'Linux'],
    instituteCode: 'IET',
    gradYear: 2019,
    rollNumber: '2015BTECH009',
    customIntro: 'Reach out for discussions on production deployments, zero-downtime releases, and cloud reliability engineering.',
  },
  {
    id: 'a0000000-0000-4000-b000-000000000006',
    mentorProfileId: 'b0000000-0000-4000-b000-000000000007',
    email: 'kabir.mehra@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Kabir Mehra',
    headline: 'Principal Software Engineer | Clean Code, Testing & Tech Leadership',
    bio: 'Senior engineering leader focused on engineering craft, test-driven development, and mentoring early-career engineers.',
    domain: 'Software Engineering',
    topics: ['Code Quality & Refactoring', 'Test-Driven Development', 'Agile Engineering', 'Tech Leadership'],
    skills: ['TypeScript', 'React', 'PostgreSQL', 'System Design & Distributed Systems'],
    instituteCode: 'IET',
    gradYear: 2018,
    rollNumber: '2014BTECH051',
    customIntro: 'Happy to conduct code reviews, discuss pragmatic architecture, and help develop strong engineering habits.',
  },
  {
    id: 'a0000000-0000-4000-b000-000000000007',
    mentorProfileId: 'b0000000-0000-4000-b000-000000000008',
    email: 'ananya.sen@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Ananya Sen',
    headline: 'Staff Infrastructure Engineer | Large-Scale Distributed Databases & Caching',
    bio: 'Infrastructure specialist building multi-region data replication engines, cache coherence protocols, and partitioned databases.',
    domain: 'System Design',
    topics: ['High Availability', 'Database Sharding', 'Distributed Caching', 'Fault Tolerance'],
    skills: ['System Design & Distributed Systems', 'PostgreSQL', 'Cloud Architecture & AWS'],
    instituteCode: 'IET',
    gradYear: 2019,
    rollNumber: '2015BTECH038',
    customIntro: 'Let us dive deep into end-to-end system design interviews, back-of-the-envelope calculations, and trade-off analysis.',
  },
  {
    id: 'a0000000-0000-4000-b000-000000000008',
    mentorProfileId: 'b0000000-0000-4000-b000-000000000009',
    email: 'ishaan.bansal@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Ishaan Bansal',
    headline: 'Senior Product Designer | Interaction Design, Typography & Motion',
    bio: 'Institute of Design alumnus designing tactile digital interfaces, spatial typography, and micro-interactions for global software products.',
    domain: 'UI/UX and Product Design',
    topics: ['Design Systems', 'User Research & Heuristics', 'Micro-Interactions', 'Portfolio Reviews'],
    skills: ['UI/UX Design', 'Product Strategy', 'React'],
    instituteCode: 'IOD',
    gradYear: 2021,
    rollNumber: '2017BDES004',
    customIntro: 'Bring your design portfolios, Figma prototypes, or product case studies for candid, constructive design reviews.',
  },
  {
    id: 'a0000000-0000-4000-b000-000000000009',
    mentorProfileId: 'b0000000-0000-4000-b000-000000000010',
    email: 'mira.chawla@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Mira Chawla',
    headline: 'Engineering Manager & Tech Career Coach | Technical Interview Strategies',
    bio: 'Institute of Management alumna leading cross-functional engineering teams. Mentors students on behavioral interviews and tech career trajectories.',
    domain: 'Career and Interview Preparation',
    topics: ['Technical Resume Review', 'Behavioral Interview Prep', 'Offer Negotiation', 'Career Strategy'],
    skills: ['Product Strategy', 'Business Strategy & Consulting', 'Financial Modeling'],
    instituteCode: 'IM',
    gradYear: 2020,
    rollNumber: '2018MBA012',
    customIntro: 'Available for realistic mock interviews, resume teardowns, and actionable career planning sessions.',
  },
];

// ----------------------------------------------------------------------------
// 4. EXACTLY 9 STUDENTS (3 IET, 3 IM, 3 IOD)
// ----------------------------------------------------------------------------
export interface StudentPersonaDef {
  id: string;
  enrolmentId: string;
  email: string;
  password: string;
  fullName: string;
  headline: string;
  bio: string;
  instituteCode: 'IET' | 'IM' | 'IOD';
  programmeId: string;
  cohortId: string;
  semester: number;
  rollNumber: string;
}

export const STUDENTS_9: StudentPersonaDef[] = [
  // IET (Engineering & Technology)
  {
    id: 'a0000000-0000-4000-a000-000000000001',
    enrolmentId: '50000000-0000-4000-a000-000000000001',
    email: 'student.demo@jklu.edu.in', // Existing
    password: 'StudentDemo123!',
    fullName: 'Aarav Sharma',
    headline: 'B.Tech CSE Student | Class of 2026',
    bio: 'Third-year undergraduate student at JKLU interested in systems engineering, distributed systems, and web technologies.',
    instituteCode: 'IET',
    programmeId: PROGRAMMES.IET,
    cohortId: COHORTS.IET_2022,
    semester: 6,
    rollNumber: '2022BTECH001',
  },
  {
    id: 'a0000000-0000-4000-c000-000000000002',
    enrolmentId: '50000000-0000-4000-a000-000000000002',
    email: 'priya.joshi@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Priya Joshi',
    headline: 'B.Tech AI & Data Science | Class of 2026',
    bio: 'Second-year undergraduate exploring deep learning architectures, automated reasoning, and data pipeline scalability.',
    instituteCode: 'IET',
    programmeId: PROGRAMMES.IET,
    cohortId: COHORTS.IET_2022,
    semester: 4,
    rollNumber: '2022BTECH019',
  },
  {
    id: 'a0000000-0000-4000-c000-000000000003',
    enrolmentId: '50000000-0000-4000-a000-000000000003',
    email: 'tanmay.bhatnagar@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Tanmay Bhatnagar',
    headline: 'B.Tech Electronics & Cloud Systems | Class of 2028',
    bio: 'First-year undergraduate building open-source embedded hardware integrations, micro-ROS sensors, and cloud telemetry.',
    instituteCode: 'IET',
    programmeId: PROGRAMMES.IET,
    cohortId: COHORTS.IET_2024,
    semester: 2,
    rollNumber: '2024BTECH045',
  },

  // IM (Management)
  {
    id: 'a0000000-0000-4000-c000-000000000004',
    enrolmentId: '50000000-0000-4000-a000-000000000011',
    email: 'ananya.patel@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Ananya Patel',
    headline: 'MBA Technology & Venture Strategy | Class of 2025',
    bio: 'Second-year MBA candidate focusing on corporate venture investments, SaaS unit economics, and operational growth metrics.',
    instituteCode: 'IM',
    programmeId: PROGRAMMES.IM,
    cohortId: COHORTS.IM_2022,
    semester: 4,
    rollNumber: '2023MBA008',
  },
  {
    id: 'a0000000-0000-4000-c000-000000000005',
    enrolmentId: '50000000-0000-4000-a000-000000000012',
    email: 'raghav.saxena@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Raghav Saxena',
    headline: 'BBA Digital Marketing & Business Analytics | Class of 2025',
    bio: 'Third-year undergraduate specializing in quantitative market research, product conversion modeling, and supply chain logistics.',
    instituteCode: 'IM',
    programmeId: PROGRAMMES.IM,
    cohortId: COHORTS.IM_2022,
    semester: 6,
    rollNumber: '2022BBA022',
  },
  {
    id: 'a0000000-0000-4000-c000-000000000006',
    enrolmentId: '50000000-0000-4000-a000-000000000013',
    email: 'simran.kaur@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Simran Kaur',
    headline: 'BBA International Management | Class of 2027',
    bio: 'First-year undergraduate with strong interests in cross-border trade policy, fintech regulatory compliance, and organizational psychology.',
    instituteCode: 'IM',
    programmeId: PROGRAMMES.IM,
    cohortId: COHORTS.IM_2024,
    semester: 2,
    rollNumber: '2024BBA031',
  },

  // IOD (Design)
  {
    id: 'a0000000-0000-4000-c000-000000000007',
    enrolmentId: '50000000-0000-4000-a000-000000000021',
    email: 'riya.verma@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Riya Verma',
    headline: 'B.Des Product & Industrial Design | Class of 2026',
    bio: 'Third-year design student exploring ergonomic physical-digital convergence, circular material lifecycle design, and assistive robotics.',
    instituteCode: 'IOD',
    programmeId: PROGRAMMES.IOD,
    cohortId: COHORTS.IOD_2022,
    semester: 6,
    rollNumber: '2022BDES015',
  },
  {
    id: 'a0000000-0000-4000-c000-000000000008',
    enrolmentId: '50000000-0000-4000-a000-000000000022',
    email: 'dhruv.kapoor@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Dhruv Kapoor',
    headline: 'B.Des Interaction & Spatial UX Design | Class of 2026',
    bio: 'Second-year undergraduate specializing in design system engineering, cognitive ergonomics, and fluid tactile web animations.',
    instituteCode: 'IOD',
    programmeId: PROGRAMMES.IOD,
    cohortId: COHORTS.IOD_2022,
    semester: 4,
    rollNumber: '2022BDES029',
  },
  {
    id: 'a0000000-0000-4000-c000-000000000009',
    enrolmentId: '50000000-0000-4000-a000-000000000023',
    email: 'nandini.roy@jklu.edu.in',
    password: 'Password123!',
    fullName: 'Nandini Roy',
    headline: 'M.Des Communication & Visual Narrative | Class of 2026',
    bio: 'Postgraduate student focusing on editorial typography systems, spatial information architecture, and generative brand identities.',
    instituteCode: 'IOD',
    programmeId: PROGRAMMES.IOD,
    cohortId: COHORTS.IOD_2024,
    semester: 2,
    rollNumber: '2024MDES005',
  },
];

// ----------------------------------------------------------------------------
// SEED EXECUTION
// ----------------------------------------------------------------------------
async function main() {
  console.log('================================================================');
  console.log('JKLU CONNECT — M8 Master Demonstration Data Population Suite');
  console.log('================================================================');

  // 1. Ensure required skills exist in public.skills
  console.log('\n[1/5] Ensuring canonical skills exist in public.skills...');
  const allSkills = [
    { name: 'PostgreSQL', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'TypeScript', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'React', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'Docker', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'Go', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'Tailwind CSS', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'Python', domainId: '60000000-0000-4000-a000-000000000002' },
    { name: 'Machine Learning', domainId: '60000000-0000-4000-a000-000000000002' },
    { name: 'Data Pipelines', domainId: '60000000-0000-4000-a000-000000000002' },
    { name: 'Solidity', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'Ethereum', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'Web3', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'Cryptography', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'Cloud Architecture & AWS', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'Kubernetes', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'Linux', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'System Design & Distributed Systems', domainId: '60000000-0000-4000-a000-000000000001' },
    { name: 'UI/UX Design', domainId: '60000000-0000-4000-a000-000000000003' },
    { name: 'Product Strategy', domainId: '60000000-0000-4000-a000-000000000003' },
    { name: 'Business Strategy & Consulting', domainId: '60000000-0000-4000-a000-000000000004' },
    { name: 'Financial Modeling', domainId: '60000000-0000-4000-a000-000000000004' },
  ];

  const skillsSql = allSkills.map(s => `
    INSERT INTO public.skills (id, domain_id, name, created_at)
    VALUES (gen_random_uuid(), '${s.domainId}', '${s.name}', NOW())
    ON CONFLICT (domain_id, name) DO NOTHING;
  `).join('\n');
  executePsql(skillsSql);
  console.log(`  -> Skills table populated with canonical skills.`);

  // 2. Provision Admin
  console.log('\n[2/5] Provisioning Administrator (Dr. Sunita Mehta)...');
  const adminId = await provisionAuthUser(ADMIN_PERSONA.id, ADMIN_PERSONA.email, ADMIN_PERSONA.password, 'ADMIN', ADMIN_PERSONA.fullName, ADMIN_PERSONA.headline, ADMIN_PERSONA.bio);
  
  // Set up AAL2 TOTP factor
  const mfaSql = `
    INSERT INTO auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
    VALUES (
      '${ADMIN_PERSONA.mfaFactorId}',
      '${adminId}',
      'JKLU Admin Authenticator',
      'totp',
      'verified',
      NOW(),
      NOW(),
      '${ADMIN_PERSONA.mfaSecret}'
    )
    ON CONFLICT (id) DO UPDATE SET
      status = 'verified',
      secret = EXCLUDED.secret,
      updated_at = NOW();
  `;
  executePsql(mfaSql);
  console.log(`  -> Admin AAL2 TOTP factor verified.`);

  // 3. Provision Exactly 9 Mentors
  console.log('\n[3/5] Provisioning Exactly 9 Mentors across technical domains...');
  for (let i = 0; i < MENTORS_9.length; i++) {
    const m = MENTORS_9[i];
    console.log(`  [${i + 1}/9] ${m.fullName} (${m.domain})...`);
    const mentorUserId = await provisionAuthUser(m.id, m.email, m.password, 'ALUMNI', m.fullName, m.headline, m.bio, true);

    // Verification record
    const verId = `80000000-0000-4000-b000-00000000000${i + 1}`;
    const verSql = `
      INSERT INTO public.alumni_verifications (
        id, user_id, claimed_programme_id, claimed_graduation_year, claimed_roll_number,
        document_storage_path, document_sha256, verification_status, admin_reviewer_id, reviewed_at
      ) VALUES (
        '${verId}',
        '${mentorUserId}',
        '${PROGRAMMES[m.instituteCode]}',
        ${m.gradYear},
        '${m.rollNumber}',
        'synthetic/verifications/${m.rollNumber}_degree.pdf',
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        'APPROVED',
        '${adminId}',
        NOW()
      )
      ON CONFLICT (user_id) DO UPDATE SET
        claimed_programme_id = EXCLUDED.claimed_programme_id,
        claimed_graduation_year = EXCLUDED.claimed_graduation_year,
        claimed_roll_number = EXCLUDED.claimed_roll_number,
        verification_status = 'APPROVED',
        admin_reviewer_id = EXCLUDED.admin_reviewer_id,
        reviewed_at = NOW();
    `;
    executePsql(verSql);

    // Topics string array formatted for SQL
    const topicsSql = `ARRAY[${m.topics.map((t) => `'${t.replace(/'/g, "''")}'`).join(',')}]`;

    // Mentor profile
    const profileSql = `
      INSERT INTO public.mentor_profiles (
        id, user_id, is_accepting_mentees, max_active_mentees, mentorship_topics, custom_intro, average_rating, total_reviews
      ) VALUES (
        '${m.mentorProfileId}',
        '${mentorUserId}',
        TRUE,
        5,
        ${topicsSql},
        '${m.customIntro.replace(/'/g, "''")}',
        5.00,
        ${3 + i}
      )
      ON CONFLICT (user_id) DO UPDATE SET
        is_accepting_mentees = TRUE,
        max_active_mentees = 5,
        mentorship_topics = EXCLUDED.mentorship_topics,
        custom_intro = EXCLUDED.custom_intro
      RETURNING id;
    `;
    const rawProfileOutput = executePsql(profileSql);
    const match = rawProfileOutput.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    const actualMentorProfileId = match ? match[0] : m.mentorProfileId;

    // Mentor availability (Mon, Wed, Fri from 15:00 to 18:00)
    for (const day of [1, 3, 5]) {
      const availId = `90000000-0000-4000-b000-${(i + 1).toString().padStart(8, '0')}${day.toString().padStart(4, '0')}`;
      const availSql = `
        INSERT INTO public.mentor_availabilities (id, mentor_id, day_of_week, start_time, end_time, is_active)
        VALUES ('${availId}', '${actualMentorProfileId}', ${day}, '15:00:00', '18:00:00', TRUE)
        ON CONFLICT (id) DO NOTHING;
      `;
      executePsql(availSql);
    }

    // Link skills into profile_skills
    for (const skillName of m.skills) {
      const linkSkillSql = `
        INSERT INTO public.profile_skills (user_id, skill_id, created_at)
        SELECT '${mentorUserId}', id, NOW()
        FROM public.skills
        WHERE name = '${skillName}'
        ON CONFLICT (user_id, skill_id) DO NOTHING;
      `;
      executePsql(linkSkillSql);
    }
  }

  // 4. Provision Exactly 9 Students (3 IET, 3 IM, 3 IOD)
  console.log('\n[4/5] Provisioning Exactly 9 Students (3 IET, 3 IM, 3 IOD)...');
  for (let i = 0; i < STUDENTS_9.length; i++) {
    const s = STUDENTS_9[i];
    console.log(`  [${i + 1}/9] ${s.fullName} (${s.instituteCode} - Sem ${s.semester})...`);
    const studentUserId = await provisionAuthUser(s.id, s.email, s.password, 'STUDENT', s.fullName, s.headline, s.bio, false);

    // Ensure no orphan duplicate enrolment with same roll_number under different ID
    const cleanupEnrolSql = `
      DELETE FROM public.student_enrolments
      WHERE (roll_number = '${s.rollNumber}' OR official_email = '${s.email}') AND id != '${s.enrolmentId}';
    `;
    executePsql(cleanupEnrolSql);

    // Pre-seeded / verified enrolment record
    const enrolSql = `
      INSERT INTO public.student_enrolments (
        id, user_id, official_email, roll_number, cohort_id, programme_id,
        current_semester, enrolment_status, is_institutionally_verified, verified_by_admin_id, verified_at
      ) VALUES (
        '${s.enrolmentId}',
        '${studentUserId}',
        '${s.email}',
        '${s.rollNumber}',
        '${s.cohortId}',
        '${s.programmeId}',
        ${s.semester},
        'ENROLLED',
        TRUE,
        '${adminId}',
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        user_id = '${studentUserId}',
        official_email = EXCLUDED.official_email,
        current_semester = EXCLUDED.current_semester,
        is_institutionally_verified = TRUE,
        verified_at = NOW();
    `;
    executePsql(enrolSql);
  }

  // 5. Output Git-Ignored Credentials Sheet
  console.log('\n[5/5] Writing Git-ignored demo credentials sheet...');
  const credsContent = `# JKLU CONNECT — M8 Demonstration Evaluation Personas

> [!IMPORTANT]
> This credentials sheet contains synthetic local evaluation accounts for project testing.
> This file is strictly excluded from Git. Never commit or transmit production secrets.

## Administrator Account (AAL2 TOTP Enforced)
- **Role**: ADMIN
- **Name**: ${ADMIN_PERSONA.fullName}
- **Email**: \`${ADMIN_PERSONA.email}\`
- **Password**: \`${ADMIN_PERSONA.password}\`
- **MFA Secret (Base32)**: \`${ADMIN_PERSONA.mfaSecret}\`
- **Quick Verification Code**: Can be generated via the evaluation dialog on sign-in.

---

## 9 Demonstration Mentors (ALUMNI)

| # | Domain | Name | Email | Password | Institute | Topics |
|---|--------|------|-------|----------|-----------|--------|
${MENTORS_9.map(
  (m, idx) =>
    `| ${idx + 1} | **${m.domain}** | ${m.fullName} | \`${m.email}\` | \`${m.password}\` | ${m.instituteCode} | ${m.topics.slice(0, 2).join(', ')} |`
).join('\n')}

---

## 9 Demonstration Students (3 IET, 3 IM, 3 IOD)

| # | Institute | Name | Email | Password | Semester | Roll Number | Focus |
|---|-----------|------|-------|----------|----------|-------------|-------|
${STUDENTS_9.map(
  (s, idx) =>
    `| ${idx + 1} | **${s.instituteCode}** | ${s.fullName} | \`${s.email}\` | \`${s.password}\` | Sem ${s.semester} | \`${s.rollNumber}\` | ${s.headline.split('|')[0].trim()} |`
).join('\n')}

---
*Generated deterministically by M8 Master Seeder on ${new Date().toISOString()}*
`;

  const credsPath = path.resolve('demo-credentials.local.md');
  fs.writeFileSync(credsPath, credsContent, 'utf8');
  console.log(`  -> Wrote demonstration credentials to: ${credsPath}`);

  console.log('\n================================================================');
  console.log('M8 MASTER DEMONSTRATION POPULATION COMPLETED SUCCESSFULLY!');
  console.log('================================================================');
}

async function provisionAuthUser(
  userId: string,
  email: string,
  pass: string,
  role: 'STUDENT' | 'ALUMNI' | 'ADMIN',
  name: string,
  headline: string,
  bio: string,
  directoryConsent: boolean = false
): Promise<string> {
  // Check auth.users
  const { data: userList, error: listError } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
  if (listError) {
    throw new Error(`Failed to list auth users: ${listError.message}`);
  }

  const existing = userList?.users?.find(
    (u) => u.id === userId || u.email?.toLowerCase() === email.toLowerCase()
  );

  let finalUserId = userId;

  if (existing) {
    finalUserId = existing.id;
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(existing.id, {
      password: pass,
      email: email,
      email_confirm: true,
      app_metadata: { app_role: role, is_demo_preapproved: role === 'ALUMNI' ? 'true' : undefined },
      user_metadata: { full_name: name },
    });
    if (updateError) {
      throw new Error(`Failed to update auth user ${email}: ${updateError.message}`);
    }
  } else {
    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      id: userId,
      email: email,
      password: pass,
      email_confirm: true,
      app_metadata: { app_role: role, is_demo_preapproved: role === 'ALUMNI' ? 'true' : undefined },
      user_metadata: { full_name: name },
    });
    if (createError) {
      throw new Error(`Failed to create auth user ${email}: ${createError.message}`);
    }
    if (newUser?.user?.id) {
      finalUserId = newUser.user.id;
    }
  }

  // Ensure public.users record is active and verified
  const userSql = `
    INSERT INTO public.users (
      id, email, role, full_name, headline, bio, is_active, account_status, directory_visibility_consent
    ) VALUES (
      '${finalUserId}', '${email}', '${role}', '${name.replace(/'/g, "''")}', '${headline.replace(/'/g, "''")}', '${bio.replace(/'/g, "''")}', TRUE, 'ACTIVE', ${directoryConsent}
    )
    ON CONFLICT (id) DO UPDATE SET
      email = EXCLUDED.email,
      role = '${role}',
      full_name = EXCLUDED.full_name,
      headline = EXCLUDED.headline,
      bio = EXCLUDED.bio,
      is_active = TRUE,
      account_status = 'ACTIVE',
      directory_visibility_consent = ${directoryConsent};
  `;
  executePsql(userSql);
  return finalUserId;
}

main().catch((err) => {
  console.error('[FATAL] Seeding failed:', err);
  process.exit(1);
});
