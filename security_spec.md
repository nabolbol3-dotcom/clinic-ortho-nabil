# OrthoClinic AI — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Authentication & Email Verification**: All reads and writes require a signed-in Firebase user; writes require `request.auth.token.email_verified == true`.
2. **Master Gate Membership**: Every document inside `/clinics/{clinicId}/...` requires the requesting user to either be a verified `super_admin` (`nabolbol3@gmail.com` with `email_verified == true` or present in `/admins/{uid}`) OR have an active membership doc at `/clinics/{clinicId}/members/{request.auth.uid}` with `status == 'active'`.
3. **PII Isolation**: `email`, `phone`, and `licenseNumber` live strictly under `/users/{userId}/private/info` and are readable/writable only by the owning user or a verified `super_admin`.
4. **Immutable Ownership & Clinic Scoping**: `clinicId`, `createdBy`, `ownerId`, and `createdAt` cannot be modified after creation.
5. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`.
6. **Self-Assigned Role Prevention**: A non-admin user creating `/users/{userId}` cannot self-assign `super_admin` or `clinic_admin`. A clinic creator may only bootstrap `/clinics/{clinicId}/members/{uid}` as `clinic_admin` when atomically creating the parent clinic with `ownerId == uid`.
7. **Terminal State Locking**: Discharged patients (`stage == 'Discharged'`) and completed/cancelled appointments (`status in ['completed', 'cancelled']`) cannot be mutated by non-admin staff.
8. **Strict Key Allowlists & Size Bounds**: Every `create` verifies `keys().hasAll(...) && keys().hasOnly(...)`. Every `update` verifies `affectedKeys().hasOnly(...)` and runs `isValid[Entity](incoming())`. Every string and array is strictly size-bounded.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Assigned Super Admin** (`POST /users/u1` with `{ role: "super_admin" }`) -> DENIED
2. **Unverified Email Admin Spoof** (`GET /clinics/c1/patients/p1` with `email: "nabolbol3@gmail.com"`, `email_verified: false`) -> DENIED
3. **Cross-Tenant Read** (`GET /clinics/c2/patients/p9` by member of `c1` only) -> DENIED
4. **PII Blanket Read** (`GET /users/otherUid/private/info` by non-owner non-admin) -> DENIED
5. **Shadow Ghost Field Injection** (`POST /clinics/c1/patients/p1` with extra `{ isVerified: true }`) -> DENIED
6. **ID Poisoning** (`PUT /clinics/c1/patients/<1500-char-id>`) -> DENIED
7. **Oversized String DoW** (`POST /clinics/c1/patients/p1` with 5000-char `notes`) -> DENIED
8. **CreatedBy Spoofing** (`POST /clinics/c1/tasks/t1` with `createdBy: "victimUid"`) -> DENIED
9. **Client Timestamp Forgery** (`POST /clinics/c1/patients/p1` with `createdAt: "2020-01-01T00:00:00Z"`) -> DENIED
10. **Terminal State Mutation** (`PATCH /clinics/c1/appointments/a1` changing `status: "confirmed"` when existing `status == "completed"` by non-admin) -> DENIED
11. **ClinicId Cross-Move** (`PATCH /clinics/c1/patients/p1` changing `clinicId: "c2"`) -> DENIED
12. **Unbounded Array Injection** (`POST /clinics/c1/patients/p1` with `tags` array length 25) -> DENIED

## 3. Role Matrix
- **super_admin**: Full read/write across all clinics, member rosters, and clinical records.
- **clinic_admin**: Full read/write within their assigned clinic(s), including managing members and clinic metadata.
- **surgeon**: Create/update patients (non-discharged), appointments, care tasks, and outcomes within assigned clinic(s).
- **physio**: Read patients/schedule; update patient rehab metrics (`stage`, `painScore`, `mobilityScore`, `nextFollowUp`, `notes`, `updatedAt`) and care tasks.
- **coordinator**: Create/update appointments, care tasks, and intake patient records within assigned clinic(s).
