import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useClinic } from '../../context/ClinicContext';
import { APPOINTMENT_TYPES, ROOM_OPTIONS } from '../../lib/constants';
import { parseFirestoreErrorMessage } from '../../lib/firebase';
import { normalizeCode, validateAppointmentInput } from '../../lib/validation';
import { createAppointment } from '../../services/clinicService';
import type { AppointmentType } from '../../types/clinical';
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

interface AppointmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AppointmentModal({ open, onOpenChange }: AppointmentModalProps) {
  const { user, profile } = useAuth();
  const { activeClinicId, patients, members } = useClinic();

  const [patientId, setPatientId] = useState('');
  const [patientName, setPatientName] = useState('');
  const [mrn, setMrn] = useState('');
  const [procedureTitle, setProcedureTitle] = useState('');
  const [appointmentType, setAppointmentType] = useState<AppointmentType>('Surgery');
  const [room, setRoom] = useState('OR-1');
  const [clinicianId, setClinicianId] = useState('');
  const [clinicianName, setClinicianName] = useState('');
  const [scheduledStart, setScheduledStart] = useState('2026-12-30T08:00');
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    const firstPatient = patients[0];
    const firstMember = members[0];
    setPatientId(firstPatient?.id ?? '');
    setPatientName(firstPatient?.fullName ?? '');
    setMrn(firstPatient?.mrn ?? 'OR-1001');
    setProcedureTitle('');
    setAppointmentType('Surgery');
    setRoom('OR-1');
    setClinicianId(firstMember?.userId ?? user?.uid ?? 'unassigned');
    setClinicianName(firstMember?.displayName ?? profile?.displayName ?? 'Attending Clinician');
    setScheduledStart('2026-12-30T08:00');
    setDurationMinutes(90);
    setNotes('');
  }, [open, patients, members, user?.uid, profile?.displayName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeClinicId) return;

    const err = validateAppointmentInput({
      patientName,
      mrn,
      procedureTitle,
      room,
      clinicianName,
      scheduledStart,
      durationMinutes,
      notes,
    });
    if (err) {
      setFormError(err);
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      await createAppointment(
        activeClinicId,
        {
          patientId,
          patientName,
          mrn: normalizeCode(mrn, 32),
          procedureTitle,
          appointmentType,
          room,
          clinicianName,
          clinicianId: clinicianId || user.uid,
          scheduledStart,
          durationMinutes,
          status: 'confirmed',
          notes,
        },
        user.uid,
      );
      toast.success('Appointment scheduled.');
      onOpenChange(false);
    } catch (error) {
      setFormError(parseFirestoreErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule procedure or visit</DialogTitle>
          <DialogDescription>Book an operating room slot, pre-op consult, or physiotherapy session.</DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
              {formError}
            </div>
          )}

          {patients.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="apt-existing">Select patient from registry</Label>
              <SelectField
                id="apt-existing"
                value={patientId}
                onChange={(e) => {
                  const p = patients.find((x) => x.id === e.target.value);
                  setPatientId(e.target.value);
                  if (p) {
                    setPatientName(p.fullName);
                    setMrn(p.mrn);
                  }
                }}
              >
                <option value="">Custom / walk-in patient</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.mrn})
                  </option>
                ))}
              </SelectField>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="apt-patient">Patient name</Label>
              <Input
                id="apt-patient"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="apt-mrn">MRN</Label>
              <Input
                id="apt-mrn"
                value={mrn}
                onChange={(e) => setMrn(e.target.value.toUpperCase())}
                className="font-[var(--font-mono)]"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="apt-title">Procedure / visit title</Label>
            <Input
              id="apt-title"
              value={procedureTitle}
              onChange={(e) => setProcedureTitle(e.target.value)}
              placeholder="e.g. Right Robotic Total Knee Arthroplasty"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="apt-type">Type</Label>
              <SelectField
                id="apt-type"
                value={appointmentType}
                onChange={(e) => setAppointmentType(e.target.value as AppointmentType)}
              >
                {APPOINTMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="apt-room">Room / suite</Label>
              <SelectField id="apt-room" value={room} onChange={(e) => setRoom(e.target.value)}>
                {ROOM_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="apt-duration">Duration (min)</Label>
              <Input
                id="apt-duration"
                type="number"
                min={15}
                max={600}
                step={15}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="font-[var(--font-mono)] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="apt-start">Date &amp; start time</Label>
              <Input
                id="apt-start"
                type="datetime-local"
                value={scheduledStart}
                onChange={(e) => setScheduledStart(e.target.value)}
                className="font-[var(--font-mono)]"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="apt-clinician">Lead clinician</Label>
              {members.length > 0 ? (
                <SelectField
                  id="apt-clinician"
                  value={clinicianId}
                  onChange={(e) => {
                    const m = members.find((x) => x.userId === e.target.value);
                    setClinicianId(e.target.value);
                    if (m) setClinicianName(m.displayName);
                  }}
                >
                  {members.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.displayName}
                    </option>
                  ))}
                </SelectField>
              ) : (
                <Input
                  id="apt-clinician"
                  value={clinicianName}
                  onChange={(e) => setClinicianName(e.target.value)}
                />
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="apt-notes">Preparation notes</Label>
            <Textarea
              id="apt-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              maxLength={600}
              placeholder="Equipment, implant sizing, anesthesia clearance..."
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm slot
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
