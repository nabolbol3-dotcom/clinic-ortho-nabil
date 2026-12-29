import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ASSETS } from '../lib/constants';
import { buildDemoBundle, getDemoDocumentIds } from '../data/demoDataset';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { generateSlugId } from '../lib/utils';
import { clampNum, clampStr, normalizeCode, sanitizeTags } from '../lib/validation';
import type {
  Appointment,
  AppointmentStatus,
  AppointmentType,
  ApprovalStatus,
  CareTask,
  CasePriority,
  Clinic,
  ClinicMember,
  ClinicMemberRole,
  ClinicStatus,
  MemberStatus,
  OutcomeMetric,
  PatientCase,
  PatientStage,
  ProcedureType,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  UserPrivateInfo,
  UserProfile,
  UserRole,
} from '../types/clinical';

export function isSuperAdminEmail(email: string | null | undefined, emailVerified: boolean | undefined): boolean {
  return Boolean(emailVerified && email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL);
}

// ------------------------------------------------------------------
// User Profile & Isolated PII
// ------------------------------------------------------------------
export async function ensureUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
  emailVerified: boolean;
  photoURL: string | null;
}): Promise<{ profile: UserProfile; privateInfo: UserPrivateInfo }> {
  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;
  const superAdmin = isSuperAdminEmail(user.email, user.emailVerified);

  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);

    let profile: UserProfile;
    if (!snap.exists()) {
      const role: UserRole = superAdmin ? 'super_admin' : 'surgeon';
      const displayName = clampStr(user.displayName || user.email?.split('@')[0] || 'Clinician', 80);
      const newProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'> & {
        createdAt: ReturnType<typeof serverTimestamp>;
        updatedAt: ReturnType<typeof serverTimestamp>;
      } = {
        uid: user.uid,
        displayName: displayName.length >= 2 ? displayName : 'Clinician',
        role,
        specialty: superAdmin ? 'Clinical Network Director' : 'Orthopaedic Surgery',
        activeClinicId: '',
        avatarUrl: clampStr(user.photoURL || '', 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, newProfile);
      profile = {
        uid: newProfile.uid,
        displayName: newProfile.displayName,
        role: newProfile.role,
        specialty: newProfile.specialty,
        activeClinicId: '',
        avatarUrl: newProfile.avatarUrl,
      };
    } else {
      const data = snap.data() as UserProfile;
      profile = {
        ...data,
        role: superAdmin ? 'super_admin' : data.role,
      };
    }

    const privateRef = doc(db, 'users', user.uid, 'private', 'info');
    const privSnap = await getDoc(privateRef);
    let privateInfo: UserPrivateInfo;
    if (!privSnap.exists()) {
      const newPriv = {
        uid: user.uid,
        email: clampStr(user.email || '', 160),
        phone: '',
        licenseNumber: '',
        updatedAt: serverTimestamp(),
      };
      await setDoc(privateRef, newPriv);
      privateInfo = { uid: user.uid, email: newPriv.email, phone: '', licenseNumber: '' };
    } else {
      privateInfo = privSnap.data() as UserPrivateInfo;
    }

    return { profile, privateInfo };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath || privatePath);
  }
}

export async function updateActiveClinic(uid: string, clinicId: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeClinicId: clinicId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ------------------------------------------------------------------
// Clinics (Multi-tenant root)
// ------------------------------------------------------------------
export async function fetchAccessibleClinics(uid: string, isSuperAdmin: boolean, activeClinicId?: string): Promise<Clinic[]> {
  const path = 'clinics';
  try {
    const q = isSuperAdmin
      ? query(collection(db, path), limit(25))
      : query(collection(db, path), where('ownerId', '==', uid), limit(25));
    const snap = await getDocs(q);
    const list: Clinic[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Clinic, 'id'>) }));

    // Also load activeClinicId if user was invited as a non-owner member
    if (!isSuperAdmin && activeClinicId && !list.some((c) => c.id === activeClinicId)) {
      try {
        const activeSnap = await getDoc(doc(db, path, activeClinicId));
        if (activeSnap.exists()) {
          list.push({ id: activeSnap.id, ...(activeSnap.data() as Omit<Clinic, 'id'>) });
        }
      } catch {
        // Ignore if membership was revoked
      }
    }

    return list.sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createClinicWithAdmin(
  input: {
    name: string;
    code: string;
    city: string;
    specialtyFocus: string;
    operatingRooms: number;
    activeSurgeons: number;
    bedCapacity: number;
    status: ClinicStatus;
  },
  user: { uid: string; displayName: string; specialty: string; avatarUrl: string },
): Promise<Clinic> {
  const clinicId = generateSlugId(input.code || input.name);
  const path = `clinics/${clinicId}`;
  try {
    const batch = writeBatch(db);
    const clinicData = {
      name: clampStr(input.name, 100),
      code: normalizeCode(input.code, 20),
      city: clampStr(input.city, 80),
      specialtyFocus: clampStr(input.specialtyFocus, 100),
      operatingRooms: clampNum(input.operatingRooms, 1, 60),
      activeSurgeons: clampNum(input.activeSurgeons, 0, 200),
      bedCapacity: clampNum(input.bedCapacity, 0, 1000),
      status: input.status,
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    batch.set(doc(db, 'clinics', clinicId), clinicData);

    // Master Gate membership record committed atomically with the parent clinic
    batch.set(doc(db, 'clinics', clinicId, 'members', user.uid), {
      userId: user.uid,
      clinicId,
      displayName: clampStr(user.displayName || 'Clinic Admin', 80),
      role: 'clinic_admin' as ClinicMemberRole,
      specialty: clampStr(user.specialty || 'Orthopaedic Administration', 80),
      avatarUrl: clampStr(user.avatarUrl || '', 500),
      status: 'active' as MemberStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return { id: clinicId, ...clinicData, createdAt: null, updatedAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateClinic(
  clinicId: string,
  updates: Partial<Pick<Clinic, 'name' | 'code' | 'city' | 'specialtyFocus' | 'operatingRooms' | 'activeSurgeons' | 'bedCapacity' | 'status'>>,
): Promise<void> {
  const path = `clinics/${clinicId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) payload.name = clampStr(updates.name, 100);
    if (updates.code !== undefined) payload.code = normalizeCode(updates.code, 20);
    if (updates.city !== undefined) payload.city = clampStr(updates.city, 80);
    if (updates.specialtyFocus !== undefined) payload.specialtyFocus = clampStr(updates.specialtyFocus, 100);
    if (updates.operatingRooms !== undefined) payload.operatingRooms = clampNum(updates.operatingRooms, 1, 60);
    if (updates.activeSurgeons !== undefined) payload.activeSurgeons = clampNum(updates.activeSurgeons, 0, 200);
    if (updates.bedCapacity !== undefined) payload.bedCapacity = clampNum(updates.bedCapacity, 0, 1000);
    if (updates.status !== undefined) payload.status = updates.status;
    await updateDoc(doc(db, 'clinics', clinicId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ------------------------------------------------------------------
// Clinic Members (RBAC Roster)
// ------------------------------------------------------------------
export async function upsertClinicMember(
  clinicId: string,
  memberId: string,
  input: {
    displayName: string;
    role: ClinicMemberRole;
    specialty: string;
    avatarUrl?: string;
    status: MemberStatus;
  },
  isNew: boolean,
): Promise<void> {
  const path = `clinics/${clinicId}/members/${memberId}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'clinics', clinicId, 'members', memberId), {
        userId: memberId,
        clinicId,
        displayName: clampStr(input.displayName, 80),
        role: input.role,
        specialty: clampStr(input.specialty, 80),
        avatarUrl: clampStr(input.avatarUrl || '', 500),
        status: input.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'clinics', clinicId, 'members', memberId), {
        displayName: clampStr(input.displayName, 80),
        role: input.role,
        specialty: clampStr(input.specialty, 80),
        avatarUrl: clampStr(input.avatarUrl || '', 500),
        status: input.status,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeClinicMember(clinicId: string, memberId: string): Promise<void> {
  const path = `clinics/${clinicId}/members/${memberId}`;
  try {
    await deleteDoc(doc(db, 'clinics', clinicId, 'members', memberId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ------------------------------------------------------------------
// Patients
// ------------------------------------------------------------------
export interface PatientInput {
  mrn: string;
  fullName: string;
  age: number;
  sex: 'F' | 'M' | 'Other';
  diagnosis: string;
  procedureType: ProcedureType;
  stage: PatientStage;
  priority: CasePriority;
  painScore: number;
  mobilityScore: number;
  surgeonName: string;
  surgeonId: string;
  nextFollowUp: string;
  notes: string;
  tags: string;
}

export async function createPatient(clinicId: string, input: PatientInput, uid: string): Promise<string> {
  const patientId = generateSlugId('pt');
  const path = `clinics/${clinicId}/patients/${patientId}`;
  try {
    await setDoc(doc(db, 'clinics', clinicId, 'patients', patientId), {
      clinicId,
      mrn: normalizeCode(input.mrn, 32),
      fullName: clampStr(input.fullName, 100),
      age: clampNum(input.age, 0, 125),
      sex: input.sex,
      diagnosis: clampStr(input.diagnosis, 160),
      procedureType: input.procedureType,
      stage: input.stage,
      priority: input.priority,
      painScore: clampNum(input.painScore, 0, 10),
      mobilityScore: clampNum(input.mobilityScore, 0, 100),
      surgeonName: clampStr(input.surgeonName, 80),
      surgeonId: input.surgeonId || uid,
      nextFollowUp: clampStr(input.nextFollowUp, 32),
      notes: clampStr(input.notes, 1200),
      tags: sanitizeTags(input.tags),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return patientId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePatient(
  clinicId: string,
  patientId: string,
  input: Partial<PatientInput>,
  roleLimitedToPhysio = false,
): Promise<void> {
  const path = `clinics/${clinicId}/patients/${patientId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (roleLimitedToPhysio) {
      if (input.stage !== undefined) payload.stage = input.stage;
      if (input.painScore !== undefined) payload.painScore = clampNum(input.painScore, 0, 10);
      if (input.mobilityScore !== undefined) payload.mobilityScore = clampNum(input.mobilityScore, 0, 100);
      if (input.nextFollowUp !== undefined) payload.nextFollowUp = clampStr(input.nextFollowUp, 32);
      if (input.notes !== undefined) payload.notes = clampStr(input.notes, 1200);
    } else {
      if (input.mrn !== undefined) payload.mrn = normalizeCode(input.mrn, 32);
      if (input.fullName !== undefined) payload.fullName = clampStr(input.fullName, 100);
      if (input.age !== undefined) payload.age = clampNum(input.age, 0, 125);
      if (input.sex !== undefined) payload.sex = input.sex;
      if (input.diagnosis !== undefined) payload.diagnosis = clampStr(input.diagnosis, 160);
      if (input.procedureType !== undefined) payload.procedureType = input.procedureType;
      if (input.stage !== undefined) payload.stage = input.stage;
      if (input.priority !== undefined) payload.priority = input.priority;
      if (input.painScore !== undefined) payload.painScore = clampNum(input.painScore, 0, 10);
      if (input.mobilityScore !== undefined) payload.mobilityScore = clampNum(input.mobilityScore, 0, 100);
      if (input.surgeonName !== undefined) payload.surgeonName = clampStr(input.surgeonName, 80);
      if (input.surgeonId !== undefined) payload.surgeonId = input.surgeonId;
      if (input.nextFollowUp !== undefined) payload.nextFollowUp = clampStr(input.nextFollowUp, 32);
      if (input.notes !== undefined) payload.notes = clampStr(input.notes, 1200);
      if (input.tags !== undefined) payload.tags = sanitizeTags(input.tags);
    }
    await updateDoc(doc(db, 'clinics', clinicId, 'patients', patientId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePatient(clinicId: string, patientId: string): Promise<void> {
  const path = `clinics/${clinicId}/patients/${patientId}`;
  try {
    await deleteDoc(doc(db, 'clinics', clinicId, 'patients', patientId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ------------------------------------------------------------------
// Appointments
// ------------------------------------------------------------------
export interface AppointmentInput {
  patientId: string;
  patientName: string;
  mrn: string;
  procedureTitle: string;
  appointmentType: AppointmentType;
  room: string;
  clinicianName: string;
  clinicianId: string;
  scheduledStart: string;
  durationMinutes: number;
  status: AppointmentStatus;
  notes: string;
}

export async function createAppointment(clinicId: string, input: AppointmentInput, uid: string): Promise<string> {
  const id = generateSlugId('apt');
  const path = `clinics/${clinicId}/appointments/${id}`;
  try {
    await setDoc(doc(db, 'clinics', clinicId, 'appointments', id), {
      clinicId,
      patientId: input.patientId || '',
      patientName: clampStr(input.patientName, 100),
      mrn: normalizeCode(input.mrn, 32),
      procedureTitle: clampStr(input.procedureTitle, 140),
      appointmentType: input.appointmentType,
      room: clampStr(input.room, 40),
      clinicianName: clampStr(input.clinicianName, 80),
      clinicianId: input.clinicianId || uid,
      scheduledStart: clampStr(input.scheduledStart, 32),
      durationMinutes: clampNum(input.durationMinutes, 15, 600),
      status: input.status,
      notes: clampStr(input.notes, 600),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAppointmentStatus(
  clinicId: string,
  appointmentId: string,
  status: AppointmentStatus,
  notes?: string,
): Promise<void> {
  const path = `clinics/${clinicId}/appointments/${appointmentId}`;
  try {
    const payload: Record<string, unknown> = { status, updatedAt: serverTimestamp() };
    if (notes !== undefined) payload.notes = clampStr(notes, 600);
    await updateDoc(doc(db, 'clinics', clinicId, 'appointments', appointmentId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAppointment(clinicId: string, appointmentId: string): Promise<void> {
  const path = `clinics/${clinicId}/appointments/${appointmentId}`;
  try {
    await deleteDoc(doc(db, 'clinics', clinicId, 'appointments', appointmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ------------------------------------------------------------------
// Care Tasks
// ------------------------------------------------------------------
export interface TaskInput {
  title: string;
  patientId: string;
  patientName: string;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  assigneeName: string;
  assigneeId: string;
  dueDate: string;
}

export async function createTask(clinicId: string, input: TaskInput, uid: string): Promise<string> {
  const id = generateSlugId('tsk');
  const path = `clinics/${clinicId}/tasks/${id}`;
  try {
    await setDoc(doc(db, 'clinics', clinicId, 'tasks', id), {
      clinicId,
      title: clampStr(input.title, 160),
      patientId: input.patientId || '',
      patientName: clampStr(input.patientName, 100),
      category: input.category,
      priority: input.priority,
      status: input.status,
      assigneeName: clampStr(input.assigneeName, 80),
      assigneeId: input.assigneeId || uid,
      dueDate: clampStr(input.dueDate, 32),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTaskStatus(clinicId: string, taskId: string, status: TaskStatus): Promise<void> {
  const path = `clinics/${clinicId}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'clinics', clinicId, 'tasks', taskId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTask(clinicId: string, taskId: string): Promise<void> {
  const path = `clinics/${clinicId}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'clinics', clinicId, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ------------------------------------------------------------------
// Monthly Outcome Metrics
// ------------------------------------------------------------------
export async function upsertOutcomeMetric(
  clinicId: string,
  metric: Omit<OutcomeMetric, 'id' | 'clinicId' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  uid: string,
  isExisting: boolean,
): Promise<void> {
  const id = `out_${metric.period.replace('-', '')}`;
  const path = `clinics/${clinicId}/outcomes/${id}`;
  try {
    if (isExisting) {
      await updateDoc(doc(db, 'clinics', clinicId, 'outcomes', id), {
        label: clampStr(metric.label, 24),
        surgeriesCompleted: clampNum(metric.surgeriesCompleted, 0, 5000),
        avgRecoveryScore: clampNum(metric.avgRecoveryScore, 0, 100),
        readmissionRate: clampNum(metric.readmissionRate, 0, 100),
        avgWaitDays: clampNum(metric.avgWaitDays, 0, 365),
        patientSatisfaction: clampNum(metric.patientSatisfaction, 0, 100),
        orUtilization: clampNum(metric.orUtilization, 0, 100),
        clinicRevenueK: clampNum(metric.clinicRevenueK, 0, 100000),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'clinics', clinicId, 'outcomes', id), {
        clinicId,
        period: metric.period,
        label: clampStr(metric.label, 24),
        surgeriesCompleted: clampNum(metric.surgeriesCompleted, 0, 5000),
        avgRecoveryScore: clampNum(metric.avgRecoveryScore, 0, 100),
        readmissionRate: clampNum(metric.readmissionRate, 0, 100),
        avgWaitDays: clampNum(metric.avgWaitDays, 0, 365),
        patientSatisfaction: clampNum(metric.patientSatisfaction, 0, 100),
        orUtilization: clampNum(metric.orUtilization, 0, 100),
        clinicRevenueK: clampNum(metric.clinicRevenueK, 0, 100000),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

// ------------------------------------------------------------------
// Doctor Approvals & Notifications (Realtime Updates)
// ------------------------------------------------------------------
export async function updateDoctorApprovalDecision(
  clinicId: string,
  approvalId: string,
  status: ApprovalStatus,
  decisionNote: string,
  reviewer: { uid: string; name: string },
): Promise<void> {
  const path = `clinics/${clinicId}/doctorApprovals/${approvalId}`;
  try {
    await updateDoc(doc(db, 'clinics', clinicId, 'doctorApprovals', approvalId), {
      status,
      decisionNote: clampStr(decisionNote, 600),
      decidedAt: status === 'pending' ? '' : new Date().toISOString().slice(0, 10),
      reviewerName: clampStr(reviewer.name || 'Attending Surgeon', 80),
      reviewerId: reviewer.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markNotificationRead(
  clinicId: string,
  notificationId: string,
  read: boolean,
): Promise<void> {
  const path = `clinics/${clinicId}/notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'clinics', clinicId, 'notifications', notificationId), {
      read,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(
  clinicId: string,
  unreadIds: string[],
): Promise<void> {
  if (unreadIds.length === 0) return;
  const path = `clinics/${clinicId}/notifications`;
  try {
    const batch = writeBatch(db);
    for (const id of unreadIds.slice(0, 100)) {
      batch.update(doc(db, 'clinics', clinicId, 'notifications', id), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ------------------------------------------------------------------
// Idempotent 100-Patient Synthetic Demo Seeder & Reset
// ------------------------------------------------------------------
export async function loadDemoDataIntoClinic(
  clinicId: string,
  user: { uid: string; displayName: string },
  onProgress?: (label: string) => void,
): Promise<{ totalWritten: number; totalSkipped: number; skippedExisting: boolean }> {
  const sentinelPath = `clinics/${clinicId}/metadata/demo_state`;
  const sentinelRef = doc(db, 'clinics', clinicId, 'metadata', 'demo_state');
  try {
    let alreadyActive = false;
    try {
      const sentinelSnap = await getDoc(sentinelRef);
      alreadyActive = sentinelSnap.exists() && Boolean(sentinelSnap.data()?.active);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, sentinelPath);
    }

    const bundle = buildDemoBundle(clampStr(user.displayName || 'Clinic Director', 80), user.uid);

    // Ensure demo staff profiles exist in the clinic roster without overwriting existing docs
    // (updating an existing member with a new createdAt violates Firestore immutability rules)
    const membersPath = `clinics/${clinicId}/members`;
    try {
      const existingMembersSnap = await getDocs(query(collection(db, membersPath), limit(100)));
      const existingMemberIds = new Set(existingMembersSnap.docs.map((d) => d.id));
      const roster: Array<{ id: string; name: string; role: ClinicMemberRole; specialty: string; avatar: string }> = [
        { id: 'staff_dr_jenkins', name: 'Dr. Sarah Jenkins', role: 'surgeon', specialty: 'Joint Reconstruction', avatar: ASSETS.drJenkins },
        { id: 'staff_dr_tanaka', name: 'Dr. Kenji Tanaka', role: 'surgeon', specialty: 'Spine & Trauma', avatar: ASSETS.drTanaka },
        { id: 'staff_dr_sharma', name: 'Dr. Sunita Sharma', role: 'physio', specialty: 'Post-Op Rehabilitation', avatar: ASSETS.drSharma },
      ];
      const missingRoster = roster.filter((r) => !existingMemberIds.has(r.id));
      if (missingRoster.length > 0) {
        const rosterBatch = writeBatch(db);
        for (const r of missingRoster) {
          rosterBatch.set(doc(db, 'clinics', clinicId, 'members', r.id), {
            userId: r.id,
            clinicId,
            displayName: r.name,
            role: r.role,
            specialty: r.specialty,
            avatarUrl: r.avatar,
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await rosterBatch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, membersPath);
    }

    let totalWritten = 0;
    let totalSkipped = 0;

    // Insert only missing deterministic IDs so re-running never creates duplicates
    // and never collides with createdAt / createdBy immutability rules or manual edits
    const writeRows = async (
      colName: string,
      rows: Array<{ id: string } & Record<string, unknown>>,
      label: string,
    ) => {
      onProgress?.(label);
      const colPath = `clinics/${clinicId}/${colName}`;
      let existingIds = new Set<string>();
      try {
        const existingSnap = await getDocs(query(collection(db, colPath), limit(250)));
        existingIds = new Set(existingSnap.docs.map((d) => d.id));
      } catch (readErr) {
        handleFirestoreError(readErr, OperationType.LIST, colPath);
      }

      const missingRows = rows.filter((row) => !existingIds.has(row.id));
      totalSkipped += rows.length - missingRows.length;
      if (missingRows.length === 0) return;

      for (let i = 0; i < missingRows.length; i += 100) {
        const slice = missingRows.slice(i, i + 100);
        const batch = writeBatch(db);
        for (const { id, ...rest } of slice) {
          batch.set(doc(db, 'clinics', clinicId, colName, id), {
            ...rest,
            clinicId,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        try {
          await batch.commit();
          totalWritten += slice.length;
        } catch (batchErr) {
          handleFirestoreError(batchErr, OperationType.WRITE, colPath);
        }
      }
    };

    await writeRows('patients', bundle.patients, 'Seeding 100 orthopaedic patients…');
    await writeRows('clinicalCases', bundle.clinicalCases, 'Seeding clinical cases…');
    await writeRows('aiAssessments', bundle.aiAssessments, 'Seeding AI assessments…');
    await writeRows('doctorApprovals', bundle.doctorApprovals, 'Seeding doctor approvals…');
    await writeRows('appointments', bundle.appointments, 'Seeding appointments…');
    await writeRows('reports', bundle.reports, 'Seeding reports…');
    await writeRows('notifications', bundle.notifications, 'Seeding notifications…');
    await writeRows('outcomes', bundle.outcomes, 'Seeding monthly outcomes…');
    await writeRows('tasks', bundle.tasks, 'Seeding care tasks…');

    try {
      await setDoc(sentinelRef, {
        active: true,
        patientCount: bundle.patients.length,
        seededDate: new Date().toISOString().slice(0, 10),
        seededBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, sentinelPath);
    }

    return { totalWritten, totalSkipped, skippedExisting: alreadyActive || totalSkipped > 0 };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('{"error":')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `clinics/${clinicId}/demo_seed`);
  }
}

export async function resetDemoDataInClinic(
  clinicId: string,
  onProgress?: (label: string) => void,
): Promise<number> {
  const path = `clinics/${clinicId}/demo_reset`;
  try {
    const ids = getDemoDocumentIds();
    const entries = Object.entries(ids) as Array<[keyof typeof ids, string[]]>;
    let deletedCount = 0;

    for (const [colName, docIds] of entries) {
      onProgress?.(`Clearing demo ${colName}…`);
      for (let i = 0; i < docIds.length; i += 150) {
        const batch = writeBatch(db);
        const slice = docIds.slice(i, i + 150);
        for (const id of slice) {
          batch.delete(doc(db, 'clinics', clinicId, colName, id));
        }
        await batch.commit();
        deletedCount += slice.length;
      }
    }

    await deleteDoc(doc(db, 'clinics', clinicId, 'metadata', 'demo_state'));
    return deletedCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Explicit one-click onboarding creator that populates a new clinic with the 100-patient demo dataset
export async function seedSampleClinicWorkspace(user: {
  uid: string;
  displayName: string;
  specialty: string;
  avatarUrl: string;
}): Promise<string> {
  const clinicId = generateSlugId('bayview');
  const clinicPath = `clinics/${clinicId}`;

  try {
    const b1 = writeBatch(db);
    b1.set(doc(db, 'clinics', clinicId), {
      name: 'Bayview Orthopaedic & Spine',
      code: 'BV-ORTHO',
      city: 'San Francisco, CA',
      specialtyFocus: 'Osteoarthritis, Spine, Trauma, Tendon & Hand',
      operatingRooms: 8,
      activeSurgeons: 14,
      bedCapacity: 64,
      status: 'active',
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    b1.set(doc(db, 'clinics', clinicId, 'members', user.uid), {
      userId: user.uid,
      clinicId,
      displayName: clampStr(user.displayName || 'Clinic Director', 80),
      role: 'clinic_admin',
      specialty: clampStr(user.specialty || 'Clinical Operations', 80),
      avatarUrl: clampStr(user.avatarUrl || '', 500),
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await b1.commit();

    await loadDemoDataIntoClinic(clinicId, {
      uid: user.uid,
      displayName: user.displayName || 'Clinic Director',
    });

    return clinicId;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('{"error":')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, clinicPath);
  }
}

export { type Clinic, type ClinicMember, type PatientCase, type Appointment, type OutcomeMetric, type CareTask };
