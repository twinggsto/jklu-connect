import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { generateTotpCode } from '../src/lib/totp';

const SUPABASE_URL = 'https://uyqjpvqsqvipjkajigvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbOTuTpP8d5m4MRhap4J0A_0O4yNS_L';

export interface PersonaAccount {
  email: string;
  password: string;
  name: string;
  role: 'ADMIN' | 'ALUMNI' | 'STUDENT';
  institute?: 'IET' | 'IM' | 'IOD';
  hubCity?: string;
  topics?: string;
  notes?: string;
}

export const ACCOUNTS: PersonaAccount[] = [
  // 1 Administrator
  {
    email: 'admin.demo@jklu.edu.in',
    password: 'JkluAdmin#2026!Sece3eec7da2c6d',
    name: 'Dr. Sunita Mehta',
    role: 'ADMIN',
    notes: 'Sole platform administrator with AAL2 TOTP multi-factor protection.',
  },
  // 10 Alumni
  {
    email: 'alumni.demo@jklu.edu.in',
    password: 'JkluAlumni#2026!SysArch',
    name: 'Vikramaditya Singhania',
    role: 'ALUMNI',
    institute: 'IET',
    hubCity: 'Jaipur',
    topics: 'Backend Development, System Design, Cloud and DevOps',
    notes: 'Senior Systems Architect at Razorpay, Jaipur Base Hub.',
  },
  {
    email: 'advait.kulkarni@jklu.edu.in',
    password: 'Advait#2026!FrontEnd',
    name: 'Advait Kulkarni',
    role: 'ALUMNI',
    institute: 'IET',
    hubCity: 'Bengaluru',
    topics: 'Frontend Development, React Ecosystem, Design Systems',
    notes: 'Staff UI Engineer at Flipkart, Bengaluru Tech Hub.',
  },
  {
    email: 'rohan.varma@jklu.edu.in',
    password: 'Rohan#2026!DeepAI',
    name: 'Rohan Varma',
    role: 'ALUMNI',
    institute: 'IET',
    hubCity: 'Delhi NCR',
    topics: 'AI and Machine Learning, NLP, Model Evaluation',
    notes: 'Senior ML Scientist at Microsoft India, Delhi NCR Hub.',
  },
  {
    email: 'devansh.agrawal@jklu.edu.in',
    password: 'Devansh#2026!Web3Sec',
    name: 'Devansh Agrawal',
    role: 'ALUMNI',
    institute: 'IET',
    hubCity: 'Hyderabad',
    topics: 'Blockchain and Web3, Smart Contract Auditing',
    notes: 'Lead Protocol Auditor at Polygon, Cyberabad Hub.',
  },
  {
    email: 'siddharth.mathur@jklu.edu.in',
    password: 'Siddharth#2026!CloudK8s',
    name: 'Siddharth Mathur',
    role: 'ALUMNI',
    institute: 'IET',
    hubCity: 'Pune',
    topics: 'Cloud and DevOps, Container Orchestration, CI/CD',
    notes: 'Principal DevOps Architect at Persistent Systems, Pune Hub.',
  },
  {
    email: 'kabir.mehra@jklu.edu.in',
    password: 'Kabir#2026!SoftwareEng',
    name: 'Kabir Mehra',
    role: 'ALUMNI',
    institute: 'IET',
    hubCity: 'Toronto',
    topics: 'Software Engineering, Code Quality, TDD',
    notes: 'Engineering Manager at Shopify, Toronto Chapter.',
  },
  {
    email: 'ananya.sen@jklu.edu.in',
    password: 'Ananya#2026!SysDesign',
    name: 'Ananya Sen',
    role: 'ALUMNI',
    institute: 'IET',
    hubCity: 'Singapore',
    topics: 'Backend Development, High Availability, Database Sharding',
    notes: 'VP of Platform Engineering at Grab, Singapore Chapter.',
  },
  {
    email: 'ishaan.bansal@jklu.edu.in',
    password: 'Ishaan#2026!DesignUX',
    name: 'Ishaan Bansal',
    role: 'ALUMNI',
    institute: 'IOD',
    hubCity: 'Bengaluru',
    topics: 'UI/UX and Interaction Design, Design Systems',
    notes: 'Director of Product Design at Swiggy, Bengaluru.',
  },
  {
    email: 'mira.chawla@jklu.edu.in',
    password: 'Mira#2026!ProductOps',
    name: 'Mira Chawla',
    role: 'ALUMNI',
    institute: 'IM',
    hubCity: 'Delhi NCR',
    topics: 'Product Strategy and Management, Behavioral Interview Prep',
    notes: 'Group Product Manager at Zomato, Delhi NCR Hub.',
  },
  {
    email: 'techspace74@gmail.com',
    password: 'Vikram#2026!AlumniLead',
    name: 'Vikram',
    role: 'ALUMNI',
    institute: 'IET',
    hubCity: 'Jaipur',
    topics: 'Backend Development, Frontend Development, Software Engineering',
    notes: 'Lead Full-Stack Architect & JKLU Alumni Mentor.',
  },
  // 11 Students
  {
    email: 'student.demo@jklu.edu.in',
    password: 'StudentDemo123!',
    name: 'Aarav Sharma',
    role: 'STUDENT',
    institute: 'IET',
    notes: 'B.Tech CSE Semester 6, Roll 2022BTECH001, Active enrollment.',
  },
  {
    email: 'priya.joshi@jklu.edu.in',
    password: 'Priya#2026!DataAI',
    name: 'Priya Joshi',
    role: 'STUDENT',
    institute: 'IET',
    notes: 'B.Tech AI & Data Science Semester 4, Roll 2022BTECH019.',
  },
  {
    email: 'tanmay.bhatnagar@jklu.edu.in',
    password: 'Tanmay#2026!CloudSys',
    name: 'Tanmay Bhatnagar',
    role: 'STUDENT',
    institute: 'IET',
    notes: 'B.Tech Electronics & Cloud Semester 2, Roll 2024BTECH045.',
  },
  {
    email: 'ananya.patel@jklu.edu.in',
    password: 'Ananya#2026!TechStrat',
    name: 'Ananya Patel',
    role: 'STUDENT',
    institute: 'IM',
    notes: 'MBA Technology & Venture Strategy Semester 4, Roll 2023MBA008.',
  },
  {
    email: 'raghav.saxena@jklu.edu.in',
    password: 'Raghav#2026!Analytics',
    name: 'Raghav Saxena',
    role: 'STUDENT',
    institute: 'IM',
    notes: 'BBA Digital Marketing & Business Analytics Semester 6, Roll 2022BBA022.',
  },
  {
    email: 'simran.kaur@jklu.edu.in',
    password: 'Simran#2026!IntlMgmt',
    name: 'Simran Kaur',
    role: 'STUDENT',
    institute: 'IM',
    notes: 'BBA International Management Semester 2, Roll 2024BBA031.',
  },
  {
    email: 'riya.verma@jklu.edu.in',
    password: 'Riya#2026!ProdDesign',
    name: 'Riya Verma',
    role: 'STUDENT',
    institute: 'IOD',
    notes: 'B.Des Product & Industrial Design Semester 6, Roll 2022BDES015.',
  },
  {
    email: 'dhruv.kapoor@jklu.edu.in',
    password: 'Dhruv#2026!SpatialUX',
    name: 'Dhruv Kapoor',
    role: 'STUDENT',
    institute: 'IOD',
    notes: 'B.Des Interaction & Spatial UX Semester 4, Roll 2022BDES029.',
  },
  {
    email: 'nandini.roy@jklu.edu.in',
    password: 'Nandini#2026!VisualComm',
    name: 'Nandini Roy',
    role: 'STUDENT',
    institute: 'IOD',
    notes: 'M.Des Communication & Visual Narrative Semester 2, Roll 2024MDES005.',
  },
  {
    email: 'chiragkumar2025@jklu.edu.in',
    password: 'Chirag#2026!BTechEng',
    name: 'Chirag Kumar',
    role: 'STUDENT',
    institute: 'IET',
    notes: 'B.Tech Student (Verified Email, Pending Enrolment Verification).',
  },
  {
    email: 'priyanshiagnani@jklu.edu.in',
    password: 'Priyanshi#2026!BTech',
    name: 'Priyanshi Agnani',
    role: 'STUDENT',
    institute: 'IET',
    notes: 'B.Tech Student (Verified Email, Pending Enrolment Verification).',
  },
];

export function generateSqlUpdateScript(): string {
  const sqlStatements = ACCOUNTS.map(acc => {
    return `UPDATE auth.users SET encrypted_password = extensions.crypt('${acc.password}', extensions.gen_salt('bf', 10)), email_confirmed_at = COALESCE(email_confirmed_at, NOW()) WHERE email = '${acc.email}';`;
  });
  return sqlStatements.join('\n');
}

export function generateCredentialsMarkdown(): string {
  const admin = ACCOUNTS.find(a => a.role === 'ADMIN')!;
  const alumni = ACCOUNTS.filter(a => a.role === 'ALUMNI');
  const students = ACCOUNTS.filter(a => a.role === 'STUDENT');

  return `# JKLU CONNECT — Demonstration Evaluation Personas (Reconciled Batch 3)

> [!IMPORTANT]
> This credentials sheet contains active evaluation accounts for project testing on hosted Supabase (\`uyqjpvqsqvipjkajigvn\`).
> This file is strictly excluded from Git. Never commit or transmit production secrets.

## Administrator Account (AAL2 TOTP Enforced)
- **Role**: ADMIN
- **Name**: ${admin.name}
- **Email**: \`${admin.email}\`
- **Password**: \`${admin.password}\`
- **MFA Secret (Base32)**: \`KDOTILRQV4J2TWUA73R2GEJT5KLPRSKL\`
- **MFA Factor ID**: \`c5b5c116-dbbc-4063-b280-c2640d006b61\`
- **Quick Verification Code**: Can be generated using any RFC 6238 TOTP generator with the secret above.

---

## 10 Demonstration Mentors (ALUMNI)

| # | Domain Focus | Name | Email | Password | Institute | Hub City | Topics |
|---|--------------|------|-------|----------|-----------|----------|--------|
${alumni.map((a, i) => `| ${i + 1} | **${a.topics?.split(',')[0] || 'Engineering'}** | ${a.name} | \`${a.email}\` | \`${a.password}\` | ${a.institute || 'IET'} | ${a.hubCity || 'Jaipur'} | ${a.topics} |`).join('\n')}

---

## 11 Demonstration Students (IET, IM, IOD)

| # | Institute | Name | Email | Password | Notes |
|---|-----------|------|-------|----------|-------|
${students.map((s, i) => `| ${i + 1} | **${s.institute}** | ${s.name} | \`${s.email}\` | \`${s.password}\` | ${s.notes} |`).join('\n')}

---
*Updated and cryptographically reconciled for M8 Batch 3 Stabilization on 2026-11-10.*
`;
}
