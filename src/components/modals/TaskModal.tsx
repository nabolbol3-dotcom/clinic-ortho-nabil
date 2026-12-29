import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useClinic } from '../../context/ClinicContext';
import { TASK_CATEGORIES, TASK_PRIORITIES } from '../../lib/constants';
import { parseFirestoreErrorMessage } from '../../lib/firebase';
import { validateTaskInput } from '../../lib/validation';
import { createTask } from '../../services/clinicService';
import type { TaskCategory, TaskPriority } from '../../types/clinical';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input, Label, SelectField } from '../ui/input';

interface TaskModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TaskModal({ open, onOpenChange }: TaskModalProps) {
  const { user, profile } = useAuth();
  const { activeClinicId, patients, members } = useClinic();

  const [title, setTitle] = useState('');
  const [patientId, setPatientId] = useState('');
  const [patientName, setPatientName] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Pre-Op');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [assigneeId, setAssigneeId] = useState('');
  const [assigneeName, setAssigneeName] = useState('');
  const [dueDate, setDueDate] = useState('2026-12-31');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setTitle('');
    setPatientId('');
    setPatientName('');
    setCategory('Pre-Op');
    setPriority('medium');
    const firstMember = members[0];
    setAssigneeId(firstMember?.userId ?? user?.uid ?? 'unassigned');
    setAssigneeName(firstMember?.displayName ?? profile?.displayName ?? 'Team Member');
    setDueDate('2026-12-31');
  }, [open, members, user?.uid, profile?.displayName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeClinicId) return;
    const err = validateTaskInput({ title, assigneeName });
    if (err) {
      setFormError(err);
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await createTask(
        activeClinicId,
        {
          title,
          patientId,
          patientName,
          category,
          priority,
          status: 'open',
          assigneeName,
          assigneeId: assigneeId || user.uid,
          dueDate,
        },
        user.uid,
      );
      toast.success('Care task added.');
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
          <DialogTitle>New care coordination task</DialogTitle>
          <DialogDescription>Assign pre-op clearances, imaging checks, or discharge tasks to your clinic team.</DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
              {formError}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="tsk-title">Task description</Label>
            <Input
              id="tsk-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Confirm MRI contrast clearance before OR-3"
              maxLength={160}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tsk-patient">Linked patient (optional)</Label>
              <SelectField
                id="tsk-patient"
                value={patientId}
                onChange={(e) => {
                  const p = patients.find((x) => x.id === e.target.value);
                  setPatientId(e.target.value);
                  setPatientName(p?.fullName ?? '');
                }}
              >
                <option value="">General clinic task</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.mrn})
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tsk-due">Due date</Label>
              <Input
                id="tsk-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="font-[var(--font-mono)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="tsk-cat">Category</Label>
              <SelectField
                id="tsk-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
              >
                {TASK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tsk-priority">Priority</Label>
              <SelectField
                id="tsk-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tsk-assignee">Assignee</Label>
              {members.length > 0 ? (
                <SelectField
                  id="tsk-assignee"
                  value={assigneeId}
                  onChange={(e) => {
                    const m = members.find((x) => x.userId === e.target.value);
                    setAssigneeId(e.target.value);
                    if (m) setAssigneeName(m.displayName);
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
                  id="tsk-assignee"
                  value={assigneeName}
                  onChange={(e) => setAssigneeName(e.target.value)}
                />
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Create task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
