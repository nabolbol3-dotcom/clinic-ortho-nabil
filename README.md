# OrthoClinic AI — Orthopaedic Clinical Operations SaaS

A production-grade, multi-clinic orthopaedic clinical operations platform built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui primitives**, **Recharts**, **Firebase Authentication**, and **Cloud Firestore**.

## Capabilities

- **Multi-Clinic Workspace Switching**: Create and switch across isolated orthopaedic surgical centers, each with independent rosters, patient registries, operating room schedules, outcomes, and tasks.
- **Role-Based Access Control (RBAC)**: Hardened Firestore security rules implementing Master-Gate membership checks across five clinical roles:
  - `super_admin` (Network Admin)
  - `clinic_admin` (Clinic Admin)
  - `surgeon` (Orthopaedic Surgeon)
  - `physio` (Rehabilitation Lead)
  - `coordinator` (Care Coordinator)
- **Live Cloud Firestore Sync**: Scoped `onSnapshot` listeners bounded with `limit()`, automatic connection check, structured `FirestoreErrorInfo` diagnostics, React `ErrorBoundary`, and full loading/error/empty states.
- **Clinical Modules**:
  - **Overview**: KPI strip, longitudinal volume/recovery area chart, case-mix bar chart, upcoming OR queue, open care tasks, and patient watchlist.
  - **Patients**: Searchable, multi-filter, sortable patient registry with pain/mobility metrics, CSV export, and role-aware edit dialogs.
  - **Schedule**: OR and outpatient visit scheduling with status transitions and terminal-state locking.
  - **Outcomes**: Monthly surgical efficiency & readmission analytics with live KPI logging and CSV export.
  - **Care Tasks**: Interactive care coordination checklist with category/status filtering.
  - **Team & Roles**: Staff roster management, role assignment, revocation controls, and permission matrix.
  - **Clinics**: Facility directory with capacity metrics and metadata editing.
  - **Export & Docs**: Complete client-side ZIP bundle export (`src/`, `firestore.rules`, `firebase-blueprint.json`, `README.md`, and live JSON snapshot).
- **Light & Dark Themes**: Accessible dual-theme CSS variable tokens powered by Tailwind v4 `@custom-variant dark`.

## Project Structure

```
├── firebase-blueprint.json     # Data model IR (entities + collection paths)
├── firestore.rules             # Hardened production security rules
├── firestore.rules.test.ts     # Dirty Dozen adversarial payload test specs
├── security_spec.md            # Security invariants & RBAC matrix
├── eslint.config.js            # ESLint security-rules plugin configuration
├── src/
│   ├── components/
│   │   ├── ui/                 # Reusable shadcn/ui primitives (Button, Card, Dialog, Input, Table)
│   │   ├── modals/             # Clinic, Patient, Appointment, and Task dialogs
│   │   ├── views/              # Overview, Patients, Schedule, Outcomes, Tasks, Team, Clinics, Export
│   │   ├── AuthScreen.tsx
│   │   ├── Avatar.tsx
│   │   ├── BrandMark.tsx
│   │   ├── ClinicOnboarding.tsx
│   │   ├── ErrorBoundary.tsx
│   │   └── Sidebar.tsx
│   ├── context/
│   │   ├── AuthContext.tsx     # Firebase Auth readiness gate & Google Sign-In
│   │   └── ClinicContext.tsx   # Realtime scoped Firestore listeners & RBAC
│   ├── lib/
│   │   ├── constants.ts
│   │   ├── firebase.ts         # Firebase SDK initialization & structured error handler
│   │   ├── utils.ts
│   │   └── validation.ts       # Blueprint-synchronized input validators
│   ├── services/
│   │   └── clinicService.ts    # Firestore CRUD, atomic clinic creation, sample seeder
│   ├── types/
│   │   └── clinical.ts
│   ├── App.tsx
│   └── index.css
```

## Installation & Local Development

```bash
npm install
npm run dev
```

## Auditing Firestore Security Rules

```bash
npx eslint firestore.rules
```

## Integrating into an Existing React / Vite App

1. Copy `src/components/`, `src/context/`, `src/lib/`, `src/services/`, and `src/types/` into your repository.
2. Provide your Firebase project credentials in `firebase-applet-config.json` (set `firestoreDatabaseId` to `"(default)"` for Standard Edition databases).
3. Deploy the security rules:
   ```bash
   firebase deploy --only firestore:rules
   ```
4. Wrap your root component with `<ErrorBoundary>`, `<AuthProvider>`, and `<ClinicProvider>`.
5. Run `npm run build` to verify production compilation.

## Synthetic Demo Database & Seed Script

The project ships with an idempotent 100-patient synthetic orthopaedic dataset covering **Osteoarthritis**, **Back Pain / Sciatica**, **Fractures**, **Tendinopathy**, and **Carpal Tunnel Syndrome** (20 patients each) across:

- `patients` (100)
- `clinicalCases` (100)
- `aiAssessments` (100 synthetic triage assessments)
- `doctorApprovals` (100 physician review records)
- `appointments` (40)
- `reports` (25)
- `notifications` (20)
- `outcomes` (6 monthly periods)
- `tasks` (5 care coordination tasks)

### In-App Controls
Sign in with Google and use the **Load Demo Data** and **Reset Demo Data** buttons in the top header bar. Both use deterministic IDs (`demo_pt_001`..`demo_pt_100`, etc.) so re-running never creates duplicate records and resetting only removes demo documents.

### CLI Seed Script
```bash
# Preview exact record counts without touching Firestore
npx tsx scripts/seed-demo.ts --dry-run

# Export the complete synthetic JSON bundle locally
npx tsx scripts/seed-demo.ts --export-json

# Seed or reset against a running Firestore Emulator
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx scripts/seed-demo.ts --clinic=<clinicId> --owner=<uid>
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx scripts/seed-demo.ts --clinic=<clinicId> --reset
```

> **Security Review Notice**: Please review and customize `firestore.rules` (including the bootstrapped admin email and compliance requirements such as HIPAA BAA if storing live Protected Health Information) before broad production rollout.
