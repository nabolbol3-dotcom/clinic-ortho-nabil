// Synchronized with firebase-blueprint.json & firestore.rules constraints
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const CODE_PATTERN = /^[A-Z0-9_-]+$/;
export const PERIOD_PATTERN = /^[0-9]{4}-[0-9]{2}$/;

export function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function normalizeCode(value: string, maxLen: number): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, maxLen);
}

export function clampNum(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeTags(raw: string): string[] {
  return raw
    .split(',')
    .map((t) => t.trim().slice(0, 32))
    .filter(Boolean)
    .slice(0, 6);
}

export function validateClinicInput(input: {
  name: string;
  code: string;
  city: string;
  specialtyFocus: string;
  operatingRooms: number;
  activeSurgeons: number;
  bedCapacity: number;
}): string | null {
  if (input.name.trim().length < 2 || input.name.trim().length > 100) {
    return 'Clinic name must be between 2 and 100 characters.';
  }
  const code = normalizeCode(input.code, 20);
  if (code.length < 2 || !CODE_PATTERN.test(code)) {
    return 'Clinic code must use 2–20 uppercase letters, digits, or hyphens.';
  }
  if (input.city.trim().length < 2 || input.city.trim().length > 80) {
    return 'City must be between 2 and 80 characters.';
  }
  if (input.specialtyFocus.trim().length < 2 || input.specialtyFocus.trim().length > 100) {
    return 'Specialty focus must be between 2 and 100 characters.';
  }
  if (input.operatingRooms < 1 || input.operatingRooms > 60) {
    return 'Operating rooms must be between 1 and 60.';
  }
  if (input.activeSurgeons < 0 || input.activeSurgeons > 200) {
    return 'Active surgeons must be between 0 and 200.';
  }
  if (input.bedCapacity < 0 || input.bedCapacity > 1000) {
    return 'Bed capacity must be between 0 and 1,000.';
  }
  return null;
}

export function validatePatientInput(input: {
  mrn: string;
  fullName: string;
  age: number;
  diagnosis: string;
  painScore: number;
  mobilityScore: number;
  surgeonName: string;
  notes: string;
}): string | null {
  const mrn = normalizeCode(input.mrn, 32);
  if (mrn.length < 3 || !CODE_PATTERN.test(mrn)) {
    return 'MRN must be 3–32 uppercase characters (letters, digits, hyphens).';
  }
  if (input.fullName.trim().length < 2 || input.fullName.trim().length > 100) {
    return 'Patient name must be between 2 and 100 characters.';
  }
  if (input.age < 0 || input.age > 125) {
    return 'Age must be between 0 and 125.';
  }
  if (input.diagnosis.trim().length < 2 || input.diagnosis.trim().length > 160) {
    return 'Diagnosis must be between 2 and 160 characters.';
  }
  if (input.painScore < 0 || input.painScore > 10) {
    return 'Pain score must be between 0 and 10.';
  }
  if (input.mobilityScore < 0 || input.mobilityScore > 100) {
    return 'Mobility score must be between 0 and 100.';
  }
  if (input.surgeonName.trim().length < 2 || input.surgeonName.trim().length > 80) {
    return 'Assigned surgeon name is required.';
  }
  if (input.notes.trim().length > 1200) {
    return 'Clinical notes cannot exceed 1,200 characters.';
  }
  return null;
}

export function validateAppointmentInput(input: {
  patientName: string;
  mrn: string;
  procedureTitle: string;
  room: string;
  clinicianName: string;
  scheduledStart: string;
  durationMinutes: number;
  notes: string;
}): string | null {
  if (input.patientName.trim().length < 2 || input.patientName.trim().length > 100) {
    return 'Patient name must be between 2 and 100 characters.';
  }
  if (normalizeCode(input.mrn, 32).length < 3) {
    return 'MRN must be at least 3 characters.';
  }
  if (input.procedureTitle.trim().length < 2 || input.procedureTitle.trim().length > 140) {
    return 'Procedure title must be between 2 and 140 characters.';
  }
  if (input.room.trim().length < 1 || input.room.trim().length > 40) {
    return 'Room or suite is required.';
  }
  if (input.clinicianName.trim().length < 2 || input.clinicianName.trim().length > 80) {
    return 'Clinician name is required.';
  }
  if (input.scheduledStart.trim().length < 10) {
    return 'Please select a valid date and time.';
  }
  if (input.durationMinutes < 15 || input.durationMinutes > 600) {
    return 'Duration must be between 15 and 600 minutes.';
  }
  if (input.notes.trim().length > 600) {
    return 'Notes cannot exceed 600 characters.';
  }
  return null;
}

export function validateTaskInput(input: {
  title: string;
  assigneeName: string;
}): string | null {
  if (input.title.trim().length < 2 || input.title.trim().length > 160) {
    return 'Task title must be between 2 and 160 characters.';
  }
  if (input.assigneeName.trim().length < 2 || input.assigneeName.trim().length > 80) {
    return 'Assignee name is required.';
  }
  return null;
}

export function validateOutcomeInput(input: {
  period: string;
  label: string;
  surgeriesCompleted: number;
  avgRecoveryScore: number;
  readmissionRate: number;
  avgWaitDays: number;
  patientSatisfaction: number;
  orUtilization: number;
  clinicRevenueK: number;
}): string | null {
  if (!PERIOD_PATTERN.test(input.period)) {
    return 'Period must follow YYYY-MM format.';
  }
  if (input.label.trim().length < 3 || input.label.trim().length > 24) {
    return 'Label must be between 3 and 24 characters.';
  }
  if (input.surgeriesCompleted < 0 || input.surgeriesCompleted > 5000) return 'Invalid surgery count.';
  if (input.avgRecoveryScore < 0 || input.avgRecoveryScore > 100) return 'Recovery score must be 0–100.';
  if (input.readmissionRate < 0 || input.readmissionRate > 100) return 'Readmission rate must be 0–100%.';
  if (input.avgWaitDays < 0 || input.avgWaitDays > 365) return 'Wait days must be 0–365.';
  if (input.patientSatisfaction < 0 || input.patientSatisfaction > 100) return 'Satisfaction must be 0–100.';
  if (input.orUtilization < 0 || input.orUtilization > 100) return 'OR utilization must be 0–100%.';
  if (input.clinicRevenueK < 0 || input.clinicRevenueK > 100000) return 'Revenue must be 0–100,000k.';
  return null;
}
