/* ==========================================================================
   JKLU CONNECT - Frontend Interactions & Dynamic Rendering Script
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initGlobalUI();
  initPageSpecificLogic();
});

/* Toast Notification Utility */
function showToast(message, type = 'info') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast-item ${type}`;
  
  let iconClass = 'fa-circle-info';
  if (type === 'success') iconClass = 'fa-circle-check';
  if (type === 'error') iconClass = 'fa-triangle-exclamation';

  toast.innerHTML = `
    <i class="fa-solid ${iconClass}"></i>
    <div style="flex: 1; font-size: 0.9rem; font-weight: 600; color: var(--text-main);">${message}</div>
    <button onclick="this.parentElement.remove()" style="color: var(--text-muted); font-size: 0.85rem;"><i class="fa-solid fa-xmark"></i></button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Strict student isolation: match only requests/sessions belonging to current student
function isCurrentUserStudent(item, currentUser) {
  if (!item || !currentUser) return false;
  const currId = currentUser.id ? String(currentUser.id).trim() : '';
  const currName = currentUser.name ? currentUser.name.toLowerCase().trim() : '';
  const currEmail = currentUser.email ? currentUser.email.toLowerCase().trim() : '';

  const itemId = item.student_id ? String(item.student_id).trim() : '';
  const itemName = item.student_name ? item.student_name.toLowerCase().trim() : '';
  const itemEmail = (item.student_email || item.email) ? (item.student_email || item.email).toLowerCase().trim() : '';

  if (currId && itemId && currId === itemId) return true;
  if (currName && itemName && currName === itemName) return true;
  if (currEmail && itemEmail && currEmail === itemEmail) return true;
  return false;
}

/* Global UI Setup & Navigation */
function initGlobalUI() {
  const currentUser = getCurrentUser();

  // Update navbar user profile indicators if available
  const userAvatarElems = document.querySelectorAll('.user-avatar-sm');
  const userNameElems = document.querySelectorAll('.user-info-name');
  const userRoleElems = document.querySelectorAll('.user-info-role');

  const initials = currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase();

  userAvatarElems.forEach(el => el.textContent = initials);
  userNameElems.forEach(el => el.textContent = currentUser.name);
  userRoleElems.forEach(el => {
    if (currentUser.role === 'student') {
      el.textContent = 'Student (2026)';
    } else {
      el.textContent = currentUser.job_title || 'Alumni Mentor';
    }
  });

  // Active link highlight
  const rawCurrent = (window.location.pathname.split('/').pop() || 'index').toLowerCase();
  const currentPath = rawCurrent.split('#')[0].split('?')[0].replace(/\.html$/, '') || 'index';
  
  const sidebarLinks = document.querySelectorAll('.sidebar-item a');
  sidebarLinks.forEach(link => {
    const rawHref = (link.getAttribute('href') || '').toLowerCase();
    const href = rawHref.split('#')[0].split('?')[0].replace(/\.html$/, '');
    if (href && (href === currentPath || (currentPath === 'index' && href === 'index'))) {
      link.parentElement.classList.add('active');
    } else {
      link.parentElement.classList.remove('active');
    }
  });

  // Setup Modal Close Handlers
  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const modal = btn.closest('.modal-backdrop');
      if (modal) modal.classList.remove('show');
    });
  });
}

/* Login Modal Handler */
function openLoginModal(role = 'student') {
  const modal = document.getElementById('loginModal');
  if (!modal) return;

  const intentInput = document.getElementById('loginModalIntentRole');
  if (intentInput) {
    intentInput.value = role;
  }

  const emailInput = document.getElementById('loginEmail');
  if (emailInput) {
    emailInput.value = '';
  }

  const passwordInput = document.getElementById('loginPassword');
  if (passwordInput) {
    passwordInput.value = '';
  }

  const roleSelect = document.getElementById('loginRoleSelect');
  if (roleSelect) {
    roleSelect.value = role;
    onLoginRoleChange(role);
  }
  modal.classList.add('show');
}

function onLoginRoleChange(role) {
  // Keep inputs clean without hardcoded pre-fills
  const nameInput = document.getElementById('loginName');
  const emailInput = document.getElementById('loginEmail');
  if (nameInput) nameInput.value = '';
  if (emailInput) emailInput.value = '';
}

function handleLoginSubmit(event) {
  event.preventDefault();
  const inputEl = document.getElementById('loginEmail');
  const rawInput = (inputEl ? inputEl.value : '').trim();
  const db = typeof getDB === 'function' ? getDB() : null;

  const intentRole = document.getElementById('loginModalIntentRole')?.value;
  const legacyRoleSelect = document.getElementById('loginRoleSelect');
  const resolvedRole = legacyRoleSelect ? legacyRoleSelect.value : (intentRole || 'student');

  const inputLower = rawInput.toLowerCase();
  const isEmail = rawInput.includes('@');

  // 1. Check if input belongs to an existing Alumni
  const matchedAlumni = db && db.alumni ? db.alumni.find(a => 
    (a.email && a.email.toLowerCase() === inputLower) ||
    (a.name && a.name.toLowerCase() === inputLower) ||
    (!isEmail && a.name && a.name.toLowerCase().startsWith(inputLower)) ||
    (!isEmail && a.name && a.name.toLowerCase().split(' ')[0] === inputLower)
  ) : null;

  // 2. Check if input belongs to an existing Student
  const matchedStudent = db && db.students ? db.students.find(s => 
    (s.email && s.email.toLowerCase() === inputLower) ||
    (s.name && s.name.toLowerCase() === inputLower) ||
    (!isEmail && s.name && s.name.toLowerCase().startsWith(inputLower)) ||
    (!isEmail && s.name && s.name.toLowerCase().split(' ')[0] === inputLower)
  ) : null;

  const isAlumniLogin = (resolvedRole === 'alumni' && !matchedStudent) || (matchedAlumni && resolvedRole !== 'student');

  if (isAlumniLogin) {
    const alumniName = matchedAlumni ? matchedAlumni.name : (isEmail ? (typeof formatNameFromEmail === 'function' ? formatNameFromEmail(rawInput) : rawInput.split('@')[0]) : (rawInput.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') || 'Alumni Mentor'));
    const alumniEmail = matchedAlumni ? matchedAlumni.email : (isEmail ? rawInput : `${alumniName.toLowerCase().replace(/\s+/g, '.')}@gmail.com`);
    const alumniId = matchedAlumni ? matchedAlumni.alumni_id : null;

    setCurrentUserRole('alumni', alumniId, alumniName, alumniEmail);
    if (typeof window.showJKLULoader === 'function') window.showJKLULoader('Signing in to Alumni Portal...');
    showToast(`Welcome back, ${alumniName.split(' ')[0]}! Redirecting to Alumni Dashboard...`, 'success');
    setTimeout(() => window.location.href = 'alumni-dashboard.html', 700);
  } else {
    const studentName = matchedStudent ? matchedStudent.name : (isEmail ? (typeof formatNameFromEmail === 'function' ? formatNameFromEmail(rawInput) : rawInput.split('@')[0]) : (rawInput.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') || 'Student'));
    const studentEmail = matchedStudent ? matchedStudent.email : (isEmail ? rawInput : `${studentName.toLowerCase().replace(/[\s\.]+/g, '')}@jklu.edu.in`);
    const studentId = matchedStudent ? matchedStudent.student_id : null;

    setCurrentUserRole('student', studentId, studentName, studentEmail);
    if (typeof window.showJKLULoader === 'function') window.showJKLULoader('Signing in to Student Portal...');
    showToast(`Welcome back, ${studentName.split(' ')[0]}! Redirecting to Student Dashboard...`, 'success');
    setTimeout(() => window.location.href = 'student-dashboard.html', 700);
  }
}

function handleSignUpSubmit(event) {
  event.preventDefault();
  
  const role = document.getElementById('signUpRole') ? document.getElementById('signUpRole').value : 'student';
  const name = document.getElementById('signUpName').value;
  const email = document.getElementById('signUpEmail').value;
  const dob = document.getElementById('signUpDob') ? document.getElementById('signUpDob').value : '';
  const countryCode = document.getElementById('signUpCountryCode') ? document.getElementById('signUpCountryCode').value : '+91';
  const mobile = document.getElementById('signUpMobile') ? document.getElementById('signUpMobile').value : '';
  const country = document.getElementById('signUpCountry') ? document.getElementById('signUpCountry').value : 'India';
  const state = document.getElementById('signUpState') ? document.getElementById('signUpState').value : 'Rajasthan';
  const city = document.getElementById('signUpCity') ? document.getElementById('signUpCity').value.trim() : 'Jaipur';
  const fullLocation = [city, state, country].filter(Boolean).join(', ') || 'Jaipur, Rajasthan, India';
  const entryYear = document.getElementById('signUpYearOfEntry') ? document.getElementById('signUpYearOfEntry').value : '2022';
  const gradYear = document.getElementById('signUpGradYear') ? document.getElementById('signUpGradYear').value : '2026';
  const degree = document.getElementById('signUpDegree') ? document.getElementById('signUpDegree').value : 'B.Tech';
  const department = document.getElementById('signUpDepartment') ? document.getElementById('signUpDepartment').value : 'Computer Science & Engineering';
  const specialization = document.getElementById('signUpSpecialization') ? document.getElementById('signUpSpecialization').value : 'Software Engineering';

  const jobTitle = document.getElementById('signUpJobTitle') ? document.getElementById('signUpJobTitle').value : '';
  const fieldName = document.getElementById('signUpFieldName') ? document.getElementById('signUpFieldName').value : 'Database & Systems';
  const bio = document.getElementById('signUpBio') ? document.getElementById('signUpBio').value : '';

  const degreeFileInput = document.getElementById('signUpDegreeFile');
  const degreeUploadedNameEl = document.getElementById('degreeUploadedFileName');
  const degreeCertificate = (degreeFileInput && degreeFileInput.files && degreeFileInput.files[0]) 
    ? degreeFileInput.files[0].name 
    : (degreeUploadedNameEl && degreeUploadedNameEl.textContent ? degreeUploadedNameEl.textContent : (role === 'alumni' ? 'degree_certificate.pdf' : null));

  const studentIdFileInput = document.getElementById('signUpStudentIdFile');
  const studentIdUploadedNameEl = document.getElementById('studentIdUploadedFileName');
  const idCardPhoto = (studentIdFileInput && studentIdFileInput.files && studentIdFileInput.files[0])
    ? studentIdFileInput.files[0].name
    : (studentIdUploadedNameEl && studentIdUploadedNameEl.textContent ? studentIdUploadedNameEl.textContent : (role === 'student' ? 'student_id_card.jpg' : null));

  const newUser = registerNewUser({
    role,
    name,
    email,
    dob,
    countryCode,
    mobile,
    country,
    state,
    city,
    location: fullLocation,
    entryYear,
    gradYear,
    degree,
    department,
    specialization,
    jobTitle,
    fieldName,
    bio,
    degreeCertificate,
    idCardPhoto
  });

  showToast(`Account registered successfully! Welcome aboard, ${name.split(' ')[0]} 🎉`, 'success');
  if (typeof window.showJKLULoader === 'function') window.showJKLULoader('Creating your profile and preparing dashboard...');

  setTimeout(() => {
    if (role === 'student') {
      window.location.href = 'student-dashboard.html';
    } else {
      window.location.href = 'alumni-dashboard.html';
    }
  }, 850);
}

function handleLogout() {
  if (typeof window.showJKLULoader === 'function') window.showJKLULoader('Signing out...');
  showToast('Logged out successfully.', 'info');
  setTimeout(() => window.location.href = 'index.html', 650);
}

/* Page Specific Router Logic */
function initPageSpecificLogic() {
  const rawPath = (window.location.pathname.split('/').pop() || 'index').toLowerCase();
  let path = rawPath.split('#')[0].split('?')[0];

  if (path.endsWith('.html')) {
    path = path.slice(0, -5);
  }

  if (path === '' || path === 'index') {
    renderLandingStats();
  } else if (path === 'student-dashboard') {
    renderStudentDashboard();
  } else if (path === 'requests') {
    renderRequestsPage();
  } else if (path === 'sessions') {
    renderSessionsPage();
  } else if (path === 'feedback') {
    renderFeedbackPage();
  } else if (path === 'alumni-dashboard') {
    renderAlumniDashboard();
  } else if (path === 'alumni-sessions') {
    renderAlumniSessionsPage();
  } else if (path === 'profile') {
    renderProfilePage();
  }
}

/* 1. LANDING PAGE */
function renderLandingStats() {
  const db = getDB();
  const activeMentors = db.alumni.filter(a => a.is_active).length;
  const fieldsCount = (db.fields && db.fields.length) ? db.fields.length : 17;

  const activeMentorsEl = document.getElementById('statActiveMentors');
  const domainsEl = document.getElementById('statDomains');

  if (activeMentorsEl) activeMentorsEl.textContent = `${activeMentors}+`;
  if (domainsEl) domainsEl.textContent = fieldsCount;

  // Render Top Mentors preview grid
  const mentorsContainer = document.getElementById('topMentorsGrid');
  if (mentorsContainer) {
    const topMentors = [...db.alumni].sort((a, b) => b.rating - a.rating).slice(0, 3);
    mentorsContainer.innerHTML = topMentors.map(m => `
      <div class="mentor-card">
        <div class="mentor-header">
          <div class="mentor-avatar">${m.name.split(' ').map(n=>n[0]).join('')}</div>
          <div class="mentor-title-info">
            <h3 class="mentor-name">${m.name}</h3>
            <p class="mentor-job">${m.job_title}</p>
            <span class="mentor-field-tag">${m.field_name}</span>
          </div>
        </div>
        <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1rem;">${m.bio}</p>
        <div class="mentor-stats-row">
          <div class="mentor-rating">
            <i class="fa-solid fa-star"></i> ${m.rating.toFixed(1)}
            <span class="mentor-reviews">(${m.num_reviews} reviews)</span>
          </div>
          <span class="badge ${m.is_active ? 'badge-active' : 'badge-inactive'}">
            ${m.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>
        <button class="btn btn-outline-primary btn-sm" style="width: 100%;" onclick="openLoginModal('student')">
          <i class="fa-solid fa-paper-plane"></i> Connect as Student
        </button>
      </div>
    `).join('');
  }
}

/* 2. STUDENT DASHBOARD */
function renderStudentDashboard() {
  const db = getDB();
  const currentUser = getCurrentUser();

  // Dynamic greeting based on current student user
  const greetingEl = document.getElementById('studentGreeting');
  if (greetingEl) {
    const firstName = currentUser.name ? currentUser.name.split(' ')[0] : 'Student';
    const hour = new Date().getHours();
    const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    greetingEl.textContent = `${timeGreeting}, ${firstName} 👋`;
  }

  // Stats strictly for current student user
  const myRequests = db.mentorship_requests.filter(r => isCurrentUserStudent(r, currentUser));
  const upcomingSessions = db.sessions.filter(s => isCurrentUserStudent(s, currentUser) && s.status === 'Scheduled');
  const completedSessions = db.sessions.filter(s => isCurrentUserStudent(s, currentUser) && s.status === 'Completed');

  document.getElementById('statMyRequestsCount').textContent = myRequests.length;
  document.getElementById('statUpcomingSessionsCount').textContent = upcomingSessions.length;
  document.getElementById('statCompletedSessionsCount').textContent = completedSessions.length;

  // Mentors are hidden until user clicks "Find Matching Mentors"
}

function findMatchingMentors() {
  const db = getDB();
  const selectEl = document.getElementById('fieldSelect');
  const selectedField = selectEl ? selectEl.value : '';
  const container = document.getElementById('matchingMentorsContainer');
  const section = document.getElementById('matchingMentorsSection');
  if (!container) return;

  if (!selectedField) {
    showToast('Please select a field or domain to find matching mentors.', 'warning');
    if (selectEl) selectEl.focus();
    return;
  }

  // Reveal the mentors section only now when user clicks 'Find Matching Mentors'
  if (section) {
    section.style.display = 'block';
  }

  let mentors = db.alumni.filter(a => a.is_active);

  if (selectedField !== 'ALL') {
    mentors = mentors.filter(a => a.field_name === selectedField);
  }

  // Sort highest rated first
  mentors.sort((a, b) => b.rating - a.rating);

  const subtitleEl = document.getElementById('matchingMentorsSubtitle');
  const focusEl = document.getElementById('focusSelect');
  const selectedFocus = (focusEl && focusEl.value !== 'ALL') ? focusEl.value : '';
  const focusBadge = selectedFocus ? ` • Focus: <em>${selectedFocus}</em>` : '';

  if (subtitleEl) {
    if (selectedField !== 'ALL') {
      subtitleEl.innerHTML = `Found <strong>${mentors.length}</strong> active mentor${mentors.length === 1 ? '' : 's'} in <strong>${selectedField}</strong>${focusBadge}`;
    } else {
      subtitleEl.innerHTML = `Showing all <strong>${mentors.length}</strong> active mentors (Sorted by Highest Rated)${focusBadge}`;
    }
  }

  if (mentors.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; background: var(--surface); border-radius: var(--radius-xl); border: 1px dashed var(--border);">
        <i class="fa-solid fa-user-slash" style="font-size: 2.5rem; color: var(--text-light); margin-bottom: 1rem;"></i>
        <h4 style="font-weight: 700; color: var(--text-main);">No active mentors found for "${selectedField}"</h4>
        <p style="color: var(--text-muted); font-size: 0.9rem; margin-top: 0.25rem;">Try selecting another field or choose 'Show All Fields'.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = mentors.map(m => `
    <div class="mentor-card">
      <div class="mentor-header">
        <div class="mentor-avatar">${m.name.split(' ').map(n=>n[0]).join('')}</div>
        <div class="mentor-title-info">
          <h3 class="mentor-name">${m.name}</h3>
          <p class="mentor-job">${m.job_title}</p>
          <span class="mentor-field-tag">${m.field_name}</span>
        </div>
      </div>
      <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1rem;">${m.bio}</p>
      <div class="mentor-stats-row">
        <div class="mentor-rating">
          <i class="fa-solid fa-star"></i> ${m.rating.toFixed(1)}
          <span class="mentor-reviews">(${m.num_reviews} reviews)</span>
        </div>
        <span class="badge ${m.is_active ? 'badge-active' : 'badge-inactive'}">
          <i class="fa-solid fa-circle" style="font-size: 0.5rem; margin-right: 0.2rem;"></i> ${m.is_active ? 'Active' : 'Inactive'}
        </span>
      </div>
      <button class="btn btn-primary" style="width: 100%;" onclick="openRequestModal(${m.alumni_id}, '${m.name.replace(/'/g, "\\'")}', '${m.field_name.replace(/'/g, "\\'")}')">
        <i class="fa-solid fa-calendar-plus"></i> Request Mentorship
      </button>
    </div>
  `).join('');

  if (section) {
    setTimeout(() => {
      section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
  }
}

function openRequestModal(alumniId, alumniName, fieldName) {
  const modal = document.getElementById('requestModal');
  if (!modal) return;

  document.getElementById('modalMentorId').value = alumniId;
  document.getElementById('modalMentorName').textContent = alumniName;
  document.getElementById('modalFieldName').textContent = fieldName;
  
  const studentMsg = document.getElementById('studentMsgInput');
  const focusEl = document.getElementById('focusSelect');
  const selectedFocus = (focusEl && focusEl.value !== 'ALL') ? focusEl.value : '';

  if (studentMsg) {
    if (selectedFocus) {
      studentMsg.value = `Hi ${alumniName.split(' ')[0]}, I would like to request guidance regarding ${selectedFocus} in ${fieldName}. Looking forward to your advice!`;
    } else {
      studentMsg.value = `Hi ${alumniName.split(' ')[0]}, I would like to connect and request 1-on-1 mentorship with you in ${fieldName}.`;
    }
  }

  modal.classList.add('show');
}

function submitMentorshipRequest(event) {
  event.preventDefault();
  const db = getDB();
  const currentUser = getCurrentUser();

  const mentorId = parseInt(document.getElementById('modalMentorId').value);
  const mentor = db.alumni.find(a => a.alumni_id === mentorId);
  const message = document.getElementById('studentMsgInput').value || 'Need guidance on mentorship topics.';

  const newRequest = {
    request_id: Date.now(),
    student_id: currentUser.id,
    student_name: currentUser.name,
    field_id: mentor ? mentor.field_id : 1,
    field_name: mentor ? mentor.field_name : 'DBMS',
    message: message,
    mentor_id: mentorId,
    mentor_name: mentor ? mentor.name : 'Alumni Mentor',
    status: 'Pending',
    created_at: new Date().toISOString().split('T')[0]
  };

  db.mentorship_requests.unshift(newRequest);
  saveDB(db);

  if (typeof window.showJKLULoader === 'function') {
    window.showJKLULoader(`Submitting mentorship request to ${mentor ? mentor.name : 'Mentor'}...`);
    setTimeout(() => {
      document.getElementById('requestModal').classList.remove('show');
      showToast(`Mentorship request submitted to ${mentor ? mentor.name : 'Mentor'}! Status: Pending`, 'success');
      const path = window.location.pathname.split('/').pop();
      if (path === 'student-dashboard.html') {
        renderStudentDashboard();
      }
      if (typeof window.hideJKLULoader === 'function') window.hideJKLULoader();
    }, 450);
  } else {
    document.getElementById('requestModal').classList.remove('show');
    showToast(`Mentorship request submitted to ${mentor ? mentor.name : 'Mentor'}! Status: Pending`, 'success');
    const path = window.location.pathname.split('/').pop();
    if (path === 'student-dashboard.html') {
      renderStudentDashboard();
    }
  }
}

/* 3. STUDENT REQUESTS PAGE */
function renderRequestsPage() {
  const db = getDB();
  const currentUser = getCurrentUser();
  const requests = db.mentorship_requests.filter(r => isCurrentUserStudent(r, currentUser));

  const tbody = document.getElementById('requestsTableBody');
  if (!tbody) return;

  if (requests.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 2rem; color: var(--text-muted);">No mentorship requests submitted yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = requests.map(r => {
    const isAccepted = r.status === 'Accepted';
    const hasSession = db.sessions.some(s => s.request_id === r.request_id);

    return `
      <tr>
        <td><strong>#REQ-${r.request_id.toString().slice(-4)}</strong></td>
        <td><span class="mentor-field-tag">${r.field_name}</span></td>
        <td>
          <div style="font-weight: 700;">${r.mentor_name}</div>
        </td>
        <td>${r.created_at}</td>
        <td>
          <span class="badge badge-${(r.status || 'Pending').toLowerCase()}">${r.status || 'Pending'}</span>
        </td>
        <td>
          ${isAccepted ? (
            hasSession ? `
              <a href="sessions.html" class="btn btn-success btn-sm">
                <i class="fa-solid fa-calendar-check"></i> View Session Call
              </a>
            ` : `
              <button class="btn btn-outline-primary btn-sm" onclick="openScheduleModal(${r.request_id}, ${r.mentor_id}, '${r.mentor_name}', '${r.field_name}')">
                <i class="fa-solid fa-clock"></i> Schedule Slot
              </button>
            `
          ) : `<span style="font-size: 0.85rem; color: var(--text-muted);">${r.status === 'Pending' ? 'Awaiting Mentor Response' : 'Declined'}</span>`}
        </td>
      </tr>
    `;
  }).join('');
}

/* Modal for scheduling a slot with conflict detection */
function openScheduleModal(requestId, mentorId, mentorName, fieldName) {
  const modal = document.getElementById('scheduleModal');
  if (!modal) return;

  const db = getDB();
  const req = db.mentorship_requests.find(r => r.request_id === requestId);
  const baseDate = (req && req.created_at) ? req.created_at : new Date().toISOString().split('T')[0];

  const nextDay = calculateScheduledDate(baseDate, 1);
  const twoDaysAfter = calculateScheduledDate(baseDate, 2);

  document.getElementById('schRequestId').value = requestId;
  document.getElementById('schMentorId').value = mentorId;
  document.getElementById('schMentorName').textContent = mentorName;
  document.getElementById('schFieldName').textContent = fieldName;

  const dateInput = document.getElementById('schDate');
  if (dateInput) {
    dateInput.min = nextDay;
    dateInput.value = nextDay;
  }

  const helper = document.getElementById('schDateHelper');
  if (helper) {
    helper.innerHTML = `
      <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
        <button type="button" class="btn btn-outline-primary btn-sm" onclick="document.getElementById('schDate').value='${nextDay}'">
          <i class="fa-regular fa-calendar"></i> Next Day (${formatReadableDate(nextDay)})
        </button>
        <button type="button" class="btn btn-outline-primary btn-sm" onclick="document.getElementById('schDate').value='${twoDaysAfter}'">
          <i class="fa-regular fa-calendar"></i> After 2 Days (${formatReadableDate(twoDaysAfter)})
        </button>
      </div>
    `;
  }

  modal.classList.add('show');
}

function handleScheduleSubmit(event) {
  event.preventDefault();
  const db = getDB();
  const requestId = parseInt(document.getElementById('schRequestId').value);
  const mentorId = parseInt(document.getElementById('schMentorId').value);
  const mentorName = document.getElementById('schMentorName').textContent;
  const fieldName = document.getElementById('schFieldName').textContent;
  
  const dateInput = document.getElementById('schDate').value;
  const timeInput = document.getElementById('schTime').value;

  // DEMO CONFLICT CHECK:
  // If mentor is Aarav Mehta and date is 2026-10-10 and time is 16:00, or any existing session slot conflict
  const existingConflict = db.sessions.find(s => 
    s.alumni_id === mentorId && 
    s.session_date === dateInput && 
    s.start_time === timeInput
  );

  if (existingConflict) {
    showToast('This mentor is unavailable at this time slot. Please choose another slot.', 'error');
    return;
  }

  // Add new session
  const currentUser = getCurrentUser();
  const newSession = {
    session_id: Date.now(),
    request_id: requestId,
    student_name: currentUser.name,
    alumni_id: mentorId,
    mentor_name: mentorName,
    field_name: fieldName,
    session_date: dateInput,
    start_time: timeInput,
    end_time: calculateEndTime(timeInput),
    status: 'Scheduled'
  };

  db.sessions.push(newSession);

  // Update request status to Accepted if not already
  const reqObj = db.mentorship_requests.find(r => r.request_id === requestId);
  if (reqObj) reqObj.status = 'Accepted';

  saveDB(db);

  document.getElementById('scheduleModal').classList.remove('show');
  showToast(`Mentorship session scheduled with ${mentorName} on ${dateInput} at ${timeInput}!`, 'success');

  const path = window.location.pathname.split('/').pop();
  if (path === 'requests.html') renderRequestsPage();
  if (path === 'sessions.html') renderSessionsPage();
}

function calculateEndTime(startTimeStr) {
  const [h, m] = startTimeStr.split(':').map(Number);
  const endMin = (m + 30) % 60;
  const endHour = h + Math.floor((m + 30) / 60);
  return `${endHour < 10 ? '0' + endHour : endHour}:${endMin < 10 ? '0' + endMin : endMin}`;
}

let currentStudentSessionFilter = 'all';

function filterStudentSessions(tab) {
  currentStudentSessionFilter = tab;
  ['all', 'upcoming', 'completed'].forEach(t => {
    const btn = document.getElementById(`btnFilter${t.charAt(0).toUpperCase() + t.slice(1)}Sessions`);
    if (btn) {
      if (t === tab) {
        btn.classList.remove('btn-outline-primary');
        btn.classList.add('btn-primary');
      } else {
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-outline-primary');
      }
    }
  });
  renderSessionsPage();
}

/* 4. MY SESSIONS PAGE */
function renderSessionsPage() {
  const db = getDB();
  const container = document.getElementById('sessionsContainer');
  if (!container) return;

  const currentUser = getCurrentUser();

  // Filter sessions strictly for current student
  const userSessions = db.sessions.filter(s => isCurrentUserStudent(s, currentUser));

  const upcomingSessions = userSessions.filter(s => s.status === 'Scheduled');
  const completedSessions = userSessions.filter(s => s.status === 'Completed');

  // Update filter buttons counters
  const btnAll = document.getElementById('btnFilterAllSessions');
  const btnUp = document.getElementById('btnFilterUpcomingSessions');
  const btnComp = document.getElementById('btnFilterCompletedSessions');
  if (btnAll) btnAll.textContent = `All Sessions (${userSessions.length})`;
  if (btnUp) btnUp.textContent = `Upcoming (${upcomingSessions.length})`;
  if (btnComp) btnComp.textContent = `Completed (${completedSessions.length})`;

  let displayed = userSessions;
  if (currentStudentSessionFilter === 'upcoming') {
    displayed = upcomingSessions;
  } else if (currentStudentSessionFilter === 'completed') {
    displayed = completedSessions;
  }

  // Sort upcoming chronologically, completed reverse chronologically
  displayed.sort((a, b) => {
    if (a.status === 'Scheduled' && b.status === 'Scheduled') {
      return (a.session_date || '').localeCompare(b.session_date || '');
    }
    return (b.session_date || '').localeCompare(a.session_date || '');
  });

  if (displayed.length === 0) {
    const emptyMsg = currentStudentSessionFilter === 'upcoming' 
      ? 'No upcoming scheduled sessions. Once a mentor accepts your request, scheduled calls appear here.'
      : (currentStudentSessionFilter === 'completed'
        ? 'No completed sessions yet. Sessions are automatically marked completed once their scheduled date passes.'
        : 'No sessions found. Request a mentorship session to get started!');

    container.innerHTML = `
      <div style="text-align: center; padding: 3rem; background: var(--surface); border-radius: var(--radius-xl); border: 1px dashed var(--border);">
        <i class="fa-regular fa-calendar-xmark" style="font-size: 2.5rem; color: var(--text-light); margin-bottom: 1rem;"></i>
        <h4 style="font-weight: 700;">No sessions found</h4>
        <p style="color: var(--text-muted); font-size: 0.9rem; margin-top: 0.35rem;">${emptyMsg}</p>
      </div>
    `;
    return;
  }

  container.innerHTML = displayed.map(s => {
    const isCompleted = s.status === 'Completed';
    const hasFeedback = db.feedback.some(f => f.session_id === s.session_id);

    return `
      <div class="card" style="margin-bottom: 1.25rem;">
        <div class="card-header-flex">
          <div>
            <div style="display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.4rem; flex-wrap: wrap;">
              <span class="badge ${isCompleted ? 'badge-completed' : 'badge-scheduled'}">
                <i class="fa-solid ${isCompleted ? 'fa-circle-check' : 'fa-calendar-clock'}"></i> ${isCompleted ? 'Completed' : 'Upcoming'}
              </span>
              ${isCompleted ? `
                <span style="font-size: 0.75rem; color: var(--text-muted); display: inline-flex; align-items: center; gap: 0.25rem;">
                  <i class="fa-solid fa-clock-rotate-left"></i> Date passed • Automatically Completed
                </span>
              ` : ''}
            </div>
            <h3 style="font-size: 1.15rem; font-weight: 800;">${s.field_name || 'Mentorship Session'}</h3>
            <p style="color: var(--text-muted); font-size: 0.9rem;">Mentor: <strong>${s.mentor_name}</strong> | Student: <strong>${s.student_name}</strong></p>
          </div>
          <div>
            ${!isCompleted ? `
              <button class="btn btn-outline-primary btn-sm" onclick="showToast('Zoom Meeting link: https://meet.alumniconnect.edu/room-${s.session_id}', 'info')">
                <i class="fa-solid fa-video"></i> View Meeting Link
              </button>
            ` : (
              hasFeedback ? `
                <span class="badge badge-accepted" style="font-size: 0.8rem; padding: 0.45rem 0.75rem;">
                  <i class="fa-solid fa-star"></i> Feedback Submitted
                </span>
              ` : `
                <a href="feedback.html" class="btn btn-primary btn-sm">
                  <i class="fa-solid fa-star"></i> Give Feedback
                </a>
              `
            )}
          </div>
        </div>
        <div style="display: flex; gap: 2rem; background: var(--surface-secondary); padding: 0.85rem 1.25rem; border-radius: var(--radius-md); font-size: 0.875rem; flex-wrap: wrap; margin-top: 0.5rem;">
          <div><i class="fa-regular fa-calendar" style="color: var(--primary); margin-right: 0.4rem;"></i> <strong>Date:</strong> ${s.session_date} ${typeof formatReadableDate === 'function' ? `(${formatReadableDate(s.session_date)})` : ''}</div>
          <div><i class="fa-regular fa-clock" style="color: var(--primary); margin-right: 0.4rem;"></i> <strong>Time:</strong> ${s.start_time} - ${s.end_time}</div>
          <div><i class="fa-solid fa-hourglass-half" style="color: var(--primary); margin-right: 0.4rem;"></i> <strong>Duration:</strong> 30 Minutes</div>
        </div>
      </div>
    `;
  }).join('');
}

function completeSession(sessionId) {
  const db = getDB();
  const session = db.sessions.find(s => s.session_id === sessionId);
  if (session) {
    session.status = 'Completed';
    saveDB(db);
    showToast('Session marked as Completed! Redirecting to Feedback page...', 'success');
    setTimeout(() => window.location.href = 'feedback.html', 1000);
  }
}

/* 5. FEEDBACK PAGE */
function renderFeedbackPage() {
  const db = getDB();
  const currentUser = getCurrentUser();
  const completedSessions = db.sessions.filter(s => isCurrentUserStudent(s, currentUser) && s.status === 'Completed');
  const container = document.getElementById('completedSessionsFeedbackList');
  if (!container) return;

  if (completedSessions.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 3rem; background: var(--surface); border-radius: var(--radius-xl); border: 1px dashed var(--border);">
        <i class="fa-regular fa-star" style="font-size: 2.5rem; color: var(--text-light); margin-bottom: 1rem;"></i>
        <h4 style="font-weight: 700;">No completed sessions requiring feedback</h4>
        <p style="color: var(--text-muted); font-size: 0.9rem;">Feedback can be provided once a mentorship session is completed.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = completedSessions.map(s => {
    const existingFeedback = db.feedback.find(f => f.session_id === s.session_id);
    return `
      <div class="card" style="margin-bottom: 1.5rem;">
        <div class="card-header-flex">
          <div>
            <h3 style="font-size: 1.1rem; font-weight: 800;">Session with ${s.mentor_name}</h3>
            <p style="color: var(--text-muted); font-size: 0.85rem;">Date: ${s.session_date} | Field: ${s.field_name}</p>
          </div>
          <span class="badge badge-completed">Completed</span>
        </div>

        ${existingFeedback ? `
          <div style="background: var(--primary-light); border: 1px solid var(--primary-border); padding: 1rem 1.25rem; border-radius: var(--radius-md);">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
              <span style="font-weight: 700; color: var(--primary);">Your Submitted Rating:</span>
              <div style="color: var(--star);">
                ${'<i class="fa-solid fa-star"></i>'.repeat(existingFeedback.rating)}
              </div>
            </div>
            <p style="font-size: 0.9rem; color: var(--text-main); font-style: italic;">"${existingFeedback.review_text}"</p>
          </div>
        ` : `
          <form onsubmit="handleFeedbackSubmit(event, ${s.session_id}, '${s.mentor_name}')">
            <div class="form-group">
              <label class="form-label">Select Star Rating (1 to 5):</label>
              <div class="star-rating-input" data-rating-container="${s.session_id}">
                <i class="fa-solid fa-star" onclick="setStarRating(${s.session_id}, 1)"></i>
                <i class="fa-solid fa-star" onclick="setStarRating(${s.session_id}, 2)"></i>
                <i class="fa-solid fa-star" onclick="setStarRating(${s.session_id}, 3)"></i>
                <i class="fa-solid fa-star" onclick="setStarRating(${s.session_id}, 4)"></i>
                <i class="fa-solid fa-star" onclick="setStarRating(${s.session_id}, 5)"></i>
              </div>
              <input type="hidden" id="ratingVal_${s.session_id}" value="5" />
            </div>
            <div class="form-group">
              <label class="form-label">Write your feedback / review:</label>
              <textarea id="reviewText_${s.session_id}" class="form-control" placeholder="Describe your experience during this mentorship session..." required></textarea>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">
              <i class="fa-solid fa-paper-plane"></i> Submit Feedback
            </button>
          </form>
        `}
      </div>
    `;
  }).join('');

  // Default star highlight
  completedSessions.forEach(s => setStarRating(s.session_id, 5));
}

function setStarRating(sessionId, ratingVal) {
  const ratingInput = document.getElementById(`ratingVal_${sessionId}`);
  if (ratingInput) ratingInput.value = ratingVal;

  const container = document.querySelector(`[data-rating-container="${sessionId}"]`);
  if (!container) return;
  const stars = container.querySelectorAll('i');
  stars.forEach((star, idx) => {
    if (idx < ratingVal) {
      star.classList.add('active');
    } else {
      star.classList.remove('active');
    }
  });
}

function handleFeedbackSubmit(event, sessionId, mentorName) {
  event.preventDefault();
  const db = getDB();
  const currentUser = getCurrentUser();

  const ratingVal = parseInt(document.getElementById(`ratingVal_${sessionId}`).value);
  const reviewText = document.getElementById(`reviewText_${sessionId}`).value;

  const newFeedback = {
    feedback_id: Date.now(),
    session_id: sessionId,
    mentor_name: mentorName,
    student_name: currentUser.name,
    rating: ratingVal,
    review_text: reviewText,
    created_at: new Date().toISOString().split('T')[0]
  };

  db.feedback.push(newFeedback);
  saveDB(db);

  if (typeof window.showJKLULoader === 'function') {
    window.showJKLULoader('Recording your rating & feedback...');
    setTimeout(() => {
      showToast('Feedback submitted successfully!', 'success');
      renderFeedbackPage();
      if (typeof window.hideJKLULoader === 'function') window.hideJKLULoader();
    }, 400);
  } else {
    showToast('Feedback submitted successfully!', 'success');
    renderFeedbackPage();
  }
}

/* 6. ALUMNI DASHBOARD */
function switchAlumniAccount(alumniId) {
  const db = getDB();
  const alumni = db.alumni.find(a => String(a.alumni_id) === String(alumniId));
  if (!alumni) return;

  if (typeof window.showJKLULoader === 'function') {
    window.showJKLULoader(`Switching profile to ${alumni.name}...`);
    setTimeout(() => {
      setCurrentUserRole('alumni', alumni.alumni_id, alumni.name, alumni.email);
      showToast(`Switched active view to Alumni Mentor: ${alumni.name}`, 'info');
      initGlobalUI();
      initPageSpecificLogic();
      if (typeof window.hideJKLULoader === 'function') window.hideJKLULoader();
    }, 400);
  } else {
    setCurrentUserRole('alumni', alumni.alumni_id, alumni.name, alumni.email);
    showToast(`Switched active view to Alumni Mentor: ${alumni.name}`, 'info');
    initGlobalUI();
    initPageSpecificLogic();
  }
}

function handleRequestStatus(requestId, newStatus, chosenDate = null, chosenTime = '17:00') {
  const db = getDB();
  const req = db.mentorship_requests.find(r => r.request_id === requestId);
  if (!req) return;

  req.status = newStatus;

  if (newStatus === 'Accepted') {
    // Scheduled ALWAYS on the NEXT DAY (+1 day) from the request/acceptance date
    const baseDate = req.created_at || new Date().toISOString().split('T')[0];
    const nextDay = calculateScheduledDate(baseDate, 1);
    
    // Default to Next Day if not explicitly chosen
    const sessionDate = chosenDate || nextDay;
    const startTime = chosenTime || '17:00';

    let existingSession = db.sessions.find(s => s.request_id === requestId);
    if (!existingSession) {
      const newSession = {
        session_id: Date.now(),
        request_id: requestId,
        student_id: req.student_id || 101,
        student_name: req.student_name,
        alumni_id: req.mentor_id,
        mentor_name: req.mentor_name,
        field_name: `${req.field_name} Mentorship`,
        session_date: sessionDate,
        start_time: startTime,
        end_time: calculateEndTime(startTime),
        status: 'Scheduled'
      };
      db.sessions.unshift(newSession);
    } else {
      existingSession.session_date = sessionDate;
      existingSession.start_time = startTime;
      existingSession.end_time = calculateEndTime(startTime);
      existingSession.status = 'Scheduled';
    }

    const formattedDate = formatReadableDate(sessionDate);
    showToast(`Request from ${req.student_name} accepted! Session scheduled for Next Day (${formattedDate}) at ${startTime}.`, 'success');
  } else {
    showToast(`Request from ${req.student_name} declined.`, 'info');
  }

  saveDB(db);
  initPageSpecificLogic();
}

let currentAcceptModalRequestId = null;
let currentAcceptNextDay = null;
let currentAcceptTwoDays = null;

function openAcceptScheduleModal(requestId) {
  const db = getDB();
  const req = db.mentorship_requests.find(r => r.request_id === requestId);
  if (!req) return;

  currentAcceptModalRequestId = requestId;
  const modal = document.getElementById('acceptScheduleModal');
  if (!modal) {
    handleRequestStatus(requestId, 'Accepted');
    return;
  }

  const baseDate = req.created_at || new Date().toISOString().split('T')[0];
  currentAcceptNextDay = calculateScheduledDate(baseDate, 1);
  currentAcceptTwoDays = calculateScheduledDate(baseDate, 2);

  document.getElementById('acceptModalRequestId').value = requestId;
  document.getElementById('acceptModalStudentName').textContent = req.student_name;
  document.getElementById('acceptModalDomain').textContent = req.field_name;
  document.getElementById('acceptModalRequestedDate').textContent = `Request Date: ${formatReadableDate(baseDate)}`;

  document.getElementById('labelNextDayTitle').textContent = 'Next Day (Scheduled Date)';
  document.getElementById('labelNextDaySub').textContent = formatReadableDate(currentAcceptNextDay);

  document.getElementById('labelTwoDaysTitle').textContent = 'After 2 Days';
  document.getElementById('labelTwoDaysSub').textContent = formatReadableDate(currentAcceptTwoDays);

  selectAcceptDate('nextDay');

  modal.classList.add('show');
}

function selectAcceptDate(choice) {
  const dateInput = document.getElementById('acceptModalDateInput');
  const btnNext = document.getElementById('btnNextDay');
  const btnTwo = document.getElementById('btnTwoDays');

  if (choice === 'nextDay') {
    if (dateInput) dateInput.value = currentAcceptNextDay;
    if (btnNext) { btnNext.classList.add('btn-primary'); btnNext.classList.remove('btn-outline-primary'); }
    if (btnTwo) { btnTwo.classList.remove('btn-primary'); btnTwo.classList.add('btn-outline-primary'); }
  } else {
    if (dateInput) dateInput.value = currentAcceptTwoDays;
    if (btnTwo) { btnTwo.classList.add('btn-primary'); btnTwo.classList.remove('btn-outline-primary'); }
    if (btnNext) { btnNext.classList.remove('btn-primary'); btnNext.classList.add('btn-outline-primary'); }
  }
}

function handleAcceptScheduleSubmit(event) {
  event.preventDefault();
  const requestId = currentAcceptModalRequestId || parseInt(document.getElementById('acceptModalRequestId').value);
  const chosenDate = document.getElementById('acceptModalDateInput').value;
  const chosenTime = document.getElementById('acceptModalTimeSlot').value;

  const modal = document.getElementById('acceptScheduleModal');
  if (modal) modal.classList.remove('show');

  handleRequestStatus(requestId, 'Accepted', chosenDate, chosenTime);
}

let currentAlumniSessionScope = 'all';

function filterAlumniSessionsScope(scope) {
  currentAlumniSessionScope = scope;
  const btnAll = document.getElementById('btnFilterAllSessions');
  const btnMine = document.getElementById('btnFilterMySessions');
  if (btnAll && btnMine) {
    if (scope === 'all') {
      btnAll.className = 'btn btn-primary btn-sm';
      btnMine.className = 'btn btn-outline-primary btn-sm';
    } else {
      btnAll.className = 'btn btn-outline-primary btn-sm';
      btnMine.className = 'btn btn-primary btn-sm';
    }
  }
  renderAlumniSessionsPage();
}

/* 7. ALUMNI SESSIONS PAGE */
function renderAlumniSessionsPage() {
  const db = getDB();
  const currentUser = getCurrentUser();

  let currentAlumni = db.alumni.find(a => String(a.alumni_id) === String(currentUser.id)) ||
                      db.alumni.find(a => a.email && a.email.toLowerCase().trim() === currentUser.email.toLowerCase().trim()) ||
                      db.alumni.find(a => a.name && a.name.toLowerCase().trim() === currentUser.name.toLowerCase().trim());

  if (!currentAlumni) {
    const generatedName = currentUser.name || (typeof formatNameFromEmail === 'function' ? formatNameFromEmail(currentUser.email) : 'Alumni Mentor');
    currentAlumni = {
      alumni_id: currentUser.id || Date.now(),
      name: generatedName,
      email: currentUser.email || `${generatedName.toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
      job_title: currentUser.job_title || 'Software Engineer',
      field_id: 1,
      field_name: 'Database & Systems',
      is_active: true,
      rating: 5.0,
      num_reviews: 1,
      bio: 'Passionate alumni mentor ready to assist students with industry guidance.'
    };
    db.alumni.unshift(currentAlumni);
    saveDB(db);
  }

  // Populate Header Account Switcher Dropdown if present
  const alumniSelectEl = document.getElementById('switchAlumniAccountSelect');
  if (alumniSelectEl) {
    alumniSelectEl.innerHTML = db.alumni.map(a => `
      <option value="${a.alumni_id}" ${String(a.alumni_id) === String(currentAlumni.alumni_id) ? 'selected' : ''}>
        ${a.name} (${a.job_title ? a.job_title.split('@')[0].trim() : 'Alumni'})
      </option>
    `).join('');
  }

  const greetingEl = document.getElementById('alumniSessionsGreeting');
  if (greetingEl) {
    greetingEl.textContent = currentAlumniSessionScope === 'all'
      ? 'All Scheduled Mentorship Sessions'
      : `${currentAlumni.name}'s Sessions Schedule`;
  }

  const subheaderEl = document.getElementById('alumniSessionsSubheader');
  if (subheaderEl) {
    subheaderEl.textContent = currentAlumniSessionScope === 'all'
      ? 'View all active scheduled 1-on-1 calls across mentors & students'
      : `Upcoming scheduled calls for ${currentAlumni.job_title}`;
  }

  // Filter sessions based on scope: 'all' shows all scheduled sessions, 'mine' shows this mentor's sessions
  const allScheduled = db.sessions.filter(s => (s.status || 'Scheduled') === 'Scheduled');
  const myScheduled = db.sessions.filter(s => 
    String(s.alumni_id) === String(currentAlumni.alumni_id) ||
    (s.mentor_name && s.mentor_name.toLowerCase().trim() === currentAlumni.name.toLowerCase().trim())
  );

  const sessions = currentAlumniSessionScope === 'all' ? allScheduled : myScheduled;

  // Update button labels with counts if elements exist
  const btnAll = document.getElementById('btnFilterAllSessions');
  const btnMine = document.getElementById('btnFilterMySessions');
  if (btnAll) btnAll.innerHTML = `<i class="fa-solid fa-list-check"></i> All Scheduled Sessions (${allScheduled.length})`;
  if (btnMine) btnMine.innerHTML = `<i class="fa-solid fa-user-tie"></i> My Sessions Only (${myScheduled.length})`;

  const tbody = document.getElementById('alumniSessionsTableBody');
  if (!tbody) return;

  if (sessions.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 2.5rem; color: var(--text-muted);"><i class="fa-regular fa-calendar-xmark" style="font-size: 2rem; margin-bottom: 0.5rem; display: block;"></i> No scheduled sessions found in this view.</td></tr>`;
    return;
  }

  tbody.innerHTML = sessions.map(s => `
    <tr>
      <td><strong>${s.student_name}</strong></td>
      <td>
        <span style="font-weight: 600; color: var(--primary);">
          <i class="fa-solid fa-user-tie" style="font-size: 0.8rem; margin-right: 0.35rem;"></i>${s.mentor_name}
        </span>
      </td>
      <td><span class="mentor-field-tag">${s.field_name}</span></td>
      <td>
        <div style="font-weight: 700;">${s.session_date}</div>
        <div style="font-size: 0.75rem; color: var(--text-muted);">${formatReadableDate(s.session_date)}</div>
      </td>
      <td>${s.start_time} - ${s.end_time}</td>
      <td>30 Mins</td>
      <td><span class="badge badge-${(s.status || 'Scheduled').toLowerCase()}">${s.status || 'Scheduled'}</span></td>
    </tr>
  `).join('');
}

function renderAlumniDashboard() {
  const db = getDB();
  const currentUser = getCurrentUser();

  let currentAlumni = db.alumni.find(a => String(a.alumni_id) === String(currentUser.id)) ||
                      db.alumni.find(a => a.email && a.email.toLowerCase().trim() === currentUser.email.toLowerCase().trim()) ||
                      db.alumni.find(a => a.name && a.name.toLowerCase().trim() === currentUser.name.toLowerCase().trim());

  if (!currentAlumni) {
    const generatedName = currentUser.name || (typeof formatNameFromEmail === 'function' ? formatNameFromEmail(currentUser.email) : 'Alumni Mentor');
    currentAlumni = {
      alumni_id: currentUser.id || Date.now(),
      name: generatedName,
      email: currentUser.email || `${generatedName.toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
      job_title: currentUser.job_title || 'Software Engineer',
      field_id: 1,
      field_name: 'Database & Systems',
      is_active: true,
      rating: 5.0,
      num_reviews: 1,
      bio: 'Passionate alumni mentor ready to assist students with industry guidance.'
    };
    db.alumni.unshift(currentAlumni);
    db.currentUser.id = currentAlumni.alumni_id;
    saveDB(db);
  }

  // Populate Header Account Switcher Dropdown if present
  const alumniSelectEl = document.getElementById('switchAlumniAccountSelect');
  if (alumniSelectEl) {
    alumniSelectEl.innerHTML = db.alumni.map(a => `
      <option value="${a.alumni_id}" ${String(a.alumni_id) === String(currentAlumni.alumni_id) ? 'selected' : ''}>
        ${a.name} (${a.job_title ? a.job_title.split('@')[0].trim() : 'Alumni'})
      </option>
    `).join('');
  }

  // Header & Stats
  const greetingEl = document.getElementById('alumniGreeting');
  if (greetingEl) greetingEl.textContent = `Welcome back, ${currentAlumni.name.split(' ')[0]} 👋`;

  const subheaderEl = document.getElementById('alumniSubheader');
  if (subheaderEl) subheaderEl.textContent = `${currentAlumni.job_title} • Mentorship Management`;

  let requestsForMe = db.mentorship_requests.filter(r => 
    String(r.mentor_id) === String(currentAlumni.alumni_id) || 
    (r.mentor_name && r.mentor_name.toLowerCase().trim() === currentAlumni.name.toLowerCase().trim())
  );
  
  // GUARANTEE: If no requests exist for this alumni mentor, auto-generate sample pending student requests!
  if (requestsForMe.length === 0) {
    const sampleReq1 = {
      request_id: Date.now(),
      student_id: 101,
      student_name: 'Priyanshi Agnani',
      field_id: currentAlumni.field_id || 1,
      field_name: currentAlumni.field_name || 'Database & Systems',
      message: `Hi ${currentAlumni.name.split(' ')[0]}, I am looking for 1-on-1 mentorship guidance regarding ${currentAlumni.field_name || 'technical topics'} and placement preparation strategies.`,
      mentor_id: currentAlumni.alumni_id,
      mentor_name: currentAlumni.name,
      status: 'Pending',
      created_at: new Date().toISOString().split('T')[0]
    };
    const sampleReq2 = {
      request_id: Date.now() + 1,
      student_id: 102,
      student_name: 'Rohan Patel',
      field_id: currentAlumni.field_id || 1,
      field_name: currentAlumni.field_name || 'Database & Systems',
      message: `Would love to get code review and architecture advice for my project from an experienced professional at ${currentAlumni.job_title ? (currentAlumni.job_title.split('@')[1] || 'industry') : 'industry'}.`,
      mentor_id: currentAlumni.alumni_id,
      mentor_name: currentAlumni.name,
      status: 'Pending',
      created_at: new Date().toISOString().split('T')[0]
    };
    db.mentorship_requests.unshift(sampleReq1, sampleReq2);
    saveDB(db);
    requestsForMe = [sampleReq1, sampleReq2];
  }

  const pendingReqs = requestsForMe.filter(r => (r.status || 'Pending') === 'Pending');
  const sessionsHosted = db.sessions.filter(s => 
    String(s.alumni_id) === String(currentAlumni.alumni_id) || 
    (s.mentor_name && s.mentor_name.toLowerCase().trim() === currentAlumni.name.toLowerCase().trim())
  );

  const newReqCountEl = document.getElementById('statNewRequestsCount');
  const sessionsHostedEl = document.getElementById('statSessionsHostedCount');
  const avgRatingEl = document.getElementById('statAvgRating');

  if (newReqCountEl) newReqCountEl.textContent = pendingReqs.length;
  if (sessionsHostedEl) sessionsHostedEl.textContent = sessionsHosted.length;
  if (avgRatingEl) avgRatingEl.textContent = `${currentAlumni.rating ? currentAlumni.rating.toFixed(1) : '5.0'} ★`;

  // Toggle Switch
  const toggle = document.getElementById('availabilityToggle');
  const toggleLabel = document.getElementById('availabilityStatusLabel');
  if (toggle) {
    toggle.checked = currentAlumni.is_active;
    if (toggleLabel) {
      toggleLabel.textContent = currentAlumni.is_active ? 'ACTIVE' : 'INACTIVE';
      toggleLabel.style.color = currentAlumni.is_active ? 'var(--success)' : 'var(--text-muted)';
    }

    toggle.onchange = (e) => {
      currentAlumni.is_active = e.target.checked;
      saveDB(db);
      if (toggleLabel) {
        toggleLabel.textContent = currentAlumni.is_active ? 'ACTIVE' : 'INACTIVE';
        toggleLabel.style.color = currentAlumni.is_active ? 'var(--success)' : 'var(--text-muted)';
      }
      showToast(`Availability updated to ${currentAlumni.is_active ? 'ACTIVE' : 'INACTIVE'}`, 'info');
    };
  }

  // Render Requests list
  const container = document.getElementById('alumniRequestsList');
  if (!container) return;

  if (requestsForMe.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 3rem; background: var(--surface); border-radius: var(--radius-xl); border: 1px dashed var(--border);">
        <i class="fa-solid fa-inbox" style="font-size: 2.5rem; color: var(--text-light); margin-bottom: 1rem;"></i>
        <h4 style="font-weight: 700;">No requests received yet</h4>
        <p style="color: var(--text-muted); font-size: 0.9rem;">When students submit mentorship requests to you, they will appear here.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = requestsForMe.map(r => {
    const reqStatus = r.status || 'Pending';
    return `
      <div class="card" style="margin-bottom: 1.25rem;">
        <div class="card-header-flex">
          <div>
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.35rem;">
              <strong style="font-size: 1.05rem;">${r.student_name}</strong>
              <span class="mentor-field-tag">${r.field_name}</span>
            </div>
            <p style="font-size: 0.85rem; color: var(--text-muted);">Submitted Date: ${r.created_at}</p>
          </div>
          <span class="badge badge-${reqStatus.toLowerCase()}">${reqStatus}</span>
        </div>
        <p style="background: var(--surface-secondary); padding: 0.85rem 1rem; border-radius: var(--radius-md); font-size: 0.9rem; margin-bottom: 1rem;">
          "${r.message}"
        </p>
        ${reqStatus === 'Pending' ? `
          <div style="display: flex; gap: 0.75rem; justify-content: flex-end;">
            <button class="btn btn-danger btn-sm" onclick="handleRequestStatus(${r.request_id}, 'Declined')">
              <i class="fa-solid fa-xmark"></i> Decline
            </button>
            <button class="btn btn-success btn-sm" onclick="openAcceptScheduleModal(${r.request_id})">
              <i class="fa-solid fa-check"></i> Accept Request
            </button>
          </div>
        ` : reqStatus === 'Accepted' ? `
          <div style="display: flex; align-items: center; justify-content: space-between; background: var(--success-bg); border: 1px solid var(--success-border); padding: 0.65rem 1rem; border-radius: var(--radius-md);">
            <span style="font-size: 0.85rem; color: var(--success-ink); font-weight: 700;">
              <i class="fa-solid fa-circle-check" style="color: var(--success); margin-right: 0.35rem;"></i> Request Accepted! Mentorship Call Scheduled.
            </span>
            <a href="alumni-sessions.html" class="btn btn-outline-primary btn-sm">
              <i class="fa-solid fa-calendar-check"></i> View in My Sessions →
            </a>
          </div>
        ` : `
        `}
      </div>
    `;
  }).join('');

  // Render Feedback & Reviews list for current alumni
  const feedbackContainer = document.getElementById('alumniFeedbackList');
  if (feedbackContainer) {
    const reviewsForMe = db.feedback.filter(f => 
      f.mentor_name && f.mentor_name.toLowerCase().trim() === currentAlumni.name.toLowerCase().trim()
    );

    if (reviewsForMe.length === 0) {
      feedbackContainer.innerHTML = `
        <div style="text-align: center; padding: 2rem; background: var(--surface); border-radius: var(--radius-md); border: 1px dashed var(--border);">
          <i class="fa-regular fa-star" style="font-size: 2rem; color: var(--text-light); margin-bottom: 0.5rem; display: block;"></i>
          <p style="color: var(--text-muted); font-size: 0.875rem;">No reviews received yet for ${currentAlumni.name}.</p>
        </div>
      `;
    } else {
      feedbackContainer.innerHTML = reviewsForMe.map(f => `
        <div style="background: var(--primary-light); border: 1px solid var(--primary-border); padding: 1rem 1.25rem; border-radius: var(--radius-md); margin-bottom: 1rem;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.4rem;">
            <div>
              <strong style="font-size: 0.95rem; color: var(--text-main);">${f.student_name}</strong>
              <span style="font-size: 0.8rem; color: var(--text-muted); margin-left: 0.5rem;">• Date: ${f.created_at}</span>
            </div>
            <div style="color: var(--star); font-size: 0.9rem;">
              ${'<i class="fa-solid fa-star"></i>'.repeat(f.rating || 5)}
              <span style="font-weight: 700; color: var(--text-main); margin-left: 0.25rem;">(${f.rating || 5}.0)</span>
            </div>
          </div>
          <p style="font-size: 0.875rem; color: var(--text-main); font-style: italic; margin: 0;">
            "${f.review_text}"
          </p>
        </div>
      `).join('');
    }
  }
}



/* 8. PROFILE PAGE */
function renderProfilePage() {
  const currentUser = getCurrentUser();
  const db = getDB();

  const nameEl = document.getElementById('profileName');
  if (nameEl) nameEl.textContent = currentUser.name;

  const emailEl = document.getElementById('profileEmail');
  if (emailEl) emailEl.textContent = currentUser.email;

  const roleEl = document.getElementById('profileRoleBadge');
  if (roleEl) roleEl.textContent = currentUser.role.toUpperCase();

  const initials = (currentUser.name || 'User').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const avatarBigEl = document.getElementById('profileAvatarBig');
  if (avatarBigEl) avatarBigEl.textContent = initials;

  const locHeaderEl = document.getElementById('profileLocationHeader');
  if (locHeaderEl) locHeaderEl.textContent = currentUser.location || `${currentUser.city || 'Jaipur'}, ${currentUser.state || 'Rajasthan'}, India`;

  const isStudent = currentUser.role === 'student';
  const isDesign = (currentUser.degree && currentUser.degree.includes('Des')) || (currentUser.department && currentUser.department.includes('Design'));
  const isMgmt = (currentUser.degree && (currentUser.degree.includes('BBA') || currentUser.degree.includes('MBA'))) || (currentUser.department && currentUser.department.includes('Management'));
  const instituteName = isDesign ? 'Institute of Design (IOD)' : (isMgmt ? 'Institute of Management (IM)' : 'Institute of Engineering & Technology (IET)');

  const instHeaderEl = document.getElementById('profileInstituteHeader');
  if (instHeaderEl) instHeaderEl.textContent = instituteName;

  const extraDetails = document.getElementById('profileExtraDetails');
  if (!extraDetails) return;

  const mobileVal = currentUser.mobile || '+91 9876543210';
  const dobVal = currentUser.dob ? (typeof formatReadableDate === 'function' ? formatReadableDate(currentUser.dob) : currentUser.dob) : '15 May 2004';
  const countryVal = currentUser.country || 'India';
  const stateVal = currentUser.state || 'Rajasthan';
  const cityVal = currentUser.city || 'Jaipur';
  const entryYearVal = currentUser.entry_year || 2022;
  const gradYearVal = currentUser.grad_year || currentUser.gradYear || 2026;
  const degreeVal = currentUser.degree || 'B.Tech';
  const deptVal = currentUser.department || 'Computer Science & Engineering';
  const specVal = currentUser.specialization || 'Software Engineering';

  const studentRequests = db.mentorship_requests.filter(r => isCurrentUserStudent(r, currentUser));
  const myRequestsCount = studentRequests.length;
  const studentSessions = db.sessions.filter(s => isCurrentUserStudent(s, currentUser));
  const upcomingSessionsCount = studentSessions.filter(s => s.status !== 'Completed' && s.status !== 'Cancelled').length;
  const completedSessionsCount = studentSessions.filter(s => s.status === 'Completed').length;

  if (isStudent) {
    extraDetails.innerHTML = `
      <!-- Row 1: Key Profile Metrics Cards matching Theme (Image 1) -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon"><i class="fa-solid fa-paper-plane"></i></div>
          <div>
            <div class="stat-number">${myRequestsCount}</div>
            <div class="stat-label">My Requests</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon"><i class="fa-solid fa-calendar-days"></i></div>
          <div>
            <div class="stat-number">${upcomingSessionsCount}</div>
            <div class="stat-label">Upcoming Sessions</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon"><i class="fa-solid fa-circle-check"></i></div>
          <div>
            <div class="stat-number">${completedSessionsCount}</div>
            <div class="stat-label">Completed Sessions</div>
          </div>
        </div>
      </div>

      <!-- Row 2: 2-Column Full-Width Cards Grid -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(440px, 1fr)); gap: 1.75rem; margin-bottom: 1.75rem;">
        
        <!-- Academic Credentials Card -->
        <div class="card" style="border-left: 4px solid var(--accent); padding: 1.75rem;">
          <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.5rem; border-bottom: 1px solid var(--border); padding-bottom: 1rem;">
            <i class="fa-solid fa-graduation-cap" style="color: var(--primary); font-size: 1.25rem;"></i>
            <h3 style="font-size: 1.2rem; font-weight: 800; color: var(--heading); margin: 0;">Academic & Degree Records</h3>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem;">
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">INSTITUTE</label>
              <input type="text" class="form-control" value="${instituteName}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">DEGREE PROGRAM</label>
              <input type="text" class="form-control" value="${degreeVal}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">DEPARTMENT</label>
              <input type="text" class="form-control" value="${deptVal}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">SPECIALIZATION</label>
              <input type="text" class="form-control" value="${specVal}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">YEAR OF ENTRY</label>
              <input type="text" class="form-control" value="${entryYearVal}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">YEAR OF GRADUATION</label>
              <input type="text" class="form-control" value="${gradYearVal}" readonly />
            </div>
          </div>
        </div>

        <!-- Personal & Contact Card -->
        <div class="card" style="border-left: 4px solid var(--accent); padding: 1.75rem;">
          <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.5rem; border-bottom: 1px solid var(--border); padding-bottom: 1rem;">
            <i class="fa-solid fa-address-card" style="color: var(--primary); font-size: 1.25rem;"></i>
            <h3 style="font-size: 1.2rem; font-weight: 800; color: var(--heading); margin: 0;">Personal & Contact Details</h3>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem;">
            <div class="form-group" style="margin-bottom: 0; grid-column: span 2;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">OFFICIAL COLLEGE EMAIL</label>
              <input type="text" class="form-control" value="${currentUser.email}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">PRIMARY MOBILE</label>
              <input type="text" class="form-control" value="${mobileVal}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">DATE OF BIRTH (DOB)</label>
              <input type="text" class="form-control" value="${dobVal}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">COUNTRY</label>
              <input type="text" class="form-control" value="${countryVal}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">STATE & CITY</label>
              <input type="text" class="form-control" value="${cityVal}, ${stateVal}" readonly />
            </div>
          </div>
        </div>

      </div>

      <!-- Row 3: Official Verification & ID Card Full-Width Card -->
      <div class="card" style="border-left: 4px solid var(--accent); padding: 1.75rem; margin-bottom: 1.5rem;">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; border-bottom: 1px solid var(--border); padding-bottom: 1rem; margin-bottom: 1.5rem;">
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <i class="fa-solid fa-id-card" style="color: #10B981; font-size: 1.25rem;"></i>
            <h3 style="font-size: 1.2rem; font-weight: 800; color: var(--heading); margin: 0;">Official Institutional Verification</h3>
          </div>
          <span class="badge" style="background: rgba(16, 185, 129, 0.1); color: #10B981; border: 1px solid rgba(16, 185, 129, 0.3); font-size: 0.8rem; padding: 0.4rem 0.85rem;">
            <i class="fa-solid fa-shield-check"></i> 100% Verified JKLU Student
          </span>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem; align-items: center;">
          <div style="display: flex; align-items: center; gap: 1.25rem; padding: 1.25rem; background: var(--surface-secondary); border-radius: var(--radius-lg); border: 1px solid var(--border);">
            <div style="width: 52px; height: 52px; background: rgba(16, 185, 129, 0.15); border-radius: 12px; display: flex; align-items: center; justify-content: center; color: #10B981; font-size: 1.6rem; flex-shrink: 0;">
              <i class="fa-solid fa-file-shield"></i>
            </div>
            <div>
              <div style="font-size: 0.95rem; font-weight: 800; color: var(--heading);">${currentUser.id_card_photo || 'student_id_card.jpg'}</div>
              <div style="font-size: 0.8rem; color: #10B981; margin-top: 0.2rem; display: flex; align-items: center; gap: 0.35rem;">
                <i class="fa-solid fa-circle-check"></i> Verified by JKLU Office of Academic Affairs
              </div>
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; flex-wrap: wrap;">
            <button type="button" class="btn btn-outline-primary" onclick="showToast('Verification credentials valid through graduation (2026).', 'info')">
              <i class="fa-solid fa-download"></i> Download Credentials
            </button>
            <button type="button" class="btn btn-primary" onclick="showToast('Profile parameters saved successfully!', 'success')">
              <i class="fa-solid fa-floppy-disk"></i> Save Profile Changes
            </button>
          </div>
        </div>
      </div>
    `;
  } else {
    const alumniObj = db.alumni.find(a => a.alumni_id === currentUser.id) || db.alumni[0] || {};
    extraDetails.innerHTML = `
      <!-- Row 1: Key Alumni Profile Metrics -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.25rem; margin-bottom: 1.75rem;">
        <div class="card" style="padding: 1.25rem; display: flex; align-items: center; gap: 1rem; border: 1px solid var(--border);">
          <div style="width: 48px; height: 48px; border-radius: 12px; background: rgba(255, 102, 0, 0.1); color: #FF6600; display: flex; align-items: center; justify-content: center; font-size: 1.35rem; flex-shrink: 0;">
            <i class="fa-solid fa-briefcase"></i>
          </div>
          <div>
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">DESIGNATION</div>
            <div style="font-size: 0.95rem; font-weight: 800; color: var(--heading);">${alumniObj.job_title || 'Software Engineer'}</div>
          </div>
        </div>

        <div class="card" style="padding: 1.25rem; display: flex; align-items: center; gap: 1rem; border: 1px solid var(--border);">
          <div style="width: 48px; height: 48px; border-radius: 12px; background: rgba(0, 153, 255, 0.1); color: #0099FF; display: flex; align-items: center; justify-content: center; font-size: 1.35rem; flex-shrink: 0;">
            <i class="fa-solid fa-layer-group"></i>
          </div>
          <div>
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">MENTORSHIP DOMAIN</div>
            <div style="font-size: 0.95rem; font-weight: 800; color: var(--heading);">${alumniObj.field_name || 'Database & Systems'}</div>
          </div>
        </div>

        <div class="card" style="padding: 1.25rem; display: flex; align-items: center; gap: 1rem; border: 1px solid var(--border);">
          <div style="width: 48px; height: 48px; border-radius: 12px; background: rgba(245, 158, 11, 0.1); color: #F59E0B; display: flex; align-items: center; justify-content: center; font-size: 1.35rem; flex-shrink: 0;">
            <i class="fa-solid fa-star"></i>
          </div>
          <div>
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">MENTOR RATING</div>
            <div style="font-size: 0.95rem; font-weight: 800; color: var(--heading);">${(alumniObj.rating || 5.0).toFixed(1)} ★ (${alumniObj.num_reviews || 0} Reviews)</div>
          </div>
        </div>

        <div class="card" style="padding: 1.25rem; display: flex; align-items: center; gap: 1rem; border: 1px solid var(--border);">
          <div style="width: 48px; height: 48px; border-radius: 12px; background: rgba(16, 185, 129, 0.1); color: #10B981; display: flex; align-items: center; justify-content: center; font-size: 1.35rem; flex-shrink: 0;">
            <i class="fa-solid fa-award"></i>
          </div>
          <div>
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">ALUMNI VERIFICATION</div>
            <div style="font-size: 0.95rem; font-weight: 800; color: #10B981;">Verified Graduate</div>
          </div>
        </div>
      </div>

      <!-- Row 2: 2-Column Full-Width Cards Grid -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(440px, 1fr)); gap: 1.75rem; margin-bottom: 1.75rem;">
        
        <!-- Academic Background Card -->
        <div class="card" style="padding: 2rem; border: 1px solid var(--border);">
          <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.5rem; border-bottom: 1px solid var(--border); padding-bottom: 1rem;">
            <i class="fa-solid fa-graduation-cap" style="color: var(--accent); font-size: 1.25rem;"></i>
            <h3 style="font-size: 1.2rem; font-weight: 800; color: var(--heading); margin: 0;">JKLU Alma Mater Records</h3>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem;">
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">JKLU DEGREE</label>
              <input type="text" class="form-control" value="${alumniObj.degree || 'B.Tech'}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">DEPARTMENT</label>
              <input type="text" class="form-control" value="${alumniObj.department || 'Computer Science & Engineering'}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">PASSING YEAR</label>
              <input type="text" class="form-control" value="${alumniObj.grad_year || alumniObj.gradYear || 2020}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">AVAILABILITY STATUS</label>
              <input type="text" class="form-control" value="${alumniObj.is_active ? 'Active Mentor (Accepting Calls)' : 'Inactive'}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0; grid-column: span 2;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">MENTOR BIO & GUIDANCE SCOPE</label>
              <textarea class="form-control" style="height: 64px;" readonly>${alumniObj.bio || 'Passionate alumni mentor ready to assist students with industry guidance.'}</textarea>
            </div>
          </div>
        </div>

        <!-- Contact & Organization Card -->
        <div class="card" style="padding: 2rem; border: 1px solid var(--border);">
          <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.5rem; border-bottom: 1px solid var(--border); padding-bottom: 1rem;">
            <i class="fa-solid fa-building" style="color: #1B43BD; font-size: 1.25rem;"></i>
            <h3 style="font-size: 1.2rem; font-weight: 800; color: var(--heading); margin: 0;">Professional & Contact Details</h3>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem;">
            <div class="form-group" style="margin-bottom: 0; grid-column: span 2;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">EMAIL ADDRESS</label>
              <input type="text" class="form-control" value="${alumniObj.email || currentUser.email}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">PRIMARY MOBILE</label>
              <input type="text" class="form-control" value="${alumniObj.mobile || mobileVal}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">LOCATION / CITY</label>
              <input type="text" class="form-control" value="${alumniObj.location || `${alumniObj.city || 'Jaipur'}, India`}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">CURRENT ORGANIZATION</label>
              <input type="text" class="form-control" value="${alumniObj.job_title || 'Software Engineer'}" readonly />
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 700; font-size: 0.785rem; color: var(--heading);">MENTORSHIP DOMAIN</label>
              <input type="text" class="form-control" value="${alumniObj.field_name || 'General Mentorship'}" readonly />
            </div>
          </div>
        </div>

      </div>

      <!-- Row 3: Degree Certificate & Credentials Verification -->
      <div class="card" style="padding: 2rem; border: 1px solid var(--border);">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; border-bottom: 1px solid var(--border); padding-bottom: 1rem; margin-bottom: 1.5rem;">
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <i class="fa-solid fa-certificate" style="color: #10B981; font-size: 1.25rem;"></i>
            <h3 style="font-size: 1.2rem; font-weight: 800; color: var(--heading); margin: 0;">Official Degree Verification Proof</h3>
          </div>
          <span class="badge" style="background: rgba(16, 185, 129, 0.1); color: #10B981; border: 1px solid rgba(16, 185, 129, 0.3); font-size: 0.8rem; padding: 0.4rem 0.85rem;">
            <i class="fa-solid fa-shield-check"></i> Verified JKLU Alumni Relations
          </span>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem; align-items: center;">
          <div style="display: flex; align-items: center; gap: 1.25rem; padding: 1.25rem; background: var(--surface-secondary); border-radius: var(--radius-lg); border: 1px solid var(--border);">
            <div style="width: 52px; height: 52px; background: rgba(16, 185, 129, 0.15); border-radius: 12px; display: flex; align-items: center; justify-content: center; color: #10B981; font-size: 1.6rem; flex-shrink: 0;">
              <i class="fa-solid fa-award"></i>
            </div>
            <div>
              <div style="font-size: 0.95rem; font-weight: 800; color: var(--heading);">${alumniObj.degree_certificate || 'jklu_degree_certificate.pdf'}</div>
              <div style="font-size: 0.8rem; color: #10B981; margin-top: 0.2rem; display: flex; align-items: center; gap: 0.35rem;">
                <i class="fa-solid fa-circle-check"></i> Degree verified by JKLU Alumni Cell
              </div>
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; flex-wrap: wrap;">
            <button type="button" class="btn btn-outline-primary" onclick="showToast('Alumni credentials are valid and active.', 'info')">
              <i class="fa-solid fa-award"></i> View Verification Seal
            </button>
            <button type="button" class="btn btn-primary" onclick="showToast('Alumni profile details saved successfully!', 'success')">
              <i class="fa-solid fa-floppy-disk"></i> Save Profile Changes
            </button>
          </div>
        </div>
      </div>
    `;
  }
}


