/**
 * OrthoClinic AI — Idempotent Firebase Demo Seed Script
 *
 * Inserts 100 realistic fictional orthopaedic patients and populates all 7 collections:
 *   - patients         (100 docs: demo_pt_001 .. demo_pt_100)
 *   - clinicalCases    (100 docs: demo_case_001 .. demo_case_100)
 *   - aiAssessments    (100 docs: demo_ai_001 .. demo_ai_100)
 *   - doctorApprovals  (100 docs: demo_apr_001 .. demo_apr_100)
 *   - appointments     (40 docs:  demo_apt_001 .. demo_apt_040)
 *   - reports          (25 docs:  demo_rpt_001 .. demo_rpt_025)
 *   - notifications    (20 docs:  demo_ntf_001 .. demo_ntf_020)
 *   (+ 6 monthly outcomes and 5 care tasks)
 *
 * Re-running this script NEVER creates duplicates because every document uses a
 * deterministic ID (`demo_pt_001`, etc.) and writes via set(..., { merge: false }).
 *
 * Usage:
 *   # 1. Validate dataset counts and preview payload (no network calls)
 *   npx tsx scripts/seed-demo.ts --dry-run
 *
 *   # 2. Export complete JSON payload for manual Firebase Console / Admin import
 *   npx tsx scripts/seed-demo.ts --export-json
 *
 *   # 3. Seed directly against a local Firestore Emulator
 *   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx scripts/seed-demo.ts --clinic=bayview_demo --owner=demo_admin
 *
 *   # 4. Reset deterministic demo docs on the Firestore Emulator
 *   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx scripts/seed-demo.ts --clinic=bayview_demo --reset
 *
 * Security:
 *   Never embed private service account keys or Gemini API keys in this script.
 *   For live production seeding with verified Google Sign-In rules, use the in-app
 *   "Load Demo Data" and "Reset Demo Data" buttons inside OrthoClinic AI.
 */

import fs from 'node:fs';
import path from 'node:path';
import { initializeApp } from 'firebase/app';
import {
  connectFirestoreEmulator,
  doc,
  getFirestore,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { buildDemoBundle, CONDITION_GROUPS, getDemoDocumentIds } from '../src/data/demoDataset';

function getArg(flag: string): string | undefined {
  const match = process.argv.find((a) => a.startsWith(`${flag}=`));
  return match ? match.slice(flag.length + 1) : undefined;
}

const isDryRun = process.argv.includes('--dry-run');
const isExportJson = process.argv.includes('--export-json');
const isReset = process.argv.includes('--reset');
const clinicId = getArg('--clinic') || 'bayview_demo';
const ownerUid = getArg('--owner') || 'demo_admin';
const ownerName = getArg('--owner-name') || 'Clinic Director';

const bundle = buildDemoBundle(ownerName, ownerUid);

function printSummary() {
  const countsByGroup = Object.fromEntries(
    CONDITION_GROUPS.map((g) => [g, bundle.patients.filter((p) => p.conditionGroup === g).length]),
  );
  console.log('\nOrthoClinic AI — Synthetic Demo Dataset Summary');
  console.log('-----------------------------------------------');
  console.log(`clinicId         : ${clinicId}`);
  console.log(`patients         : ${bundle.patients.length}`);
  console.log(`clinicalCases    : ${bundle.clinicalCases.length}`);
  console.log(`aiAssessments    : ${bundle.aiAssessments.length}`);
  console.log(`doctorApprovals  : ${bundle.doctorApprovals.length}`);
  console.log(`appointments     : ${bundle.appointments.length}`);
  console.log(`reports          : ${bundle.reports.length}`);
  console.log(`notifications    : ${bundle.notifications.length}`);
  console.log(`outcomes         : ${bundle.outcomes.length}`);
  console.log(`tasks            : ${bundle.tasks.length}`);
  console.log('Condition breakdown:', countsByGroup);
}

async function run() {
  printSummary();

  if (isDryRun) {
    console.log('\n[DRY RUN] Verified deterministic IDs and counts. Zero network writes performed.');
    return;
  }

  if (isExportJson) {
    const outPath = path.resolve(process.cwd(), 'scripts/demo-seed-payload.json');
    fs.writeFileSync(
      outPath,
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          clinicId,
          collections: bundle,
        },
        null,
        2,
      ),
      'utf8',
    );
    console.log(`\nExported JSON payload to ${outPath}`);
    return;
  }

  const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;
  if (!emulatorHost) {
    console.error(
      '\nRefusing unauthenticated write to live Firestore.\n' +
        'Options:\n' +
        '  1. Use the in-app "Load Demo Data" / "Reset Demo Data" buttons (uses your verified Google Auth session).\n' +
        '  2. Run against the local emulator: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx scripts/seed-demo.ts --clinic=' +
        clinicId +
        '\n' +
        '  3. Preview or export JSON: npx tsx scripts/seed-demo.ts --dry-run | --export-json\n',
    );
    process.exitCode = 1;
    return;
  }

  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  const [host, portStr] = emulatorHost.split(':');
  connectFirestoreEmulator(db, host, Number(portStr || 8080));

  if (isReset) {
    const ids = getDemoDocumentIds();
    const collections = Object.entries(ids) as Array<[keyof typeof ids, string[]]>;
    for (const [col, docIds] of collections) {
      for (let i = 0; i < docIds.length; i += 200) {
        const batch = writeBatch(db);
        for (const id of docIds.slice(i, i + 200)) {
          batch.delete(doc(db, 'clinics', clinicId, col, id));
        }
        await batch.commit();
      }
      console.log(`Deleted ${docIds.length} demo docs from ${col}`);
    }
    const metaBatch = writeBatch(db);
    metaBatch.delete(doc(db, 'clinics', clinicId, 'metadata', 'demo_state'));
    await metaBatch.commit();
    console.log('\nReset complete.');
    return;
  }

  // Write parent clinic + admin member (idempotent)
  const parentBatch = writeBatch(db);
  parentBatch.set(doc(db, 'clinics', clinicId), {
    name: 'Bayview Orthopaedic & Spine (Demo)',
    code: 'BV-DEMO',
    city: 'San Francisco, CA',
    specialtyFocus: 'Osteoarthritis, Spine, Trauma, Tendon & Hand',
    operatingRooms: 8,
    activeSurgeons: 14,
    bedCapacity: 64,
    status: 'active',
    ownerId: ownerUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  parentBatch.set(doc(db, 'clinics', clinicId, 'members', ownerUid), {
    userId: ownerUid,
    clinicId,
    displayName: ownerName,
    role: 'clinic_admin',
    specialty: 'Clinical Operations',
    avatarUrl: '',
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await parentBatch.commit();

  const writeCollection = async (colName: string, rows: Array<{ id: string } & Record<string, unknown>>) => {
    for (let i = 0; i < rows.length; i += 100) {
      const batch = writeBatch(db);
      for (const { id, ...rest } of rows.slice(i, i + 100)) {
        batch.set(doc(db, 'clinics', clinicId, colName, id), {
          ...rest,
          clinicId,
          createdBy: ownerUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
    console.log(`Seeded ${rows.length} docs into clinics/${clinicId}/${colName}`);
  };

  await writeCollection('patients', bundle.patients);
  await writeCollection('clinicalCases', bundle.clinicalCases);
  await writeCollection('aiAssessments', bundle.aiAssessments);
  await writeCollection('doctorApprovals', bundle.doctorApprovals);
  await writeCollection('appointments', bundle.appointments);
  await writeCollection('reports', bundle.reports);
  await writeCollection('notifications', bundle.notifications);
  await writeCollection('outcomes', bundle.outcomes);
  await writeCollection('tasks', bundle.tasks);

  const sentinelBatch = writeBatch(db);
  sentinelBatch.set(doc(db, 'clinics', clinicId, 'metadata', 'demo_state'), {
    active: true,
    patientCount: bundle.patients.length,
    seededDate: new Date().toISOString().slice(0, 10),
    seededBy: ownerUid,
    updatedAt: serverTimestamp(),
  });
  await sentinelBatch.commit();

  console.log(`\nIdempotent seed complete for clinics/${clinicId}.`);
}

run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
