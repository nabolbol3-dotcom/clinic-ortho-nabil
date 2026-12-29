import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useClinic } from '../../context/ClinicContext';
import { CASE_PRIORITIES, PATIENT_STAGES, PROCEDURE_TYPES } from '../../lib/constants';
import { parseFirestoreErrorMessage } from '../../lib/firebase';
import { normalizeCode, validatePatientInput } from '../../lib/validation';
import { createPatient, updatePatient } from '../../services/clinicService';
import type { CasePriority, PatientCase, PatientStage, ProcedureType } from '../../types/clinical';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input, Label, SelectField, Textarea } from '../ui/input';

interface PatientModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingPatient?: PatientCase | null;
}

export function PatientModal({ open, onOpenChange, editingPatient }: PatientModalProps) {
  const { user, profile } = useAuth();
  const { activeClinicId, members, isPhysioOnly, effectiveRole } = useClinic();

  const [mrn, setMrn] = useState('');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState(55);
  const [sex, setSex] = useState<'F' | 'M' | 'Other'>('F');
  const [diagnosis, setDiagnosis] = useState('');
  const [procedureType, setProcedureType] = useState<ProcedureType>('Total Knee');
  const [stage, setStage] = useState<PatientStage>('Intake');
  const [priority, setPriority] = useState<CasePriority>('routine');
  const [painScore, setPainScore] = useState(5);
  const [mobilityScore, setMobilityScore] = useState(60);
  const [surgeonName, setSurgeonName] = useState('');
  const [surgeonId, setSurgeonId] = useState('');
  const [nextFollowUp, setNextFollowUp] = useState('');
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const surgeons = members.filter((m) => m.role === 'surgeon' || m.role === 'clinic_admin');

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (editingPatient) {
      setMrn(editingPatient.mrn);
      setFullName(editingPatient.fullName);
      setAge(editingPatient.age);
      setSex(editingPatient.sex);
      setDiagnosis(editingPatient.diagnosis);
      setProcedureType(editingPatient.procedureType);
      setStage(editingPatient.stage);
      setPriority(editingPatient.priority);
      setPainScore(editingPatient.painScore);
      setMobilityScore(editingPatient.mobilityScore);
      setSurgeonName(editingPatient.surgeonName);
      setSurgeonId(editingPatient.surgeonId);
      setNextFollowUp(editingPatient.nextFollowUp);
      setTags(editingPatient.tags.join(', '));
      setNotes(editingPatient.notes);
    } else {
      const randNum = Math.floor(1000 + Math.random() * 8999);
      const defaultSurgeon = surgeons[0];
      setMrn(`OR-${randNum}`);
      setFullName('');
      setAge(55);
      setSex('F');
      setDiagnosis('');
      setProcedureType('Total Knee');
      setStage('Intake');
      setPriority('routine');
      setPainScore(5);
      setMobilityScore(60);
      setSurgeonName(defaultSurgeon?.displayName || profile?.displayName || 'Attending Surgeon');
      setSurgeonId(defaultSurgeon?.userId || user?.uid || 'unassigned');
      setNextFollowUp('2027-01-08');
      setTags('');
      setNotes('');
    }
  }, [open, editingPatient, profile?.displayName, user?.uid]);

  const locked = Boolean(editingPatient && editingPatient.stage === 'Discharged' && effectiveRole !== 'super_admin');
  const fieldsRestricted = Boolean(editingPatient && isPhysioOnly);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeClinicId) return;

    const err = validatePatientInput({
      mrn,
      fullName,
      age,
      diagnosis,
      painScore,
      mobilityScore,
      surgeonName,
      notes,
    });
    if (err) {
      setFormError(err);
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (editingPatient) {
        await updatePatient(
          activeClinicId,
          editingPatient.id,
          {
            mrn: normalizeCode(mrn, 32),
            fullName,
            age,
            sex,
            diagnosis,
            procedureType,
            stage,
            priority,
            painScore,
            mobilityScore,
            surgeonName,
            surgeonId: surgeonId || user.uid,
            nextFollowUp,
            notes,
            tags,
          },
          isPhysioOnly,
        );
        toast.success('Patient record updated.');
      } else {
        await createPatient(
          activeClinicId,
          {
            mrn: normalizeCode(mrn, 32),
            fullName,
            age,
            sex,
            diagnosis,
            procedureType,
            stage,
            priority,
            painScore,
            mobilityScore,
            surgeonName,
            surgeonId: surgeonId || user.uid,
            nextFollowUp,
            notes,
            tags,
          },
          user.uid,
        );
        toast.success('Patient case added.');
      }
      onOpenChange(false);
    } catch (error) {
      setFormError(parseFirestoreErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editingPatient ? `Edit case · ${editingPatient.mrn}` : 'Register new patient case'}</DialogTitle>
          <DialogDescription>
            {locked
              ? 'This case is discharged and locked for non-admin modifications.'
              : fieldsRestricted
                ? 'As Rehabilitation Lead, you can update recovery stage, pain score, mobility score, follow-up date, and clinical notes.'
                : 'Changes sync in real time with Cloud Firestore across your clinic team.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="pt-mrn">MRN</Label>
              <Input
                id="pt-mrn"
                value={mrn}
                onChange={(e) => setMrn(e.target.value.toUpperCase())}
                className="font-[var(--font-mono)]"
                maxLength={32}
                disabled={locked || fieldsRestricted}
                required
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="pt-name">Full name</Label>
              <Input
                id="pt-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Elena Rostova"
                maxLength={100}
                disabled={locked || fieldsRestricted}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="pt-age">Age</Label>
                <Input
                  id="pt-age"
                  type="number"
                  min={0}
                  max={125}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="font-[var(--font-mono)] tabular-nums"
                  disabled={locked || fieldsRestricted}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pt-sex">Sex</Label>
                <SelectField
                  id="pt-sex"
                  value={sex}
                  onChange={(e) => setSex(e.target.value as 'F' | 'M' | 'Other')}
                  disabled={locked || fieldsRestricted}
                >
                  <option value="F">F</option>
                  <option value="M">M</option>
                  <option value="Other">Other</option>
                </SelectField>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pt-diagnosis">Primary diagnosis</Label>
            <Input
              id="pt-diagnosis"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="e.g. Right medial knee osteoarthritis, Grade IV"
              maxLength={160}
              disabled={locked || fieldsRestricted}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="pt-proc">Procedure</Label>
              <SelectField
                id="pt-proc"
                value={procedureType}
                onChange={(e) => setProcedureType(e.target.value as ProcedureType)}
                disabled={locked || fieldsRestricted}
              >
                {PROCEDURE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pt-stage">Care stage</Label>
              <SelectField
                id="pt-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as PatientStage)}
                disabled={locked}
              >
                {PATIENT_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pt-priority">Priority</Label>
              <SelectField
                id="pt-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as CasePriority)}
                disabled={locked || fieldsRestricted}
              >
                {CASE_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="pt-pain">Pain score (0–10)</Label>
              <Input
                id="pt-pain"
                type="number"
                min={0}
                max={10}
                value={painScore}
                onChange={(e) => setPainScore(Number(e.target.value))}
                className="font-[var(--font-mono)] tabular-nums"
                disabled={locked}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pt-mobility">Mobility score (0–100)</Label>
              <Input
                id="pt-mobility"
                type="number"
                min={0}
                max={100}
                value={mobilityScore}
                onChange={(e) => setMobilityScore(Number(e.target.value))}
                className="font-[var(--font-mono)] tabular-nums"
                disabled={locked}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pt-followup">Next follow-up</Label>
              <Input
                id="pt-followup"
                type="date"
                value={nextFollowUp}
                onChange={(e) => setNextFollowUp(e.target.value)}
                className="font-[var(--font-mono)]"
                disabled={locked}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pt-surgeon">Attending surgeon</Label>
              {surgeons.length > 0 && !fieldsRestricted ? (
                <SelectField
                  id="pt-surgeon"
                  value={surgeonId}
                  onChange={(e) => {
                    const m = surgeons.find((x) => x.userId === e.target.value);
                    setSurgeonId(e.target.value);
                    if (m) setSurgeonName(m.displayName);
                  }}
                  disabled={locked}
                >
                  {surgeons.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.displayName}
                    </option>
                  ))}
                </SelectField>
              ) : (
                <Input
                  id="pt-surgeon"
                  value={surgeonName}
                  onChange={(e) => setSurgeonName(e.target.value)}
                  disabled={locked || fieldsRestricted}
                />
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pt-tags">Tags (comma-separated, max 6)</Label>
              <Input
                id="pt-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="Robotic TKA, Fast-Track"
                disabled={locked || fieldsRestricted}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pt-notes">Clinical notes</Label>
            <Textarea
              id="pt-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Intraoperative plan, rehab progress, clearance status..."
              maxLength={1200}
              rows={3}
              disabled={locked}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            {!locked && (
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingPatient ? 'Save case' : 'Register patient'}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
