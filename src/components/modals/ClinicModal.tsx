import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useClinic } from '../../context/ClinicContext';
import { parseFirestoreErrorMessage } from '../../lib/firebase';
import { normalizeCode, validateClinicInput } from '../../lib/validation';
import { createClinicWithAdmin, updateClinic } from '../../services/clinicService';
import type { Clinic, ClinicStatus } from '../../types/clinical';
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

interface ClinicModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingClinic?: Clinic | null;
}

export function ClinicModal({ open, onOpenChange, editingClinic }: ClinicModalProps) {
  const { user, profile } = useAuth();
  const { refreshClinics } = useClinic();

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [city, setCity] = useState('');
  const [specialtyFocus, setSpecialtyFocus] = useState('Joint Reconstruction & Spine');
  const [operatingRooms, setOperatingRooms] = useState(6);
  const [activeSurgeons, setActiveSurgeons] = useState(8);
  const [bedCapacity, setBedCapacity] = useState(40);
  const [status, setStatus] = useState<ClinicStatus>('active');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFormError(null);
      if (editingClinic) {
        setName(editingClinic.name);
        setCode(editingClinic.code);
        setCity(editingClinic.city);
        setSpecialtyFocus(editingClinic.specialtyFocus);
        setOperatingRooms(editingClinic.operatingRooms);
        setActiveSurgeons(editingClinic.activeSurgeons);
        setBedCapacity(editingClinic.bedCapacity);
        setStatus(editingClinic.status);
      } else {
        setName('');
        setCode('');
        setCity('');
        setSpecialtyFocus('Joint Reconstruction & Sports Medicine');
        setOperatingRooms(6);
        setActiveSurgeons(8);
        setBedCapacity(40);
        setStatus('active');
      }
    }
  }, [open, editingClinic]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const err = validateClinicInput({
      name,
      code,
      city,
      specialtyFocus,
      operatingRooms,
      activeSurgeons,
      bedCapacity,
    });
    if (err) {
      setFormError(err);
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (editingClinic) {
        await updateClinic(editingClinic.id, {
          name,
          code: normalizeCode(code, 20),
          city,
          specialtyFocus,
          operatingRooms,
          activeSurgeons,
          bedCapacity,
          status,
        });
        await refreshClinics(editingClinic.id);
        toast.success('Facility updated.');
      } else {
        const created = await createClinicWithAdmin(
          {
            name,
            code: normalizeCode(code, 20),
            city,
            specialtyFocus,
            operatingRooms,
            activeSurgeons,
            bedCapacity,
            status,
          },
          {
            uid: user.uid,
            displayName: profile?.displayName || user.displayName || 'Clinic Admin',
            specialty: profile?.specialty || 'Orthopaedic Administration',
            avatarUrl: profile?.avatarUrl || user.photoURL || '',
          },
        );
        await refreshClinics(created.id);
        toast.success(`${created.name} created.`);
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editingClinic ? 'Edit clinic facility' : 'Add clinic facility'}</DialogTitle>
          <DialogDescription>
            {editingClinic
              ? 'Update facility metadata, operating room count, and operational status.'
              : 'Create an isolated multi-tenant clinic workspace with you assigned as Clinic Admin.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="clinic-name">Clinic name</Label>
              <Input
                id="clinic-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Pacific Joint & Spine Institute"
                maxLength={100}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clinic-code">Facility code</Label>
              <Input
                id="clinic-code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="PJSI-02"
                maxLength={20}
                className="font-[var(--font-mono)]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="clinic-city">City / location</Label>
              <Input
                id="clinic-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Seattle, WA"
                maxLength={80}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clinic-status">Operational status</Label>
              <SelectField
                id="clinic-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ClinicStatus)}
              >
                <option value="active">Operational</option>
                <option value="maintenance">Scheduled Maintenance</option>
              </SelectField>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="clinic-focus">Specialty focus</Label>
            <Input
              id="clinic-focus"
              value={specialtyFocus}
              onChange={(e) => setSpecialtyFocus(e.target.value)}
              placeholder="Joint Arthroplasty, Spine, Trauma"
              maxLength={100}
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="clinic-or">Operating rooms</Label>
              <Input
                id="clinic-or"
                type="number"
                min={1}
                max={60}
                value={operatingRooms}
                onChange={(e) => setOperatingRooms(Number(e.target.value))}
                className="font-[var(--font-mono)] tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clinic-surgeons">Surgeons</Label>
              <Input
                id="clinic-surgeons"
                type="number"
                min={0}
                max={200}
                value={activeSurgeons}
                onChange={(e) => setActiveSurgeons(Number(e.target.value))}
                className="font-[var(--font-mono)] tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clinic-beds">Bed capacity</Label>
              <Input
                id="clinic-beds"
                type="number"
                min={0}
                max={1000}
                value={bedCapacity}
                onChange={(e) => setBedCapacity(Number(e.target.value))}
                className="font-[var(--font-mono)] tabular-nums"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingClinic ? 'Save changes' : 'Create clinic'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
