# ============================================================================
# JKLU CONNECT — Section D: Authentication Lifecycle & Escalation Guard Tests
# File: supabase/tests/auth_lifecycle_suite.ps1
# Exercises local GoTrue Auth API (http://127.0.0.1:54321/auth/v1) to verify:
#   1. Invalid signups are rejected with expected 4xx HTTP status (422, 400)
#   2. Valid signup auto-provisions public.users and public.user_emails
#   3. Client attempt to inject admin role in signup payload is defeated
#   4. Student with matching institutional roster auto-activates on email confirmation:
#      In local development, GoTrue is configured with enable_confirmations = false.
#      Therefore, GoTrue sets email_confirmed_at = NOW() synchronously upon signup.
#      The auth hook handle_new_user() executes process_user_email_confirmation(NEW.id)
#      immediately, matching official_email and activating the student.
# ============================================================================

$dockerBin = "C:\Users\techs\AppData\Local\Programs\DockerDesktop\resources\bin\docker.exe"
$anonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0"

$failureCount = 0

function Assert-HttpStatus($actualCode, $expectedCode, $testDesc) {
    if ($actualCode -eq $expectedCode) {
        Write-Host "[PASS] $testDesc (HTTP $actualCode)" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] $testDesc - Expected HTTP $expectedCode, got HTTP $actualCode" -ForegroundColor Red
        $script:failureCount++
    }
}

$headers = @{
    "apikey" = $anonKey
    "Content-Type" = "application/json"
}

$runSuffix = [guid]::NewGuid().ToString().Substring(0, 8)
$weakEmail = "d_weak_${runSuffix}@jklu.edu.in"
$malformedEmail = "invalid-email-${runSuffix}"
$forgeEmail = "d_forge_${runSuffix}@jklu.edu.in"
$studentEmail = "d_student_${runSuffix}@jklu.edu.in"

$instId = [guid]::NewGuid().ToString()
$progId = [guid]::NewGuid().ToString()
$verId = [guid]::NewGuid().ToString()
$cohortId = [guid]::NewGuid().ToString()
$enrolId = [guid]::NewGuid().ToString()

$instCode = "I_" + $runSuffix.Substring(0, 6)
$progCode = "BTECH_" + $runSuffix.Substring(0, 6)
$cohortLabel = "COH_" + $runSuffix.Substring(0, 6)
$rollNumber = "ROLL_" + $runSuffix.Substring(0, 6)

$forgeUserId = $null
$studentUserId = $null

Write-Host "=== JKLU CONNECT AUTH LIFECYCLE TESTS ===" -ForegroundColor Cyan
Write-Host "Run Suffix: $runSuffix"

try {
    # --- TEST 1: Reject Weak Password (< 6 chars) ---
    Write-Host "`n[TEST 1] Sign up with weak password (< 6 chars)..."
    $weakBody = @{
        email = $weakEmail
        password = "123"
    } | ConvertTo-Json

    try {
        $resWeak = Invoke-WebRequest -Uri "http://127.0.0.1:54321/auth/v1/signup" -Method POST -Headers $headers -Body $weakBody -UseBasicParsing
        Assert-HttpStatus $resWeak.StatusCode 422 "Weak password signup rejection"
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        Assert-HttpStatus $statusCode 422 "Weak password signup rejected with HTTP 422 Unprocessable Entity"
    }

    # --- TEST 2: Reject Malformed Email ---
    Write-Host "`n[TEST 2] Sign up with malformed email..."
    $malformedBody = @{
        email = $malformedEmail
        password = "SuperPassword123!"
    } | ConvertTo-Json

    try {
        $resMalformed = Invoke-WebRequest -Uri "http://127.0.0.1:54321/auth/v1/signup" -Method POST -Headers $headers -Body $malformedBody -UseBasicParsing
        Assert-HttpStatus $resMalformed.StatusCode 400 "Malformed email signup rejection"
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        Assert-HttpStatus $statusCode 400 "Malformed email signup rejected with HTTP 400 Bad Request"
    }

    # --- TEST 3: Privilege Escalation Guard (Client role injection is ignored) ---
    Write-Host "`n[TEST 3] Client attempting to inject ADMIN role in signup payload..."
    $forgeBody = @{
        email = $forgeEmail
        password = "SuperPassword123!"
        data = @{
            app_role = "ADMIN"
            role = "ADMIN"
        }
    } | ConvertTo-Json

    try {
        $resForge = Invoke-RestMethod -Uri "http://127.0.0.1:54321/auth/v1/signup" -Method POST -Headers $headers -Body $forgeBody
        $forgeUserId = $resForge.user.id
        Assert-HttpStatus 200 200 "Client signup request accepted"
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        Assert-HttpStatus $statusCode 200 "Client signup request accepted (unexpected exception: $($_.Exception.Message))"
    }

    $checkRoleSql = "SELECT role, account_status, is_active FROM public.users WHERE id = '$forgeUserId';"
    $roleResult = (& $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres -t -A -c $checkRoleSql).Trim()
    Write-Host "Database public.users record: $roleResult"
    if ($roleResult -eq "STUDENT|PENDING_ENROLMENT_VERIFICATION|f") {
        Write-Host "[PASS] Escalation prevented: client-supplied ADMIN role ignored; assigned STUDENT and PENDING_ENROLMENT_VERIFICATION by database trigger." -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Role forgery vulnerability: Expected 'STUDENT|PENDING_ENROLMENT_VERIFICATION|f', got '$roleResult'" -ForegroundColor Red
        $failureCount++
    }

    # --- TEST 4: Student with Institutional Roster Auto-Activates on Email Confirmation ---
    Write-Host "`n[TEST 4] Student with institutional roster auto-activates on email confirmation..."
    Write-Host "(Local GoTrue auto-confirms signup immediately; handle_new_user executes process_user_email_confirmation)"

    # Set up dynamic collision-safe academic hierarchy and active enrolment row for student
    $setupRosterSql = @"
INSERT INTO public.academic_institutes (id, code, name) 
VALUES ('$instId', '$instCode', 'Institute of Engineering $runSuffix');

INSERT INTO public.academic_programmes (id, institute_id, code, name, degree_level, duration_semesters)
VALUES ('$progId', '$instId', '$progCode', 'B.Tech $runSuffix', 'UNDERGRADUATE', 8);

INSERT INTO public.programme_versions (id, programme_id, version_label, effective_start_year, total_credits_required)
VALUES ('$verId', '$progId', 'V2024', 2024, 160);

INSERT INTO public.academic_cohorts (id, programme_version_id, programme_id, admission_year, expected_graduation_year, cohort_label)
VALUES ('$cohortId', '$verId', '$progId', 2024, 2028, '$cohortLabel');

INSERT INTO public.student_enrolments (id, cohort_id, programme_id, roll_number, official_email, current_semester, enrolment_status)
VALUES ('$enrolId', '$cohortId', '$progId', '$rollNumber', '$studentEmail', 1, 'ENROLLED');
"@
    $setupRosterSql | & $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres | Out-Null

    $studentBody = @{
        email = $studentEmail
        password = "SuperPassword123!"
    } | ConvertTo-Json

    try {
        $resStudent = Invoke-RestMethod -Uri "http://127.0.0.1:54321/auth/v1/signup" -Method POST -Headers $headers -Body $studentBody
        $studentUserId = $resStudent.user.id
        Assert-HttpStatus 200 200 "Student institutional signup accepted"
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        Assert-HttpStatus $statusCode 200 "Student signup accepted (unexpected exception: $($_.Exception.Message))"
    }

    $checkStudentSql = "SELECT role, account_status, is_active FROM public.users WHERE id = '$studentUserId';"
    $studentResult = (& $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres -t -A -c $checkStudentSql).Trim()
    Write-Host "Database student record after confirmation: $studentResult"
    if ($studentResult -eq "STUDENT|ACTIVE|t") {
        Write-Host "[PASS] Student matched institutional enrolment and successfully transitioned to ACTIVE with is_active=true." -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Student transition unexpected: Expected 'STUDENT|ACTIVE|t', got '$studentResult'" -ForegroundColor Red
        $failureCount++
    }

} catch {
    Write-Host "[EXCEPTION] An unexpected error occurred: $_" -ForegroundColor Red
    $failureCount++
} finally {
    # --- Cleanup Exact Test Fixtures ---
    Write-Host "`nCleaning up exact test fixtures (non-destructive)..."
    $cleanupSql = @"
ALTER TABLE public.lifecycle_transition_events DISABLE TRIGGER trg_lifecycle_immutable;
DELETE FROM public.lifecycle_transition_events WHERE user_id IN ('$forgeUserId', '$studentUserId');
ALTER TABLE public.lifecycle_transition_events ENABLE TRIGGER trg_lifecycle_immutable;
DELETE FROM public.student_enrolments WHERE id = '$enrolId';
DELETE FROM public.academic_cohorts WHERE id = '$cohortId';
DELETE FROM public.programme_versions WHERE id = '$verId';
DELETE FROM public.academic_programmes WHERE id = '$progId';
DELETE FROM public.academic_institutes WHERE id = '$instId';
DELETE FROM public.user_emails WHERE user_id IN ('$forgeUserId', '$studentUserId');
DELETE FROM public.users WHERE id IN ('$forgeUserId', '$studentUserId');
DELETE FROM auth.users WHERE id IN ('$forgeUserId', '$studentUserId');
"@
    $cleanupSql | & $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres | Out-Null

    $verifySql = @"
SELECT 
  (SELECT count(*) FROM auth.users WHERE id IN ('$forgeUserId', '$studentUserId')) +
  (SELECT count(*) FROM public.academic_institutes WHERE id = '$instId') AS remaining_count;
"@
    $remaining = (& $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres -t -A -c $verifySql).Trim()
    if ($remaining -eq "0") {
        Write-Host "[PASS] Targeted cleanup verified: 0 residual test users and records." -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Cleanup failed: Remaining count=$remaining" -ForegroundColor Red
        $failureCount++
    }
}

Write-Host "`nAuthentication lifecycle suite completed. Total Failures: $failureCount"
if ($failureCount -gt 0) {
    exit 1
} else {
    exit 0
}
