import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, parseFirestoreErrorMessage } from '../lib/firebase';
import { fetchAccessibleClinics, updateActiveClinic } from '../services/clinicService';
import type {
  AiAssessment,
  Appointment,
  CareTask,
  Clinic,
  ClinicalCase,
  ClinicalReport,
  ClinicMember,
  ClinicNotification,
  DemoState,
  DoctorApproval,
  OutcomeMetric,
  PatientCase,
  UserRole,
} from '../types/clinical';
import { useAuth } from './AuthContext';

interface ClinicContextValue {
  clinics: Clinic[];
  activeClinic: Clinic | null;
  activeClinicId: string;
  clinicsLoading: boolean;
  dataLoading: boolean;
  error: string | null;
  members: ClinicMember[];
  patients: PatientCase[];
  clinicalCases: ClinicalCase[];
  aiAssessments: AiAssessment[];
  doctorApprovals: DoctorApproval[];
  appointments: Appointment[];
  reports: ClinicalReport[];
  notifications: ClinicNotification[];
  outcomes: OutcomeMetric[];
  tasks: CareTask[];
  demoState: DemoState | null;
  isDemoMode: boolean;
  unreadNotificationsCount: number;
  effectiveRole: UserRole;
  canManageClinic: boolean;
  canWriteClinical: boolean;
  isPhysioOnly: boolean;
  selectClinic: (clinicId: string) => Promise<void>;
  refreshClinics: (preferredClinicId?: string) => Promise<void>;
  clearError: () => void;
}

const ClinicContext = createContext<ClinicContextValue | null>(null);

export function ClinicProvider({ children }: { children: React.ReactNode }) {
  const { user, profile, authReady, isSuperAdmin, setProfile } = useAuth();

  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [activeClinicId, setActiveClinicId] = useState<string>('');
  const [clinicsLoading, setClinicsLoading] = useState<boolean>(true);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [members, setMembers] = useState<ClinicMember[]>([]);
  const [patients, setPatients] = useState<PatientCase[]>([]);
  const [clinicalCases, setClinicalCases] = useState<ClinicalCase[]>([]);
  const [aiAssessments, setAiAssessments] = useState<AiAssessment[]>([]);
  const [doctorApprovals, setDoctorApprovals] = useState<DoctorApproval[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [reports, setReports] = useState<ClinicalReport[]>([]);
  const [notifications, setNotifications] = useState<ClinicNotification[]>([]);
  const [outcomes, setOutcomes] = useState<OutcomeMetric[]>([]);
  const [tasks, setTasks] = useState<CareTask[]>([]);
  const [demoState, setDemoState] = useState<DemoState | null>(null);

  const uid = user?.uid ?? '';
  const profileActiveClinicId = profile?.activeClinicId ?? '';

  const refreshClinics = useCallback(
    async (preferredClinicId?: string) => {
      if (!authReady || !uid) {
        setClinics([]);
        setActiveClinicId('');
        setClinicsLoading(false);
        return;
      }
      setClinicsLoading(true);
      setError(null);
      try {
        const list = await fetchAccessibleClinics(uid, isSuperAdmin, preferredClinicId || profileActiveClinicId);
        setClinics(list);
        const candidate =
          preferredClinicId && list.some((c) => c.id === preferredClinicId)
            ? preferredClinicId
            : profileActiveClinicId && list.some((c) => c.id === profileActiveClinicId)
              ? profileActiveClinicId
              : list[0]?.id ?? '';
        setActiveClinicId(candidate);
      } catch (err) {
        setError(parseFirestoreErrorMessage(err));
      } finally {
        setClinicsLoading(false);
      }
    },
    [authReady, uid, isSuperAdmin, profileActiveClinicId],
  );

  useEffect(() => {
    void refreshClinics();
  }, [refreshClinics]);

  const selectClinic = useCallback(
    async (clinicId: string) => {
      setActiveClinicId(clinicId);
      if (uid && profile?.activeClinicId !== clinicId) {
        try {
          await updateActiveClinic(uid, clinicId);
          setProfile((prev) => (prev ? { ...prev, activeClinicId: clinicId } : prev));
        } catch (err) {
          setError(parseFirestoreErrorMessage(err));
        }
      }
    },
    [uid, profile?.activeClinicId, setProfile],
  );

  // Realtime Firestore listeners strictly scoped to activeClinicId and bounded with limit()
  useEffect(() => {
    if (!authReady || !uid || !activeClinicId) {
      setMembers([]);
      setPatients([]);
      setClinicalCases([]);
      setAiAssessments([]);
      setDoctorApprovals([]);
      setAppointments([]);
      setReports([]);
      setNotifications([]);
      setOutcomes([]);
      setTasks([]);
      setDemoState(null);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    setError(null);
    let settled = 0;
    const totalListeners = 11;
    const markSettled = () => {
      settled += 1;
      if (settled >= totalListeners) setDataLoading(false);
    };

    const handleSnapErr = (path: string) => (err: unknown) => {
      setError(parseFirestoreErrorMessage(err));
      setDataLoading(false);
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch {
        // Logged structured error
      }
    };

    const membersPath = `clinics/${activeClinicId}/members`;
    const unsubMembers = onSnapshot(
      query(collection(db, membersPath), limit(50)),
      (snap) => {
        setMembers(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<ClinicMember, 'id'>) }))
            .sort((a, b) => a.displayName.localeCompare(b.displayName)),
        );
        markSettled();
      },
      handleSnapErr(membersPath),
    );

    const patientsPath = `clinics/${activeClinicId}/patients`;
    const unsubPatients = onSnapshot(
      query(collection(db, patientsPath), limit(120)),
      (snap) => {
        setPatients(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<PatientCase, 'id'>) }))
            .sort((a, b) => a.fullName.localeCompare(b.fullName)),
        );
        markSettled();
      },
      handleSnapErr(patientsPath),
    );

    const casesPath = `clinics/${activeClinicId}/clinicalCases`;
    const unsubCases = onSnapshot(
      query(collection(db, casesPath), limit(120)),
      (snap) => {
        setClinicalCases(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClinicalCase, 'id'>) })));
        markSettled();
      },
      handleSnapErr(casesPath),
    );

    const assessmentsPath = `clinics/${activeClinicId}/aiAssessments`;
    const unsubAssessments = onSnapshot(
      query(collection(db, assessmentsPath), limit(120)),
      (snap) => {
        setAiAssessments(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AiAssessment, 'id'>) })));
        markSettled();
      },
      handleSnapErr(assessmentsPath),
    );

    const approvalsPath = `clinics/${activeClinicId}/doctorApprovals`;
    const unsubApprovals = onSnapshot(
      query(collection(db, approvalsPath), limit(120)),
      (snap) => {
        setDoctorApprovals(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DoctorApproval, 'id'>) })));
        markSettled();
      },
      handleSnapErr(approvalsPath),
    );

    const appointmentsPath = `clinics/${activeClinicId}/appointments`;
    const unsubAppointments = onSnapshot(
      query(collection(db, appointmentsPath), orderBy('scheduledStart', 'asc'), limit(60)),
      (snap) => {
        setAppointments(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Appointment, 'id'>) })));
        markSettled();
      },
      handleSnapErr(appointmentsPath),
    );

    const reportsPath = `clinics/${activeClinicId}/reports`;
    const unsubReports = onSnapshot(
      query(collection(db, reportsPath), limit(40)),
      (snap) => {
        setReports(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<ClinicalReport, 'id'>) }))
            .sort((a, b) => (b.reportDate || '').localeCompare(a.reportDate || '')),
        );
        markSettled();
      },
      handleSnapErr(reportsPath),
    );

    const notificationsPath = `clinics/${activeClinicId}/notifications`;
    const unsubNotifications = onSnapshot(
      query(collection(db, notificationsPath), limit(40)),
      (snap) => {
        setNotifications(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<ClinicNotification, 'id'>) }))
            .sort((a, b) => Number(a.read) - Number(b.read) || a.id.localeCompare(b.id)),
        );
        markSettled();
      },
      handleSnapErr(notificationsPath),
    );

    const outcomesPath = `clinics/${activeClinicId}/outcomes`;
    const unsubOutcomes = onSnapshot(
      query(collection(db, outcomesPath), orderBy('period', 'asc'), limit(24)),
      (snap) => {
        setOutcomes(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OutcomeMetric, 'id'>) })));
        markSettled();
      },
      handleSnapErr(outcomesPath),
    );

    const tasksPath = `clinics/${activeClinicId}/tasks`;
    const unsubTasks = onSnapshot(
      query(collection(db, tasksPath), limit(60)),
      (snap) => {
        setTasks(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<CareTask, 'id'>) }))
            .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999')),
        );
        markSettled();
      },
      handleSnapErr(tasksPath),
    );

    const demoStatePath = `clinics/${activeClinicId}/metadata/demo_state`;
    const unsubDemo = onSnapshot(
      doc(db, 'clinics', activeClinicId, 'metadata', 'demo_state'),
      (snap) => {
        setDemoState(snap.exists() ? (snap.data() as DemoState) : null);
        markSettled();
      },
      handleSnapErr(demoStatePath),
    );

    return () => {
      unsubMembers();
      unsubPatients();
      unsubCases();
      unsubAssessments();
      unsubApprovals();
      unsubAppointments();
      unsubReports();
      unsubNotifications();
      unsubOutcomes();
      unsubTasks();
      unsubDemo();
    };
  }, [authReady, uid, activeClinicId]);

  const activeClinic = clinics.find((c) => c.id === activeClinicId) ?? null;
  const currentMembership = members.find((m) => m.userId === uid && m.status === 'active');

  const effectiveRole: UserRole = isSuperAdmin
    ? 'super_admin'
    : currentMembership?.role ?? profile?.role ?? 'coordinator';

  const canManageClinic = effectiveRole === 'super_admin' || effectiveRole === 'clinic_admin';
  const canWriteClinical =
    effectiveRole === 'super_admin' ||
    effectiveRole === 'clinic_admin' ||
    effectiveRole === 'surgeon' ||
    effectiveRole === 'coordinator';
  const isPhysioOnly = effectiveRole === 'physio';

  const isDemoMode = Boolean(demoState?.active) || patients.some((p) => p.isDemo || p.id.startsWith('demo_pt_'));
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  return (
    <ClinicContext.Provider
      value={{
        clinics,
        activeClinic,
        activeClinicId,
        clinicsLoading,
        dataLoading,
        error,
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
        demoState,
        isDemoMode,
        unreadNotificationsCount,
        effectiveRole,
        canManageClinic,
        canWriteClinical,
        isPhysioOnly,
        selectClinic,
        refreshClinics,
        clearError: () => setError(null),
      }}
    >
      {children}
    </ClinicContext.Provider>
  );
}

export function useClinic(): ClinicContextValue {
  const ctx = useContext(ClinicContext);
  if (!ctx) throw new Error('useClinic must be used inside ClinicProvider');
  return ctx;
}
