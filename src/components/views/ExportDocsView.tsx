import React, { useState } from 'react';
import JSZip from 'jszip';
import { Archive, Database, FileCode2, FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useClinic } from '../../context/ClinicContext';
import { FIREBASE_CONFIG_META } from '../../lib/firebase';
import { downloadFile } from '../../lib/utils';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';

// Raw source bundle strings included directly inside the generated ZIP archive
const README_CONTENT = `# OrthoClinic AI — Orthopaedic Clinical Operations SaaS

A production-ready, multi-clinic orthopaedic clinical dashboard built with React 19, TypeScript, Tailwind CSS v4, shadcn/ui primitives, Recharts, Firebase Authentication, and Cloud Firestore.

## Features
- **Multi-Clinic Architecture**: Switch seamlessly across isolated orthopaedic clinics with dedicated operating room capacity, surgeons, patients, schedules, outcomes, and care tasks.
- **Role-Based Access Control (RBAC)**: Master-gate Firestore security rules supporting \`super_admin\`, \`clinic_admin\`, \`surgeon\`, \`physio\`, and \`coordinator\` roles.
- **Realtime Sync**: Live Cloud Firestore \`onSnapshot\` subscriptions scoped to the active clinic with \`limit()\` query bounds and structured error handling.
- **Interactive Modules**: Overview KPI dashboard, searchable/sortable Patient Registry, OR & Outpatient Schedule, Longitudinal Outcomes analytics, Care Coordination Tasks, Staff Roster & RBAC Matrix, Clinic Directory, and Export Center.
- **Exports**: One-click CSV exports on Patients & Outcomes plus complete ZIP source & data archive generation.

## Prerequisites
- Node.js 20+
- A Firebase project with **Authentication (Google Provider)** and **Cloud Firestore** enabled

## Installation
\`\`\`bash
npm install
npm run dev
\`\`\`

## Integration into an Existing React / Vite App
1. Copy \`src/components/\`, \`src/context/\`, \`src/lib/\`, \`src/services/\`, and \`src/types/\` into your project.
2. Add your Firebase project configuration in \`firebase-applet-config.json\` (replace \`firestoreDatabaseId\` with \`"(default)"\` if using a Standard Edition database).
3. Deploy \`firestore.rules\` to your Firebase project:
   \`\`\`bash
   firebase deploy --only firestore:rules
   \`\`\`
4. Wrap your application root in \`<ErrorBoundary>\`, \`<AuthProvider>\`, and \`<ClinicProvider>\`.
5. Run \`npm run build\` to compile the production bundle.

## Security Notes
Please review and audit \`firestore.rules\` and \`firebase-blueprint.json\` before onboarding live production patient data. Ensure regulatory compliance (e.g., HIPAA BAA with Google Cloud) for protected health information (PHI).
`;

export function ExportDocsView() {
  const {
    activeClinic,
    members,
    patients,
    clinicalCases,
    aiAssessments,
    doctorApprovals,
    appointments,
    reports,
    notifications,
    outcomes,
    tasks,
  } = useClinic();
  const [buildingZip, setBuildingZip] = useState(false);

  const handleDownloadJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      clinic: activeClinic,
      members,
      patients,
      clinicalCases,
      aiAssessments,
      doctorApprovals,
      appointments,
      reports,
      notifications,
      outcomes,
      tasks,
    };
    downloadFile(
      JSON.stringify(payload, null, 2),
      `orthoclinic-data-${activeClinic?.code || 'workspace'}.json`,
      'application/json',
    );
    toast.success('Clinic dataset exported as JSON.');
  };

  const handleDownloadReadme = () => {
    downloadFile(README_CONTENT, 'README.md', 'text/markdown;charset=utf-8');
    toast.success('README.md downloaded.');
  };

  const handleExportZip = async () => {
    setBuildingZip(true);
    try {
      const zip = new JSZip();
      zip.file('README.md', README_CONTENT);
      zip.file(
        'firebase-config.template.json',
        JSON.stringify(
          {
            projectId: '<YOUR_FIREBASE_PROJECT_ID>',
            appId: '<YOUR_APP_ID>',
            apiKey: '<YOUR_API_KEY>',
            authDomain: '<YOUR_PROJECT>.firebaseapp.com',
            firestoreDatabaseId: '(default)',
            storageBucket: '<YOUR_PROJECT>.firebasestorage.app',
            messagingSenderId: '<YOUR_SENDER_ID>',
          },
          null,
          2,
        ),
      );
      zip.file(
        'data/active-clinic-snapshot.json',
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            projectId: FIREBASE_CONFIG_META.projectId,
            clinic: activeClinic,
            members,
            patients,
            clinicalCases,
            aiAssessments,
            doctorApprovals,
            appointments,
            reports,
            notifications,
            outcomes,
            tasks,
          },
          null,
          2,
        ),
      );
      zip.file(
        'integration/collections-schema.md',
        `# Firestore Collections\n\n- \`/users/{uid}\` — non-PII profile\n- \`/users/{uid}/private/info\` — isolated PII\n- \`/clinics/{clinicId}\` — clinic facility\n- \`/clinics/{clinicId}/members/{uid}\` — master-gate RBAC roster\n- \`/clinics/{clinicId}/metadata/{docId}\` — demo sentinel metadata\n- \`/clinics/{clinicId}/patients/{patientId}\` — patient surgical cases (100 demo)\n- \`/clinics/{clinicId}/clinicalCases/{caseId}\` — ICD-10 clinical cases (100 demo)\n- \`/clinics/{clinicId}/aiAssessments/{assessmentId}\` — synthetic triage assessments (100 demo)\n- \`/clinics/{clinicId}/doctorApprovals/{approvalId}\` — physician approval workflow (100 demo)\n- \`/clinics/{clinicId}/appointments/{appointmentId}\` — OR & outpatient schedule (40 demo)\n- \`/clinics/{clinicId}/reports/{reportId}\` — clinical reports (25 demo)\n- \`/clinics/{clinicId}/notifications/{notificationId}\` — realtime alerts (20 demo)\n- \`/clinics/{clinicId}/outcomes/{outcomeId}\` — monthly KPI metrics (6 demo)\n- \`/clinics/{clinicId}/tasks/{taskId}\` — care coordination checklist (5 demo)\n`,
      );
      zip.file(
        'integration/package-dependencies.json',
        JSON.stringify(
          {
            dependencies: {
              firebase: '^11.x',
              recharts: '^2.x',
              'lucide-react': '^0.546.0',
              clsx: '^2.x',
              'tailwind-merge': '^3.x',
              'class-variance-authority': '^0.7.x',
              '@radix-ui/react-dialog': '^1.x',
              '@radix-ui/react-slot': '^1.x',
              sonner: '^2.x',
              jszip: '^3.x',
            },
          },
          null,
          2,
        ),
      );

      // Bundle live accessible source files from Vite's raw imports when available
      const rawModules = import.meta.glob<string>(
        [
          '/src/**/*.{ts,tsx,css}',
          '/firestore.rules',
          '/firebase-blueprint.json',
          '/security_spec.md',
          '/README.md',
        ],
        { query: '?raw', import: 'default', eager: false },
      );

      const entries = Object.entries(rawModules);
      await Promise.all(
        entries.map(async ([filePath, loader]) => {
          try {
            const content = await loader();
            const zipPath = filePath.replace(/^\//, '');
            if (typeof content === 'string') {
              zip.file(zipPath, content);
            }
          } catch {
            // Skip any file unavailable in production bundle
          }
        }),
      );

      const blob = await zip.generateAsync({ type: 'blob' });
      downloadFile(blob, `orthoclinic-ai-${activeClinic?.code || 'bundle'}.zip`, 'application/zip');
      toast.success(`ZIP archive downloaded (${entries.length + 5} files bundled).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to generate ZIP archive.');
    } finally {
      setBuildingZip(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[var(--font-display)] text-lg font-semibold text-[var(--text-primary)]">
          Export Bundle &amp; Integration Documentation
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Download the complete React/TypeScript source package, hardened Firestore security rules, live clinic snapshot, and integration README.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <Archive className="h-5 w-5 text-[var(--accent-primary)]" />
            <h3 className="mt-3 text-sm font-semibold text-[var(--text-primary)]">Complete ZIP Export</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
              Bundles all React components, hooks, services, TypeScript types, Tailwind v4 styles, Firestore rules, blueprint, README, and active clinic snapshot.
            </p>
          </div>
          <Button className="mt-5 w-full" onClick={() => void handleExportZip()} disabled={buildingZip}>
            {buildingZip ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
            {buildingZip ? 'Generating ZIP…' : 'Download ZIP Bundle'}
          </Button>
        </Card>

        <Card className="p-5 flex flex-col justify-between">
          <div>
            <Database className="h-5 w-5 text-[var(--accent-primary)]" />
            <h3 className="mt-3 text-sm font-semibold text-[var(--text-primary)]">Active Clinic JSON Snapshot</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
              Export all {patients.length} patients, {appointments.length} appointments, {outcomes.length} outcome periods, {tasks.length} tasks, and {members.length} staff records.
            </p>
          </div>
          <Button variant="outline" className="mt-5 w-full" onClick={handleDownloadJson}>
            <FileCode2 className="h-4 w-4" />
            Export JSON Snapshot
          </Button>
        </Card>

        <Card className="p-5 flex flex-col justify-between">
          <div>
            <FileText className="h-5 w-5 text-[var(--accent-primary)]" />
            <h3 className="mt-3 text-sm font-semibold text-[var(--text-primary)]">Integration README</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
              Step-by-step installation, Firebase provisioning, Firestore rules deployment, and Vite integration instructions.
            </p>
          </div>
          <Button variant="outline" className="mt-5 w-full" onClick={handleDownloadReadme}>
            <FileText className="h-4 w-4" />
            Download README.md
          </Button>
        </Card>
      </div>

      {/* Rendered Installation Guide */}
      <Card>
        <CardHeader className="border-b border-[var(--border-subtle)] pb-4">
          <CardTitle>Quick Integration Reference</CardTitle>
          <CardDescription>Connected project: {FIREBASE_CONFIG_META.projectId}</CardDescription>
        </CardHeader>
        <CardContent className="pt-5 space-y-4 text-sm text-[var(--text-secondary)]">
          <div>
            <h4 className="text-xs font-semibold text-[var(--text-primary)]">1. Install dependencies</h4>
            <pre className="mt-1.5 overflow-x-auto rounded-md bg-[var(--surface-muted)] px-3.5 py-2.5 font-[var(--font-mono)] text-xs text-[var(--text-primary)]">
              npm install firebase recharts clsx tailwind-merge class-variance-authority @radix-ui/react-dialog @radix-ui/react-slot sonner jszip
            </pre>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-[var(--text-primary)]">2. Deploy security rules</h4>
            <pre className="mt-1.5 overflow-x-auto rounded-md bg-[var(--surface-muted)] px-3.5 py-2.5 font-[var(--font-mono)] text-xs text-[var(--text-primary)]">
              firebase deploy --only firestore:rules
            </pre>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-[var(--text-primary)]">3. Security review notice</h4>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              The generated <code className="font-[var(--font-mono)] text-[var(--text-primary)]">firestore.rules</code> implement master-gate clinic membership checks, PII isolation, temporal integrity, and strict key allowlists. Please review and test them thoroughly before deploying to a live clinical production environment.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
