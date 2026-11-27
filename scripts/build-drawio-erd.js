import fs from 'fs';
import path from 'path';

// Helper to escape XML
function xmlEscape(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

class DrawioDiagramBuilder {
  constructor(id, name, width = 2400, height = 1600) {
    this.id = id;
    this.name = name;
    this.width = width;
    this.height = height;
    this.cells = [];
    this.nextId = 2; // 0 and 1 are reserved
  }

  addEntity(label, x, y, w = 150, h = 60, isWeak = false, isAssociative = false, colorScheme = 'purple') {
    const id = `entity_${this.nextId++}`;
    let fill = '#E1D5E7';
    let stroke = '#9673A6';
    if (colorScheme === 'blue') { fill = '#DAE8FC'; stroke = '#6C8EBF'; }
    if (colorScheme === 'green') { fill = '#D5E8D4'; stroke = '#82B366'; }
    if (colorScheme === 'orange') { fill = '#FFE6CC'; stroke = '#D79B00'; }
    if (colorScheme === 'yellow') { fill = '#FFF2CC'; stroke = '#D6B656'; }
    if (colorScheme === 'grey') { fill = '#F5F5F5'; stroke = '#666666'; }

    let style = `rounded=0;whiteSpace=wrap;html=1;fontStyle=1;align=center;verticalAlign=middle;strokeWidth=2;fillColor=${fill};strokeColor=${stroke};fontSize=12;fontFamily=Helvetica;`;
    if (isWeak) {
      style = `shape=ext;double=1;rounded=0;whiteSpace=wrap;html=1;fontStyle=1;align=center;verticalAlign=middle;strokeWidth=2;fillColor=${fill};strokeColor=${stroke};fontSize=12;fontFamily=Helvetica;`;
    } else if (isAssociative) {
      style = `rounded=0;whiteSpace=wrap;html=1;fontStyle=1;align=center;verticalAlign=middle;strokeWidth=2;fillColor=${fill};strokeColor=${stroke};fontSize=12;fontFamily=Helvetica;`;
    }

    this.cells.push({
      id,
      value: xmlEscape(label),
      style,
      vertex: 1,
      x, y, w, h
    });
    return id;
  }

  addRelationship(label, x, y, w = 120, h = 60, isWeak = false) {
    const id = `rel_${this.nextId++}`;
    let style = `rhombus;whiteSpace=wrap;html=1;fontStyle=1;align=center;verticalAlign=middle;strokeWidth=1.5;fillColor=#DAE8FC;strokeColor=#6C8EBF;fontSize=10;fontFamily=Helvetica;`;
    if (isWeak) {
      style = `rhombus;shape=ext;double=1;whiteSpace=wrap;html=1;fontStyle=1;align=center;verticalAlign=middle;strokeWidth=1.5;fillColor=#DAE8FC;strokeColor=#6C8EBF;fontSize=10;fontFamily=Helvetica;`;
    }

    this.cells.push({
      id,
      value: xmlEscape(label),
      style,
      vertex: 1,
      x, y, w, h
    });
    return id;
  }

  addAttribute(label, x, y, w = 110, h = 40, isPk = false, isMultivalued = false, isDerived = false) {
    const id = `attr_${this.nextId++}`;
    let fill = '#F5F5F5';
    let stroke = '#666666';
    let val = label;

    if (isPk) {
      fill = '#FFF2CC';
      stroke = '#D6B656';
      val = `&lt;u&gt;${label}&lt;/u&gt;`;
    }

    let style = `ellipse;whiteSpace=wrap;html=1;align=center;verticalAlign=middle;strokeWidth=1;fillColor=${fill};strokeColor=${stroke};fontSize=10;fontFamily=Helvetica;`;
    if (isMultivalued) {
      style = `ellipse;shape=doubleEllipse;whiteSpace=wrap;html=1;align=center;verticalAlign=middle;strokeWidth=1.5;fillColor=${fill};strokeColor=${stroke};fontSize=10;fontFamily=Helvetica;`;
    } else if (isDerived) {
      style = `ellipse;whiteSpace=wrap;html=1;align=center;verticalAlign=middle;strokeWidth=1;dashed=1;fillColor=${fill};strokeColor=${stroke};fontSize=10;fontFamily=Helvetica;`;
    }

    this.cells.push({
      id,
      value: val,
      style,
      vertex: 1,
      x, y, w, h
    });
    return id;
  }

  addConnection(sourceId, targetId, label = '', isDashed = false) {
    const id = `edge_${this.nextId++}`;
    let style = `endArrow=none;html=1;rounded=0;strokeWidth=1.2;strokeColor=#444444;fontSize=11;fontStyle=1;`;
    if (isDashed) {
      style += `dashed=1;`;
    }

    this.cells.push({
      id,
      value: xmlEscape(label),
      style,
      edge: 1,
      source: sourceId,
      target: targetId
    });
    return id;
  }

  addHeader(title, subtitle, x = 40, y = 30) {
    const id = `hdr_${this.nextId++}`;
    const value = `&lt;b style=&quot;font-size: 18px;&quot;&gt;${title}&lt;/b&gt;&lt;br/&gt;&lt;span style=&quot;font-size: 12px; color: #666666;&quot;&gt;${subtitle}&lt;/span&gt;`;
    const style = `text;html=1;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;whiteSpace=wrap;rounded=0;`;
    this.cells.push({
      id,
      value,
      style,
      vertex: 1,
      x, y, w: 900, h: 50
    });
    return id;
  }

  addModuleBox(title, x, y, w, h, strokeColor = '#B0BEC5') {
    const id = `box_${this.nextId++}`;
    const style = `rounded=1;whiteSpace=wrap;html=1;strokeColor=${strokeColor};strokeWidth=1;dashed=1;fillColor=none;align=left;verticalAlign=top;spacingLeft=15;spacingTop=10;fontSize=12;fontStyle=1;fontColor=#546E7A;`;
    this.cells.push({
      id,
      value: xmlEscape(title),
      style,
      vertex: 1,
      x, y, w, h
    });
    return id;
  }

  toXml() {
    let xml = `  <diagram id="${this.id}" name="${xmlEscape(this.name)}">\n`;
    xml += `    <mxGraphModel dx="1600" dy="1000" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${this.width}" pageHeight="${this.height}" math="0" shadow="0">\n`;
    xml += `      <root>\n`;
    xml += `        <mxCell id="0" />\n`;
    xml += `        <mxCell id="1" parent="0" />\n`;

    for (const cell of this.cells) {
      if (cell.vertex) {
        xml += `        <mxCell id="${cell.id}" value="${cell.value}" style="${cell.style}" vertex="1" parent="1">\n`;
        xml += `          <mxGeometry x="${cell.x}" y="${cell.y}" width="${cell.w}" height="${cell.h}" as="geometry" />\n`;
        xml += `        </mxCell>\n`;
      } else if (cell.edge) {
        xml += `        <mxCell id="${cell.id}" value="${cell.value}" style="${cell.style}" edge="1" parent="1" source="${cell.source}" target="${cell.target}">\n`;
        xml += `          <mxGeometry relative="1" as="geometry" />\n`;
        xml += `        </mxCell>\n`;
      }
    }

    xml += `      </root>\n`;
    xml += `    </mxGraphModel>\n`;
    xml += `  </diagram>\n`;
    return xml;
  }
}

// Build all 6 pages
function buildMultiPageDrawio() {
  const pages = [];

  // =========================================================================
  // PAGE 1: Complete JKLU Connect ER Overview
  // =========================================================================
  const p1 = new DrawioDiagramBuilder('page-1', 'Page 1: System Overview', 2800, 1900);
  p1.addHeader('JKLU CONNECT — Complete Entity-Relationship Overview (Chen Notation)', 'Authoritative System Overview Linking All 7 Modules | Hosted PostgreSQL 17 (uyqjpvqsqvipjkajigvn)');

  // Module Boxes
  p1.addModuleBox('MODULE A: USER & IDENTITY MANAGEMENT', 50, 100, 750, 480, '#9575CD');
  p1.addModuleBox('MODULE B: ACADEMIC HIERARCHY & ENROLLMENT', 830, 100, 1050, 560, '#4DB6AC');
  p1.addModuleBox('MODULE C: CONNECTIONS & NETWORKING', 50, 610, 750, 480, '#64B5F6');
  p1.addModuleBox('MODULE D & E: MENTORSHIP & FEEDBACK', 830, 690, 1050, 520, '#FFB74D');
  p1.addModuleBox('MODULE F: CAREERS & REFERRALS', 50, 1120, 750, 560, '#81C784');
  p1.addModuleBox('MODULE G: NOTIFICATIONS & ADMIN GOVERNANCE', 830, 1240, 1050, 480, '#E57373');

  // Module A Entities
  const eUser = p1.addEntity('USERS', 340, 240, 160, 60, false, false, 'purple');
  const eUserEmails = p1.addEntity('USER_EMAILS', 100, 160, 140, 50, true, false, 'purple');
  const eDomains = p1.addEntity('DOMAINS', 100, 390, 130, 50, false, false, 'purple');
  const eSkills = p1.addEntity('SKILLS', 340, 470, 140, 50, false, false, 'purple');
  const eProfileSkills = p1.addEntity('PROFILE_SKILLS', 340, 370, 140, 45, false, true, 'green');

  // Module A Relationships
  const rHasEmail = p1.addRelationship('HAS_EMAIL', 220, 190, 90, 45, true);
  p1.addConnection(eUser, rHasEmail, '1');
  p1.addConnection(rHasEmail, eUserEmails, 'N');

  const rCategorizes = p1.addRelationship('CATEGORIZES', 210, 430, 95, 45);
  p1.addConnection(eDomains, rCategorizes, '1');
  p1.addConnection(rCategorizes, eSkills, 'N');

  const rPossesses = p1.addRelationship('POSSESSES', 430, 320, 90, 45);
  p1.addConnection(eUser, rPossesses, 'M');
  p1.addConnection(rPossesses, eSkills, 'N');

  // Module B Entities
  const eInst = p1.addEntity('ACADEMIC_INSTITUTES', 880, 160, 170, 50, false, false, 'blue');
  const eProg = p1.addEntity('ACADEMIC_PROGRAMMES', 1160, 160, 180, 50, false, false, 'blue');
  const eVer = p1.addEntity('PROGRAMME_VERSIONS', 1470, 160, 170, 50, true, false, 'blue');
  const eCohort = p1.addEntity('ACADEMIC_COHORTS', 1320, 270, 160, 50, false, false, 'blue');
  const eEnrol = p1.addEntity('STUDENT_ENROLMENTS', 1060, 380, 180, 55, false, false, 'blue');
  const eAlumniVer = p1.addEntity('ALUMNI_VERIFICATIONS', 1420, 380, 180, 55, false, false, 'blue');
  const eRollSeq = p1.addEntity('ROLL_NUMBER_SEQUENCES', 1670, 270, 180, 45, false, false, 'blue');
  const eImportBatch = p1.addEntity('COMPLETION_IMPORT_BATCHES', 900, 510, 200, 45, false, false, 'blue');
  const eCompRec = p1.addEntity('COMPLETION_RECORDS', 1230, 510, 170, 45, false, false, 'blue');

  // Module B Relationships
  const rOffers = p1.addRelationship('OFFERS', 1060, 165, 80, 40);
  p1.addConnection(eInst, rOffers, '1');
  p1.addConnection(rOffers, eProg, 'N');

  const rVersioned = p1.addRelationship('VERSIONED_AS', 1360, 165, 95, 40);
  p1.addConnection(eProg, rVersioned, '1');
  p1.addConnection(rVersioned, eVer, 'N');

  const rEnrollsIn = p1.addRelationship('ENROLLS_IN', 1230, 230, 85, 40);
  p1.addConnection(eProg, rEnrollsIn, '1');
  p1.addConnection(rEnrollsIn, eCohort, 'N');

  const rContainsEnrol = p1.addRelationship('CONTAINS', 1210, 330, 80, 40);
  p1.addConnection(eCohort, rContainsEnrol, '1');
  p1.addConnection(rContainsEnrol, eEnrol, 'N');

  const rEnrolledAs = p1.addRelationship('ENROLLED_AS', 660, 310, 100, 45);
  p1.addConnection(eUser, rEnrolledAs, '0..1');
  p1.addConnection(rEnrolledAs, eEnrol, '1');

  const rClaimsVer = p1.addRelationship('CLAIMS_VERIF', 820, 340, 100, 45);
  p1.addConnection(eUser, rClaimsVer, '0..1');
  p1.addConnection(rClaimsVer, eAlumniVer, '1');

  const rVerifiesGrad = p1.addRelationship('VERIFIES_DEGREE', 1400, 220, 105, 40);
  p1.addConnection(eProg, rVerifiesGrad, '1');
  p1.addConnection(rVerifiesGrad, eAlumniVer, 'N');

  const rAllocates = p1.addRelationship('ALLOCATES_SEQ', 1570, 225, 95, 40);
  p1.addConnection(eProg, rAllocates, '1');
  p1.addConnection(rAllocates, eRollSeq, 'N');

  const rGraduatesWith = p1.addRelationship('GRADUATES_WITH', 1140, 450, 105, 40);
  p1.addConnection(eEnrol, rGraduatesWith, '1');
  p1.addConnection(rGraduatesWith, eCompRec, '1');

  // Module C Entities
  const eConnReq = p1.addEntity('CONNECTION_REQUESTS', 100, 710, 180, 50, false, false, 'blue');
  const eConn = p1.addEntity('CONNECTIONS', 360, 800, 160, 50, false, true, 'green');
  const eConsent = p1.addEntity('CONTACT_SHARING_CONSENTS', 100, 930, 200, 50, false, true, 'green');
  const eBlocks = p1.addEntity('USER_BLOCKS', 480, 930, 150, 50, false, true, 'orange');

  // Module C Relationships
  const rSendsConn = p1.addRelationship('SENDS_REQ', 220, 660, 85, 40);
  p1.addConnection(eUser, rSendsConn, '1');
  p1.addConnection(rSendsConn, eConnReq, 'N');

  const rRecvConn = p1.addRelationship('RECVS_REQ', 130, 615, 85, 40);
  p1.addConnection(eUser, rRecvConn, '1');
  p1.addConnection(rRecvConn, eConnReq, 'N');

  const rMutual = p1.addRelationship('MUTUALLY_CONNECTED', 450, 720, 125, 45);
  p1.addConnection(eUser, rMutual, 'M');
  p1.addConnection(rMutual, eConn, 'N');

  const rGrantsShare = p1.addRelationship('GRANTS_SHARE', 240, 880, 95, 40);
  p1.addConnection(eUser, rGrantsShare, '1');
  p1.addConnection(rGrantsShare, eConsent, 'N');

  const rBlocks = p1.addRelationship('BLOCKS_PEER', 500, 870, 90, 40);
  p1.addConnection(eUser, rBlocks, '1');
  p1.addConnection(rBlocks, eBlocks, 'N');

  // Module D & E Entities
  const eMentor = p1.addEntity('MENTOR_PROFILES', 920, 770, 170, 50, false, false, 'orange');
  const eAvail = p1.addEntity('MENTOR_AVAILABILITIES', 1230, 770, 180, 50, true, false, 'orange');
  const eMentReq = p1.addEntity('MENTORSHIP_REQUESTS', 920, 900, 180, 50, false, false, 'orange');
  const eSession = p1.addEntity('MENTORSHIP_SESSIONS', 1240, 900, 180, 55, false, false, 'orange');
  const eSessHist = p1.addEntity('SESSION_STATUS_HISTORY', 1580, 900, 190, 45, true, false, 'grey');
  const eFeedback = p1.addEntity('SESSION_FEEDBACK', 1240, 1070, 180, 50, true, true, 'yellow');

  // Module D & E Relationships
  const rRegMentor = p1.addRelationship('REGISTERS_MENTOR', 680, 520, 115, 45);
  p1.addConnection(eUser, rRegMentor, '0..1');
  p1.addConnection(rRegMentor, eMentor, '1');

  const rDefAvail = p1.addRelationship('DEFINES_SLOTS', 1110, 775, 95, 40);
  p1.addConnection(eMentor, rDefAvail, '1');
  p1.addConnection(rDefAvail, eAvail, 'N');

  const rSubReq = p1.addRelationship('SUBMITS_MREQ', 720, 680, 95, 40);
  p1.addConnection(eUser, rSubReq, '1');
  p1.addConnection(rSubReq, eMentReq, 'N');

  const rRecReq = p1.addRelationship('RECVS_MREQ', 920, 840, 90, 40);
  p1.addConnection(eMentor, rRecReq, '1');
  p1.addConnection(rRecReq, eMentReq, 'N');

  const rOriginates = p1.addRelationship('ORIGINATES_IN', 1120, 905, 95, 40);
  p1.addConnection(eMentReq, rOriginates, '0..1');
  p1.addConnection(rOriginates, eSession, '1');

  const rHosts = p1.addRelationship('HOSTS_SESSION', 1140, 840, 95, 40);
  p1.addConnection(eMentor, rHosts, '1');
  p1.addConnection(rHosts, eSession, 'N');

  const rAttends = p1.addRelationship('ATTENDS_SESSION', 780, 760, 105, 40);
  p1.addConnection(eUser, rAttends, '1');
  p1.addConnection(rAttends, eSession, 'N');

  const rAudits = p1.addRelationship('AUDITS_STATE', 1450, 905, 90, 40);
  p1.addConnection(eSession, rAudits, '1');
  p1.addConnection(rAudits, eSessHist, 'N');

  const rEvaluates = p1.addRelationship('EVALUATED_BY', 1240, 990, 95, 40);
  p1.addConnection(eSession, rEvaluates, '1');
  p1.addConnection(rEvaluates, eFeedback, '1');

  const rProvidesFb = p1.addRelationship('SUBMITS_FEEDBACK', 820, 980, 110, 45);
  p1.addConnection(eUser, rProvidesFb, '1');
  p1.addConnection(rProvidesFb, eFeedback, 'N');

  // Module F Entities
  const eOpp = p1.addEntity('OPPORTUNITIES', 340, 1220, 160, 55, false, false, 'green');
  const eJobApp = p1.addEntity('JOB_APPLICATIONS', 100, 1370, 170, 50, false, true, 'green');
  const eRefReq = p1.addEntity('REFERRAL_REQUESTS', 340, 1370, 170, 50, false, true, 'green');
  const eRefNote = p1.addEntity('REFERRAL_INTERNAL_NOTES', 100, 1550, 190, 45, true, false, 'grey');
  const eRefHist = p1.addEntity('REFERRAL_STATUS_HISTORY', 340, 1550, 190, 45, true, false, 'grey');

  // Module F Relationships
  const rPostsOpp = p1.addRelationship('POSTS_OPP', 430, 1150, 85, 40);
  p1.addConnection(eUser, rPostsOpp, '1');
  p1.addConnection(rPostsOpp, eOpp, 'N');

  const rAppliesJob = p1.addRelationship('APPLIES_FOR', 180, 1260, 90, 40);
  p1.addConnection(eUser, rAppliesJob, '1');
  p1.addConnection(rAppliesJob, eJobApp, 'N');

  const rOppApp = p1.addRelationship('HAS_APP', 240, 1315, 80, 35);
  p1.addConnection(eOpp, rOppApp, '1');
  p1.addConnection(rOppApp, eJobApp, 'N');

  const rReqRef = p1.addRelationship('REQUESTS_REF', 340, 1300, 90, 40);
  p1.addConnection(eUser, rReqRef, '1');
  p1.addConnection(rReqRef, eRefReq, 'N');

  const rTargetRef = p1.addRelationship('TARGETS_ALUMNI', 450, 1300, 95, 40);
  p1.addConnection(eUser, rTargetRef, '1');
  p1.addConnection(rTargetRef, eRefReq, 'N');

  const rOppRef = p1.addRelationship('REF_FOR_JOB', 430, 1250, 85, 40);
  p1.addConnection(eOpp, rOppRef, '1');
  p1.addConnection(rOppRef, eRefReq, 'N');

  const rAttNote = p1.addRelationship('ATTACHED_NOTE', 180, 1460, 95, 40);
  p1.addConnection(eRefReq, rAttNote, '1');
  p1.addConnection(rAttNote, eRefNote, 'N');

  const rRefHist = p1.addRelationship('TRACKS_REF_STATE', 340, 1460, 105, 40);
  p1.addConnection(eRefReq, rRefHist, '1');
  p1.addConnection(rRefHist, eRefHist, 'N');

  // Module G Entities
  const eNotif = p1.addEntity('NOTIFICATIONS', 920, 1330, 160, 50, false, false, 'grey');
  const eOutbox = p1.addEntity('NOTIFICATION_OUTBOX', 1230, 1330, 180, 45, true, false, 'grey');
  const eLifecycle = p1.addEntity('LIFECYCLE_TRANSITION_EVENTS', 1530, 1330, 230, 50, false, false, 'grey');
  const eReports = p1.addEntity('REPORTS', 920, 1500, 150, 50, false, false, 'orange');
  const eModeration = p1.addEntity('MODERATION_ACTIONS', 1230, 1500, 180, 50, false, false, 'orange');
  const eAuditLogs = p1.addEntity('ADMINISTRATIVE_AUDIT_LOGS', 1530, 1500, 220, 50, false, false, 'grey');

  // Module G Relationships
  const rRecNotif = p1.addRelationship('RECVS_NOTIF', 680, 1140, 95, 40);
  p1.addConnection(eUser, rRecNotif, '1');
  p1.addConnection(rRecNotif, eNotif, 'N');

  const rQueues = p1.addRelationship('QUEUED_IN', 1100, 1335, 80, 35);
  p1.addConnection(eNotif, rQueues, '1');
  p1.addConnection(rQueues, eOutbox, '1');

  const rExpLife = p1.addRelationship('EXPERIENCES_EVENT', 820, 1220, 120, 45);
  p1.addConnection(eUser, rExpLife, '1');
  p1.addConnection(rExpLife, eLifecycle, 'N');

  const rFilesRep = p1.addRelationship('FILES_REPORT', 780, 1420, 90, 40);
  p1.addConnection(eUser, rFilesRep, '1');
  p1.addConnection(rFilesRep, eReports, 'N');

  const rResolvesRep = p1.addRelationship('RESOLVES_REPORT', 1090, 1505, 105, 40);
  p1.addConnection(eReports, rResolvesRep, '1');
  p1.addConnection(rResolvesRep, eModeration, '1');

  const rPerformsAudit = p1.addRelationship('PERFORMS_AUDIT', 860, 1360, 105, 40);
  p1.addConnection(eUser, rPerformsAudit, '1');
  p1.addConnection(rPerformsAudit, eAuditLogs, 'N');

  pages.push(p1);

  // =========================================================================
  // PAGE 2: Authentication, Users & Academic Hierarchy (Modules A & B Detailed)
  // =========================================================================
  const p2 = new DrawioDiagramBuilder('page-2', 'Page 2: Users & Academic Hierarchy', 2800, 2000);
  p2.addHeader('JKLU CONNECT — Authentication, Users & Academic Hierarchy (Detailed Chen ERD)', 'Module A (Identity & Taxonomy) and Module B (Institutes, Programmes, Cohorts, Enrolments & Verifications)');

  // USERS Entity
  const p2User = p2.addEntity('USERS', 450, 400, 180, 70, false, false, 'purple');
  // Attributes of USERS
  const aUId = p2.addAttribute('id', 270, 330, 90, 35, true);
  const aUEmail = p2.addAttribute('email', 270, 380, 90, 35);
  const aUName = p2.addAttribute('full_name', 270, 430, 90, 35);
  const aURole = p2.addAttribute('role', 270, 480, 90, 35);
  const aUStatus = p2.addAttribute('account_status', 330, 530, 100, 35);
  const aUPhone = p2.addAttribute('phone_number', 450, 530, 95, 35);
  const aUCity = p2.addAttribute('current_city', 560, 530, 90, 35);
  const aUActive = p2.addAttribute('is_active', 660, 510, 85, 35);
  const aUCompany = p2.addAttribute('company', 670, 460, 85, 35);
  const aUDegree = p2.addAttribute('degree', 670, 410, 85, 35);
  const aUProjects = p2.addAttribute('projects', 670, 360, 85, 35);
  const aUExp = p2.addAttribute('experience', 660, 310, 85, 35);
  const aUTimezone = p2.addAttribute('timezone', 400, 310, 85, 35);
  const aUDirConsent = p2.addAttribute('directory_consent', 500, 310, 100, 35);

  [aUId, aUEmail, aUName, aURole, aUStatus, aUPhone, aUCity, aUActive, aUCompany, aUDegree, aUProjects, aUExp, aUTimezone, aUDirConsent].forEach(a => p2.addConnection(p2User, a));

  // USER_EMAILS
  const p2Emails = p2.addEntity('USER_EMAILS', 140, 200, 150, 50, true, false, 'purple');
  const aEmId = p2.addAttribute('id', 30, 150, 80, 30, true);
  const aEmEmail = p2.addAttribute('email', 120, 140, 80, 30);
  const aEmInst = p2.addAttribute('is_institutional', 210, 140, 95, 30);
  const aEmPrim = p2.addAttribute('is_primary_login', 310, 150, 95, 30);
  [aEmId, aEmEmail, aEmInst, aEmPrim].forEach(a => p2.addConnection(p2Emails, a));

  const p2rHasEmail = p2.addRelationship('HAS_EMAIL', 320, 270, 95, 45, true);
  p2.addConnection(p2User, p2rHasEmail, '1');
  p2.addConnection(p2rHasEmail, p2Emails, 'N');

  // DOMAINS & SKILLS
  const p2Dom = p2.addEntity('DOMAINS', 140, 680, 140, 50, false, false, 'purple');
  const aDomId = p2.addAttribute('id', 40, 650, 80, 30, true);
  const aDomName = p2.addAttribute('name', 40, 710, 80, 30);
  const aDomCode = p2.addAttribute('institute_code', 140, 760, 95, 30);
  [aDomId, aDomName, aDomCode].forEach(a => p2.addConnection(p2Dom, a));

  const p2Skill = p2.addEntity('SKILLS', 450, 680, 140, 50, false, false, 'purple');
  const aSkId = p2.addAttribute('id', 480, 760, 80, 30, true);
  const aSkName = p2.addAttribute('name', 570, 760, 80, 30);
  [aSkId, aSkName].forEach(a => p2.addConnection(p2Skill, a));

  const p2rCat = p2.addRelationship('CATEGORIZES', 310, 685, 95, 40);
  p2.addConnection(p2Dom, p2rCat, '1');
  p2.addConnection(p2rCat, p2Skill, 'N');

  const p2rPoss = p2.addRelationship('POSSESSES', 490, 560, 90, 45);
  p2.addConnection(p2User, p2rPoss, 'M');
  p2.addConnection(p2rPoss, p2Skill, 'N');

  // ACADEMIC INSTITUTES
  const p2Inst = p2.addEntity('ACADEMIC_INSTITUTES', 1050, 180, 180, 60, false, false, 'blue');
  const aInstId = p2.addAttribute('id', 950, 120, 80, 30, true);
  const aInstCode = p2.addAttribute('code', 1050, 110, 80, 30);
  const aInstName = p2.addAttribute('name', 1150, 110, 90, 30);
  const aInstAct = p2.addAttribute('is_active', 1250, 120, 80, 30);
  [aInstId, aInstCode, aInstName, aInstAct].forEach(a => p2.addConnection(p2Inst, a));

  // ACADEMIC PROGRAMMES
  const p2Prog = p2.addEntity('ACADEMIC_PROGRAMMES', 1450, 180, 190, 60, false, false, 'blue');
  const aPrId = p2.addAttribute('id', 1370, 90, 80, 30, true);
  const aPrCode = p2.addAttribute('code', 1460, 80, 80, 30);
  const aPrName = p2.addAttribute('name', 1550, 80, 90, 30);
  const aPrDeg = p2.addAttribute('degree_level', 1650, 90, 90, 30);
  const aPrDur = p2.addAttribute('duration_semesters', 1700, 140, 110, 30);
  const aPrVer = p2.addAttribute('verification_status', 1700, 190, 110, 30);
  [aPrId, aPrCode, aPrName, aPrDeg, aPrDur, aPrVer].forEach(a => p2.addConnection(p2Prog, a));

  const p2rOffers = p2.addRelationship('OFFERS', 1290, 185, 90, 40);
  p2.addConnection(p2Inst, p2rOffers, '1');
  p2.addConnection(p2rOffers, p2Prog, 'N');

  // PROGRAMME VERSIONS
  const p2Ver = p2.addEntity('PROGRAMME_VERSIONS', 1880, 180, 180, 60, true, false, 'blue');
  const aVId = p2.addAttribute('id', 1830, 110, 80, 30, true);
  const aVLabel = p2.addAttribute('version_label', 1920, 110, 95, 30);
  const aVStart = p2.addAttribute('start_year', 2020, 120, 80, 30);
  const aVCred = p2.addAttribute('credits', 2080, 170, 75, 30);
  [aVId, aVLabel, aVStart, aVCred].forEach(a => p2.addConnection(p2Ver, a));

  const p2rVer = p2.addRelationship('VERSIONED_AS', 1690, 240, 100, 40);
  p2.addConnection(p2Prog, p2rVer, '1');
  p2.addConnection(p2rVer, p2Ver, 'N');

  // ACADEMIC COHORTS
  const p2Cohort = p2.addEntity('ACADEMIC_COHORTS', 1650, 350, 170, 60, false, false, 'blue');
  const aCoId = p2.addAttribute('id', 1840, 320, 80, 30, true);
  const aCoLabel = p2.addAttribute('cohort_label', 1850, 370, 90, 30);
  const aCoAdm = p2.addAttribute('admission_year', 1850, 420, 95, 30);
  const aCoGrad = p2.addAttribute('expected_grad_year', 1820, 470, 110, 30);
  [aCoId, aCoLabel, aCoAdm, aCoGrad].forEach(a => p2.addConnection(p2Cohort, a));

  const p2rEnrIn = p2.addRelationship('ENROLLS_IN', 1570, 275, 90, 40);
  p2.addConnection(p2Prog, p2rEnrIn, '1');
  p2.addConnection(p2rEnrIn, p2Cohort, 'N');

  const p2rDefCurr = p2.addRelationship('CURRICULUM_FOR', 1780, 275, 110, 40);
  p2.addConnection(p2Ver, p2rDefCurr, '1');
  p2.addConnection(p2rDefCurr, p2Cohort, 'N');

  // STUDENT ENROLMENTS
  const p2Enrol = p2.addEntity('STUDENT_ENROLMENTS', 1250, 520, 200, 65, false, false, 'blue');
  const aEnId = p2.addAttribute('id', 1140, 600, 80, 30, true);
  const aEnRoll = p2.addAttribute('roll_number', 1230, 610, 90, 30);
  const aEnEmail = p2.addAttribute('official_email', 1330, 610, 95, 30);
  const aEnSem = p2.addAttribute('current_sem', 1430, 610, 85, 30);
  const aEnStatus = p2.addAttribute('enrolment_status', 1520, 590, 105, 30);
  const aEnVer = p2.addAttribute('is_verified', 1550, 530, 85, 30);
  const aEnSource = p2.addAttribute('verif_source', 1550, 480, 85, 30);
  [aEnId, aEnRoll, aEnEmail, aEnSem, aEnStatus, aEnVer, aEnSource].forEach(a => p2.addConnection(p2Enrol, a));

  const p2rCont = p2.addRelationship('CONTAINS_STUDENT', 1470, 440, 110, 45);
  p2.addConnection(p2Cohort, p2rCont, '1');
  p2.addConnection(p2rCont, p2Enrol, 'N');

  const p2rEnrAs = p2.addRelationship('ENROLLED_AS', 850, 480, 105, 45);
  p2.addConnection(p2User, p2rEnrAs, '0..1');
  p2.addConnection(p2rEnrAs, p2Enrol, '1');

  // ALUMNI VERIFICATIONS
  const p2Alumni = p2.addEntity('ALUMNI_VERIFICATIONS', 950, 750, 190, 65, false, false, 'blue');
  const aAvId = p2.addAttribute('id', 850, 830, 80, 30, true);
  const aAvDoc = p2.addAttribute('doc_storage_path', 930, 840, 105, 30);
  const aAvSha = p2.addAttribute('document_sha256', 1040, 840, 100, 30);
  const aAvGrad = p2.addAttribute('claimed_grad_year', 1150, 830, 110, 30);
  const aAvRoll = p2.addAttribute('claimed_roll_no', 1190, 780, 100, 30);
  const aAvStat = p2.addAttribute('verif_status', 1190, 720, 85, 30);
  [aAvId, aAvDoc, aAvSha, aAvGrad, aAvRoll, aAvStat].forEach(a => p2.addConnection(p2Alumni, a));

  const p2rClaims = p2.addRelationship('CLAIMS_VERIF', 730, 650, 105, 45);
  p2.addConnection(p2User, p2rClaims, '0..1');
  p2.addConnection(p2rClaims, p2Alumni, '1');

  const p2rVerGrad = p2.addRelationship('VERIFIES_DEGREE', 1230, 370, 110, 45);
  p2.addConnection(p2Prog, p2rVerGrad, '1');
  p2.addConnection(p2rVerGrad, p2Alumni, 'N');

  // ROLL NUMBER SEQUENCES
  const p2RollSeq = p2.addEntity('ROLL_NUMBER_SEQUENCES', 1700, 750, 190, 55, false, false, 'blue');
  const aRsId = p2.addAttribute('id', 1650, 830, 80, 30, true);
  const aRsYear = p2.addAttribute('admission_year', 1740, 830, 95, 30);
  const aRsPfx = p2.addAttribute('prefix', 1840, 830, 75, 30);
  const aRsLast = p2.addAttribute('last_sequence', 1910, 790, 85, 30);
  [aRsId, aRsYear, aRsPfx, aRsLast].forEach(a => p2.addConnection(p2RollSeq, a));

  const p2rAlloc = p2.addRelationship('ALLOCATES_FOR', 1630, 580, 105, 45);
  p2.addConnection(p2Prog, p2rAlloc, '1');
  p2.addConnection(p2rAlloc, p2RollSeq, 'N');

  // GRADUATION IMPORT BATCHES & RECORDS
  const p2Batch = p2.addEntity('COMPLETION_IMPORT_BATCHES', 850, 1000, 210, 55, false, false, 'blue');
  const p2Stage = p2.addEntity('COMPLETION_STAGED_RECORDS', 1180, 1000, 210, 55, true, false, 'blue');
  const p2CompRec = p2.addEntity('COMPLETION_RECORDS', 1510, 1000, 190, 55, false, false, 'blue');

  const p2rStages = p2.addRelationship('STAGES', 1090, 1005, 75, 35);
  p2.addConnection(p2Batch, p2rStages, '1');
  p2.addConnection(p2rStages, p2Stage, 'N');

  const p2rCommits = p2.addRelationship('COMMITS', 1420, 1005, 75, 35);
  p2.addConnection(p2Batch, p2rCommits, '1');
  p2.addConnection(p2rCommits, p2CompRec, 'N');

  const p2rGradWith = p2.addRelationship('GRADUATES_WITH', 1420, 800, 110, 45);
  p2.addConnection(p2Enrol, p2rGradWith, '1');
  p2.addConnection(p2rGradWith, p2CompRec, '1');

  pages.push(p2);

  // =========================================================================
  // PAGE 3: Connections, Privacy & Networking (Module C Detailed)
  // =========================================================================
  const p3 = new DrawioDiagramBuilder('page-3', 'Page 3: Connections & Privacy', 2400, 1600);
  p3.addHeader('JKLU CONNECT — Connections, Privacy & Networking (Detailed Chen ERD)', 'Module C: Connection Lifecycle, Canonical Mutual Connections, Bilateral Sharing Consent & User Blocking');

  const p3User = p3.addEntity('USERS', 400, 400, 170, 70, false, false, 'purple');
  const aP3UId = p3.addAttribute('id', 260, 360, 80, 30, true);
  const aP3UName = p3.addAttribute('full_name', 260, 410, 85, 30);
  const aP3UEmail = p3.addAttribute('email', 260, 460, 80, 30);
  [aP3UId, aP3UName, aP3UEmail].forEach(a => p3.addConnection(p3User, a));

  // Connection Requests
  const p3Req = p3.addEntity('CONNECTION_REQUESTS', 950, 240, 190, 60, false, false, 'blue');
  const aCrId = p3.addAttribute('id', 1160, 180, 80, 30, true);
  const aCrNote = p3.addAttribute('personal_note', 1170, 230, 95, 30);
  const aCrStatus = p3.addAttribute('status', 1170, 280, 80, 30);
  const aCrResp = p3.addAttribute('responded_at', 1160, 330, 90, 30);
  [aCrId, aCrNote, aCrStatus, aCrResp].forEach(a => p3.addConnection(p3Req, a));

  const p3rSends = p3.addRelationship('SENDS_REQUEST', 700, 200, 110, 45);
  p3.addConnection(p3User, p3rSends, '1');
  p3.addConnection(p3rSends, p3Req, 'N');

  const p3rRecvs = p3.addRelationship('RECEIVES_REQUEST', 700, 270, 115, 45);
  p3.addConnection(p3User, p3rRecvs, '1');
  p3.addConnection(p3rRecvs, p3Req, 'N');

  // Connections (Mutual)
  const p3Conn = p3.addEntity('CONNECTIONS', 950, 460, 180, 60, false, true, 'green');
  const aCnId = p3.addAttribute('id', 1150, 430, 80, 30, true);
  const aCnU1 = p3.addAttribute('user_one_id', 1160, 470, 90, 30);
  const aCnU2 = p3.addAttribute('user_two_id', 1160, 510, 90, 30);
  const aCnCreated = p3.addAttribute('created_at', 1150, 550, 85, 30);
  [aCnId, aCnU1, aCnU2, aCnCreated].forEach(a => p3.addConnection(p3Conn, a));

  const p3rMutual = p3.addRelationship('MUTUALLY_CONNECTED', 680, 465, 135, 50);
  p3.addConnection(p3User, p3rMutual, 'M (user_one < user_two)');
  p3.addConnection(rMutual ? p3rMutual : p3rMutual, p3Conn, 'N');

  // Contact Sharing Consent
  const p3Consent = p3.addEntity('CONTACT_SHARING_CONSENTS', 950, 680, 210, 60, false, true, 'green');
  const aCsId = p3.addAttribute('id', 1180, 650, 80, 30, true);
  const aCsMail = p3.addAttribute('share_email', 1190, 690, 85, 30);
  const aCsPhone = p3.addAttribute('share_phone', 1190, 730, 85, 30);
  const aCsDate = p3.addAttribute('granted_at', 1180, 770, 85, 30);
  [aCsId, aCsMail, aCsPhone, aCsDate].forEach(a => p3.addConnection(p3Consent, a));

  const p3rGrants = p3.addRelationship('GRANTS_CONSENT', 700, 640, 115, 45);
  p3.addConnection(p3User, p3rGrants, '1');
  p3.addConnection(p3rGrants, p3Consent, 'N');

  const p3rRecvC = p3.addRelationship('RECEIVES_CONSENT', 700, 720, 120, 45);
  p3.addConnection(p3User, p3rRecvC, '1');
  p3.addConnection(p3rRecvC, p3Consent, 'N');

  // User Blocks
  const p3Block = p3.addEntity('USER_BLOCKS', 950, 900, 170, 60, false, true, 'orange');
  const aUbId = p3.addAttribute('id', 1140, 880, 80, 30, true);
  const aUbDate = p3.addAttribute('created_at', 1150, 930, 85, 30);
  [aUbId, aUbDate].forEach(a => p3.addConnection(p3Block, a));

  const p3rBlocks = p3.addRelationship('BLOCKS_USER', 700, 870, 105, 45);
  p3.addConnection(p3User, p3rBlocks, '1');
  p3.addConnection(p3rBlocks, p3Block, 'N');

  const p3rIsBlocked = p3.addRelationship('IS_BLOCKED_BY', 700, 940, 110, 45);
  p3.addConnection(p3User, p3rIsBlocked, '1');
  p3.addConnection(p3rIsBlocked, p3Block, 'N');

  pages.push(p3);

  // =========================================================================
  // PAGE 4: Mentorship, Sessions & Feedback (Modules D & E Detailed)
  // =========================================================================
  const p4 = new DrawioDiagramBuilder('page-4', 'Page 4: Mentorship & Feedback', 2600, 1800);
  p4.addHeader('JKLU CONNECT — Mentorship System, Sessions & Feedback (Detailed Chen ERD)', 'Module D (Mentorship Lifecycle, 45-Min Duration Invariant, Access Control) & Module E (Multi-Dimensional Session Feedback)');

  const p4User = p4.addEntity('USERS', 300, 450, 170, 70, false, false, 'purple');
  const aP4Id = p4.addAttribute('id', 160, 430, 80, 30, true);
  const aP4Name = p4.addAttribute('full_name', 160, 480, 85, 30);
  [aP4Id, aP4Name].forEach(a => p4.addConnection(p4User, a));

  // Mentor Profile
  const p4Mentor = p4.addEntity('MENTOR_PROFILES', 750, 250, 180, 65, false, false, 'orange');
  const aMpId = p4.addAttribute('id', 660, 170, 80, 30, true);
  const aMpAccept = p4.addAttribute('is_accepting', 750, 160, 90, 30);
  const aMpMax = p4.addAttribute('max_mentees', 850, 160, 90, 30);
  const aMpRating = p4.addAttribute('avg_rating', 950, 170, 85, 30);
  const aMpTopics = p4.addAttribute('mentorship_topics', 960, 220, 115, 35, false, true); // multivalued
  [aMpId, aMpAccept, aMpMax, aMpRating, aMpTopics].forEach(a => p4.addConnection(p4Mentor, a));

  const p4rReg = p4.addRelationship('REGISTERS_AS_MENTOR', 520, 290, 135, 45);
  p4.addConnection(p4User, p4rReg, '0..1');
  p4.addConnection(p4rReg, p4Mentor, '1');

  // Mentor Availabilities
  const p4Avail = p4.addEntity('MENTOR_AVAILABILITIES', 1150, 250, 190, 60, true, false, 'orange');
  const aMaId = p4.addAttribute('id', 1360, 210, 80, 30, true);
  const aMaDay = p4.addAttribute('day_of_week', 1370, 250, 85, 30);
  const aMaStart = p4.addAttribute('start_time', 1370, 290, 85, 30);
  const aMaEnd = p4.addAttribute('end_time', 1360, 330, 80, 30);
  [aMaId, aMaDay, aMaStart, aMaEnd].forEach(a => p4.addConnection(p4Avail, a));

  const p4rDefAv = p4.addRelationship('DEFINES_AVAILABILITY', 960, 255, 135, 45, true);
  p4.addConnection(p4Mentor, p4rDefAv, '1');
  p4.addConnection(p4rDefAv, p4Avail, 'N');

  // Mentorship Requests
  const p4MReq = p4.addEntity('MENTORSHIP_REQUESTS', 750, 500, 190, 65, false, false, 'orange');
  const aMrId = p4.addAttribute('id', 650, 590, 80, 30, true);
  const aMrTopic = p4.addAttribute('topic', 740, 600, 80, 30);
  const aMrGoals = p4.addAttribute('goals', 830, 600, 80, 30);
  const aMrWeeks = p4.addAttribute('duration_weeks', 920, 590, 100, 30);
  const aMrStatus = p4.addAttribute('status', 960, 540, 80, 30);
  [aMrId, aMrTopic, aMrGoals, aMrWeeks, aMrStatus].forEach(a => p4.addConnection(p4MReq, a));

  const p4rSub = p4.addRelationship('SUBMITS_REQUEST', 520, 505, 120, 45);
  p4.addConnection(p4User, p4rSub, '1');
  p4.addConnection(p4rSub, p4MReq, 'N');

  const p4rRecM = p4.addRelationship('RECEIVES_REQUEST', 750, 380, 125, 45);
  p4.addConnection(p4Mentor, p4rRecM, '1');
  p4.addConnection(p4rRecM, p4MReq, 'N');

  // Mentorship Sessions (45 min invariant)
  const p4Sess = p4.addEntity('MENTORSHIP_SESSIONS', 1200, 500, 200, 75, false, false, 'orange');
  const aMsId = p4.addAttribute('id', 1420, 430, 80, 30, true);
  const aMsStart = p4.addAttribute('scheduled_start_at', 1440, 470, 115, 30);
  const aMsEnd = p4.addAttribute('scheduled_end_at', 1440, 510, 115, 30);
  const aMsDur = p4.addAttribute('duration_45min', 1440, 550, 105, 30, false, false, true); // derived
  const aMsLink = p4.addAttribute('meeting_link', 1430, 590, 95, 30);
  const aMsStat = p4.addAttribute('status', 1410, 630, 80, 30);
  const aMsCompAt = p4.addAttribute('completed_at', 1360, 660, 90, 30);
  [aMsId, aMsStart, aMsEnd, aMsDur, aMsLink, aMsStat, aMsCompAt].forEach(a => p4.addConnection(p4Sess, a));

  const p4rOrig = p4.addRelationship('ORIGINATES_FROM', 970, 505, 120, 45);
  p4.addConnection(p4MReq, p4rOrig, '0..1');
  p4.addConnection(p4rOrig, p4Sess, '1');

  const p4rHosts = p4.addRelationship('HOSTS_SESSION', 1010, 390, 115, 45);
  p4.addConnection(p4Mentor, p4rHosts, '1');
  p4.addConnection(p4rHosts, p4Sess, 'N');

  const p4rAttends = p4.addRelationship('ATTENDS_SESSION', 660, 680, 125, 45);
  p4.addConnection(p4User, p4rAttends, '1');
  p4.addConnection(p4rAttends, p4Sess, 'N');

  // Session Status History
  const p4Hist = p4.addEntity('SESSION_STATUS_HISTORY', 1720, 500, 200, 60, true, false, 'grey');
  const aHId = p4.addAttribute('id', 1940, 450, 80, 30, true);
  const aHPrev = p4.addAttribute('previous_status', 1950, 490, 100, 30);
  const aHNew = p4.addAttribute('new_status', 1950, 530, 85, 30);
  const aHReason = p4.addAttribute('reason', 1940, 570, 80, 30);
  [aHId, aHPrev, aHNew, aHReason].forEach(a => p4.addConnection(p4Hist, a));

  const p4rAuditSess = p4.addRelationship('RECORDS_STATUS', 1480, 505, 115, 40, true);
  p4.addConnection(p4Sess, p4rAuditSess, '1');
  p4.addConnection(p4rAuditSess, p4Hist, 'N');

  // Session Feedback (Module E)
  const p4Feedback = p4.addEntity('SESSION_FEEDBACK', 1200, 800, 200, 70, true, true, 'yellow');
  const aFbId = p4.addAttribute('id', 1430, 750, 80, 30, true);
  const aFbRating = p4.addAttribute('rating (1-5)', 1440, 790, 95, 30);
  const aFbComm = p4.addAttribute('comm_rating', 1440, 830, 95, 30);
  const aFbHelp = p4.addAttribute('helpfulness_rating', 1440, 870, 115, 30);
  const aFbRel = p4.addAttribute('relevance_rating', 1430, 910, 110, 30);
  const aFbText = p4.addAttribute('feedback_text', 1370, 950, 95, 30);
  const aFbSugg = p4.addAttribute('suggestions', 1270, 960, 90, 30);
  const aFbPub = p4.addAttribute('is_public', 1170, 950, 85, 30);
  [aFbId, aFbRating, aFbComm, aFbHelp, aFbRel, aFbText, aFbSugg, aFbPub].forEach(a => p4.addConnection(p4Feedback, a));

  const p4rEval = p4.addRelationship('EVALUATED_BY', 1200, 660, 115, 45, true);
  p4.addConnection(p4Sess, p4rEval, '1');
  p4.addConnection(p4rEval, p4Feedback, '1');

  const p4rProvFb = p4.addRelationship('PROVIDES_FEEDBACK', 700, 800, 135, 45);
  p4.addConnection(p4User, p4rProvFb, '1');
  p4.addConnection(p4rProvFb, p4Feedback, 'N');

  const p4rRecvFb = p4.addRelationship('RECEIVES_FEEDBACK', 980, 670, 130, 45);
  p4.addConnection(p4Mentor, p4rRecvFb, '1');
  p4.addConnection(p4rRecvFb, p4Feedback, 'N');

  pages.push(p4);

  // =========================================================================
  // PAGE 5: Careers, Applications & Referrals (Module F Detailed)
  // =========================================================================
  const p5 = new DrawioDiagramBuilder('page-5', 'Page 5: Careers & Referrals', 2600, 1700);
  p5.addHeader('JKLU CONNECT — Careers, Job Applications & Alumni Referrals (Detailed Chen ERD)', 'Module F: Opportunities, Direct Applications, Targeted Alumni Referrals, Private Notes & Audit Trail');

  const p5User = p5.addEntity('USERS', 300, 450, 170, 70, false, false, 'purple');

  // Opportunities
  const p5Opp = p5.addEntity('OPPORTUNITIES', 750, 250, 190, 70, false, false, 'green');
  const aOpId = p5.addAttribute('id', 650, 160, 80, 30, true);
  const aOpTitle = p5.addAttribute('title', 740, 150, 80, 30);
  const aOpOrg = p5.addAttribute('organization', 830, 150, 95, 30);
  const aOpType = p5.addAttribute('opp_type', 930, 160, 85, 30);
  const aOpStatus = p5.addAttribute('status', 960, 210, 80, 30);
  const aOpSlots = p5.addAttribute('max_referral_slots', 960, 260, 115, 30);
  [aOpId, aOpTitle, aOpOrg, aOpType, aOpStatus, aOpSlots].forEach(a => p5.addConnection(p5Opp, a));

  const p5rPost = p5.addRelationship('POSTS_OPPORTUNITY', 510, 300, 135, 45);
  p5.addConnection(p5User, p5rPost, '1');
  p5.addConnection(p5rPost, p5Opp, 'N');

  // Job Applications
  const p5JobApp = p5.addEntity('JOB_APPLICATIONS', 1150, 250, 190, 65, false, true, 'green');
  const aJaId = p5.addAttribute('id', 1360, 210, 80, 30, true);
  const aJaResume = p5.addAttribute('resume_path', 1370, 250, 90, 30);
  const aJaNote = p5.addAttribute('cover_note', 1370, 290, 85, 30);
  const aJaStatus = p5.addAttribute('status', 1360, 330, 80, 30);
  [aJaId, aJaResume, aJaNote, aJaStatus].forEach(a => p5.addConnection(p5JobApp, a));

  const p5rApply = p5.addRelationship('APPLIES_FOR', 650, 420, 110, 45);
  p5.addConnection(p5User, p5rApply, '1');
  p5.addConnection(p5rApply, p5JobApp, 'N');

  const p5rOppApp = p5.addRelationship('OPPORTUNITY_APPLIED', 970, 255, 135, 45);
  p5.addConnection(p5Opp, p5rOppApp, '1');
  p5.addConnection(p5rOppApp, p5JobApp, 'N');

  // Referral Requests
  const p5RefReq = p5.addEntity('REFERRAL_REQUESTS', 750, 600, 200, 70, false, true, 'green');
  const aRrId = p5.addAttribute('id', 650, 690, 80, 30, true);
  const aRrResume = p5.addAttribute('resume_path', 740, 700, 90, 30);
  const aRrSop = p5.addAttribute('sop', 830, 700, 80, 30);
  const aRrStat = p5.addAttribute('status', 920, 690, 80, 30);
  [aRrId, aRrResume, aRrSop, aRrStat].forEach(a => p5.addConnection(p5RefReq, a));

  const p5rReqRef = p5.addRelationship('REQUESTS_REFERRAL', 510, 560, 135, 45);
  p5.addConnection(p5User, p5rReqRef, '1');
  p5.addConnection(p5rReqRef, p5RefReq, 'N');

  const p5rTargetAlum = p5.addRelationship('TARGETS_ALUMNI', 450, 640, 130, 45);
  p5.addConnection(p5User, p5rTargetAlum, '1');
  p5.addConnection(p5rTargetAlum, p5RefReq, 'N');

  const p5rOppRef = p5.addRelationship('REF_FOR_OPPORTUNITY', 750, 440, 140, 45);
  p5.addConnection(p5Opp, p5rOppRef, '1');
  p5.addConnection(p5rOppRef, p5RefReq, 'N');

  // Referral Internal Notes
  const p5Notes = p5.addEntity('REFERRAL_INTERNAL_NOTES', 1150, 600, 210, 60, true, false, 'grey');
  const aRnId = p5.addAttribute('id', 1380, 580, 80, 30, true);
  const aRnText = p5.addAttribute('note_text', 1390, 620, 85, 30);
  [aRnId, aRnText].forEach(a => p5.addConnection(p5Notes, a));

  const p5rAttNote = p5.addRelationship('ATTACHED_NOTE', 980, 605, 115, 45, true);
  p5.addConnection(p5RefReq, p5rAttNote, '1');
  p5.addConnection(p5rAttNote, p5Notes, 'N');

  // Referral Status History
  const p5Hist = p5.addEntity('REFERRAL_STATUS_HISTORY', 750, 850, 210, 60, true, false, 'grey');
  const aRhId = p5.addAttribute('id', 660, 930, 80, 30, true);
  const aRhPrev = p5.addAttribute('previous_status', 760, 940, 100, 30);
  const aRhNew = p5.addAttribute('new_status', 870, 940, 85, 30);
  [aRhId, aRhPrev, aRhNew].forEach(a => p5.addConnection(p5Hist, a));

  const p5rHist = p5.addRelationship('TRACKS_STATUS', 750, 740, 115, 40, true);
  p5.addConnection(p5RefReq, p5rHist, '1');
  p5.addConnection(p5rHist, p5Hist, 'N');

  pages.push(p5);

  // =========================================================================
  // PAGE 6: Notifications, Lifecycle & Admin Governance (Module G Detailed)
  // =========================================================================
  const p6 = new DrawioDiagramBuilder('page-6', 'Page 6: Notifications & Governance', 2600, 1800);
  p6.addHeader('JKLU CONNECT — Notifications, Lifecycle & Administrative Governance (Detailed Chen ERD)', 'Module G: Real-time Notifications, Transactional Outbox, User Lifecycle Events, Reports, Moderation & Audit Logs');

  const p6User = p6.addEntity('USERS', 350, 450, 170, 70, false, false, 'purple');

  // Notifications
  const p6Notif = p6.addEntity('NOTIFICATIONS', 800, 250, 180, 60, false, false, 'grey');
  const aNId = p6.addAttribute('id', 710, 170, 80, 30, true);
  const aNTitle = p6.addAttribute('title', 800, 160, 80, 30);
  const aNBody = p6.addAttribute('body', 890, 160, 80, 30);
  const aNUrl = p6.addAttribute('action_url', 980, 170, 85, 30);
  const aNRead = p6.addAttribute('is_read', 1000, 220, 75, 30);
  [aNId, aNTitle, aNBody, aNUrl, aNRead].forEach(a => p6.addConnection(p6Notif, a));

  const p6rRecN = p6.addRelationship('RECEIVES_NOTIFICATION', 550, 310, 150, 45);
  p6.addConnection(p6User, p6rRecN, '1');
  p6.addConnection(p6rRecN, p6Notif, 'N');

  // Notification Outbox
  const p6Outbox = p6.addEntity('NOTIFICATION_OUTBOX', 1220, 250, 200, 60, true, false, 'grey');
  const aObId = p6.addAttribute('id', 1440, 210, 80, 30, true);
  const aObStat = p6.addAttribute('status', 1450, 250, 80, 30);
  const aObIdemp = p6.addAttribute('idempotency_key', 1450, 290, 110, 30);
  const aObAtt = p6.addAttribute('attempts', 1440, 330, 80, 30);
  [aObId, aObStat, aObIdemp, aObAtt].forEach(a => p6.addConnection(p6Outbox, a));

  const p6rQueues = p6.addRelationship('QUEUED_IN_OUTBOX', 1030, 255, 135, 45, true);
  p6.addConnection(p6Notif, p6rQueues, '1');
  p6.addConnection(p6rQueues, p6Outbox, '1');

  // Lifecycle Transition Events
  const p6Life = p6.addEntity('LIFECYCLE_TRANSITION_EVENTS', 800, 480, 220, 65, false, false, 'grey');
  const aLtId = p6.addAttribute('id', 1040, 440, 80, 30, true);
  const aLtType = p6.addAttribute('event_type', 1050, 480, 85, 30);
  const aLtFrom = p6.addAttribute('from_status', 1050, 520, 85, 30);
  const aLtTo = p6.addAttribute('to_status', 1040, 560, 80, 30);
  [aLtId, aLtType, aLtFrom, aLtTo].forEach(a => p6.addConnection(p6Life, a));

  const p6rExpLife = p6.addRelationship('EXPERIENCES_LIFECYCLE', 560, 485, 145, 45);
  p6.addConnection(p6User, p6rExpLife, '1');
  p6.addConnection(p6rExpLife, p6Life, 'N');

  // Reports
  const p6Reports = p6.addEntity('REPORTS', 800, 700, 170, 60, false, false, 'orange');
  const aRpId = p6.addAttribute('id', 700, 780, 80, 30, true);
  const aRpReason = p6.addAttribute('reason', 790, 790, 80, 30);
  const aRpDesc = p6.addAttribute('description', 880, 790, 85, 30);
  const aRpStat = p6.addAttribute('status', 970, 780, 80, 30);
  [aRpId, aRpReason, aRpDesc, aRpStat].forEach(a => p6.addConnection(p6Reports, a));

  const p6rFiles = p6.addRelationship('FILES_REPORT', 540, 640, 115, 45);
  p6.addConnection(p6User, p6rFiles, '1');
  p6.addConnection(p6rFiles, p6Reports, 'N');

  const p6rReported = p6.addRelationship('SUBJECT_OF_REPORT', 540, 715, 135, 45);
  p6.addConnection(p6User, p6rReported, '1');
  p6.addConnection(p6rReported, p6Reports, 'N');

  // Moderation Actions
  const p6Mod = p6.addEntity('MODERATION_ACTIONS', 1200, 700, 190, 60, false, false, 'orange');
  const aMaActId = p6.addAttribute('id', 1410, 670, 80, 30, true);
  const aMaType = p6.addAttribute('action_type', 1420, 710, 85, 30);
  const aMaNotes = p6.addAttribute('internal_notes', 1410, 750, 95, 30);
  [aMaActId, aMaType, aMaNotes].forEach(a => p6.addConnection(p6Mod, a));

  const p6rResolves = p6.addRelationship('RESOLVES_REPORT', 1010, 705, 130, 45);
  p6.addConnection(p6Reports, p6rResolves, '1');
  p6.addConnection(p6rResolves, p6Mod, '1');

  const p6rModExec = p6.addRelationship('EXECUTES_MODERATION', 870, 600, 145, 45);
  p6.addConnection(p6User, p6rModExec, '1 (Admin)');
  p6.addConnection(p6rModExec, p6Mod, 'N');

  // Administrative Audit Logs
  const p6Audit = p6.addEntity('ADMINISTRATIVE_AUDIT_LOGS', 800, 950, 230, 65, false, false, 'grey');
  const aAuId = p6.addAttribute('id', 700, 1040, 80, 30, true);
  const aAuType = p6.addAttribute('action_type', 800, 1050, 85, 30);
  const aAuEntity = p6.addAttribute('target_entity', 900, 1050, 95, 30);
  const aAuMeta = p6.addAttribute('metadata (jsonb)', 1010, 1040, 105, 30);
  [aAuId, aAuType, aAuEntity, aAuMeta].forEach(a => p6.addConnection(p6Audit, a));

  const p6rAudit = p6.addRelationship('PERFORMS_ADMIN_ACTION', 520, 840, 160, 45);
  p6.addConnection(p6User, p6rAudit, '1 (Admin AAL2)');
  p6.addConnection(p6rAudit, p6Audit, 'N');

  pages.push(p6);

  // Build the complete mxfile
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<mxfile host="Electron" modified="2026-11-14T11:30:00.000Z" agent="Mozilla/5.0" etag="jklu-connect-chen-erd" version="21.6.8" type="device">\n`;
  for (const page of pages) {
    xml += page.toXml();
  }
  xml += `</mxfile>\n`;
  return xml;
}

const drawioContent = buildMultiPageDrawio();
fs.writeFileSync(path.resolve('docs/erd/JKLU-Connect-Chen-ERD.drawio'), drawioContent);
console.log('Successfully generated docs/erd/JKLU-Connect-Chen-ERD.drawio (6 pages)');
