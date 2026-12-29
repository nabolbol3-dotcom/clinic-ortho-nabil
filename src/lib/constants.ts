import type {
  AppointmentType,
  CasePriority,
  ClinicMemberRole,
  ClinicStatus,
  PatientStage,
  ProcedureType,
  TaskCategory,
  TaskPriority,
  UserRole,
} from '../types/clinical';

// Generated asset paths matching Phase 1 outputs
export const ASSETS = {
  clinicHero: '/src/assets/images/clinic_architecture_hero_1798494827187.jpg',
  drJenkins: '/src/assets/images/avatar_dr_vance_1798494827870.jpg',
  drTanaka: '/src/assets/images/avatar_dr_chen_1798494828228.jpg',
  drSharma: '/src/assets/images/avatar_dr_nair_1798494827920.jpg',
} as const;

export const PROCEDURE_TYPES: ProcedureType[] = [
  'Total Knee',
  'Hip Replacement',
  'ACL Reconstruction',
  'Lumbar Fusion',
  'Rotator Cuff',
  'Cervical Disc',
  'Trauma ORIF',
  'Hand/Wrist',
];

export const PATIENT_STAGES: PatientStage[] = [
  'Intake',
  'Pre-Op',
  'Scheduled',
  'In Surgery',
  'Post-Op',
  'Rehab',
  'Discharged',
];

export const CASE_PRIORITIES: CasePriority[] = ['routine', 'priority', 'urgent'];

export const APPOINTMENT_TYPES: AppointmentType[] = [
  'Surgery',
  'Pre-Op Consult',
  'Follow-Up',
  'Physio Session',
  'Imaging Review',
];

export const TASK_CATEGORIES: TaskCategory[] = ['Pre-Op', 'Imaging', 'Discharge', 'Billing', 'Rehab'];
export const TASK_PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];

export const CLINIC_MEMBER_ROLES: { value: ClinicMemberRole; label: string; description: string }[] = [
  { value: 'clinic_admin', label: 'Clinic Admin', description: 'Full clinic, staff roster, and settings access' },
  { value: 'surgeon', label: 'Surgeon', description: 'Create and manage patient cases, schedules, and outcomes' },
  { value: 'physio', label: 'Physiotherapist', description: 'Update rehab scores, follow-ups, notes, and care tasks' },
  { value: 'coordinator', label: 'Care Coordinator', description: 'Manage appointments, intake records, and tasks' },
];

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Network Admin',
  clinic_admin: 'Clinic Admin',
  surgeon: 'Orthopaedic Surgeon',
  physio: 'Rehabilitation Lead',
  coordinator: 'Care Coordinator',
};

export const STAGE_COLORS: Record<PatientStage, string> = {
  Intake: 'text-slate-600 dark:text-slate-300',
  'Pre-Op': 'text-amber-700 dark:text-amber-400',
  Scheduled: 'text-teal-700 dark:text-teal-400',
  'In Surgery': 'text-rose-700 dark:text-rose-400',
  'Post-Op': 'text-sky-700 dark:text-sky-400',
  Rehab: 'text-emerald-700 dark:text-emerald-400',
  Discharged: 'text-slate-500 dark:text-slate-400',
};

export const PRIORITY_META: Record<CasePriority, { label: string; dotClass: string; textClass: string }> = {
  routine: {
    label: 'Routine',
    dotClass: 'bg-emerald-600',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  priority: {
    label: 'Priority',
    dotClass: 'bg-amber-600',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  urgent: {
    label: 'Urgent',
    dotClass: 'bg-rose-600',
    textClass: 'text-rose-700 dark:text-rose-400',
  },
};

export const CLINIC_STATUS_LABELS: Record<ClinicStatus, string> = {
  active: 'Operational',
  maintenance: 'Scheduled Maintenance',
};

export const ROOM_OPTIONS = ['OR-1', 'OR-2', 'OR-3', 'OR-4', 'Suite A', 'Suite B', 'Physio Gym 1', 'Imaging Bay 2'];
