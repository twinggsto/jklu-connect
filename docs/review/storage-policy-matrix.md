# JKLU CONNECT — Storage Bucket Policy Matrix
**Milestone:** M1-B1 (Final Patch Pass — Source of Truth)  
**Architecture Baseline:** Phase 3 v3.0.4  
**Date:** 2026-11-09  

All three storage buckets are private (`public = FALSE`) and enforce strict size limits, MIME type whitelists, folder-based ownership isolation (`(storage.foldername(name))[1] = auth.uid()::text`), and Row Level Security on `storage.objects` in `20261109000010_storage_buckets_and_rls.sql`.

---

## 1. Storage Configuration & Policy Matrix

| Bucket Identifier | Public | File Size Limit | Allowed MIME Types | Read Policy (SELECT) | Write Policy (INSERT/UPDATE) | Delete Policy (DELETE) |
| :--- | :---: | :---: | :--- | :--- | :--- | :--- |
| `verification-documents` | `FALSE` | **5 MB** (`5,242,880 B`) | `application/pdf`, `image/jpeg`, `image/png`, `image/webp` | **Admin with AAL2 only.** Ordinary users cannot read raw verification files once submitted. | **Applicant Self (Onboarding Exception):** Allowed for users with status `PENDING_ALUMNI_VERIFICATION` or `(account_status = 'ACTIVE' AND is_active = TRUE)` uploading to `{user_id}/*`. Folder owner must equal `auth.uid()`. Suspended, deactivated, or active-but-inactive accounts are strictly denied. | **Disallowed.** Retained for institutional audit and verification history until administrative purge. |
| `application-resumes` | `FALSE` | **2 MB** (`2,097,152 B`) | `application/pdf` | **Active Applicant, Creator, or Authorized Reviewer (`is_caller_active() = TRUE`):** Folder matches `auth.uid()::text`, or referenced in `job_applications` where caller is opportunity creator (`o.creator_id = auth.uid()`) or an authorized assigned reviewer (`ja.reviewer_id = auth.uid()` with active Alumni/Admin role), or referenced in `referral_requests` where caller is reviewing alumni (`rr.alumni_id = auth.uid()`), or Admin with AAL2. Suspended users blocked. | **Active Applicant Self (`is_caller_active() = TRUE`):** Uploading to `{user_id}/*`. Must match caller's own UUID folder. | **Active Applicant Self (`is_caller_active() = TRUE`):** Deleting own resume from `{user_id}/*`. |
| `profile-avatars` | `FALSE` | **500 KB** (`512,000 B`) | `image/jpeg`, `image/png`, `image/webp` | **Active Caller (`is_caller_active() = TRUE`):** Caller reading own avatar (`{user_id}/*`), or reading target avatar where target has both `account_status = 'ACTIVE'` AND `is_active = TRUE`, `directory_visibility_consent = TRUE`, and is unblocked; or Admin with AAL2. Suspended callers blocked. | **Active Owner Self (`is_caller_active() = TRUE`):** Uploading/updating to `{user_id}/*`. | **Active Owner Self (`is_caller_active() = TRUE`):** Deleting own avatar from `{user_id}/*`. |

---

## 2. Security Invariants Enforced

1. **Path-Ownership Enforcement:**
   `(storage.foldername(name))[1] = auth.uid()::text` guarantees that users can only upload into their own UUID-scoped root directory.
2. **Suspension & Inactive Enforcement:**
   All operations on `application-resumes` and `profile-avatars` mandate `app_internal.is_caller_active() = TRUE`. Target avatar reads mandate target has both `account_status = 'ACTIVE'` AND `is_active = TRUE`.
3. **Authorized Reviewer Access Control:**
   Resumes uploaded to `application-resumes` can only be read by the applicant, the opportunity creator, or an assigned reviewer where `ja.reviewer_id IS NOT NULL AND ja.reviewer_id = auth.uid() AND role IN ('ALUMNI', 'ADMIN') AND account_status = 'ACTIVE' AND is_active = TRUE`. Arbitrary students or unauthorized accounts have zero read access.
4. **Documented Onboarding Exception with Inactive Protection:**
   On `verification-documents`, users in `PENDING_ALUMNI_VERIFICATION` status are permitted to upload their verification document into their own folder during registration onboarding. However, users in `ACTIVE` status must have `is_active = TRUE`. Any user in `SUSPENDED`, `DEACTIVATED`, or `is_active = FALSE` status is strictly denied.
5. **Cross-Tenant Resume Isolation:**
   Job application and referral request creation triggers verify that `resume_storage_path` belongs strictly to the applicant's UUID directory (`application-resumes/{auth.uid()}/*`). Users cannot attach another applicant's resume path to an application or referral.
