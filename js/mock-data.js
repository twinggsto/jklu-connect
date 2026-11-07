/* ==========================================================================
   JKLU CONNECT - Mock Data & LocalStorage Database Simulation
   Entities: STUDENTS, ALUMNI, FIELDS, MENTORSHIP_REQUESTS, SESSIONS, FEEDBACK
   ========================================================================== */

const INITIAL_DATA = {
  currentUser: {
    role: 'student', // 'student' | 'alumni' | 'admin'
    id: 101,
    name: 'Priyanshi Agnani',
    email: 'priyanshiagnani@jklu.edu.in',
    gradYear: 2026
  },
  
  students: [
    { student_id: 101, name: 'Priyanshi Agnani', email: 'priyanshiagnani@jklu.edu.in', grad_year: 2026 },
    { student_id: 102, name: 'Rohan Patel', email: 'rohan.patel@jklu.edu.in', grad_year: 2025 },
    { student_id: 103, name: 'Sneha Gupta', email: 'sneha.gupta@jklu.edu.in', grad_year: 2026 },
    { student_id: 104, name: 'Anubha Verma', email: 'anubha.verma@jklu.edu.in', grad_year: 2026 },
    { student_id: 105, name: 'Rhea Singh', email: 'rhea.singh@jklu.edu.in', grad_year: 2026 }
  ],
  
  alumni: [
    {
      alumni_id: 201,
      name: 'Aarav Mehta',
      email: 'aarav.mehta@gmail.com',
      job_title: 'Software Engineer @ Google',
      field_id: 1,
      field_name: 'Database & Systems',
      is_active: true,
      rating: 4.8,
      num_reviews: 14,
      bio: 'Database & Systems Specialist with 4+ years of industry experience in scalable architectures.'
    },
    {
      alumni_id: 202,
      name: 'Priya Singh',
      email: 'priya.singh@gmail.com',
      job_title: 'Data Analyst @ Amazon',
      field_id: 2,
      field_name: 'Data Science',
      is_active: true,
      rating: 4.6,
      num_reviews: 9,
      bio: 'Data Scientist focusing on BigQuery, machine learning models, and data pipeline optimization.'
    },
    {
      alumni_id: 203,
      name: 'Arjun Kapoor',
      email: 'arjun.kapoor@gmail.com',
      job_title: 'Backend Developer @ Meta',
      field_id: 1,
      field_name: 'Database & Systems',
      is_active: true,
      rating: 4.7,
      num_reviews: 11,
      bio: 'Expert in SQL optimization, indexing, Distributed Databases, and microservices architecture.'
    },
    {
      alumni_id: 204,
      name: 'Neha Rastogi',
      email: 'neha.rastogi@gmail.com',
      job_title: 'Fullstack Lead @ Stripe',
      field_id: 3,
      field_name: 'Web Development',
      is_active: true,
      rating: 4.9,
      num_reviews: 18,
      bio: 'Full stack web developer specialized in modern JavaScript ecosystems and responsive frontend engineering.'
    },
    {
      alumni_id: 205,
      name: 'Vikram Malhotra',
      email: 'vikram.malhotra@gmail.com',
      job_title: 'Product Manager @ Microsoft',
      field_id: 4,
      field_name: 'Management',
      is_active: true,
      rating: 4.8,
      num_reviews: 12,
      bio: 'Helping students transition into Product Management, Strategy, and tech leadership roles.'
    },
    {
      alumni_id: 206,
      name: 'Riddhima Sen',
      email: 'riddhima.sen@gmail.com',
      job_title: 'Senior Talent Lead @ LinkedIn',
      field_id: 5,
      field_name: 'Career Guidance',
      is_active: true,
      rating: 4.9,
      num_reviews: 15,
      bio: 'Assisting students in building standout resumes, acing technical HR interviews, and career growth.'
    },
    {
      alumni_id: 207,
      name: 'Karan Singhania',
      email: 'karan.singhania@gmail.com',
      job_title: 'Operations Lead @ Uber',
      field_id: 4,
      field_name: 'Management',
      is_active: true,
      rating: 4.7,
      num_reviews: 10,
      bio: 'Specialist in tech operations, agile project management, and strategic decision making.'
    },
    {
      alumni_id: 208,
      name: 'Sameer Kulkarni',
      email: 'sameer.kulkarni@gmail.com',
      job_title: 'Machine Learning Engineer @ NVIDIA',
      field_id: 6,
      field_name: 'AI & Machine Learning',
      is_active: true,
      rating: 4.9,
      num_reviews: 19,
      bio: 'Specializing in PyTorch, Large Language Models, Computer Vision, and generative AI deployment pipelines.'
    },
    {
      alumni_id: 209,
      name: 'Dr. Ritu Joshi',
      email: 'ritu.joshi@gmail.com',
      job_title: 'Senior AI Researcher @ DeepMind',
      field_id: 6,
      field_name: 'AI & Machine Learning',
      is_active: true,
      rating: 4.9,
      num_reviews: 15,
      bio: 'Mentoring in deep neural networks, transformer architectures, reinforcement learning, and research publications.'
    },
    {
      alumni_id: 210,
      name: 'Aman Verma',
      email: 'aman.verma@gmail.com',
      job_title: 'Principal Cloud Architect @ AWS',
      field_id: 7,
      field_name: 'Cloud & DevOps',
      is_active: true,
      rating: 4.8,
      num_reviews: 17,
      bio: 'AWS & Kubernetes specialist guiding on containerization, Terraform, CI/CD pipelines, and cloud infra.'
    },
    {
      alumni_id: 211,
      name: 'Shreya Mittal',
      email: 'shreya.mittal@gmail.com',
      job_title: 'Staff SRE @ Salesforce',
      field_id: 7,
      field_name: 'Cloud & DevOps',
      is_active: true,
      rating: 4.7,
      num_reviews: 13,
      bio: 'Specialist in system reliability, Docker/K8s cluster orchestration, and production observability.'
    },
    {
      alumni_id: 212,
      name: 'Kabir Singhal',
      email: 'kabir.singhal@gmail.com',
      job_title: 'Security Engineer @ CrowdStrike',
      field_id: 8,
      field_name: 'Cyber Security',
      is_active: true,
      rating: 4.9,
      num_reviews: 16,
      bio: 'Helping students master ethical hacking, network defense, penetration testing, and security certifications (OSCP/CISSP).'
    },
    {
      alumni_id: 213,
      name: 'Tanvi Mathur',
      email: 'tanvi.mathur@gmail.com',
      job_title: 'Application Security Analyst @ Cisco',
      field_id: 8,
      field_name: 'Cyber Security',
      is_active: true,
      rating: 4.8,
      num_reviews: 12,
      bio: 'Mentoring on OWASP Top 10, DevSecOps integration, cryptography, and secure code audits.'
    },
    {
      alumni_id: 214,
      name: 'Rohan Nair',
      email: 'rohan.nair@gmail.com',
      job_title: 'Senior iOS Engineer @ Apple',
      field_id: 9,
      field_name: 'Mobile Development',
      is_active: true,
      rating: 4.9,
      num_reviews: 22,
      bio: 'Swift, SwiftUI, and mobile architecture expert assisting students in building production-ready apps for the App Store.'
    },
    {
      alumni_id: 215,
      name: 'Kritika Jain',
      email: 'kritika.jain@gmail.com',
      job_title: 'Android Tech Lead @ Swiggy',
      field_id: 9,
      field_name: 'Mobile Development',
      is_active: true,
      rating: 4.8,
      num_reviews: 14,
      bio: 'Specialist in Kotlin, Jetpack Compose, Flutter cross-platform architecture, and Android performance.'
    },
    {
      alumni_id: 216,
      name: 'Alisha Agarwal',
      email: 'alisha.agarwal@gmail.com',
      job_title: 'Senior Product Designer @ Airbnb',
      field_id: 10,
      field_name: 'UI/UX Design',
      is_active: true,
      rating: 4.9,
      num_reviews: 20,
      bio: 'JKLU Design alumna mentoring in UX research, design systems, Figma workflows, and portfolio deck reviews.'
    },
    {
      alumni_id: 217,
      name: 'Manav Chawla',
      email: 'manav.chawla@gmail.com',
      job_title: 'Lead Experience Designer @ CRED',
      field_id: 10,
      field_name: 'UI/UX Design',
      is_active: true,
      rating: 4.8,
      num_reviews: 16,
      bio: 'Guiding aspiring UI/UX designers in interaction design, visual micro-interactions, and design sprints.'
    },
    {
      alumni_id: 218,
      name: 'Diya Merchant',
      email: 'diya.merchant@gmail.com',
      job_title: 'Creative Art Director @ Ogilvy',
      field_id: 11,
      field_name: 'Visual Communication',
      is_active: true,
      rating: 4.8,
      num_reviews: 13,
      bio: 'Brand identity, typography, visual storytelling, and digital creative direction specialist.'
    },
    {
      alumni_id: 219,
      name: 'Saurabh Ghosh',
      email: 'saurabh.ghosh@gmail.com',
      job_title: 'Motion & Graphic Design Lead @ Canva',
      field_id: 11,
      field_name: 'Visual Communication',
      is_active: true,
      rating: 4.9,
      num_reviews: 17,
      bio: 'Mentoring in graphic illustration, motion design, and visual brand system architecture.'
    },
    {
      alumni_id: 220,
      name: 'Siddharth Roy',
      email: 'siddharth.roy@gmail.com',
      job_title: 'Senior Industrial Designer @ Tata Motors Design',
      field_id: 12,
      field_name: 'Industrial Design',
      is_active: true,
      rating: 4.8,
      num_reviews: 14,
      bio: 'JKLU Institute of Design alumnus guiding in ergonomics, physical prototyping, CAD 3D modeling, and hardware manufacturing.'
    },
    {
      alumni_id: 221,
      name: 'Meera Sundaram',
      email: 'meera.sundaram@gmail.com',
      job_title: 'CMF & Hardware Designer @ Dyson',
      field_id: 12,
      field_name: 'Industrial Design',
      is_active: true,
      rating: 4.9,
      num_reviews: 11,
      bio: 'Specializing in consumer electronics form factors, materials, sustainable manufacturing, and product lifecycle.'
    },
    {
      alumni_id: 222,
      name: 'Nikhil Bansal',
      email: 'nikhil.bansal@gmail.com',
      job_title: 'Group Product Manager @ Flipkart',
      field_id: 13,
      field_name: 'Product Management',
      is_active: true,
      rating: 4.9,
      num_reviews: 23,
      bio: 'Guiding students in PRD writing, product roadmapping, metrics & growth analytics, and PM case interviews.'
    },
    {
      alumni_id: 223,
      name: 'Tanya Chopra',
      email: 'tanya.chopra@gmail.com',
      job_title: 'Senior PM @ Zomato',
      field_id: 13,
      field_name: 'Product Management',
      is_active: true,
      rating: 4.8,
      num_reviews: 15,
      bio: 'Specializing in B2C product growth, user retention, A/B testing, and cross-functional product leadership.'
    },
    {
      alumni_id: 224,
      name: 'Harshvardhan Goel',
      email: 'harshvardhan.goel@gmail.com',
      job_title: 'Investment Banking Associate @ Goldman Sachs',
      field_id: 14,
      field_name: 'Finance & Banking',
      is_active: true,
      rating: 4.9,
      num_reviews: 18,
      bio: 'JKLU Management alumnus guiding in financial modeling, valuation, equity research, and corporate finance.'
    },
    {
      alumni_id: 225,
      name: 'Shruti Khandelwal',
      email: 'shruti.khandelwal@gmail.com',
      job_title: 'Quantitative Analyst @ Morgan Stanley',
      field_id: 14,
      field_name: 'Finance & Banking',
      is_active: true,
      rating: 4.8,
      num_reviews: 12,
      bio: 'Mentoring in FinTech systems, risk analysis, portfolio management, and CFA preparation.'
    },
    {
      alumni_id: 226,
      name: 'Varun Kapoor',
      email: 'varun.kapoor@gmail.com',
      job_title: 'Growth Marketing Lead @ Swiggy',
      field_id: 15,
      field_name: 'Marketing & Growth',
      is_active: true,
      rating: 4.8,
      num_reviews: 17,
      bio: 'Specializing in performance marketing, search & social acquisition, brand storytelling, and user funnels.'
    },
    {
      alumni_id: 227,
      name: 'Ayush Agrawal',
      email: 'ayush.agrawal@gmail.com',
      job_title: 'Founder & CEO @ AgriTech Innovations (YC W24)',
      field_id: 16,
      field_name: 'Entrepreneurship',
      is_active: true,
      rating: 4.9,
      num_reviews: 25,
      bio: 'JKLU alumnus startup founder mentoring student founders on 0-to-1 building, venture fundraising, and MVP validation.'
    },
    {
      alumni_id: 228,
      name: 'Radhika Mehta',
      email: 'radhika.mehta@gmail.com',
      job_title: 'Early Stage Venture Partner @ Sequoia Surge',
      field_id: 16,
      field_name: 'Entrepreneurship',
      is_active: true,
      rating: 4.9,
      num_reviews: 19,
      bio: 'Mentoring student entrepreneurs in pitch decks, market sizing, seed angel funding, and go-to-market.'
    },
    {
      alumni_id: 229,
      name: 'Prateek Saxena',
      email: 'prateek.saxena@gmail.com',
      job_title: 'MS CS Candidate @ Stanford University',
      field_id: 17,
      field_name: 'Higher Education',
      is_active: true,
      rating: 4.9,
      num_reviews: 26,
      bio: 'JKLU engineering alumnus assisting students with GRE prep, Statement of Purpose (SOP), university shortlisting, and US visa prep.'
    },
    {
      alumni_id: 230,
      name: 'Ishita Mukherjee',
      email: 'ishita.mukherjee@gmail.com',
      job_title: 'MBA Candidate @ INSEAD (France)',
      field_id: 17,
      field_name: 'Higher Education',
      is_active: true,
      rating: 4.9,
      num_reviews: 18,
      bio: 'Mentoring students in GMAT prep, top European & US business school applications, essays, and global scholarships.'
    },
    {
      alumni_id: 231,
      name: 'Devansh Joshi',
      email: 'devansh.joshi@gmail.com',
      job_title: 'Staff Frontend Engineer @ Vercel',
      field_id: 3,
      field_name: 'Web Development',
      is_active: true,
      rating: 4.9,
      num_reviews: 21,
      bio: 'Expert in Next.js, React server components, modern web architecture, edge compute, and web performance optimization.'
    },
    {
      alumni_id: 232,
      name: 'Ananya Roy',
      email: 'ananya.roy@gmail.com',
      job_title: 'Lead Data Scientist @ Microsoft Research',
      field_id: 2,
      field_name: 'Data Science',
      is_active: true,
      rating: 4.8,
      num_reviews: 16,
      bio: 'Specializing in predictive analytics, large-scale data modeling, statistical testing, and BigQuery data warehousing.'
    },
    {
      alumni_id: 233,
      name: 'Sanya Bajaj',
      email: 'sanya.bajaj@gmail.com',
      job_title: 'Head of Growth Marketing @ Razorpay',
      field_id: 15,
      field_name: 'Marketing & Growth',
      is_active: true,
      rating: 4.8,
      num_reviews: 14,
      bio: 'Guiding students in B2B SaaS growth, user acquisition funnels, digital product marketing, and conversion optimization.'
    },
    {
      alumni_id: 234,
      name: 'Abhishek Sharma',
      email: 'abhishek.sharma@gmail.com',
      job_title: 'Senior Campus Recruiting Specialist @ McKinsey & Company',
      field_id: 5,
      field_name: 'Career Guidance',
      is_active: true,
      rating: 4.9,
      num_reviews: 24,
      bio: 'Consulting leader coaching students on behavioral interviews, consulting case studies, resume reviews, and HR screening.'
    }
  ],
  
  fields: [
    { field_id: 1, field_name: 'Database & Systems', category: 'Core Computer Science' },
    { field_id: 2, field_name: 'Data Science', category: 'AI & Analytics' },
    { field_id: 3, field_name: 'Web Development', category: 'Software Development' },
    { field_id: 4, field_name: 'Management', category: 'Business & Strategy' },
    { field_id: 5, field_name: 'Career Guidance', category: 'Professional Growth' },
    { field_id: 6, field_name: 'AI & Machine Learning', category: 'AI & Analytics' },
    { field_id: 7, field_name: 'Cloud & DevOps', category: 'Cloud Infrastructure' },
    { field_id: 8, field_name: 'Cyber Security', category: 'Security & Systems' },
    { field_id: 9, field_name: 'Mobile Development', category: 'Software Development' },
    { field_id: 10, field_name: 'UI/UX Design', category: 'Design & Innovation' },
    { field_id: 11, field_name: 'Visual Communication', category: 'Design & Innovation' },
    { field_id: 12, field_name: 'Industrial Design', category: 'Design & Innovation' },
    { field_id: 13, field_name: 'Product Management', category: 'Product & Strategy' },
    { field_id: 14, field_name: 'Finance & Banking', category: 'Business & Finance' },
    { field_id: 15, field_name: 'Marketing & Growth', category: 'Business & Strategy' },
    { field_id: 16, field_name: 'Entrepreneurship', category: 'Startups & Leadership' },
    { field_id: 17, field_name: 'Higher Education', category: 'Professional Growth' }
  ],
  
  mentorship_requests: [
    {
      request_id: 301,
      student_id: 101,
      student_name: 'Priyanshi Agnani',
      field_id: 1,
      field_name: 'Database & Systems',
      message: 'Need guidance on SQL Query Optimization & Indexing strategies for my web application project.',
      mentor_id: 201,
      mentor_name: 'Aarav Mehta',
      status: 'Pending',
      created_at: '2026-10-02'
    },
    {
      request_id: 302,
      student_id: 103,
      student_name: 'Sneha Gupta',
      field_id: 1,
      field_name: 'Database & Systems',
      message: 'Assistance required for ER Diagram mapping and 3NF database normalization.',
      mentor_id: 201,
      mentor_name: 'Aarav Mehta',
      status: 'Pending',
      created_at: '2026-10-04'
    },
    {
      request_id: 303,
      student_id: 101,
      student_name: 'Priyanshi Agnani',
      field_id: 2,
      field_name: 'Data Science',
      message: 'Looking for advice on preparing for data analyst campus placements and technical interviews.',
      mentor_id: 202,
      mentor_name: 'Priya Singh',
      status: 'Pending',
      created_at: '2026-09-28'
    },
    {
      request_id: 304,
      student_id: 102,
      student_name: 'Rohan Patel',
      field_id: 3,
      field_name: 'Web Development',
      message: 'Code review and architecture advice for my full stack web development project.',
      mentor_id: 204,
      mentor_name: 'Neha Rastogi',
      status: 'Pending',
      created_at: '2026-10-03'
    },
    {
      request_id: 305,
      student_id: 103,
      student_name: 'Sneha Gupta',
      field_id: 3,
      field_name: 'Web Development',
      message: 'Guidance on frontend state management, responsive UI components, and API design.',
      mentor_id: 204,
      mentor_name: 'Neha Rastogi',
      status: 'Pending',
      created_at: '2026-10-04'
    },
    {
      request_id: 306,
      student_id: 101,
      student_name: 'Priyanshi Agnani',
      field_id: 4,
      field_name: 'Management',
      message: 'Advice on transitioning into Product Management and preparing PM case studies.',
      mentor_id: 205,
      mentor_name: 'Vikram Malhotra',
      status: 'Pending',
      created_at: '2026-10-03'
    },
    {
      request_id: 307,
      student_id: 102,
      student_name: 'Rohan Patel',
      field_id: 5,
      field_name: 'Career Guidance',
      message: 'Need help with resume review and preparing for HR placement interviews.',
      mentor_id: 206,
      mentor_name: 'Riddhima Sen',
      status: 'Pending',
      created_at: '2026-10-04'
    },
    {
      request_id: 312,
      student_id: 105,
      student_name: 'Rhea Singh',
      field_id: 10,
      field_name: 'UI/UX Design',
      message: 'Need portfolio critique on my Figma design systems and mobile case studies.',
      mentor_id: 217,
      mentor_name: 'Alisha Agarwal',
      status: 'Accepted',
      created_at: '2026-11-06'
    }
  ],
  
  sessions: [
    {
      session_id: 401,
      request_id: 301,
      student_id: 101,
      student_name: 'Priyanshi Agnani',
      alumni_id: 201,
      mentor_name: 'Aarav Mehta',
      field_name: 'Database & Systems Mentorship',
      session_date: '2026-10-23',
      start_time: '16:00',
      end_time: '16:30',
      status: 'Scheduled'
    },
    {
      session_id: 402,
      request_id: 302,
      student_id: 103,
      student_name: 'Sneha Gupta',
      alumni_id: 201,
      mentor_name: 'Aarav Mehta',
      field_name: 'Database & Systems Mentorship',
      session_date: '2026-10-25',
      start_time: '17:00',
      end_time: '17:30',
      status: 'Scheduled'
    },
    {
      session_id: 403,
      request_id: 303,
      student_id: 101,
      student_name: 'Priyanshi Agnani',
      alumni_id: 202,
      mentor_name: 'Priya Singh',
      field_name: 'Data Science Guidance',
      session_date: '2026-10-26',
      start_time: '11:00',
      end_time: '11:30',
      status: 'Scheduled'
    },
    {
      session_id: 404,
      request_id: 304,
      student_id: 102,
      student_name: 'Rohan Patel',
      alumni_id: 204,
      mentor_name: 'Neha Rastogi',
      field_name: 'Web Development Mentorship',
      session_date: '2026-10-27',
      start_time: '14:00',
      end_time: '14:30',
      status: 'Scheduled'
    },
    {
      session_id: 405,
      request_id: 308,
      student_id: 101,
      student_name: 'Priyanshi Agnani',
      alumni_id: 203,
      mentor_name: 'Arjun Kapoor',
      field_name: 'DBMS Normalization',
      session_date: '2026-10-28',
      start_time: '15:00',
      end_time: '15:30',
      status: 'Scheduled'
    },
    {
      session_id: 406,
      request_id: 309,
      student_id: 103,
      student_name: 'Sneha Gupta',
      alumni_id: 205,
      mentor_name: 'Vikram Malhotra',
      field_name: 'Product Strategy & PM',
      session_date: '2026-10-29',
      start_time: '18:00',
      end_time: '18:30',
      status: 'Scheduled'
    },
    {
      session_id: 407,
      request_id: 310,
      student_id: 101,
      student_name: 'Priyanshi Agnani',
      alumni_id: 201,
      mentor_name: 'Aarav Mehta',
      field_name: 'Database & Systems Mentorship',
      session_date: '2026-11-12',
      start_time: '16:00',
      end_time: '16:30',
      status: 'Scheduled'
    },
    {
      session_id: 408,
      request_id: 311,
      student_id: 101,
      student_name: 'Priyanshi Agnani',
      alumni_id: 202,
      mentor_name: 'Priya Singh',
      field_name: 'Data Science Guidance',
      session_date: '2026-11-15',
      start_time: '11:00',
      end_time: '11:30',
      status: 'Scheduled'
    },
    {
      session_id: 409,
      request_id: 312,
      student_id: 105,
      student_name: 'Rhea Singh',
      alumni_id: 217,
      mentor_name: 'Alisha Agarwal',
      field_name: 'UI/UX Design Portfolio Review',
      session_date: '2026-11-14',
      start_time: '15:00',
      end_time: '15:30',
      status: 'Scheduled'
    }
  ],
  
  feedback: [
    {
      feedback_id: 501,
      session_id: 402,
      mentor_name: 'Arjun Kapoor',
      student_name: 'Priyanshi Agnani',
      rating: 5,
      review_text: 'Extremely helpful session! Cleared all my doubts on 3NF vs BCNF schema design and database indexing.',
      created_at: '2026-09-25'
    },
    {
      feedback_id: 502,
      session_id: 404,
      mentor_name: 'Priya Singh',
      student_name: 'Priyanshi Agnani',
      rating: 5,
      review_text: 'Fantastic guidance on BigQuery SQL analytics, machine learning pipeline design, and data analyst placement interview strategies!',
      created_at: '2026-09-29'
    },
    {
      feedback_id: 503,
      session_id: 405,
      mentor_name: 'Priya Singh',
      student_name: 'Rohan Patel',
      rating: 5,
      review_text: 'Priya gave super clear insights on Data Science portfolio projects and ML model evaluation metrics.',
      created_at: '2026-09-30'
    },
    {
      feedback_id: 504,
      session_id: 406,
      mentor_name: 'Aarav Mehta',
      student_name: 'Rohan Patel',
      rating: 5,
      review_text: 'Aarav explained system design concepts, distributed database partitioning, and query optimization very clearly.',
      created_at: '2026-10-01'
    },
    {
      feedback_id: 505,
      session_id: 407,
      mentor_name: 'Neha Rastogi',
      student_name: 'Sneha Gupta',
      rating: 5,
      review_text: 'Loved the code review! Neha gave awesome tips on React performance, modern frontend state management, and API design.',
      created_at: '2026-10-02'
    },
    {
      feedback_id: 506,
      session_id: 408,
      mentor_name: 'Vikram Malhotra',
      student_name: 'Priyanshi Agnani',
      rating: 5,
      review_text: 'Vikram gave fantastic guidance on Product Management interview case studies, product metrics, and resume framing.',
      created_at: '2026-10-03'
    },
    {
      feedback_id: 507,
      session_id: 409,
      mentor_name: 'Riddhima Sen',
      student_name: 'Rohan Patel',
      rating: 5,
      review_text: 'Riddhima provided an in-depth resume review and mock HR interview tips that boosted my confidence immensely!',
      created_at: '2026-10-04'
    },
    {
      feedback_id: 508,
      session_id: 410,
      mentor_name: 'Priya Singh',
      student_name: 'Sneha Gupta',
      rating: 5,
      review_text: 'Priya helped me prepare for data analyst technical rounds and SQL join optimization queries. Highly recommended!',
      created_at: '2026-10-01'
    },
    {
      feedback_id: 509,
      session_id: 411,
      mentor_name: 'Aarav Mehta',
      student_name: 'Priyanshi Agnani',
      rating: 5,
      review_text: 'Incredible mentor! Aarav explained indexing, query execution plans, and B-Trees in simple terms.',
      created_at: '2026-09-28'
    },
    {
      feedback_id: 510,
      session_id: 412,
      mentor_name: 'Neha Rastogi',
      student_name: 'Priyanshi Agnani',
      rating: 5,
      review_text: 'Neha gave me detailed feedback on UI design best practices and fullstack JavaScript project structure.',
      created_at: '2026-09-30'
    },
    {
      feedback_id: 511,
      session_id: 413,
      mentor_name: 'Karan Singhania',
      student_name: 'Rohan Patel',
      rating: 5,
      review_text: 'Karan shared great strategies on tech operations, agile sprint planning, and leadership principles.',
      created_at: '2026-10-02'
    },
    {
      feedback_id: 512,
      session_id: 414,
      mentor_name: 'Arjun Kapoor',
      student_name: 'Sneha Gupta',
      rating: 5,
      review_text: 'Super informative session on backend microservices architecture and distributed locking.',
      created_at: '2026-10-03'
    },
    {
      feedback_id: 513,
      session_id: 415,
      mentor_name: 'Vikram Malhotra',
      student_name: 'Sneha Gupta',
      rating: 5,
      review_text: 'Vikram provided actionable tips for transitioning into Product Strategy and cracking PM case studies.',
      created_at: '2026-10-04'
    },
    {
      feedback_id: 514,
      session_id: 416,
      mentor_name: 'Riddhima Sen',
      student_name: 'Priyanshi Agnani',
      rating: 5,
      review_text: 'Riddhima reviewed my LinkedIn profile and resume line by line. Received callbacks within a week!',
      created_at: '2026-10-04'
    },
    {
      feedback_id: 515,
      session_id: 417,
      mentor_name: 'Karan Singhania',
      student_name: 'Sneha Gupta',
      rating: 4,
      review_text: 'Very structured overview of operations management and cross-functional project execution.',
      created_at: '2026-10-05'
    }
  ]
};

// Initialize LocalStorage if empty or sync updated seed data
function initDB(force = false) {
  if (force || !localStorage.getItem('alumni_connect_db')) {
    localStorage.setItem('alumni_connect_db', JSON.stringify(INITIAL_DATA));
  } else {
    // Sync seed entities if missing, while strictly preserving the logged-in user's identity
    try {
      const stored = JSON.parse(localStorage.getItem('alumni_connect_db'));
      if (stored) {
        // Ensure student accounts exist
        if (Array.isArray(stored.students)) {
          INITIAL_DATA.students.forEach(initS => {
            const existing = stored.students.find(s => s.student_id === initS.student_id);
            if (!existing) {
              stored.students.push(initS);
            }
          });
        } else {
          stored.students = INITIAL_DATA.students;
        }

        // Ensure alumni exist
        if (Array.isArray(stored.alumni)) {
          INITIAL_DATA.alumni.forEach(initA => {
            const existing = stored.alumni.find(a => a.alumni_id === initA.alumni_id);
            if (!existing) {
              stored.alumni.push(initA);
            } else {
              if (existing.alumni_id === 205) existing.is_active = true;
            }
          });
        }

        // Ensure fields exist and are synced
        if (Array.isArray(stored.fields)) {
          INITIAL_DATA.fields.forEach(initFld => {
            const existing = stored.fields.find(f => f.field_id === initFld.field_id || f.field_name === initFld.field_name);
            if (!existing) stored.fields.push(initFld);
          });
        } else {
          stored.fields = INITIAL_DATA.fields;
        }
        
        // Sync requests if missing or merge new seed requests
        if (!Array.isArray(stored.mentorship_requests) || stored.mentorship_requests.length === 0) {
          stored.mentorship_requests = INITIAL_DATA.mentorship_requests;
        } else {
          INITIAL_DATA.mentorship_requests.forEach(initReq => {
            const exists = stored.mentorship_requests.find(r => r.request_id === initReq.request_id);
            if (!exists) stored.mentorship_requests.push(initReq);
          });
        }

        // Sync feedback if missing
        if (!Array.isArray(stored.feedback) || stored.feedback.length === 0) {
          stored.feedback = INITIAL_DATA.feedback;
        }

        // Sync sessions if missing
        if (!Array.isArray(stored.sessions) || stored.sessions.length === 0) {
          stored.sessions = INITIAL_DATA.sessions;
        } else {
          // Merge seed sessions if missing
          INITIAL_DATA.sessions.forEach(initSess => {
            const exists = stored.sessions.find(s => s.session_id === initSess.session_id);
            if (!exists) stored.sessions.push(initSess);
          });
        }

        // Automatically mark sessions as Completed if date has passed
        autoCompletePastSessions(stored);

        // Auto-migrate legacy @college.edu emails to official @jklu.edu.in
        if (stored.currentUser && stored.currentUser.role === 'student') {
          if (stored.currentUser.name === 'Priyanshi Agnani' || (stored.currentUser.email && stored.currentUser.email.includes('priyanshi'))) {
            stored.currentUser.email = 'priyanshiagnani@jklu.edu.in';
          } else if (stored.currentUser.email && stored.currentUser.email.includes('@college.edu')) {
            stored.currentUser.email = stored.currentUser.email.replace('@college.edu', '@jklu.edu.in').replace(/\./g, '');
          }
        }
        if (Array.isArray(stored.students)) {
          stored.students.forEach(s => {
            if (s.name === 'Priyanshi Agnani' || s.student_id === 101) {
              s.email = 'priyanshiagnani@jklu.edu.in';
            } else if (s.email && s.email.includes('@college.edu')) {
              s.email = s.email.replace('@college.edu', '@jklu.edu.in');
            }
          });
        }

        // Preserves stored.currentUser exactly as logged in - never overwrite with hardcoded names!
        localStorage.setItem('alumni_connect_db', JSON.stringify(stored));
      }
    } catch (e) {
      localStorage.setItem('alumni_connect_db', JSON.stringify(INITIAL_DATA));
    }
  }
}

// Automatically mark sessions as Completed if their scheduled date & time has passed
function autoCompletePastSessions(db) {
  if (!db || !Array.isArray(db.sessions)) return false;
  let changed = false;
  const now = new Date();

  db.sessions.forEach(s => {
    if (s.status === 'Scheduled' && s.session_date) {
      try {
        const dateParts = s.session_date.split('-').map(Number);
        if (dateParts.length === 3) {
          const timeParts = (s.end_time || s.start_time || '23:59').split(':').map(Number);
          const endHour = isNaN(timeParts[0]) ? 23 : timeParts[0];
          const endMin = isNaN(timeParts[1]) ? 59 : timeParts[1];
          const sessionEnd = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], endHour, endMin, 0);

          if (sessionEnd < now) {
            s.status = 'Completed';
            s.auto_completed = true;
            changed = true;
          }
        }
      } catch (e) {
        // Safe failover
      }
    }
  });

  return changed;
}

// Get full Database object
function getDB() {
  initDB();
  const db = JSON.parse(localStorage.getItem('alumni_connect_db'));
  if (db && autoCompletePastSessions(db)) {
    saveDB(db);
  }
  return db;
}

// Save full Database object
function saveDB(db) {
  localStorage.setItem('alumni_connect_db', JSON.stringify(db));
}

// Helper getter functions
function getCurrentUser() {
  const db = getDB();
  return db.currentUser || INITIAL_DATA.currentUser;
}

function formatNameFromEmail(email) {
  if (!email) return 'User';
  let raw = email.split('@')[0].trim();
  raw = raw.replace(/\d+/g, '');
  let formatted = raw.replace(/[._\-+]/g, ' ').trim();
  formatted = formatted.replace(/([a-z])([A-Z])/g, '$1 $2');

  if (!formatted.includes(' ')) {
    const commonLastNames = ['singh', 'sharma', 'kumar', 'gupta', 'patel', 'mehta', 'verma', 'kapoor', 'rastogi', 'malhotra', 'sen', 'reddy', 'yadav', 'jain', 'mishra', 'agarwal'];
    for (const ln of commonLastNames) {
      if (formatted.toLowerCase().endsWith(ln) && formatted.length > ln.length) {
        const first = formatted.slice(0, formatted.length - ln.length);
        formatted = `${first} ${ln}`;
        break;
      }
    }
  }

  const result = formatted
    .split(/\s+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');

  return result || 'User';
}

function calculateScheduledDate(baseDateInput, offsetDays = 1) {
  let dateObj;
  if (baseDateInput instanceof Date) {
    dateObj = new Date(baseDateInput);
  } else if (typeof baseDateInput === 'string' && baseDateInput.includes('-')) {
    const parts = baseDateInput.split('-');
    dateObj = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  } else {
    dateObj = new Date();
  }

  dateObj.setDate(dateObj.getDate() + offsetDays);

  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatReadableDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = parseInt(parts[2], 10);
  const month = months[parseInt(parts[1], 10) - 1] || '';
  const year = parts[0];
  return `${day} ${month} ${year}`;
}

function setCurrentUserRole(role, id = null, name = null, email = null) {
  const db = getDB();
  if (role === 'student') {
    const studentEmail = email ? email.trim() : (name ? `${name.toLowerCase().replace(/[\s\.]+/g, '')}@jklu.edu.in` : 'priyanshiagnani@jklu.edu.in');
    const studentName = name ? name.trim() : formatNameFromEmail(studentEmail);

    let matchedStudent = null;
    if (id) {
      matchedStudent = db.students.find(s => String(s.student_id) === String(id));
    }
    if (!matchedStudent && email) {
      matchedStudent = db.students.find(s => s.email && s.email.toLowerCase() === studentEmail.toLowerCase());
    }
    if (!matchedStudent && name) {
      matchedStudent = db.students.find(s => s.name && s.name.toLowerCase() === studentName.toLowerCase());
    }
    if (!matchedStudent && name) {
      matchedStudent = db.students.find(s => s.name && (
        s.name.toLowerCase().startsWith(studentName.toLowerCase()) || 
        studentName.toLowerCase().startsWith(s.name.toLowerCase()) ||
        s.name.toLowerCase().split(' ')[0] === studentName.toLowerCase().split(' ')[0]
      ));
    }

    if (!matchedStudent) {
      matchedStudent = {
        student_id: id || Date.now(),
        name: studentName,
        email: studentEmail,
        grad_year: 2026
      };
      db.students.push(matchedStudent);
    } else {
      if (name && name.includes(' ')) matchedStudent.name = studentName;
      if (email && email.includes('@')) matchedStudent.email = studentEmail;
    }

    db.currentUser = {
      role: 'student',
      id: matchedStudent.student_id,
      name: matchedStudent.name,
      email: matchedStudent.email,
      gradYear: matchedStudent.grad_year || 2026
    };
  } else if (role === 'alumni') {
    const alumniEmail = email ? email.trim() : '';
    const alumniName = name ? name.trim() : formatNameFromEmail(alumniEmail);

    let matchedAlumni = null;
    if (id) {
      matchedAlumni = db.alumni.find(a => String(a.alumni_id) === String(id));
    }
    if (!matchedAlumni && alumniEmail) {
      matchedAlumni = db.alumni.find(a => a.email.toLowerCase() === alumniEmail.toLowerCase());
    }
    if (!matchedAlumni && alumniName) {
      matchedAlumni = db.alumni.find(a => a.name.toLowerCase() === alumniName.toLowerCase());
    }

    // Never overwrite a custom alumni user with default Aarav Mehta
    if (!matchedAlumni) {
      const generatedName = alumniName || formatNameFromEmail(alumniEmail) || 'Alumni Mentor';
      matchedAlumni = {
        alumni_id: id || Date.now(),
        name: generatedName,
        email: alumniEmail || `${generatedName.toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
        job_title: 'Software Engineer',
        field_id: 1,
        field_name: 'Database & Systems',
        is_active: true,
        rating: 5.0,
        num_reviews: 1,
        bio: 'Passionate alumni mentor ready to assist students with industry guidance.'
      };
      db.alumni.unshift(matchedAlumni);
    }

    db.currentUser = {
      role: 'alumni',
      id: matchedAlumni.alumni_id,
      name: matchedAlumni.name,
      email: matchedAlumni.email,
      job_title: matchedAlumni.job_title || 'Alumni Mentor'
    };
  }
  saveDB(db);
}

// Register a brand new Student or Alumni user
function registerNewUser(userData) {
  const db = getDB();
  const newId = Date.now();

  const commonAcademicData = {
    dob: userData.dob || '2004-05-15',
    mobile: userData.mobile ? `${userData.countryCode || '+91'} ${userData.mobile}` : '',
    country: userData.country || 'India',
    state: userData.state || 'Rajasthan',
    city: userData.city || 'Jaipur',
    location: userData.location || `${userData.city || 'Jaipur'}, ${userData.state || 'Rajasthan'}, ${userData.country || 'India'}`,
    entry_year: parseInt(userData.entryYear) || 2022,
    grad_year: parseInt(userData.gradYear) || 2026,
    degree: userData.degree || 'B.Tech',
    department: userData.department || 'Computer Science & Engineering',
    specialization: userData.specialization || 'Software Engineering'
  };

  if (userData.role === 'student') {
    const newStudent = {
      student_id: newId,
      name: userData.name,
      email: userData.email,
      id_card_photo: userData.idCardPhoto || 'student_id_card.jpg',
      is_verified: true,
      ...commonAcademicData
    };
    db.students.push(newStudent);

    db.currentUser = {
      role: 'student',
      id: newId,
      name: userData.name,
      email: userData.email,
      id_card_photo: userData.idCardPhoto || 'student_id_card.jpg',
      is_verified: true,
      ...commonAcademicData
    };
  } else if (userData.role === 'alumni') {
    // Map field name to field_id or dynamically create entry
    const fieldObj = (db.fields && db.fields.find(f => f.field_name === userData.fieldName)) || {
      field_id: Date.now(),
      field_name: userData.fieldName || 'General Mentorship'
    };
    
    const newAlumni = {
      alumni_id: newId,
      name: userData.name,
      email: userData.email,
      job_title: userData.jobTitle || 'Software Engineer',
      field_id: fieldObj.field_id,
      field_name: fieldObj.field_name,
      degree_certificate: userData.degreeCertificate || 'jklu_degree_certificate.pdf',
      is_verified: true,
      is_active: true,
      rating: 5.0,
      num_reviews: 0,
      bio: userData.bio || `Specialist in ${fieldObj.field_name} guidance.`,
      ...commonAcademicData
    };
    db.alumni.unshift(newAlumni); // Add to top of mentor search

    db.currentUser = {
      role: 'alumni',
      id: newId,
      name: userData.name,
      email: userData.email,
      job_title: userData.jobTitle || 'Software Engineer',
      jobTitle: userData.jobTitle || 'Software Engineer',
      field_name: fieldObj.field_name,
      fieldName: fieldObj.field_name,
      degree_certificate: userData.degreeCertificate || 'jklu_degree_certificate.pdf',
      is_verified: true,
      ...commonAcademicData
    };
  }

  saveDB(db);
  return db.currentUser;
}

// Reset data back to initial seed
function resetDemoData() {
  localStorage.removeItem('alumni_connect_db');
  initDB(true);
}

// Auto-run init
initDB();
