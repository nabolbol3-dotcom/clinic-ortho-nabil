import React, { useState } from 'react';
import { CalendarDays, CheckCircle2, FileText, Loader2, RotateCcw, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useClinic } from '../../context/ClinicContext';
import { PRIORITY_META, STAGE_COLORS } from '../../lib/constants';
import { parseFirestoreErrorMessage } from '../../lib/firebase';
import { formatShortDate, formatTime } from '../../lib/utils';
import { updateDoctorApprovalDecision } from '../../services/clinicService';
import type { ApprovalStatus, PatientCase } from '../../types/clinical';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Textarea } from '../ui/input';

interface PatientDetailModalProps {
  patient: PatientCase | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (patient: PatientCase) => void;
}

const APPROVAL_LABELS: Record<ApprovalStatus, { label: string; className: string }> = {
  approved: { label: 'Approved', className: 'text-emerald-700 dark:text-emerald-400' },
  pending: { label: 'Pending Review', className: 'text-amber-700 dark:text-amber-400' },
  revision_requested: { label: 'Revision Requested', className: 'text-rose-700 dark:text-rose-400' },
};

export function PatientDetailModal({ patient, open, onOpenChange, onEdit }: PatientDetailModalProps) {
  const { user, profile } = useAuth();
  const {
    activeClinicId,
    clinicalCases,
    aiAssessments,
    doctorApprovals,
    appointments,
    reports,
    notifications,
    canManageClinic,
    effectiveRole,
  } = useClinic();

  const [decisionNote, setDecisionNote] = useState('');
  const [updatingApproval, setUpdatingApproval] = useState(false);

  if (!patient) return null;

  const linkedCase = clinicalCases.find((c) => c.patientId === patient.id);
  const linkedAi = aiAssessments.find((a) => a.patientId === patient.id);
  const linkedApproval = doctorApprovals.find((a) => a.patientId === patient.id);
  const linkedAppointments = appointments.filter((a) => a.patientId === patient.id);
  const linkedReports = reports.filter((r) => r.patientId === patient.id);
  const linkedNotifications = notifications.filter((n) => n.patientId === patient.id);

  const canDecideApproval = canManageClinic || effectiveRole === 'surgeon';
  const prio = PRIORITY_META[patient.priority];

  const handleApproval = async (status: ApprovalStatus) => {
    if (!activeClinicId || !linkedApproval || !user) return;
    setUpdatingApproval(true);
    try {
      await updateDoctorApprovalDecision(
        activeClinicId,
        linkedApproval.id,
        status,
        decisionNote.trim() ||
          (status === 'approved'
            ? 'Reviewed and approved clinical pathway.'
            : 'Requested updated imaging prior to sign-off.'),
        {
          uid: user.uid,
          name: profile?.displayName || user.displayName || 'Attending Surgeon',
        },
      );
      setDecisionNote('');
      toast.success(status === 'approved' ? 'Case approved.' : 'Revision requested.');
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    } finally {
      setUpdatingApproval(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle>{patient.fullName}</DialogTitle>
            {patient.isDemo && (
              <span className="font-[var(--font-mono)] text-[10px] font-medium uppercase tracking-wider text-amber-700 dark:text-amber-400">
                Demo Record
              </span>
            )}
          </div>
          <DialogDescription>
            <span className="font-[var(--font-mono)]">{patient.mrn}</span> · {patient.age}y {patient.sex} ·{' '}
            {patient.conditionGroup || patient.procedureType} ·{' '}
            <span className={STAGE_COLORS[patient.stage]}>{patient.stage}</span> ·{' '}
            <span className={prio.textClass}>{prio.label}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 text-sm">
          {/* Core Metrics Row */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 border-y border-[var(--border-subtle)] py-3">
            <div>
              <p className="text-[11px] text-[var(--text-muted)]">Attending Surgeon</p>
              <p className="mt-0.5 text-[13px] font-medium text-[var(--text-primary)]">{patient.surgeonName}</p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--text-muted)]">Pain Score</p>
              <p className="mt-0.5 font-[var(--font-mono)] text-[13px] font-medium tabular-nums text-[var(--text-primary)]">
                {patient.painScore}/10
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--text-muted)]">Mobility Score</p>
              <p className="mt-0.5 font-[var(--font-mono)] text-[13px] font-medium tabular-nums text-[var(--text-primary)]">
                {patient.mobilityScore}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--text-muted)]">Next Follow-Up</p>
              <p className="mt-0.5 font-[var(--font-mono)] text-[13px] font-medium tabular-nums text-[var(--text-primary)]">
                {patient.nextFollowUp || '—'}
              </p>
            </div>
          </div>

          {/* Primary Diagnosis & Notes */}
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">Primary Diagnosis</p>
            <p className="mt-1 text-[13px] text-[var(--text-secondary)]">{patient.diagnosis}</p>
            {patient.notes && (
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">{patient.notes}</p>
            )}
          </div>

          {/* Clinical Case Record */}
          {linkedCase && (
            <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">Clinical Case</p>
                <span className="font-[var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                  {linkedCase.icd10Code} · {linkedCase.laterality} · {linkedCase.severity}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                <strong className="font-medium text-[var(--text-primary)]">Imaging:</strong> {linkedCase.imagingSummary}
              </p>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                <strong className="font-medium text-[var(--text-primary)]">Treatment Plan:</strong> {linkedCase.treatmentPlan}
              </p>
            </div>
          )}

          {/* Synthetic AI Assessment */}
          {linkedAi && (
            <div className="rounded-md bg-[var(--surface-muted)]/70 p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Synthetic Triage Assessment
                </p>
                <span className="font-[var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                  Risk: {linkedAi.riskLevel.toUpperCase()} · {linkedAi.confidenceScore}% conf. · {linkedAi.modelVersion}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{linkedAi.triageSummary}</p>
              <p className="text-xs text-[var(--text-muted)]">
                Pathway: {linkedAi.recommendedPathway}
              </p>
            </div>
          )}

          {/* Doctor Approval Workflow */}
          {linkedApproval && (
            <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">Doctor Approval Status</p>
                <span className={`text-xs font-semibold ${APPROVAL_LABELS[linkedApproval.status].className}`}>
                  {APPROVAL_LABELS[linkedApproval.status].label}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Reviewer: {linkedApproval.reviewerName}
                {linkedApproval.decidedAt && (
                  <> · Decided <span className="font-[var(--font-mono)]">{linkedApproval.decidedAt}</span></>
                )}
              </p>
              <p className="text-xs text-[var(--text-muted)]">{linkedApproval.decisionNote}</p>

              {canDecideApproval && (
                <div className="space-y-2 pt-1">
                  <Textarea
                    value={decisionNote}
                    onChange={(e) => setDecisionNote(e.target.value)}
                    placeholder="Optional physician review note..."
                    rows={2}
                    maxLength={600}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => void handleApproval('approved')}
                      disabled={updatingApproval}
                    >
                      {updatingApproval ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      Approve pathway
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleApproval('revision_requested')}
                      disabled={updatingApproval}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Request revision
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Linked Appointments, Reports & Notifications */}
          {(linkedAppointments.length > 0 || linkedReports.length > 0 || linkedNotifications.length > 0) && (
            <div className="border-t border-[var(--border-subtle)] pt-4 space-y-4">
              {linkedAppointments.length > 0 && (
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <CalendarDays className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    Appointments ({linkedAppointments.length})
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {linkedAppointments.map((a) => (
                      <div key={a.id} className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span className="truncate">{a.procedureTitle} · {a.room}</span>
                        <span className="font-[var(--font-mono)] text-[var(--text-muted)] shrink-0 ml-2">
                          {formatShortDate(a.scheduledStart)} {formatTime(a.scheduledStart)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {linkedReports.length > 0 && (
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <FileText className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    Clinical Reports ({linkedReports.length})
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {linkedReports.map((r) => (
                      <div key={r.id} className="text-xs">
                        <p className="font-medium text-[var(--text-primary)]">
                          {r.title} <span className="font-normal text-[var(--text-muted)]">· {r.status} · {r.reportDate}</span>
                        </p>
                        <p className="text-[var(--text-muted)]">{r.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {linkedNotifications.length > 0 && (
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <ShieldAlert className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    Alerts ({linkedNotifications.length})
                  </p>
                  <div className="mt-2 space-y-1">
                    {linkedNotifications.map((n) => (
                      <p key={n.id} className="text-xs text-[var(--text-secondary)]">
                        <span className="font-medium text-[var(--text-primary)]">{n.title}:</span> {n.message}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            onClick={() => {
              onOpenChange(false);
              onEdit(patient);
            }}
          >
            Edit patient record
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
