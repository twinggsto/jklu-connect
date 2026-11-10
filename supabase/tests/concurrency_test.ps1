# ============================================================================
# JKLU CONNECT — Mentorship Booking Concurrency Verification Test
# File: supabase/tests/concurrency_test.ps1
# Exercises genuinely concurrent PostgreSQL sessions to verify:
#   1. GiST exclusion constraint under race conditions (at most 1 winner)
#   2. 15-minute mentor buffer cannot be bypassed under concurrent attempts
#   3. Exact 15-minute boundary acceptance
#   4. Student overlap across distinct mentors is independently prevented
# ============================================================================

$dockerBin = "C:\Users\techs\AppData\Local\Programs\DockerDesktop\resources\bin\docker.exe"

$failureCount = 0

function Assert-Condition($condition, $testDesc) {
    if ($condition) {
        Write-Host "[PASS] $testDesc" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] $testDesc" -ForegroundColor Red
        $script:failureCount++
    }
}

function Execute-Sql ($sql) {
    $sql | & $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres -v ON_ERROR_STOP=1
}

# Collision-safe dynamic fixtures
$runSuffix = [guid]::NewGuid().ToString().Substring(0, 8)
$m1Id = [guid]::NewGuid().ToString()
$m2Id = [guid]::NewGuid().ToString()
$s1Id = [guid]::NewGuid().ToString()
$s2Id = [guid]::NewGuid().ToString()
$mp1Id = [guid]::NewGuid().ToString()
$mp2Id = [guid]::NewGuid().ToString()

$m1Email = "conc_m1_${runSuffix}@jklu.edu.in"
$m2Email = "conc_m2_${runSuffix}@jklu.edu.in"
$s1Email = "conc_s1_${runSuffix}@jklu.edu.in"
$s2Email = "conc_s2_${runSuffix}@jklu.edu.in"

$sess1Id = [guid]::NewGuid().ToString()
$sess2Id = [guid]::NewGuid().ToString()
$sess3Id = [guid]::NewGuid().ToString()
$sess4Id = [guid]::NewGuid().ToString()
$sess5Id = [guid]::NewGuid().ToString()
$sess6Id = [guid]::NewGuid().ToString()

Write-Host "=== JKLU CONNECT MENTORSHIP CONCURRENCY TEST ===" -ForegroundColor Cyan
Write-Host "Run Suffix: $runSuffix"
Write-Host "Mentor 1: $m1Id ($m1Email), Profile: $mp1Id"
Write-Host "Mentor 2: $m2Id ($m2Email), Profile: $mp2Id"
Write-Host "Student 1: $s1Id ($s1Email)"
Write-Host "Student 2: $s2Id ($s2Email)"

try {
    Write-Host "`nSetting up collision-safe test fixtures..."
    $setupSql = @"
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
VALUES 
  ('$m1Id', '$m1Email', 'pwd', NOW(), '{"app_role":"ALUMNI"}', '{"full_name":"Conc Mentor 1"}'),
  ('$m2Id', '$m2Email', 'pwd', NOW(), '{"app_role":"ALUMNI"}', '{"full_name":"Conc Mentor 2"}'),
  ('$s1Id', '$s1Email', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"Conc Student 1"}'),
  ('$s2Id', '$s2Email', 'pwd', NOW(), '{"app_role":"STUDENT"}', '{"full_name":"Conc Student 2"}');

UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'ALUMNI'
WHERE id IN ('$m1Id', '$m2Id');

UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'STUDENT'
WHERE id IN ('$s1Id', '$s2Id');

INSERT INTO public.mentor_profiles (id, user_id, mentorship_topics, custom_intro)
VALUES 
  ('$mp1Id', '$m1Id', ARRAY['Concurrency'], 'Intro 1'),
  ('$mp2Id', '$m2Id', ARRAY['Concurrency'], 'Intro 2');
"@

    $setupOutput = Execute-Sql $setupSql 2>&1 | Out-String
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] Fixture setup failed:`n$setupOutput" -ForegroundColor Red
        $failureCount++
        throw "Setup failure: unable to initialize concurrency test fixtures."
    }
    Write-Host "Fixtures provisioned successfully."

    # --- TEST 1: Two Genuinely Concurrent Sessions for Same Mentor ---
    Write-Host "`n--- TEST 1: Two Genuinely Concurrent Sessions for Same Mentor ---"

    $sqlSession1 = @"
INSERT INTO public.mentorship_sessions (id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, status)
VALUES ('$sess1Id', '$mp1Id', '$s1Id', '2026-12-01 10:00:00+00', '2026-12-01 10:45:00+00', 'SCHEDULED');
"@

    $sqlSession2 = @"
INSERT INTO public.mentorship_sessions (id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, status)
VALUES ('$sess2Id', '$mp1Id', '$s2Id', '2026-12-01 10:20:00+00', '2026-12-01 11:05:00+00', 'SCHEDULED');
"@

    # Launch concurrent background PowerShell jobs
    $job1 = Start-Job -ScriptBlock {
        param($docker, $sql)
        $sql | & $docker exec -i supabase_db_Alumini psql -U postgres -d postgres -v ON_ERROR_STOP=0 2>&1
    } -ArgumentList $dockerBin, $sqlSession1

    $job2 = Start-Job -ScriptBlock {
        param($docker, $sql)
        $sql | & $docker exec -i supabase_db_Alumini psql -U postgres -d postgres -v ON_ERROR_STOP=0 2>&1
    } -ArgumentList $dockerBin, $sqlSession2

    $res1 = Receive-Job -Job $job1 -Wait
    $res2 = Receive-Job -Job $job2 -Wait
    Remove-Job -Job $job1, $job2

    $out1 = ($res1 | Out-String)
    $out2 = ($res2 | Out-String)

    Write-Host "Concurrent Attempt 1 Output: $out1"
    Write-Host "Concurrent Attempt 2 Output: $out2"

    $successCount = 0
    $conflictCount = 0

    if ($out1 -match "INSERT 0 1") { $successCount++ }
    if ($out2 -match "INSERT 0 1") { $successCount++ }
    if ($out1 -match "ex_no_overlapping_mentor_sessions") { $conflictCount++ }
    if ($out2 -match "ex_no_overlapping_mentor_sessions") { $conflictCount++ }

    Write-Host "Concurrent Mentor Booking Results: Successes=$successCount, ConflictsRejected=$conflictCount"
    Assert-Condition ($successCount -eq 1) "Mentor race condition: exactly one concurrent booking succeeded"
    Assert-Condition ($conflictCount -eq 1) "Mentor race condition: exactly one conflicting booking rejected by ex_no_overlapping_mentor_sessions"

    # --- TEST 2: Buffer Bypass Attempt Inside 15-Minute Buffer ---
    Write-Host "`n--- TEST 2: Buffer Bypass Attempt Inside 15-Minute Buffer ---"
    # Session 1 is 10:00-10:45. Buffer extends to 11:00:00. Attempt 10:50-11:35 (inside buffer).
    $sqlBufferBypass = @"
INSERT INTO public.mentorship_sessions (id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, status)
VALUES ('$sess3Id', '$mp1Id', '$s2Id', '2026-12-01 10:50:00+00', '2026-12-01 11:35:00+00', 'SCHEDULED');
"@
    $outBypass = ($sqlBufferBypass | & $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres -v ON_ERROR_STOP=0 2>&1 | Out-String)
    Write-Host "Buffer Bypass Output: $outBypass"
    Assert-Condition ($outBypass -match "ex_no_overlapping_mentor_sessions") "15-minute buffer bypass attempt rejected by ex_no_overlapping_mentor_sessions"

    # --- TEST 3: Exact 15-Minute Boundary Acceptance ---
    Write-Host "`n--- TEST 3: Exact 15-Minute Boundary Acceptance ---"
    # Attempt 11:00-11:45 (starts exactly 15 minutes after 10:45 end)
    $sqlExactBoundary = @"
INSERT INTO public.mentorship_sessions (id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, status)
VALUES ('$sess4Id', '$mp1Id', '$s2Id', '2026-12-01 11:00:00+00', '2026-12-01 11:45:00+00', 'SCHEDULED');
"@
    $outBoundary = ($sqlExactBoundary | & $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres -v ON_ERROR_STOP=0 2>&1 | Out-String)
    Write-Host "Exact Boundary Output: $outBoundary"
    Assert-Condition ($outBoundary -match "INSERT 0 1") "Exact 15-minute boundary booking accepted (starts exactly 15 minutes after prior session end)"

    # --- TEST 4: Concurrent Overlapping Bookings for Same Student Across Different Mentors ---
    Write-Host "`n--- TEST 4: Concurrent Overlapping Bookings for Same Student Across Different Mentors ---"
    $sqlStudent1 = @"
INSERT INTO public.mentorship_sessions (id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, status)
VALUES ('$sess5Id', '$mp1Id', '$s1Id', '2026-12-02 14:00:00+00', '2026-12-02 14:45:00+00', 'SCHEDULED');
"@

    $sqlStudent2 = @"
INSERT INTO public.mentorship_sessions (id, mentor_id, student_id, scheduled_start_at, scheduled_end_at, status)
VALUES ('$sess6Id', '$mp2Id', '$s1Id', '2026-12-02 14:20:00+00', '2026-12-02 15:05:00+00', 'SCHEDULED');
"@

    $jobS1 = Start-Job -ScriptBlock {
        param($docker, $sql)
        $sql | & $docker exec -i supabase_db_Alumini psql -U postgres -d postgres -v ON_ERROR_STOP=0 2>&1
    } -ArgumentList $dockerBin, $sqlStudent1

    $jobS2 = Start-Job -ScriptBlock {
        param($docker, $sql)
        $sql | & $docker exec -i supabase_db_Alumini psql -U postgres -d postgres -v ON_ERROR_STOP=0 2>&1
    } -ArgumentList $dockerBin, $sqlStudent2

    $resS1 = Receive-Job -Job $jobS1 -Wait
    $resS2 = Receive-Job -Job $jobS2 -Wait
    Remove-Job -Job $jobS1, $jobS2

    $outS1 = ($resS1 | Out-String)
    $outS2 = ($resS2 | Out-String)

    Write-Host "Concurrent Student Attempt 1 Output: $outS1"
    Write-Host "Concurrent Student Attempt 2 Output: $outS2"

    $studentSuccess = 0
    $studentConflict = 0

    if ($outS1 -match "INSERT 0 1") { $studentSuccess++ }
    if ($outS2 -match "INSERT 0 1") { $studentSuccess++ }
    if ($outS1 -match "ex_no_overlapping_student_sessions") { $studentConflict++ }
    if ($outS2 -match "ex_no_overlapping_student_sessions") { $studentConflict++ }

    Write-Host "Concurrent Student Booking Results: Successes=$studentSuccess, ConflictsRejected=$studentConflict"
    Assert-Condition ($studentSuccess -eq 1) "Student cross-mentor race: exactly one booking succeeded"
    Assert-Condition ($studentConflict -eq 1) "Student cross-mentor race: exactly one conflicting booking rejected by ex_no_overlapping_student_sessions"

} catch {
    Write-Host "[EXCEPTION] An unexpected error occurred: $_" -ForegroundColor Red
    $failureCount++
} finally {
    Write-Host "`nCleaning up exact concurrency test fixtures (non-destructive)..."
    $cleanupSql = @"
SET session_replication_role = 'replica';
DELETE FROM public.mentorship_sessions WHERE id IN ('$sess1Id', '$sess2Id', '$sess3Id', '$sess4Id', '$sess5Id', '$sess6Id') OR mentor_id IN ('$mp1Id', '$mp2Id');
DELETE FROM public.mentor_profiles WHERE id IN ('$mp1Id', '$mp2Id');
DELETE FROM public.lifecycle_transition_events WHERE user_id IN ('$m1Id', '$m2Id', '$s1Id', '$s2Id');
DELETE FROM public.user_emails WHERE user_id IN ('$m1Id', '$m2Id', '$s1Id', '$s2Id');
DELETE FROM public.users WHERE id IN ('$m1Id', '$m2Id', '$s1Id', '$s2Id');
DELETE FROM auth.users WHERE id IN ('$m1Id', '$m2Id', '$s1Id', '$s2Id');
SET session_replication_role = 'origin';
"@
    $cleanupSql | & $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres | Out-Null

    # Verify cleanup of exact IDs
    $verifySql = @"
SELECT 
  (SELECT count(*) FROM public.mentorship_sessions WHERE id IN ('$sess1Id', '$sess2Id', '$sess3Id', '$sess4Id', '$sess5Id', '$sess6Id')) +
  (SELECT count(*) FROM public.mentor_profiles WHERE id IN ('$mp1Id', '$mp2Id')) +
  (SELECT count(*) FROM auth.users WHERE id IN ('$m1Id', '$m2Id', '$s1Id', '$s2Id')) AS remaining_count;
"@
    $remaining = (& $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres -t -A -c $verifySql).Trim()
    if ($remaining -eq "0") {
        Write-Host "[PASS] Targeted cleanup verified: 0 residual records for concurrency test fixtures." -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Cleanup failed: $remaining residual records remain in database." -ForegroundColor Red
        $failureCount++
    }
}

Write-Host "`nMentorship concurrency test completed. Total Failures: $failureCount"
if ($failureCount -gt 0) {
    exit 1
} else {
    exit 0
}
