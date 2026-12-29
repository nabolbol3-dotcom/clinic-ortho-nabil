import type {
  AppointmentStatus,
  AppointmentType,
  ApprovalStatus,
  CasePriority,
  CaseSeverity,
  CaseStatus,
  ConditionGroup,
  NotificationSeverity,
  PatientStage,
  ProcedureType,
  ReportStatus,
  ReportType,
  RiskLevel,
  TaskCategory,
  TaskPriority,
  TaskStatus,
} from '../types/clinical';

export const CONDITION_GROUPS: ConditionGroup[] = [
  'Osteoarthritis',
  'Back Pain / Sciatica',
  'Fractures',
  'Tendinopathy',
  'Carpal Tunnel Syndrome',
];

export interface DemoBundle {
  patients: Array<{
    id: string;
    mrn: string;
    fullName: string;
    age: number;
    sex: 'F' | 'M' | 'Other';
    diagnosis: string;
    procedureType: ProcedureType;
    conditionGroup: ConditionGroup;
    isDemo: true;
    stage: PatientStage;
    priority: CasePriority;
    painScore: number;
    mobilityScore: number;
    surgeonName: string;
    surgeonId: string;
    nextFollowUp: string;
    notes: string;
    tags: string[];
  }>;
  clinicalCases: Array<{
    id: string;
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
    isDemo: true;
  }>;
  aiAssessments: Array<{
    id: string;
    patientId: string;
    caseId: string;
    conditionGroup: ConditionGroup;
    riskLevel: RiskLevel;
    confidenceScore: number;
    recommendedPathway: string;
    triageSummary: string;
    modelVersion: string;
    isDemo: true;
  }>;
  doctorApprovals: Array<{
    id: string;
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
    isDemo: true;
  }>;
  appointments: Array<{
    id: string;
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
  }>;
  reports: Array<{
    id: string;
    patientId: string;
    caseId: string;
    patientName: string;
    title: string;
    reportType: ReportType;
    status: ReportStatus;
    summary: string;
    authoredBy: string;
    reportDate: string;
    isDemo: true;
  }>;
  notifications: Array<{
    id: string;
    patientId: string;
    title: string;
    message: string;
    severity: NotificationSeverity;
    read: boolean;
    category: string;
    createdLabel: string;
    isDemo: true;
  }>;
  outcomes: Array<{
    id: string;
    period: string;
    label: string;
    surgeriesCompleted: number;
    avgRecoveryScore: number;
    readmissionRate: number;
    avgWaitDays: number;
    patientSatisfaction: number;
    orUtilization: number;
    clinicRevenueK: number;
  }>;
  tasks: Array<{
    id: string;
    title: string;
    patientId: string;
    patientName: string;
    category: TaskCategory;
    priority: TaskPriority;
    status: TaskStatus;
    assigneeName: string;
    assigneeId: string;
    dueDate: string;
  }>;
}

const FIRST_NAMES_F = [
  'Margaret', 'Claire', 'Sofia', 'Amara', 'Hannah', 'Evelyn', 'Nadia', 'Beatrice',
  'Lillian', 'Priya', 'Camille', 'Miriam', 'Rachel', 'Tessa', 'Ingrid', 'Simone',
  'Elena', 'Mei-Ling', 'Fatima', 'Ruth', 'Aisha', 'Lauren', 'Isabelle', 'Nora', 'Grace',
];
const FIRST_NAMES_M = [
  'Daniel', 'Robert', 'Thomas', 'Mateo', 'Samuel', 'Arthur', 'Kwame', 'David',
  'Henrik', 'Omar', 'Gabriel', 'Victor', 'Patrick', 'Julian', 'Tariq', 'Martin',
  'Benjamin', 'Hiroshi', 'Lucas', 'Nathan', 'Rafael', 'Owen', 'Caleb', 'Kenneth', 'Felix',
];
const LAST_NAMES = [
  'Holloway', 'Okafor', 'Beauregard', 'Lindholm', 'Castellano', 'Gallagher', 'Al-Mansoor',
  'Takahashi', 'Kowalski', 'Desai', 'Fernandez', 'Bramwell', 'Haddad', 'Sorensen',
  'Mendoza', 'Chatterjee', 'Novak', 'Adebayo', 'Whitaker', 'Rinaldi', 'Bouchard',
  'Nakamura', 'Vargas', 'Ashford', 'Petrov',
];

const DOCTORS = [
  { id: 'staff_dr_jenkins', name: 'Dr. Sarah Jenkins', specialty: 'Joint Reconstruction' },
  { id: 'staff_dr_tanaka', name: 'Dr. Kenji Tanaka', specialty: 'Spine & Trauma' },
  { id: 'staff_dr_sharma', name: 'Dr. Sunita Sharma', specialty: 'Post-Op Rehabilitation' },
];

interface ConditionTemplate {
  group: ConditionGroup;
  diagnoses: Array<{
    text: string;
    icd10: string;
    procedure: ProcedureType;
    imaging: string;
    pathway: string;
    tags: string[];
    lateralityPool: Array<'Left' | 'Right' | 'Bilateral' | 'Midline'>;
    ageRange: [number, number];
  }>;
  doctorIdx: number[];
}

const TEMPLATES: ConditionTemplate[] = [
  {
    group: 'Osteoarthritis',
    doctorIdx: [0, 2],
    diagnoses: [
      {
        text: 'Severe medial compartment knee osteoarthritis (Kellgren-Lawrence IV)',
        icd10: 'M17.11',
        procedure: 'Total Knee',
        imaging: 'Standing AP radiographs show complete medial joint space loss with subchondral sclerosis.',
        pathway: 'Robotic-assisted Total Knee Arthroplasty with fast-track gait rehab',
        tags: ['Knee OA', 'Robotic TKA'],
        lateralityPool: ['Left', 'Right', 'Bilateral'],
        ageRange: [56, 82],
      },
      {
        text: 'Primary hip osteoarthritis with superolateral cartilage loss',
        icd10: 'M16.12',
        procedure: 'Hip Replacement',
        imaging: 'Pelvic AP radiograph demonstrates osteophyte ring and femoral head flattening.',
        pathway: 'Direct anterior Total Hip Arthroplasty and outpatient PT progression',
        tags: ['Hip OA', 'Anterior THA'],
        lateralityPool: ['Left', 'Right'],
        ageRange: [58, 84],
      },
      {
        text: 'Tricompartmental knee osteoarthritis with mild varus alignment',
        icd10: 'M17.0',
        procedure: 'Total Knee',
        imaging: 'Weight-bearing films confirm bilateral joint narrowing and patellofemoral spurring.',
        pathway: 'Conservative viscosupplementation trial vs. staged arthroplasty review',
        tags: ['Knee OA', 'Conservative'],
        lateralityPool: ['Bilateral', 'Right'],
        ageRange: [54, 78],
      },
      {
        text: 'Glenohumeral osteoarthritis with posterior glenoid wear',
        icd10: 'M19.011',
        procedure: 'Rotator Cuff',
        imaging: 'CT shoulder confirms Walch B2 glenoid morphology with intact cuff musculature.',
        pathway: 'Shoulder arthroplasty templating with scapular stabilization rehab',
        tags: ['Shoulder OA', 'CT Planned'],
        lateralityPool: ['Right', 'Left'],
        ageRange: [60, 79],
      },
    ],
  },
  {
    group: 'Back Pain / Sciatica',
    doctorIdx: [1, 2],
    diagnoses: [
      {
        text: 'L4-L5 degenerative spondylolisthesis with lumbar radiculopathy',
        icd10: 'M43.16',
        procedure: 'Lumbar Fusion',
        imaging: 'Lumbar MRI shows Grade I slip at L4-L5 causing severe lateral recess stenosis.',
        pathway: 'Minimally invasive TLIF decompression with neuromonitoring',
        tags: ['Spine', 'Sciatica'],
        lateralityPool: ['Midline', 'Left', 'Right'],
        ageRange: [42, 74],
      },
      {
        text: 'L5-S1 posterolateral disc herniation compressing S1 nerve root',
        icd10: 'M51.17',
        procedure: 'Lumbar Fusion',
        imaging: '3T sagittal/axial MRI reveals 7mm paracentral extrusion impinging descending S1.',
        pathway: 'Targeted epidural steroid injection vs. microdiscectomy evaluation',
        tags: ['Disc Herniation', 'Radiculopathy'],
        lateralityPool: ['Left', 'Right'],
        ageRange: [28, 62],
      },
      {
        text: 'C5-C6 cervical disc herniation with persistent upper extremity radiculopathy',
        icd10: 'M50.122',
        procedure: 'Cervical Disc',
        imaging: 'Cervical MRI confirms foraminal narrowing compressing exiting C6 root.',
        pathway: 'Anterior cervical discectomy and fusion (ACDF) surgical clearance',
        tags: ['Cervical', 'ACDF'],
        lateralityPool: ['Left', 'Right', 'Midline'],
        ageRange: [38, 68],
      },
      {
        text: 'Multilevel lumbar spinal stenosis with neurogenic claudication',
        icd10: 'M48.062',
        procedure: 'Lumbar Fusion',
        imaging: 'MRI demonstrates ligamentum flavum hypertrophy at L3-L4 and L4-L5.',
        pathway: 'Structured flexion-biased PT with decompression consult if refractory',
        tags: ['Stenosis', 'Lumbar'],
        lateralityPool: ['Midline'],
        ageRange: [60, 81],
      },
    ],
  },
  {
    group: 'Fractures',
    doctorIdx: [1, 0],
    diagnoses: [
      {
        text: 'Displaced intra-articular distal radius fracture',
        icd10: 'S52.571A',
        procedure: 'Trauma ORIF',
        imaging: 'Wrist AP/lateral views show dorsal angulation of 22° and 3mm articular step-off.',
        pathway: 'Volar locking plate ORIF with early protected range-of-motion protocol',
        tags: ['Distal Radius', 'ORIF'],
        lateralityPool: ['Right', 'Left'],
        ageRange: [24, 72],
      },
      {
        text: 'Bimalleolar ankle fracture with mortise widening',
        icd10: 'S82.841A',
        procedure: 'Trauma ORIF',
        imaging: 'Mortise radiograph confirms 4mm medial clear space widening and lateral talar shift.',
        pathway: 'Ankle ORIF with syndesmotic stabilization and non-weight-bearing cast',
        tags: ['Ankle Trauma', 'ORIF'],
        lateralityPool: ['Right', 'Left'],
        ageRange: [21, 66],
      },
      {
        text: 'Midshaft displaced clavicle fracture with >2cm shortening',
        icd10: 'S42.021A',
        procedure: 'Trauma ORIF',
        imaging: 'AP clavicle film shows complete cortical displacement and butterfly fragment.',
        pathway: 'Anatomic pre-contoured plate fixation vs. sling immobilization follow-up',
        tags: ['Clavicle', 'Trauma'],
        lateralityPool: ['Left', 'Right'],
        ageRange: [22, 55],
      },
      {
        text: 'Non-displaced femoral neck stress fracture, tension-sided',
        icd10: 'S72.012A',
        procedure: 'Hip Replacement',
        imaging: 'Hip MRI reveals incomplete cortical break and marrow edema along superior neck.',
        pathway: 'Urgent cannulated screw fixation and protected crutch ambulation',
        tags: ['Femoral Neck', 'Urgent'],
        lateralityPool: ['Left', 'Right'],
        ageRange: [35, 79],
      },
    ],
  },
  {
    group: 'Tendinopathy',
    doctorIdx: [2, 0],
    diagnoses: [
      {
        text: 'Chronic mid-portion Achilles tendinopathy with focal thickening',
        icd10: 'M76.61',
        procedure: 'ACL Reconstruction',
        imaging: 'Musculoskeletal ultrasound shows 9mm fusiform thickening and neovascularity.',
        pathway: '12-week progressive eccentric/heavy slow resistance loading program',
        tags: ['Achilles', 'Rehab'],
        lateralityPool: ['Right', 'Left', 'Bilateral'],
        ageRange: [29, 64],
      },
      {
        text: 'Full-thickness degenerative rotator cuff (supraspinatus) tendinopathy',
        icd10: 'M75.121',
        procedure: 'Rotator Cuff',
        imaging: 'Shoulder MRI indicates 1.8cm tendon tear with minimal fatty atrophy.',
        pathway: 'Arthroscopic single-row cuff repair with 6-week sling protection',
        tags: ['Rotator Cuff', 'Arthroscopy'],
        lateralityPool: ['Right', 'Left'],
        ageRange: [41, 70],
      },
      {
        text: 'Refractory lateral epicondylitis (extensor carpi radialis brevis)',
        icd10: 'M77.11',
        procedure: 'Hand/Wrist',
        imaging: 'High-res ultrasound identifies partial intrasubstance tear at common extensor origin.',
        pathway: 'Isometric wrist extensor loading and counterforce brace protocol',
        tags: ['Elbow', 'Tendon'],
        lateralityPool: ['Right', 'Left'],
        ageRange: [33, 59],
      },
      {
        text: 'Proximal patellar tendinopathy (Blazina Stage III)',
        icd10: 'M76.52',
        procedure: 'ACL Reconstruction',
        imaging: 'MRI demonstrates inferior patellar pole signal change without rupture.',
        pathway: 'Biomechanical load modification and staged quad strengthening',
        tags: ['Patellar', 'Sports Med'],
        lateralityPool: ['Left', 'Right'],
        ageRange: [21, 46],
      },
    ],
  },
  {
    group: 'Carpal Tunnel Syndrome',
    doctorIdx: [0, 2],
    diagnoses: [
      {
        text: 'Moderate-to-severe carpal tunnel syndrome with nocturnal paresthesias',
        icd10: 'G56.01',
        procedure: 'Hand/Wrist',
        imaging: 'EMG/NCS confirms prolonged distal motor latency (5.4 ms) and slowed sensory velocity.',
        pathway: 'Mini-open carpal tunnel release under WALANT local anesthesia',
        tags: ['Carpal Tunnel', 'EMG Confirmed'],
        lateralityPool: ['Right', 'Left', 'Bilateral'],
        ageRange: [34, 71],
      },
      {
        text: 'Bilateral mild carpal tunnel syndrome, dominant hand predominant',
        icd10: 'G56.03',
        procedure: 'Hand/Wrist',
        imaging: 'Ultrasound cross-sectional area of median nerve measures 13 mm² at pisiform.',
        pathway: 'Neutral wrist night splinting and ergonomic tendon gliding exercises',
        tags: ['Carpal Tunnel', 'Splinting'],
        lateralityPool: ['Bilateral'],
        ageRange: [29, 63],
      },
      {
        text: 'Severe carpal tunnel syndrome with early thenar muscle atrophy',
        icd10: 'G56.02',
        procedure: 'Hand/Wrist',
        imaging: 'NCS reveals absent sensory nerve action potential and reduced CMAP amplitude.',
        pathway: 'Expedited endoscopic median nerve decompression and hand therapy',
        tags: ['Carpal Tunnel', 'Expedited'],
        lateralityPool: ['Left', 'Right'],
        ageRange: [45, 76],
      },
      {
        text: 'Recurrent carpal tunnel syndrome post-prior steroid injection',
        icd10: 'G56.01',
        procedure: 'Hand/Wrist',
        imaging: 'High-res nerve ultrasound shows persistent flattening under flexor retinaculum.',
        pathway: 'Surgical consultation for open decompression and scar neurolysis',
        tags: ['Median Nerve', 'Hand'],
        lateralityPool: ['Right', 'Left'],
        ageRange: [37, 68],
      },
    ],
  },
];

const STAGES: PatientStage[] = ['Intake', 'Pre-Op', 'Scheduled', 'In Surgery', 'Post-Op', 'Rehab', 'Discharged'];
const PRIORITIES: CasePriority[] = ['routine', 'routine', 'priority', 'priority', 'urgent'];
const APPROVAL_STATUSES: ApprovalStatus[] = ['approved', 'approved', 'pending', 'pending', 'revision_requested'];
const ROOMS = ['OR-1', 'OR-2', 'OR-3', 'OR-4', 'Suite A', 'Suite B', 'Physio Gym 1', 'Imaging Bay 2'];
const APT_TYPES: AppointmentType[] = ['Surgery', 'Pre-Op Consult', 'Follow-Up', 'Physio Session', 'Imaging Review'];
const REPORT_TYPES: ReportType[] = ['Imaging', 'Operative', 'EMG/NCS', 'Discharge Summary', 'Pathology'];

function pad(num: number, len = 3): string {
  return String(num).padStart(len, '0');
}

function deterministicDate(baseYear: number, baseMonth: number, dayOffset: number): string {
  const d = new Date(Date.UTC(baseYear, baseMonth - 1, 1 + dayOffset));
  return d.toISOString().slice(0, 10);
}

/**
 * Generates a deterministic, realistic 100-patient synthetic orthopaedic dataset
 * covering all 5 conditions and all 7 Firestore collections.
 * Using fixed IDs (`demo_pt_001`..`demo_pt_100`) guarantees idempotency (zero duplicates on re-run).
 */
export function buildDemoBundle(seedOwnerName = 'Clinic Director', seedOwnerId = 'clinic_admin'): DemoBundle {
  const patients: DemoBundle['patients'] = [];
  const clinicalCases: DemoBundle['clinicalCases'] = [];
  const aiAssessments: DemoBundle['aiAssessments'] = [];
  const doctorApprovals: DemoBundle['doctorApprovals'] = [];
  const appointments: DemoBundle['appointments'] = [];
  const reports: DemoBundle['reports'] = [];
  const notifications: DemoBundle['notifications'] = [];

  for (let i = 0; i < 100; i++) {
    const seq = i + 1;
    const conditionIndex = Math.floor(i / 20); // Exactly 20 patients per condition group
    const subIdx = i % 20;
    const tpl = TEMPLATES[conditionIndex];
    const diag = tpl.diagnoses[subIdx % tpl.diagnoses.length];

    const isFemale = (i * 7 + conditionIndex) % 2 === 0;
    const firstPool = isFemale ? FIRST_NAMES_F : FIRST_NAMES_M;
    const firstName = firstPool[(i * 3 + conditionIndex) % firstPool.length];
    const lastName = LAST_NAMES[(i * 5 + conditionIndex * 2) % LAST_NAMES.length];
    const fullName = `${firstName} ${lastName}`;

    const [minAge, maxAge] = diag.ageRange;
    const age = minAge + ((i * 11 + conditionIndex * 7) % (maxAge - minAge + 1));
    const sex: 'F' | 'M' = isFemale ? 'F' : 'M';

    const mrn = `DEMO-${1001 + i}`;
    const patientId = `demo_pt_${pad(seq)}`;
    const caseId = `demo_case_${pad(seq)}`;
    const assessmentId = `demo_ai_${pad(seq)}`;
    const approvalId = `demo_apr_${pad(seq)}`;

    const stage = STAGES[(i * 2 + subIdx) % STAGES.length];
    const priority: CasePriority =
      stage === 'In Surgery'
        ? 'urgent'
        : diag.tags.includes('Urgent')
          ? 'urgent'
          : PRIORITIES[(i + conditionIndex) % PRIORITIES.length];

    const basePain =
      stage === 'Discharged'
        ? 1
        : stage === 'Rehab'
          ? 2
          : stage === 'Post-Op'
            ? 3
            : priority === 'urgent'
              ? 8
              : 5;
    const painScore = Math.min(10, Math.max(0, basePain + ((i % 3) - 1)));
    const mobilityScore =
      stage === 'Discharged'
        ? 88 + (i % 10)
        : stage === 'Rehab'
          ? 74 + (i % 15)
          : stage === 'Post-Op'
            ? 62 + (i % 14)
            : Math.max(30, 72 - painScore * 4 + (i % 9));

    const docObj = DOCTORS[tpl.doctorIdx[i % tpl.doctorIdx.length]];
    const laterality = diag.lateralityPool[i % diag.lateralityPool.length];
    const severity: CaseSeverity = painScore >= 7 ? 'severe' : painScore >= 4 ? 'moderate' : 'mild';
    const riskLevel: RiskLevel = priority === 'urgent' || severity === 'severe' ? 'high' : severity === 'moderate' ? 'moderate' : 'low';
    const confidenceScore = 82 + ((i * 7 + conditionIndex * 3) % 16); // 82..97

    const caseStatus: CaseStatus =
      stage === 'Discharged'
        ? 'closed'
        : stage === 'Scheduled' || stage === 'Post-Op' || stage === 'Rehab'
          ? 'cleared'
          : priority === 'urgent'
            ? 'under_review'
            : 'active';

    const approvalStatus: ApprovalStatus =
      stage === 'Discharged' || stage === 'Post-Op' || stage === 'Rehab'
        ? 'approved'
        : APPROVAL_STATUSES[(i + conditionIndex) % APPROVAL_STATUSES.length];

    const onsetDate = deterministicDate(2026, 4, (i * 4) % 210);
    const nextFollowUp = deterministicDate(2026, 12, 28 + (i % 30));

    patients.push({
      id: patientId,
      mrn,
      fullName,
      age,
      sex,
      diagnosis: diag.text,
      procedureType: diag.procedure,
      conditionGroup: tpl.group,
      isDemo: true,
      stage,
      priority,
      painScore,
      mobilityScore: Math.min(100, mobilityScore),
      surgeonName: docObj.name,
      surgeonId: docObj.id,
      nextFollowUp,
      notes: `Synthetic demo record (${tpl.group}). ${laterality} side affected. Pathway: ${diag.pathway}.`,
      tags: diag.tags.slice(0, 3),
    });

    clinicalCases.push({
      id: caseId,
      patientId,
      patientName: fullName,
      mrn,
      conditionGroup: tpl.group,
      icd10Code: diag.icd10,
      laterality,
      severity,
      onsetDate,
      imagingSummary: diag.imaging,
      treatmentPlan: diag.pathway,
      status: caseStatus,
      isDemo: true,
    });

    aiAssessments.push({
      id: assessmentId,
      patientId,
      caseId,
      conditionGroup: tpl.group,
      riskLevel,
      confidenceScore,
      recommendedPathway: diag.pathway,
      triageSummary: `Demo triage summary for ${tpl.group} (${severity} severity, ${painScore}/10 pain). Suggests ${riskLevel === 'high' ? 'expedited surgical review' : 'standard clinical pathway'}.`,
      modelVersion: 'demo-synthetic-v1',
      isDemo: true,
    });

    doctorApprovals.push({
      id: approvalId,
      patientId,
      caseId,
      assessmentId,
      patientName: fullName,
      conditionGroup: tpl.group,
      reviewerName: docObj.name,
      reviewerId: docObj.id,
      status: approvalStatus,
      decisionNote:
        approvalStatus === 'approved'
          ? 'Reviewed imaging and clinical presentation; pathway approved for demo tracking.'
          : approvalStatus === 'revision_requested'
            ? 'Requested repeat weight-bearing imaging before confirming final operative slot.'
            : 'Awaiting attending physician review and sign-off.',
      decidedAt: approvalStatus === 'pending' ? '' : deterministicDate(2026, 12, 10 + (i % 18)),
      isDemo: true,
    });

    // 40 deterministic appointments linked to first 40 patients
    if (i < 40) {
      const hour = 7 + (i % 9);
      const minute = i % 2 === 0 ? '00' : '30';
      const dateStr = deterministicDate(2026, 12, 28 + Math.floor(i / 4));
      const aptStatus: AppointmentStatus =
        i % 7 === 0 ? 'completed' : i % 6 === 0 ? 'in_progress' : i % 11 === 0 ? 'cancelled' : 'confirmed';
      appointments.push({
        id: `demo_apt_${pad(seq)}`,
        patientId,
        patientName: fullName,
        mrn,
        procedureTitle: `${tpl.group} — ${diag.procedure}`,
        appointmentType: APT_TYPES[i % APT_TYPES.length],
        room: ROOMS[i % ROOMS.length],
        clinicianName: docObj.name,
        clinicianId: docObj.id,
        scheduledStart: `${dateStr}T${String(hour).padStart(2, '0')}:${minute}`,
        durationMinutes: APT_TYPES[i % APT_TYPES.length] === 'Surgery' ? 150 : 40,
        status: aptStatus,
        notes: `Demo appointment linked to ${caseId} (${laterality}).`,
      });
    }

    // 25 deterministic clinical reports (5 per condition)
    if (subIdx < 5) {
      const rIdx = reports.length + 1;
      const rType: ReportType =
        tpl.group === 'Carpal Tunnel Syndrome'
          ? 'EMG/NCS'
          : REPORT_TYPES[rIdx % REPORT_TYPES.length];
      reports.push({
        id: `demo_rpt_${pad(rIdx)}`,
        patientId,
        caseId,
        patientName: fullName,
        title: `${rType} Report — ${tpl.group}`,
        reportType: rType,
        status: rIdx % 4 === 0 ? 'draft' : rIdx % 2 === 0 ? 'reviewed' : 'final',
        summary: `${diag.imaging} Recommended: ${diag.pathway}.`,
        authoredBy: docObj.name,
        reportDate: deterministicDate(2026, 12, 5 + (rIdx % 22)),
        isDemo: true,
      });
    }

    // 20 deterministic notifications (4 per condition)
    if (subIdx < 4) {
      const nIdx = notifications.length + 1;
      const sev: NotificationSeverity =
        approvalStatus === 'pending' && priority === 'urgent'
          ? 'urgent'
          : approvalStatus === 'revision_requested'
            ? 'warning'
            : 'info';
      notifications.push({
        id: `demo_ntf_${pad(nIdx)}`,
        patientId,
        title:
          sev === 'urgent'
            ? `Urgent approval needed: ${fullName}`
            : sev === 'warning'
              ? `Revision requested: ${tpl.group} case`
              : `New ${tpl.group} demo report ready`,
        message: `${mrn} (${tpl.group}) assigned to ${docObj.name}. Stage: ${stage}.`,
        severity: sev,
        read: nIdx > 11,
        category: sev === 'urgent' ? 'Approval' : sev === 'warning' ? 'Imaging' : 'Clinical Update',
        createdLabel: `${(nIdx % 9) + 1}h ago`,
        isDemo: true,
      });
    }
  }

  const outcomes: DemoBundle['outcomes'] = [
    { id: 'out_202607', period: '2026-07', label: 'Jul 2026', surgeriesCompleted: 118, avgRecoveryScore: 81.2, readmissionRate: 2.9, avgWaitDays: 19, patientSatisfaction: 91.4, orUtilization: 78, clinicRevenueK: 1420 },
    { id: 'out_202608', period: '2026-08', label: 'Aug 2026', surgeriesCompleted: 126, avgRecoveryScore: 82.8, readmissionRate: 2.6, avgWaitDays: 17, patientSatisfaction: 92.1, orUtilization: 81, clinicRevenueK: 1515 },
    { id: 'out_202609', period: '2026-09', label: 'Sep 2026', surgeriesCompleted: 134, avgRecoveryScore: 84.1, readmissionRate: 2.2, avgWaitDays: 16, patientSatisfaction: 93.0, orUtilization: 84, clinicRevenueK: 1640 },
    { id: 'out_202610', period: '2026-10', label: 'Oct 2026', surgeriesCompleted: 141, avgRecoveryScore: 85.4, readmissionRate: 2.0, avgWaitDays: 14, patientSatisfaction: 93.8, orUtilization: 86, clinicRevenueK: 1735 },
    { id: 'out_202611', period: '2026-11', label: 'Nov 2026', surgeriesCompleted: 149, avgRecoveryScore: 86.2, readmissionRate: 1.8, avgWaitDays: 13, patientSatisfaction: 94.5, orUtilization: 88, clinicRevenueK: 1850 },
    { id: 'out_202612', period: '2026-12', label: 'Dec 2026', surgeriesCompleted: 158, avgRecoveryScore: 87.9, readmissionRate: 1.6, avgWaitDays: 11, patientSatisfaction: 95.3, orUtilization: 91, clinicRevenueK: 1980 },
  ];

  const tasks: DemoBundle['tasks'] = [
    { id: 'demo_tsk_001', title: 'Review pending Osteoarthritis TKA approvals', patientId: patients[0].id, patientName: patients[0].fullName, category: 'Pre-Op', priority: 'high', status: 'open', assigneeName: DOCTORS[0].name, assigneeId: DOCTORS[0].id, dueDate: '2026-12-30' },
    { id: 'demo_tsk_002', title: 'Verify lumbar MRI alignment for sciatica cohort', patientId: patients[20].id, patientName: patients[20].fullName, category: 'Imaging', priority: 'high', status: 'in_progress', assigneeName: DOCTORS[1].name, assigneeId: DOCTORS[1].id, dueDate: '2026-12-29' },
    { id: 'demo_tsk_003', title: 'Confirm ORIF volar plate inventory kits', patientId: patients[40].id, patientName: patients[40].fullName, category: 'Pre-Op', priority: 'medium', status: 'open', assigneeName: DOCTORS[1].name, assigneeId: DOCTORS[1].id, dueDate: '2026-12-31' },
    { id: 'demo_tsk_004', title: 'Update Achilles eccentric rehab loading logs', patientId: patients[60].id, patientName: patients[60].fullName, category: 'Rehab', priority: 'medium', status: 'open', assigneeName: DOCTORS[2].name, assigneeId: DOCTORS[2].id, dueDate: '2027-01-02' },
    { id: 'demo_tsk_005', title: 'Sign off EMG/NCS carpal tunnel reports', patientId: patients[80].id, patientName: patients[80].fullName, category: 'Discharge', priority: 'low', status: 'done', assigneeName: seedOwnerName, assigneeId: seedOwnerId, dueDate: '2026-12-28' },
  ];

  return {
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
}

export function getDemoDocumentIds(): Record<
  'patients' | 'clinicalCases' | 'aiAssessments' | 'doctorApprovals' | 'appointments' | 'reports' | 'notifications' | 'tasks',
  string[]
> {
  return {
    patients: Array.from({ length: 100 }, (_, i) => `demo_pt_${pad(i + 1)}`),
    clinicalCases: Array.from({ length: 100 }, (_, i) => `demo_case_${pad(i + 1)}`),
    aiAssessments: Array.from({ length: 100 }, (_, i) => `demo_ai_${pad(i + 1)}`),
    doctorApprovals: Array.from({ length: 100 }, (_, i) => `demo_apr_${pad(i + 1)}`),
    appointments: Array.from({ length: 40 }, (_, i) => `demo_apt_${pad(i + 1)}`),
    reports: Array.from({ length: 25 }, (_, i) => `demo_rpt_${pad(i + 1)}`),
    notifications: Array.from({ length: 20 }, (_, i) => `demo_ntf_${pad(i + 1)}`),
    tasks: Array.from({ length: 5 }, (_, i) => `demo_tsk_${pad(i + 1)}`),
  };
}
