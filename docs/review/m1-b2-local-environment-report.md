# JKLU CONNECT — Milestone 1-B2 Local Environment Report

## 1. Executive Summary

This report documents the local environment configuration, toolchain versions, container health, network topology, and loopback port bindings for Milestone 1-B2 (Local Migration Application & Runtime Verification).

- **Milestone Status:** `M1-B2 — SUBMITTED FOR FINAL INDEPENDENT REVIEW; M1-B3 NOT STARTED`
- **Execution Mode:** 100% Local (Strictly air-gapped from hosted Supabase)
- **Database Seed State:** Explicitly disabled (`SUPABASE_DB_SEED_ENABLED = 'false'`, `[db.seed] enabled = false`)
- **Docker Network:** Isolated user-defined bridge `jklu-connect-local`
- **Port Bindings:** Strictly `127.0.0.1` and `::1` (Zero `0.0.0.0` bindings)
- **Cloud Spend:** $0.00 (Zero cloud resources provisioned)

---

## 2. Toolchain & Runtime Versions

| Component | Pinned / Required Version | Active Local Version | Status |
| :--- | :--- | :--- | :--- |
| **Node.js** | `>= 20.0.0` | `v24.22.2` | OK |
| **npm** | `>= 10.0.0` | `11.1.0` | OK |
| **Supabase CLI** | `3.0.0` (Strictly pinned) | `3.0.0` | OK |
| **PostgreSQL** | `17.x` | `PostgreSQL 17.11 on x86_64-pc-linux-gnu` | OK |
| **Docker Desktop** | Modern Desktop / Engine | Docker Desktop (Engine 28.0.1) | OK |
| **pgTAP Runner** | `pg_prove:3.36` | `public.ecr.aws/supabase/pg_prove:3.36` | OK |
| **GoTrue (Auth)** | Supabase Auth API | `v2.197.0` | OK |
| **PostgREST** | Supabase REST API | PostgREST OpenAPI v1 | OK |

---

## 3. Network Topology & Port Bindings

The local stack was instantiated on a dedicated Docker bridge network (`jklu-connect-local`) created with host binding restricted to loopback:

- **Network ID:** `jklu-connect-local`
- **Subnet:** `172.18.0.0/16`
- **Gateway:** `172.18.0.1`
- **Driver:** `bridge`
- **Host IPv4 Binding:** `127.0.0.1`

### Container Port Bindings Inspection

All published container ports were verified via `docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"`:

| Container Name | Internal Port | Host Port Binding | Health | Live Smoke Test |
| :--- | :--- | :--- | :--- | :--- |
| `supabase_db_Alumini` | `5432/tcp` | `127.0.0.1:54322`, `[::1]:54322` | Up (healthy) | `psql -c "SELECT 1;"` -> 1 |
| `supabase_kong_Alumini` | `8000/tcp` | `127.0.0.1:54321`, `[::1]:54321` | Up (healthy) | Gateway HTTP 200 |
| `supabase_studio_Alumini` | `3000/tcp` | `127.0.0.1:54323`, `[::1]:54323` | Up (healthy) | HTTP 200 (Studio UI) |
| `supabase_inbucket_Alumini` | `8025/tcp` | `127.0.0.1:54324`, `[::1]:54324` | Up (healthy) | HTTP 200 (Mailpit Web) |
| `supabase_analytics_Alumini`| `4000/tcp` | `127.0.0.1:54327`, `[::1]:54327` | Up (healthy) | Internal bridge |
| `supabase_auth_Alumini` | `9999/tcp` | Internal bridge only | Up | HTTP 200 (`/auth/v1/health`) |
| `supabase_rest_Alumini` | `3000/tcp` | Internal bridge only | Up | HTTP 200 (`/rest/v1/`) |
| `supabase_storage_Alumini` | `5000/tcp` | Internal bridge only | Up (healthy) | HTTP 200 (`/storage/v1/bucket`) |
| `supabase_realtime_Alumini`| `4000/tcp` | Internal bridge only | Up (healthy) | Internal bridge |
| `supabase_pg_meta_Alumini` | `8080/tcp` | Internal bridge only | Up (healthy) | Internal bridge |

**Verification Confirmation:** Zero host ports are exposed to `0.0.0.0` or any external network interface.

---

## 4. Seeding & Isolation Guarantees

1. **Environment Seeding Override:**
   `$env:SUPABASE_DB_SEED_ENABLED = 'false'` was set in PowerShell before stack invocation.
2. **Config Enforcement:**
   `supabase/config.toml` has `[db.seed] enabled = false` and `sql_paths = []`.
3. **Seed File Absence:**
   Verified that no `supabase/seed.sql` exists and no synthetic personas or test users were permanently committed to disk or database.
4. **Air-Gap Verification:**
   - No `supabase link` command was executed.
   - No remote project ref was configured in `.temp` or `.env`.
   - Host remote `origin = https://github.com/Priyanshiagnanii/Alumini.git` was untouched (`0 commits pushed, 0 pulled, 0 branches switched`).
