/**
 * OrthoClinic AI — Firestore Security Rules Test Suite Specification
 * Verifies the "Dirty Dozen" adversarial payloads defined in security_spec.md.
 *
 * Run against the Firebase Emulator Suite when installed locally:
 *   firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    id: 1,
    name: 'Self-Assigned Super Admin',
    operation: 'CREATE /users/u1',
    payload: { uid: 'u1', displayName: 'Mallory', role: 'super_admin', specialty: 'None', activeClinicId: '', avatarUrl: '' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Admin Spoof',
    operation: 'GET /clinics/c1/patients/p1 (email_verified: false)',
    payload: { email: 'nabolbol3@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-Tenant Read',
    operation: 'GET /clinics/c2/patients/p9 (member of c1 only)',
    payload: { requesterClinic: 'c1', targetClinic: 'c2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'PII Blanket Read',
    operation: 'GET /users/otherUid/private/info',
    payload: { requesterUid: 'u1', targetUid: 'otherUid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Ghost Field Injection',
    operation: 'CREATE /clinics/c1/patients/p1',
    payload: { clinicId: 'c1', isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'ID Poisoning',
    operation: 'CREATE /clinics/c1/patients/<1500 chars>',
    payload: { patientIdLength: 1500 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Oversized String DoW',
    operation: 'CREATE /clinics/c1/patients/p1',
    payload: { notesLength: 5000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'CreatedBy Spoofing',
    operation: 'CREATE /clinics/c1/tasks/t1',
    payload: { createdBy: 'victimUid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    operation: 'CREATE /clinics/c1/patients/p1',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Terminal State Mutation',
    operation: 'UPDATE /clinics/c1/appointments/a1 (existing status: completed)',
    payload: { status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'ClinicId Cross-Move',
    operation: 'UPDATE /clinics/c1/patients/p1',
    payload: { clinicId: 'c2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unbounded Array Injection',
    operation: 'CREATE /clinics/c1/patients/p1',
    payload: { tagsLength: 25 },
    expected: 'PERMISSION_DENIED',
  },
] as const;
