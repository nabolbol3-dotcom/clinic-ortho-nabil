import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'super_admin' | 'clinic_admin' | 'surgeon' | 'physio' | 'coordinator';
export type ClinicMemberRole = Exclude<UserRole, 'super_admin'>;
export type ClinicStatus = 'active' | 'maintenance';
export type MemberStatus = 'active' | 'invited' | 'revoked';

export type ConditionGroup =
  | 'Osteoarthritis'
  | 'Back Pain / Sciatica'
  | 'Fractures'
  | 'Tendinopathy'
  | 'Carpal Tunnel Syndrome';

export type ProcedureType =
  | 'Total Knee'
  | 'Hip Replacement'
  | 'ACL Reconstruction'
  | 'Lumbar Fusion'
  | 'Rotator Cuff'
  | 'Cervical Disc'
  | 'Trauma ORIF'
  | 'Hand/Wrist';

export type PatientStage =
  | 'Intake'
  | 'Pre-Op'
  | 'Scheduled'
  | 'In Surgery'
  | 'Post-Op'
  | 'Rehab'
  | 'Discharged';

export type CasePriority = 'routine' | 'priority' | 'urgent';

export type AppointmentType =
  | 'Surgery'
  | 'Pre-Op Consult'
  | 'Follow-Up'
  | 'Physio Session'
  | 'Imaging Review';

export type AppointmentStatus = 'confirmed' | 'in_progress' | 'completed' | 'cancelled';

export type TaskCategory = 'Pre-Op' | 'Imaging' | 'Discharge' | 'Billing' | 'Rehab';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'open' | 'in_progress' | 'done';

export type CaseSeverity = 'mild' | 'moderate' | 'severe';
export type CaseStatus = 'active' | 'under_review' | 'cleared' | 'closed';
export type RiskLevel = 'low' | 'moderate' | 'high';
export type ApprovalStatus = 'pending' | 'approved' | 'revision_requested';
export type ReportType = 'Imaging' | 'Operative' | 'Pathology' | 'EMG/NCS' | 'Discharge Summary';
export type ReportStatus = 'draft' | 'final' | 'reviewed';
export type NotificationSeverity = 'info' | 'warning' | 'urgent';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  specialty: string;
  activeClinicId: string;
  avatarUrl: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone: string;
  licenseNumber: string;
  updatedAt?: Timestamp | null;
}

export interface Clinic {
  id: string;
  name: string;
  code: string;
  city: string;
  specialtyFocus: string;
  operatingRooms: number;
  activeSurgeons: number;
  bedCapacity: number;
  status: ClinicStatus;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ClinicMember {
  id: string;
  userId: string;
  clinicId: string;
  displayName: string;
  role: ClinicMemberRole;
  specialty: string;
  avatarUrl: string;
  status: MemberStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PatientCase {
  id: string;
  clinicId: string;
  mrn: string;
  fullName: string;
  age: number;
  sex: 'F' | 'M' | 'Other';
  diagnosis: string;
  procedureType: ProcedureType;
  conditionGroup?: ConditionGroup;
  isDemo?: boolean;
  stage: PatientStage;
  priority: CasePriority;
  painScore: number;
  mobilityScore: number;
  surgeonName: string;
  surgeonId: string;
  nextFollowUp: string;
  notes: string;
  tags: string[];
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ClinicalCase {
  id: string;
  clinicId: string;
  patientId: string;
  patientName: string;
  mrn: string;
  conditionGroup: ConditionGroup;
  icd10Code: string;
  laterality: 'Left' | 'Right' | 'Bilateral' | 'Midline';
  severity: CaseSeverity;
  onsetDate: string;
  imagingSummary: string;
  treatmentPlan: string;
  status: CaseStatus;
  isDemo: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AiAssessment {
  id: string;
  clinicId: string;
  patientId: string;
  caseId: string;
  conditionGroup: ConditionGroup;
  riskLevel: RiskLevel;
  confidenceScore: number;
  recommendedPathway: string;
  triageSummary: string;
  modelVersion: string;
  isDemo: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DoctorApproval {
  id: string;
  clinicId: string;
  patientId: string;
  caseId: string;
  assessmentId: string;
  patientName: string;
  conditionGroup: ConditionGroup;
  reviewerName: string;
  reviewerId: string;
  status: ApprovalStatus;
  decisionNote: string;
  decidedAt: string;
  isDemo: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ClinicalReport {
  id: string;
  clinicId: string;
  patientId: string;
  caseId: string;
  patientName: string;
  title: string;
  reportType: ReportType;
  status: ReportStatus;
  summary: string;
  authoredBy: string;
  reportDate: string;
  isDemo: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ClinicNotification {
  id: string;
  clinicId: string;
  patientId: string;
  title: string;
  message: string;
  severity: NotificationSeverity;
  read: boolean;
  category: string;
  createdLabel: string;
  isDemo: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Appointment {
  id: string;
  clinicId: string;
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
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface OutcomeMetric {
  id: string;
  clinicId: string;
  period: string;
  label: string;
  surgeriesCompleted: number;
  avgRecoveryScore: number;
  readmissionRate: number;
  avgWaitDays: number;
  patientSatisfaction: number;
  orUtilization: number;
  clinicRevenueK: number;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CareTask {
  id: string;
  clinicId: string;
  title: string;
  patientId: string;
  patientName: string;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  assigneeName: string;
  assigneeId: string;
  dueDate: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DemoState {
  active: boolean;
  patientCount: number;
  seededDate: string;
  seededBy: string;
}

export type NavSection =
  | 'overview'
  | 'patients'
  | 'schedule'
  | 'outcomes'
  | 'tasks'
  | 'team'
  | 'clinics'
  | 'export';
