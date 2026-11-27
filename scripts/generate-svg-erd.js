import fs from 'fs';
import path from 'path';

function buildSvgErd() {
  const width = 2800;
  const height = 1950;

  let svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="background-color: #FAFAFA; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
  <defs>
    <!-- Shadow filter -->
    <filter id="drop-shadow" x="-5%" y="-5%" width="115%" height="115%">
      <feDropShadow dx="1" dy="2" stdDeviation="2" flood-color="#000000" flood-opacity="0.08"/>
    </filter>
    <filter id="soft-shadow" x="-5%" y="-5%" width="115%" height="115%">
      <feDropShadow dx="1" dy="1" stdDeviation="1.5" flood-color="#000000" flood-opacity="0.06"/>
    </filter>
    
    <!-- Marker for special directional lines if needed -->
    <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="#455A64" />
    </marker>
  </defs>

  <!-- Title Header Banner -->
  <rect x="50" y="30" width="2700" height="70" rx="8" fill="#FFFFFF" stroke="#CFD8DC" stroke-width="1.5" filter="url(#drop-shadow)"/>
  <text x="80" y="65" font-size="22" font-weight="bold" fill="#1A237E">JKLU CONNECT — Complete Entity-Relationship Diagram (Traditional Chen Notation)</text>
  <text x="80" y="88" font-size="13" fill="#546E7A">Authoritative System Architecture &amp; Physical Schema Specification | PostgreSQL 17.11 (AWS ap-south-1 Mumbai) | 36 Base Tables, 1 View, 343 Columns, 69 Foreign Keys</text>

  <!-- Module Legend & Stats Banner -->
  <g transform="translate(1850, 42)">
    <rect x="0" y="0" width="870" height="48" rx="6" fill="#F8F9FA" stroke="#E0E0E0" stroke-width="1"/>
    <!-- Legend items -->
    <rect x="15" y="14" width="22" height="18" fill="#E1D5E7" stroke="#9673A6" stroke-width="1.5"/>
    <text x="43" y="28" font-size="11" font-weight="600" fill="#37474F">Strong Entity</text>

    <g transform="translate(135, 14)">
      <rect x="0" y="0" width="22" height="18" fill="#E1D5E7" stroke="#9673A6" stroke-width="1.5"/>
      <rect x="3" y="3" width="16" height="12" fill="none" stroke="#9673A6" stroke-width="1"/>
      <text x="28" y="14" font-size="11" font-weight="600" fill="#37474F">Weak Entity</text>
    </g>

    <g transform="translate(230, 14)">
      <polygon points="11,0 22,9 11,18 0,9" fill="#DAE8FC" stroke="#6C8EBF" stroke-width="1.5"/>
      <text x="28" y="14" font-size="11" font-weight="600" fill="#37474F">Relationship</text>
    </g>

    <g transform="translate(330, 14)">
      <ellipse cx="12" cy="9" rx="12" ry="7" fill="#FFF2CC" stroke="#D6B656" stroke-width="1.5"/>
      <text x="30" y="14" font-size="11" font-weight="600" fill="#37474F">Key Attribute (PK)</text>
    </g>

    <g transform="translate(460, 14)">
      <ellipse cx="12" cy="9" rx="12" ry="7" fill="#F5F5F5" stroke="#666666" stroke-width="1"/>
      <text x="30" y="14" font-size="11" font-weight="600" fill="#37474F">Normal Attribute</text>
    </g>

    <g transform="translate(585, 14)">
      <ellipse cx="12" cy="9" rx="12" ry="8" fill="#F5F5F5" stroke="#666666" stroke-width="1.2"/>
      <ellipse cx="12" cy="9" rx="8" ry="5" fill="none" stroke="#666666" stroke-width="1"/>
      <text x="30" y="14" font-size="11" font-weight="600" fill="#37474F">Multivalued</text>
    </g>

    <g transform="translate(685, 14)">
      <ellipse cx="12" cy="9" rx="12" ry="7" fill="#F5F5F5" stroke="#666666" stroke-width="1" stroke-dasharray="3,2"/>
      <text x="30" y="14" font-size="11" font-weight="600" fill="#37474F">Derived</text>
    </g>
  </g>
`;

  // Helper functions for SVG elements
  function rectEntity(x, y, w, h, label, isWeak = false, color = '#E1D5E7', stroke = '#9673A6') {
    let s = `<g class="entity" filter="url(#soft-shadow)">`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${color}" stroke="${stroke}" stroke-width="2"/>`;
    if (isWeak) {
      s += `<rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" fill="none" stroke="${stroke}" stroke-width="1.2"/>`;
    }
    s += `<text x="${x + w / 2}" y="${y + h / 2 + 5}" font-size="12" font-weight="bold" fill="#212121" text-anchor="middle">${label}</text>`;
    s += `</g>\n`;
    return s;
  }

  function rhombusRel(cx, cy, w, h, label, isWeak = false, color = '#DAE8FC', stroke = '#6C8EBF') {
    const hw = w / 2;
    const hh = h / 2;
    let s = `<g class="relationship" filter="url(#soft-shadow)">`;
    s += `<polygon points="${cx},${cy - hh} ${cx + hw},${cy} ${cx},${cy + hh} ${cx - hw},${cy}" fill="${color}" stroke="${stroke}" stroke-width="1.5"/>`;
    if (isWeak) {
      s += `<polygon points="${cx},${cy - hh + 4} ${cx + hw - 5},${cy} ${cx},${cy + hh - 4} ${cx - hw + 5},${cy}" fill="none" stroke="${stroke}" stroke-width="1"/>`;
    }
    s += `<text x="${cx}" y="${cy + 4}" font-size="10.5" font-weight="bold" fill="#0D47A1" text-anchor="middle">${label}</text>`;
    s += `</g>\n`;
    return s;
  }

  function ellipseAttr(cx, cy, rx, ry, label, isPk = false, isMultivalued = false, isDerived = false) {
    let fill = '#F5F5F5';
    let stroke = '#666666';
    if (isPk) { fill = '#FFF2CC'; stroke = '#D6B656'; }

    let s = `<g class="attribute">`;
    s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${isPk ? 1.5 : 1}" ${isDerived ? 'stroke-dasharray="3,2"' : ''}/>`;
    if (isMultivalued) {
      s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx - 3}" ry="${ry - 3}" fill="none" stroke="${stroke}" stroke-width="1"/>`;
    }
    if (isPk) {
      s += `<text x="${cx}" y="${cy + 4}" font-size="9.5" font-weight="bold" fill="#B78103" text-anchor="middle" text-decoration="underline">${label}</text>`;
    } else {
      s += `<text x="${cx}" y="${cy + 4}" font-size="9.5" fill="#424242" text-anchor="middle">${label}</text>`;
    }
    s += `</g>\n`;
    return s;
  }

  function lineConn(x1, y1, x2, y2, card = '', isDashed = false) {
    let s = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#455A64" stroke-width="1.2" ${isDashed ? 'stroke-dasharray="4,3"' : ''}/>\n`;
    if (card) {
      // Place text near the first point
      const mx = x1 + (x2 - x1) * 0.28;
      const my = y1 + (y2 - y1) * 0.28;
      s += `<rect x="${mx - 10}" y="${my - 8}" width="20" height="14" rx="2" fill="#FFFFFF" fill-opacity="0.85"/>\n`;
      s += `<text x="${mx}" y="${my + 3}" font-size="10.5" font-weight="bold" fill="#D32F2F" text-anchor="middle">${card}</text>\n`;
    }
    return s;
  }

  function moduleFrame(x, y, w, h, title, color = '#607D8B') {
    let s = `<g class="module-container">`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#FFFFFF" stroke="${color}" stroke-width="1.2" stroke-dasharray="6,4" filter="url(#drop-shadow)"/>`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="28" rx="8" fill="${color}" fill-opacity="0.12"/>`;
    s += `<text x="${x + 16}" y="${y + 19}" font-size="12" font-weight="bold" fill="${color}" letter-spacing="0.5">${title}</text>`;
    s += `</g>\n`;
    return s;
  }

  // =========================================================================
  // RENDER MODULE BOXES
  // =========================================================================
  svg += moduleFrame(50, 120, 780, 530, 'MODULE A: USER &amp; IDENTITY MANAGEMENT (Taxonomy &amp; Profile Scoping)', '#673AB7');
  svg += moduleFrame(860, 120, 1080, 600, 'MODULE B: ACADEMIC HIERARCHY &amp; ENROLLMENT (Institutes, Programmes, Cohorts &amp; Roster)', '#00897B');
  svg += moduleFrame(1970, 120, 780, 600, 'MODULE G: NOTIFICATIONS &amp; ADMIN GOVERNANCE', '#C2185B');

  svg += moduleFrame(50, 680, 780, 560, 'MODULE C: CONNECTIONS, PRIVACY &amp; NETWORKING', '#1E88E5');
  svg += moduleFrame(860, 750, 1080, 580, 'MODULE D &amp; E: MENTORSHIP LIFECYCLE &amp; SESSION FEEDBACK', '#E65100');
  svg += moduleFrame(1970, 750, 780, 580, 'MODULE F: CAREERS, JOB APPLICATIONS &amp; REFERRALS', '#2E7D32');

  // Architecture summary banner at bottom
  svg += `<rect x="50" y="1360" width="2700" height="540" rx="8" fill="#FFFFFF" stroke="#B0BEC5" stroke-width="1" filter="url(#drop-shadow)"/>\n`;
  svg += `<text x="80" y="1395" font-size="16" font-weight="bold" fill="#263238">JKLU CONNECT ARCHITECTURAL INVARIANTS &amp; PHYSICAL POSTGRESQL CONSTRAINTS</text>\n`;

  // Draw 4 informative architectural panels at the bottom
  const panels = [
    {
      title: '1. Identity Scoping & Role Specialization (Module A)',
      x: 80, y: 1415, w: 620, h: 460,
      points: [
        'Central USERS table acts as the Total Exclusive Specialization root.',
        'Discriminator column: role IN (\'STUDENT\', \'ALUMNI\', \'ADMIN\').',
        'Student profile fields (projects, achievements, hackathons) denormalized for zero-join speed.',
        'Alumni profile fields (company, degree, mentorship_interests) denormalized.',
        'USER_EMAILS models 1:N multi-email ownership (institutional @jklu.edu.in vs login email).',
        'PROFILE_SKILLS establishes M:N associative mapping with canonical SKILLS taxonomy.',
        'profile_directory_view strips sensitive phone and city fields for privacy.',
        'RLS prevents peer scraping: Student B querying Student A row returns 0 rows.'
      ]
    },
    {
      title: '2. Academic Hierarchy & Roll Sequences (Module B)',
      x: 740, y: 1415, w: 640, h: 460,
      points: [
        'Institutes: Canonical 3 entities — IET (Engineering), IM (Management), IOD (Design).',
        'Programmes: B.Tech (8 sem), BBA (6 sem), B.Des (8 sem).',
        'Cohorts: admission_year separated from expected_graduation_year.',
        'Invariant: expected_graduation_year = admission_year + (duration_semesters / 2).',
        'student_enrolments: Supports pre-enrolled registrar roster rows (user_id IS NULL).',
        'Linking: Active signup links official_email to user_id, transitioning account to ACTIVE.',
        'ROLL_NUMBER_SEQUENCES: UNIQUE(programme_id, admission_year) serializes allocation.',
        'Format: [Year][Prefix][PaddedSequence] (e.g. 2025BTECH075). Atomic locking via RPC.'
      ]
    },
    {
      title: '3. Mentorship 45-Min Lifecycle & Feedback (Modules D & E)',
      x: 1420, y: 1415, w: 640, h: 460,
      points: [
        'Invariant: (scheduled_end_at - scheduled_start_at) = INTERVAL \'45 minutes\'.',
        'Early Join Lock: get_session_meeting_access rejects join before scheduled_start_at.',
        'Post-End Join Lock: Rejects join after scheduled_end_at with SESSION_JOIN_CLOSED.',
        'Awaiting Completion: Client timer dynamically derives AWAITING COMPLETION without page reload.',
        'Dual Completion: Either Student or Alumni mentor can mark session COMPLETED via RPC.',
        'Idempotency: Subsequent completion calls succeed with zero redundant history rows.',
        'SESSION_FEEDBACK: 1:1 with mentorship_sessions via UNIQUE(session_id).',
        'Multi-Dimensional Ratings: Overall, Communication, Helpfulness, Relevance (1-5).'
      ]
    },
    {
      title: '4. Networking, Careers & Governance (Modules C, F, G)',
      x: 2100, y: 1415, w: 620, h: 460,
      points: [
        'CONNECTIONS: Enforces user_one_id < user_two_id canonical ordering to eliminate duplication.',
        'CONTACT_SHARING_CONSENTS: Bilateral explicit permission required to reveal email/phone.',
        'OPPORTUNITIES & REFERRALS: Referral requests targeted to specific alumni employees.',
        'REFERRAL_INTERNAL_NOTES: Private notes attached to referral requests (CASCADE delete).',
        'ADMINISTRATIVE_AUDIT_LOGS: Immutable append-only audit trail for all elevated admin actions.',
        'AAL2 Enforcement: Admin student verification and contact inspection require MFA TOTP.',
        'LIFECYCLE_TRANSITION_EVENTS: Tracks user account state transitions with audit reasons.'
      ]
    }
  ];

  for (const p of panels) {
    svg += `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="6" fill="#F8F9FA" stroke="#CFD8DC" stroke-width="1"/>\n`;
    svg += `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="30" rx="6" fill="#ECEFF1"/>\n`;
    svg += `<text x="${p.x + 14}" y="${p.y + 20}" font-size="11.5" font-weight="bold" fill="#37474F">${p.title}</text>\n`;
    let lineY = p.y + 55;
    for (const pt of p.points) {
      svg += `<circle cx="${p.x + 20}" cy="${lineY - 4}" r="2.5" fill="#1976D2"/>\n`;
      svg += `<text x="${p.x + 32}" y="${lineY}" font-size="10" fill="#455A64">${pt}</text>\n`;
      lineY += 24;
    }
  }

  // =========================================================================
  // MODULE A: USER & IDENTITY MANAGEMENT
  // =========================================================================
  // Central USERS entity
  const uX = 350, uY = 270, uW = 180, uH = 65;
  svg += rectEntity(uX, uY, uW, uH, 'USERS', false, '#E1D5E7', '#9673A6');
  // Attributes of USERS
  svg += lineConn(uX, uY + 20, 200, 210);
  svg += ellipseAttr(200, 210, 35, 16, 'id', true);
  svg += lineConn(uX, uY + 35, 200, 250);
  svg += ellipseAttr(200, 250, 42, 16, 'full_name');
  svg += lineConn(uX, uY + 50, 200, 290);
  svg += ellipseAttr(200, 290, 35, 16, 'email');
  svg += lineConn(uX + 40, uY + uH, 270, 390);
  svg += ellipseAttr(270, 390, 35, 16, 'role');
  svg += lineConn(uX + 90, uY + uH, 360, 400);
  svg += ellipseAttr(360, 400, 50, 16, 'account_status');

  // USER_EMAILS
  const ueX = 100, ueY = 160, ueW = 140, ueH = 45;
  svg += rectEntity(ueX, ueY, ueW, ueH, 'USER_EMAILS', true, '#E1D5E7', '#9673A6');
  svg += lineConn(uX + 20, uY, 260, 195, '1');
  svg += lineConn(260, 195, ueX + ueW, ueY + 20, 'N');
  svg += rhombusRel(260, 195, 80, 40, 'HAS_EMAIL', true);

  // DOMAINS & SKILLS
  const domX = 100, domY = 480, domW = 130, domH = 45;
  const skX = 380, skY = 480, skW = 130, skH = 45;
  svg += rectEntity(domX, domY, domW, domH, 'DOMAINS', false, '#E1D5E7', '#9673A6');
  svg += rectEntity(skX, skY, skW, skH, 'SKILLS', false, '#E1D5E7', '#9673A6');
  svg += lineConn(domX + domW, domY + 22, 290, 502, '1');
  svg += lineConn(290, 502, skX, skY + 22, 'N');
  svg += rhombusRel(290, 502, 90, 40, 'CATEGORIZES');

  // POSSESSES (M:N between USERS and SKILLS)
  svg += lineConn(uX + 90, uY + uH, 440, 410, 'M');
  svg += lineConn(440, 410, skX + 65, skY, 'N');
  svg += rhombusRel(440, 410, 85, 40, 'POSSESSES');

  // =========================================================================
  // MODULE B: ACADEMIC HIERARCHY & ENROLLMENT
  // =========================================================================
  const instX = 900, instY = 180, instW = 180, instH = 55;
  const progX = 1210, progY = 180, progW = 190, progH = 55;
  const verX = 1530, verY = 180, verW = 180, verH = 50;
  const cohX = 1370, cohY = 300, cohW = 170, cohH = 50;
  const enrX = 1110, enrY = 430, enrW = 190, enrH = 60;
  const aluVerX = 1470, aluVerY = 430, aluVerW = 190, aluVerH = 60;
  const rollSeqX = 1710, rollSeqY = 300, rollSeqW = 185, rollSeqH = 50;

  svg += rectEntity(instX, instY, instW, instH, 'ACADEMIC_INSTITUTES', false, '#DAE8FC', '#6C8EBF');
  svg += rectEntity(progX, progY, progW, progH, 'ACADEMIC_PROGRAMMES', false, '#DAE8FC', '#6C8EBF');
  svg += rectEntity(verX, verY, verW, verH, 'PROGRAMME_VERSIONS', true, '#DAE8FC', '#6C8EBF');
  svg += rectEntity(cohX, cohY, cohW, cohH, 'ACADEMIC_COHORTS', false, '#DAE8FC', '#6C8EBF');
  svg += rectEntity(enrX, enrY, enrW, enrH, 'STUDENT_ENROLMENTS', false, '#DAE8FC', '#6C8EBF');
  svg += rectEntity(aluVerX, aluVerY, aluVerW, aluVerH, 'ALUMNI_VERIFICATIONS', false, '#DAE8FC', '#6C8EBF');
  svg += rectEntity(rollSeqX, rollSeqY, rollSeqW, rollSeqH, 'ROLL_NUMBER_SEQUENCES', false, '#DAE8FC', '#6C8EBF');

  // Attributes on B
  svg += lineConn(enrX + 20, enrY + enrH, 1100, 530);
  svg += ellipseAttr(1100, 530, 45, 15, 'roll_number', false);
  svg += lineConn(enrX + 80, enrY + enrH, 1180, 545);
  svg += ellipseAttr(1180, 545, 40, 15, 'is_verified', false);

  // Relationships in B
  // OFFERS (Inst -> Prog)
  svg += lineConn(instX + instW, instY + 27, 1145, 207, '1');
  svg += lineConn(1145, 207, progX, progY + 27, 'N');
  svg += rhombusRel(1145, 207, 75, 38, 'OFFERS');

  // VERSIONED_AS (Prog -> Ver)
  svg += lineConn(progX + progW, progY + 25, 1465, 205, '1');
  svg += lineConn(1465, 205, verX, verY + 25, 'N');
  svg += rhombusRel(1465, 205, 95, 38, 'VERSIONED_AS');

  // ENROLLS_IN (Prog -> Cohort)
  svg += lineConn(progX + 110, progY + progH, 1310, 270, '1');
  svg += lineConn(1310, 270, cohX, cohY + 15, 'N');
  svg += rhombusRel(1310, 270, 85, 38, 'ENROLLS_IN');

  // CONTAINS_STUDENT (Cohort -> Enrolment)
  svg += lineConn(cohX + 20, cohY + cohH, 1320, 390, '1');
  svg += lineConn(1320, 390, enrX + 130, enrY, 'N');
  svg += rhombusRel(1320, 390, 85, 38, 'CONTAINS');

  // ENROLLED_AS (Users -> Student Enrolments)
  svg += lineConn(uX + uW, uY + 45, 820, 380, '0..1');
  svg += lineConn(820, 380, enrX, enrY + 20, '1');
  svg += rhombusRel(820, 380, 100, 42, 'ENROLLED_AS');

  // CLAIMS_VERIFICATION (Users -> Alumni Verifications)
  svg += lineConn(uX + uW, uY + 55, 980, 370, '0..1');
  svg += lineConn(980, 370, aluVerX, aluVerY + 20, '1');
  svg += rhombusRel(980, 370, 105, 42, 'CLAIMS_VERIF');

  // VERIFIES_DEGREE (Prog -> Alumni Ver)
  svg += lineConn(progX + 150, progY + progH, 1490, 370, '1');
  svg += lineConn(1490, 370, aluVerX + 40, aluVerY, 'N');
  svg += rhombusRel(1490, 370, 105, 40, 'VERIFIES_DEG');

  // ALLOCATES_SEQ (Prog -> RollSeq)
  svg += lineConn(progX + progW, progY + 45, 1640, 250, '1');
  svg += lineConn(1640, 250, rollSeqX, rollSeqY + 15, 'N');
  svg += rhombusRel(1640, 250, 100, 38, 'ALLOCATES_SEQ');

  // COMPLETION IMPORT BATCHES & RECORDS
  const batchX = 920, batchY = 570, batchW = 190, batchH = 45;
  const compRecX = 1270, compRecY = 570, compRecW = 180, compRecH = 45;
  svg += rectEntity(batchX, batchY, batchW, batchH, 'COMPLETION_BATCHES', false, '#DAE8FC', '#6C8EBF');
  svg += rectEntity(compRecX, compRecY, compRecW, compRecH, 'COMPLETION_RECORDS', false, '#DAE8FC', '#6C8EBF');
  svg += lineConn(batchX + batchW, batchY + 22, 1195, 592, '1');
  svg += lineConn(1195, 592, compRecX, compRecY + 22, 'N');
  svg += rhombusRel(1195, 592, 85, 35, 'COMMITS');

  svg += lineConn(enrX + 80, enrY + enrH, 1230, 535, '1');
  svg += lineConn(1230, 535, compRecX + 30, compRecY, '1');
  svg += rhombusRel(1230, 535, 100, 36, 'GRADUATES_WITH');

  // =========================================================================
  // MODULE C: CONNECTIONS & NETWORKING
  // =========================================================================
  const cReqX = 100, cReqY = 750, cReqW = 180, cReqH = 50;
  const connX = 400, connY = 820, connW = 160, connH = 55;
  const cShareX = 100, cShareY = 960, cShareW = 200, cShareH = 50;
  const cBlockX = 420, cBlockY = 960, cBlockW = 150, cBlockH = 50;

  svg += rectEntity(cReqX, cReqY, cReqW, cReqH, 'CONNECTION_REQUESTS', false, '#BBDEFB', '#1976D2');
  svg += rectEntity(connX, connY, connW, connH, 'CONNECTIONS', false, '#C8E6C9', '#388E3C');
  svg += rectEntity(cShareX, cShareY, cShareW, cShareH, 'CONTACT_SHARING_CONSENTS', false, '#C8E6C9', '#388E3C');
  svg += rectEntity(cBlockX, cBlockY, cBlockW, cBlockH, 'USER_BLOCKS', false, '#FFE0B2', '#F57C00');

  // Relationship: USERS -> CONNECTION_REQUESTS
  svg += lineConn(uX, uY + uH, 220, 700, '1');
  svg += lineConn(220, 700, cReqX + 100, cReqY, 'N');
  svg += rhombusRel(220, 700, 90, 40, 'SENDS_REQ');

  // Relationship: MUTUALLY_CONNECTED (Canonical)
  svg += lineConn(uX + 70, uY + uH, 480, 755, 'M (u1 < u2)');
  svg += lineConn(480, 755, connX + 80, connY, 'N');
  svg += rhombusRel(480, 755, 125, 45, 'MUTUALLY_CONNECTED');

  // Relationship: GRANTS_CONTACT
  svg += lineConn(uX + 30, uY + uH, 240, 900, '1');
  svg += lineConn(240, 900, cShareX + 110, cShareY, 'N');
  svg += rhombusRel(240, 900, 105, 40, 'GRANTS_SHARE');

  // Relationship: BLOCKS_PEER
  svg += lineConn(connX + 80, connY + connH, 495, 915, '1');
  svg += lineConn(495, 915, cBlockX + 75, cBlockY, 'N');
  svg += rhombusRel(495, 915, 95, 38, 'BLOCKS_PEER');

  // =========================================================================
  // MODULE D & E: MENTORSHIP & FEEDBACK
  // =========================================================================
  const mProfX = 920, mProfY = 820, mProfW = 180, mProfH = 55;
  const mAvailX = 1250, mAvailY = 820, mAvailW = 180, mAvailH = 50;
  const mReqX = 920, mReqY = 960, mReqW = 180, mReqH = 55;
  const mSessX = 1250, mSessY = 960, mSessW = 190, mSessH = 65;
  const mHistX = 1630, mHistY = 960, mHistW = 190, mHistH = 45;
  const mFbX = 1250, mFbY = 1150, mFbW = 190, mFbH = 60;

  svg += rectEntity(mProfX, mProfY, mProfW, mProfH, 'MENTOR_PROFILES', false, '#FFE0B2', '#FB8C00');
  svg += rectEntity(mAvailX, mAvailY, mAvailW, mAvailH, 'MENTOR_AVAILABILITIES', true, '#FFE0B2', '#FB8C00');
  svg += rectEntity(mReqX, mReqY, mReqW, mReqH, 'MENTORSHIP_REQUESTS', false, '#FFE0B2', '#FB8C00');
  svg += rectEntity(mSessX, mSessY, mSessW, mSessH, 'MENTORSHIP_SESSIONS', false, '#FFE0B2', '#FB8C00');
  svg += rectEntity(mHistX, mHistY, mHistW, mHistH, 'SESSION_STATUS_HISTORY', true, '#ECEFF1', '#78909C');
  svg += rectEntity(mFbX, mFbY, mFbW, mFbH, 'SESSION_FEEDBACK', true, '#FFF9C4', '#FBC02D');

  // Feedback attributes
  svg += lineConn(mFbX + mFbW, mFbY + 20, 1510, 1140);
  svg += ellipseAttr(1510, 1140, 38, 14, 'rating (1-5)');
  svg += lineConn(mFbX + mFbW, mFbY + 38, 1520, 1175);
  svg += ellipseAttr(1520, 1175, 45, 14, 'comm_rating');
  svg += lineConn(mFbX + mFbW, mFbY + 54, 1520, 1210);
  svg += ellipseAttr(1520, 1210, 45, 14, 'helpfulness');

  // Relationships in D & E
  // REGISTERS_MENTOR (User -> Mentor)
  svg += lineConn(uX + uW, uY + 60, 720, 580, '0..1');
  svg += lineConn(720, 580, mProfX, mProfY + 20, '1');
  svg += rhombusRel(720, 580, 125, 45, 'REGISTERS_MENTOR');

  // DEFINES_AVAILABILITY
  svg += lineConn(mProfX + mProfW, mProfY + 25, 1175, 845, '1');
  svg += lineConn(1175, 845, mAvailX, mAvailY + 25, 'N');
  svg += rhombusRel(1175, 845, 95, 38, 'DEFINES_SLOTS', true);

  // SUBMITS_REQUEST & RECEIVES_REQUEST
  svg += lineConn(uX + uW, uY + uH, 740, 890, '1');
  svg += lineConn(740, 890, mReqX, mReqY + 20, 'N');
  svg += rhombusRel(740, 890, 105, 40, 'SUBMITS_MREQ');

  svg += lineConn(mProfX + 90, mProfY + mProfH, 1010, 915, '1');
  svg += lineConn(1010, 915, mReqX + 90, mReqY, 'N');
  svg += rhombusRel(1010, 915, 95, 38, 'RECVS_MREQ');

  // ORIGINATES_FROM (Mentorship Request -> Session)
  svg += lineConn(mReqX + mReqW, mReqY + 25, 1175, 985, '0..1');
  svg += lineConn(1175, 985, mSessX, mSessY + 25, '1');
  svg += rhombusRel(1175, 985, 100, 40, 'ORIGINATES_IN');

  // HOSTS_SESSION (Mentor -> Session)
  svg += lineConn(mProfX + mProfW, mProfY + 45, 1180, 920, '1');
  svg += lineConn(1180, 920, mSessX + 30, mSessY, 'N');
  svg += rhombusRel(1180, 920, 100, 38, 'HOSTS_SESSION');

  // ATTENDS_SESSION (Student User -> Session)
  svg += lineConn(uX + uW, 330, 880, 740, '1');
  svg += lineConn(880, 740, mSessX, mSessY + 10, 'N');
  svg += rhombusRel(880, 740, 110, 42, 'ATTENDS_SESSION');

  // AUDITS_STATE (Session -> Session Status History)
  svg += lineConn(mSessX + mSessW, mSessY + 30, 1540, 990, '1');
  svg += lineConn(1540, 990, mHistX, mHistY + 22, 'N');
  svg += rhombusRel(1540, 990, 95, 38, 'AUDITS_STATE', true);

  // EVALUATED_BY (Session -> Session Feedback - 1:1)
  svg += lineConn(mSessX + 95, mSessY + mSessH, 1345, 1085, '1');
  svg += lineConn(1345, 1085, mFbX + 95, mFbY, '1');
  svg += rhombusRel(1345, 1085, 105, 42, 'EVALUATED_BY', true);

  // =========================================================================
  // MODULE F: CAREERS, JOB APPLICATIONS & REFERRALS
  // =========================================================================
  const oppX = 2050, oppY = 820, oppW = 180, oppH = 60;
  const jAppX = 2360, jAppY = 820, jAppW = 180, jAppH = 55;
  const refReqX = 2050, refReqY = 980, refReqW = 190, refReqH = 60;
  const refNoteX = 2360, refNoteY = 980, refNoteW = 190, refNoteH = 45;
  const refHistX = 2050, refHistY = 1170, refHistW = 190, refHistH = 45;

  svg += rectEntity(oppX, oppY, oppW, oppH, 'OPPORTUNITIES', false, '#C8E6C9', '#388E3C');
  svg += rectEntity(jAppX, jAppY, jAppW, jAppH, 'JOB_APPLICATIONS', false, '#C8E6C9', '#388E3C');
  svg += rectEntity(refReqX, refReqY, refReqW, refReqH, 'REFERRAL_REQUESTS', false, '#C8E6C9', '#388E3C');
  svg += rectEntity(refNoteX, refNoteY, refNoteW, refNoteH, 'REFERRAL_NOTES', true, '#ECEFF1', '#78909C');
  svg += rectEntity(refHistX, refHistY, refHistW, refHistH, 'REFERRAL_HISTORY', true, '#ECEFF1', '#78909C');

  // Relationships in F
  svg += lineConn(oppX + oppW, oppY + 27, 2295, 847, '1');
  svg += lineConn(2295, 847, jAppX, jAppY + 27, 'N');
  svg += rhombusRel(2295, 847, 85, 38, 'HAS_APP');

  svg += lineConn(oppX + 90, oppY + oppH, 2140, 930, '1');
  svg += lineConn(2140, 930, refReqX + 90, refReqY, 'N');
  svg += rhombusRel(2140, 930, 95, 38, 'REF_FOR_JOB');

  svg += lineConn(refReqX + refReqW, refReqY + 22, 2295, 1002, '1');
  svg += lineConn(2295, 1002, refNoteX, refNoteY + 22, 'N');
  svg += rhombusRel(2295, 1002, 95, 38, 'HAS_NOTE', true);

  svg += lineConn(refReqX + 95, refReqY + refReqH, 2145, 1105, '1');
  svg += lineConn(2145, 1105, refHistX + 95, refHistY, 'N');
  svg += rhombusRel(2145, 1105, 105, 38, 'AUDITS_REF', true);

  // Cross connector: USERS -> OPPORTUNITIES
  svg += lineConn(uX + uW, 280, 1960, 830, '1');
  svg += lineConn(1960, 830, oppX, oppY + 20, 'N');
  svg += rhombusRel(1960, 830, 95, 38, 'POSTS_OPP');

  // =========================================================================
  // MODULE G: NOTIFICATIONS & ADMIN GOVERNANCE
  // =========================================================================
  const notifX = 2050, notifY = 180, notifW = 170, notifH = 50;
  const outboxX = 2360, outboxY = 180, outboxW = 180, outboxH = 45;
  const lifeX = 2050, lifeY = 320, lifeW = 210, lifeH = 55;
  const repX = 2050, repY = 460, repW = 150, repH = 50;
  const modX = 2360, modY = 460, modW = 180, modH = 50;
  const auditX = 2050, auditY = 580, auditW = 220, auditH = 55;

  svg += rectEntity(notifX, notifY, notifW, notifH, 'NOTIFICATIONS', false, '#FFCDD2', '#D32F2F');
  svg += rectEntity(outboxX, outboxY, outboxW, outboxH, 'NOTIFICATION_OUTBOX', true, '#FFCDD2', '#D32F2F');
  svg += rectEntity(lifeX, lifeY, lifeW, lifeH, 'LIFECYCLE_EVENTS', false, '#ECEFF1', '#78909C');
  svg += rectEntity(repX, repY, repW, repH, 'REPORTS', false, '#FFE0B2', '#FB8C00');
  svg += rectEntity(modX, modY, modW, modH, 'MODERATION_ACTIONS', false, '#FFE0B2', '#FB8C00');
  svg += rectEntity(auditX, auditY, auditW, auditH, 'ADMIN_AUDIT_LOGS', false, '#ECEFF1', '#78909C');

  // Relationships in G
  svg += lineConn(notifX + notifW, notifY + 22, 2295, 202, '1');
  svg += lineConn(2295, 202, outboxX, outboxY + 22, '1');
  svg += rhombusRel(2295, 202, 90, 36, 'QUEUED_IN', true);

  svg += lineConn(repX + repW, repY + 25, 2280, 485, '1');
  svg += lineConn(2280, 485, modX, modY + 25, '1');
  svg += rhombusRel(2280, 485, 105, 38, 'RESOLVES_REP');

  // Cross connectors: USERS -> NOTIFICATIONS, LIFECYCLE, AUDIT LOGS
  svg += lineConn(uX + uW, 260, 1940, 205, '1');
  svg += lineConn(1940, 205, notifX, notifY + 25, 'N');
  svg += rhombusRel(1940, 205, 105, 38, 'RECVS_NOTIF');

  svg += lineConn(uX + uW, 300, 1950, 347, '1');
  svg += lineConn(1950, 347, lifeX, lifeY + 27, 'N');
  svg += rhombusRel(1950, 347, 120, 40, 'EXPERIENCES_EVT');

  svg += lineConn(uX + uW, 320, 1950, 607, '1 (Admin AAL2)');
  svg += lineConn(1950, 607, auditX, auditY + 27, 'N');
  svg += rhombusRel(1950, 607, 125, 40, 'PERFORMS_AUDIT');

  svg += `</svg>`;
  return svg;
}

const svgContent = buildSvgErd();
fs.writeFileSync(path.resolve('docs/erd/JKLU-Connect-Chen-ERD.svg'), svgContent);
console.log('Successfully generated docs/erd/JKLU-Connect-Chen-ERD.svg');
