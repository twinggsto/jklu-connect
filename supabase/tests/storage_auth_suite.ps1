# ============================================================================
# JKLU CONNECT — Section C: Storage Authorization & Policy Enforcement Suite
# File: supabase/tests/storage_auth_suite.ps1
# Exercises HTTP Storage API (http://127.0.0.1:54321/storage/v1) with real JWTs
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

function Register-User($email, $password) {
    $headers = @{
        "apikey" = $anonKey
        "Content-Type" = "application/json"
    }
    $body = @{
        email = $email
        password = $password
    } | ConvertTo-Json
    $res = Invoke-RestMethod -Uri "http://127.0.0.1:54321/auth/v1/signup" -Method POST -Headers $headers -Body $body
    return @{
        Id = $res.user.id
        Token = $res.access_token
    }
}

$runSuffix = [guid]::NewGuid().ToString().Substring(0, 8)
$emailA = "st_user_a_${runSuffix}@jklu.edu.in"
$emailB = "st_user_b_${runSuffix}@jklu.edu.in"
$emailC = "st_user_c_${runSuffix}@jklu.edu.in"
$oppId = [guid]::NewGuid().ToString()
$appId = [guid]::NewGuid().ToString()

$uAId = $null
$uBId = $null
$uCId = $null

Write-Host "=== JKLU CONNECT STORAGE AUTHORIZATION TESTS ===" -ForegroundColor Cyan
Write-Host "Run Suffix: $runSuffix"

try {
    # 1. Provision Test Identities via GoTrue
    Write-Host "`nProvisioning test users via Auth API..."
    $userA = Register-User $emailA "Password123!"
    $userB = Register-User $emailB "Password123!"
    $userC = Register-User $emailC "Password123!"

    $uAId = $userA.Id
    $uBId = $userB.Id
    $uCId = $userC.Id
    $tokenA = $userA.Token
    $tokenB = $userB.Token
    $tokenC = $userC.Token

    Write-Host "User A: $uAId ($emailA)"
    Write-Host "User B: $uBId ($emailB)"
    Write-Host "User C (Reviewer): $uCId ($emailC)"

    # Activate Users in DB
    $setupSql = @"
UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'STUDENT', directory_visibility_consent = false WHERE id = '$uAId';
UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'STUDENT', directory_visibility_consent = true WHERE id = '$uBId';
UPDATE public.users SET is_active = true, account_status = 'ACTIVE', role = 'ALUMNI', directory_visibility_consent = true WHERE id = '$uCId';
"@
    $setupSql | & $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres | Out-Null

    $dummyPng = [System.Text.Encoding]::UTF8.GetBytes("avatar-image-binary-data")
    $dummyPdf = [System.Text.Encoding]::UTF8.GetBytes("%PDF-1.4 dummy resume content")

    $headersA = @{
        "apikey" = $anonKey
        "Authorization" = "Bearer $tokenA"
        "Content-Type" = "image/png"
    }
    $headersB = @{
        "apikey" = $anonKey
        "Authorization" = "Bearer $tokenB"
        "Content-Type" = "image/png"
    }

    # --- TEST 1: User A uploads own permitted avatar ---
    Write-Host "`n[TEST 1] User A uploads own avatar to profile-avatars/$uAId/avatar.png..."
    try {
        $res1 = Invoke-WebRequest -Uri "http://127.0.0.1:54321/storage/v1/object/profile-avatars/$uAId/avatar.png" -Method POST -Headers $headersA -Body $dummyPng -UseBasicParsing
        Assert-HttpStatus $res1.StatusCode 200 "User A uploads own avatar"
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        Assert-HttpStatus $statusCode 200 "User A uploads own avatar (unexpected exception: $($_.Exception.Message))"
    }

    # --- TEST 2: User B uploads own avatar while active ---
    Write-Host "`n[TEST 2] Active User B uploads own avatar to profile-avatars/$uBId/avatar.png..."
    try {
        $res2 = Invoke-WebRequest -Uri "http://127.0.0.1:54321/storage/v1/object/profile-avatars/$uBId/avatar.png" -Method POST -Headers $headersB -Body $dummyPng -UseBasicParsing
        Assert-HttpStatus $res2.StatusCode 200 "Active User B uploads own avatar"
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        Assert-HttpStatus $statusCode 200 "Active User B uploads own avatar (unexpected exception: $($_.Exception.Message))"
    }

    # --- TEST 3: Cross-user folder upload denial ---
    Write-Host "`n[TEST 3] User A attempts to upload into User B folder (profile-avatars/$uBId/avatar_hack.png)..."
    try {
        $res3 = Invoke-WebRequest -Uri "http://127.0.0.1:54321/storage/v1/object/profile-avatars/$uBId/avatar_hack.png" -Method POST -Headers $headersA -Body $dummyPng -UseBasicParsing
        Assert-HttpStatus $res3.StatusCode 400 "Cross-user folder upload denial"
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        Assert-HttpStatus $statusCode 400 "Cross-user folder upload rejected by Storage RLS"
    }

    # --- TEST 4: Cross-user private avatar download denial ---
    Write-Host "`n[TEST 4] Unauthorized User B attempts to download User A private avatar..."
    $headersB_Get = @{
        "apikey" = $anonKey
        "Authorization" = "Bearer $tokenB"
    }
    try {
        $res4 = Invoke-WebRequest -Uri "http://127.0.0.1:54321/storage/v1/object/authenticated/profile-avatars/$uAId/avatar.png" -Method GET -Headers $headersB_Get -UseBasicParsing
        Assert-HttpStatus $res4.StatusCode 400 "Unauthorized User B reading User A avatar denial"
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        Assert-HttpStatus $statusCode 400 "Unauthorized User B download of User A avatar rejected"
    }

    # --- TEST 5: Suspended User B cannot access User B's OWN avatar ---
    Write-Host "`n[TEST 5] Suspended User B attempts to download User B's OWN avatar..."
    & $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres -c "UPDATE public.users SET is_active = false, account_status = 'SUSPENDED' WHERE id = '$uBId';" | Out-Null
    try {
        $res5 = Invoke-WebRequest -Uri "http://127.0.0.1:54321/storage/v1/object/authenticated/profile-avatars/$uBId/avatar.png" -Method GET -Headers $headersB_Get -UseBasicParsing
        Assert-HttpStatus $res5.StatusCode 400 "Suspended user accessing own avatar denial"
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        Assert-HttpStatus $statusCode 400 "Suspended user B denied access to own avatar (is_caller_active = FALSE)"
    }
    # Restore User B status
    & $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres -c "UPDATE public.users SET is_active = true, account_status = 'ACTIVE' WHERE id = '$uBId';" | Out-Null

    # --- TEST 6: Alumni verification onboarding exception ---
    Write-Host "`n[TEST 6] Alumni verification onboarding exception (PENDING_ALUMNI_VERIFICATION)..."
    & $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres -c "UPDATE public.users SET is_active = false, account_status = 'PENDING_ALUMNI_VERIFICATION' WHERE id = '$uAId';" | Out-Null
    $headersA_Doc = @{
        "apikey" = $anonKey
        "Authorization" = "Bearer $tokenA"
        "Content-Type" = "application/pdf"
    }
    try {
        $resDoc = Invoke-WebRequest -Uri "http://127.0.0.1:54321/storage/v1/object/verification-documents/$uAId/degree_cert.pdf" -Method POST -Headers $headersA_Doc -Body $dummyPdf -UseBasicParsing
        Assert-HttpStatus $resDoc.StatusCode 200 "Onboarding exception upload by PENDING_ALUMNI_VERIFICATION applicant"
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        Assert-HttpStatus $statusCode 200 "Onboarding exception upload (unexpected exception: $($_.Exception.Message))"
    }
    & $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres -c "UPDATE public.users SET is_active = true, account_status = 'ACTIVE' WHERE id = '$uAId';" | Out-Null

    # --- TEST 7: Resume upload, Unauthorized download denial, and Reviewer download ---
    Write-Host "`n[TEST 7] Application resume upload and access control..."
    $headersA_Resume = @{
        "apikey" = $anonKey
        "Authorization" = "Bearer $tokenA"
        "Content-Type" = "application/pdf"
    }
    try {
        $resResume = Invoke-WebRequest -Uri "http://127.0.0.1:54321/storage/v1/object/application-resumes/$uAId/resume.pdf" -Method POST -Headers $headersA_Resume -Body $dummyPdf -UseBasicParsing
        Assert-HttpStatus $resResume.StatusCode 200 "User A uploads own application resume"
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        Assert-HttpStatus $statusCode 200 "User A resume upload (unexpected exception: $($_.Exception.Message))"
    }

    # User B attempts unauthorized download of User A's resume
    try {
        $resB_Resume = Invoke-WebRequest -Uri "http://127.0.0.1:54321/storage/v1/object/authenticated/application-resumes/$uAId/resume.pdf" -Method GET -Headers $headersB_Get -UseBasicParsing
        Assert-HttpStatus $resB_Resume.StatusCode 400 "Unauthorized User B downloading User A resume denial"
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        Assert-HttpStatus $statusCode 400 "Unauthorized User B resume download rejected by RLS"
    }

    # Set up published opportunity and application with reviewer_id = User C
    $oppSql = @"
SET session_replication_role = 'replica';
INSERT INTO public.opportunities (
    id, creator_id, title, organization, location, opportunity_type, 
    description, requirements, application_deadline, status, approved_by_admin_id, approved_at
) VALUES (
    '$oppId',
    '$uCId',
    'Senior Analyst $runSuffix',
    'Review Corp',
    'Jaipur',
    'FULL_TIME',
    'Description',
    'Requirements',
    CURRENT_DATE + 30,
    'APPROVED_PUBLISHED',
    '$uCId',
    NOW()
);

INSERT INTO public.job_applications (
    id, opportunity_id, applicant_id, resume_storage_path, status, reviewer_id
) VALUES (
    '$appId',
    '$oppId',
    '$uAId',
    '$uAId/resume.pdf',
    'SUBMITTED',
    '$uCId'
);
SET session_replication_role = 'origin';
"@
    $oppSql | & $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres | Out-Null

    $headersC = @{
        "apikey" = $anonKey
        "Authorization" = "Bearer $tokenC"
    }
    try {
        $resC_Resume = Invoke-WebRequest -Uri "http://127.0.0.1:54321/storage/v1/object/authenticated/application-resumes/$uAId/resume.pdf" -Method GET -Headers $headersC -UseBasicParsing
        Assert-HttpStatus $resC_Resume.StatusCode 200 "Assigned eligible reviewer User C downloads applicant resume"
    } catch {
        $statusCode = if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 }
        Assert-HttpStatus $statusCode 200 "Assigned reviewer download (unexpected exception: $($_.Exception.Message))"
    }

} catch {
    Write-Host "[EXCEPTION] An unexpected error occurred: $_" -ForegroundColor Red
    $failureCount++
} finally {
    # --- Non-Destructive Cleanup of Test Fixtures ---
    Write-Host "`nCleaning up exact test fixtures (non-destructive)..."
    $cleanupSql = @"
SET session_replication_role = 'replica';
DELETE FROM storage.objects 
WHERE (bucket_id = 'profile-avatars' AND name IN ('$uAId/avatar.png', '$uBId/avatar.png'))
   OR (bucket_id = 'verification-documents' AND name = '$uAId/degree_cert.pdf')
   OR (bucket_id = 'application-resumes' AND name = '$uAId/resume.pdf');
DELETE FROM public.job_applications WHERE id = '$appId';
DELETE FROM public.opportunities WHERE id = '$oppId';
DELETE FROM public.lifecycle_transition_events WHERE user_id IN ('$uAId', '$uBId', '$uCId');
DELETE FROM public.user_emails WHERE user_id IN ('$uAId', '$uBId', '$uCId');
DELETE FROM public.users WHERE id IN ('$uAId', '$uBId', '$uCId');
DELETE FROM auth.users WHERE id IN ('$uAId', '$uBId', '$uCId');
SET session_replication_role = 'origin';
"@
    $cleanupSql | & $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres | Out-Null

    # Verify cleanup
    $verifyObjectsSql = "SELECT count(*) FROM storage.objects WHERE (bucket_id = 'profile-avatars' AND name IN ('$uAId/avatar.png', '$uBId/avatar.png')) OR (bucket_id = 'verification-documents' AND name = '$uAId/degree_cert.pdf') OR (bucket_id = 'application-resumes' AND name = '$uAId/resume.pdf');"
    $remainingObjects = (& $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres -t -A -c $verifyObjectsSql).Trim()

    $verifyUsersSql = "SELECT count(*) FROM auth.users WHERE id IN ('$uAId', '$uBId', '$uCId');"
    $remainingUsers = (& $dockerBin exec -i supabase_db_Alumini psql -U postgres -d postgres -t -A -c $verifyUsersSql).Trim()

    if ($remainingObjects -eq "0" -and $remainingUsers -eq "0") {
        Write-Host "[PASS] Targeted cleanup verified: 0 residual test objects and 0 residual test users." -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Cleanup failed: RemainingObjects=$remainingObjects, RemainingUsers=$remainingUsers" -ForegroundColor Red
        $failureCount++
    }
}

Write-Host "`nStorage authorization suite completed. Total Failures: $failureCount"
if ($failureCount -gt 0) {
    exit 1
} else {
    exit 0
}
