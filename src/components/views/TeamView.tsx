import React, { useState } from 'react';
import { Loader2, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useClinic } from '../../context/ClinicContext';
import { CLINIC_MEMBER_ROLES, ROLE_LABELS } from '../../lib/constants';
import { parseFirestoreErrorMessage } from '../../lib/firebase';
import { generateSlugId } from '../../lib/utils';
import { removeClinicMember, upsertClinicMember } from '../../services/clinicService';
import type { ClinicMember, ClinicMemberRole, MemberStatus } from '../../types/clinical';
import { Avatar } from '../Avatar';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input, Label, SelectField } from '../ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

export function TeamView() {
  const { user } = useAuth();
  const { activeClinicId, members, canManageClinic, effectiveRole } = useClinic();

  const [showAdd, setShowAdd] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<ClinicMemberRole>('surgeon');
  const [specialty, setSpecialty] = useState('');
  const [memberUid, setMemberUid] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClinicId || displayName.trim().length < 2) {
      toast.error('Please enter a staff member name.');
      return;
    }
    const id = memberUid.trim().replace(/[^a-zA-Z0-9_-]/g, '') || generateSlugId('staff');
    setSaving(true);
    try {
      await upsertClinicMember(
        activeClinicId,
        id,
        {
          displayName: displayName.trim(),
          role,
          specialty: specialty.trim() || 'Orthopaedics',
          avatarUrl: '',
          status: 'active',
        },
        true,
      );
      setDisplayName('');
      setSpecialty('');
      setMemberUid('');
      setShowAdd(false);
      toast.success('Staff member added to clinic roster.');
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateRole = async (m: ClinicMember, nextRole: ClinicMemberRole) => {
    if (!activeClinicId) return;
    try {
      await upsertClinicMember(
        activeClinicId,
        m.id,
        {
          displayName: m.displayName,
          role: nextRole,
          specialty: m.specialty,
          avatarUrl: m.avatarUrl,
          status: m.status,
        },
        false,
      );
      toast.success(`Updated ${m.displayName} to ${ROLE_LABELS[nextRole]}.`);
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    }
  };

  const handleUpdateStatus = async (m: ClinicMember, nextStatus: MemberStatus) => {
    if (!activeClinicId) return;
    try {
      await upsertClinicMember(
        activeClinicId,
        m.id,
        {
          displayName: m.displayName,
          role: m.role,
          specialty: m.specialty,
          avatarUrl: m.avatarUrl,
          status: nextStatus,
        },
        false,
      );
      toast.success(`Status set to ${nextStatus}.`);
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    }
  };

  const handleRemove = async (m: ClinicMember) => {
    if (!activeClinicId) return;
    try {
      await removeClinicMember(activeClinicId, m.id);
      toast.success(`Removed ${m.displayName} from roster.`);
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-semibold text-[var(--text-primary)]">
            Clinical Team &amp; Role-Based Access
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Your active permission level: <span className="font-medium text-[var(--text-primary)]">{ROLE_LABELS[effectiveRole]}</span>. Revoking a member immediately removes Firestore access.
          </p>
        </div>
        {canManageClinic && (
          <Button size="sm" onClick={() => setShowAdd((v) => !v)}>
            <Plus className="h-3.5 w-3.5" />
            {showAdd ? 'Cancel' : 'Add staff member'}
          </Button>
        )}
      </div>

      {showAdd && (
        <Card className="p-5">
          <form onSubmit={(e) => void handleAdd(e)} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1">
              <Label htmlFor="mem-name">Full name</Label>
              <Input id="mem-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Dr. Hannah Patel" required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="mem-spec">Specialty</Label>
              <Input id="mem-spec" value={specialty} onChange={(e) => setSpecialty(e.target.value)} placeholder="Foot & Ankle" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="mem-role">Clinic role</Label>
              <SelectField id="mem-role" value={role} onChange={(e) => setRole(e.target.value as ClinicMemberRole)}>
                {CLINIC_MEMBER_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-1">
              <Label htmlFor="mem-uid">Auth UID (optional)</Label>
              <Input id="mem-uid" value={memberUid} onChange={(e) => setMemberUid(e.target.value)} placeholder="Auto-generated ID" className="font-[var(--font-mono)]" />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save member
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Clinician / Staff</TableHead>
              <TableHead>Specialty</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Access Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => {
              const isSelf = m.userId === user?.uid;
              return (
                <TableRow key={m.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar src={m.avatarUrl} name={m.displayName} />
                      <div>
                        <p className="font-medium text-[var(--text-primary)]">
                          {m.displayName}
                          {isSelf && <span className="ml-1.5 text-[11px] font-normal text-[var(--text-muted)]">(You)</span>}
                        </p>
                        <p className="font-[var(--font-mono)] text-[11px] text-[var(--text-muted)]">{m.userId}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-[var(--text-secondary)]">{m.specialty || '—'}</TableCell>
                  <TableCell>
                    {canManageClinic && !isSelf ? (
                      <SelectField
                        aria-label={`Role for ${m.displayName}`}
                        value={m.role}
                        onChange={(e) => void handleUpdateRole(m, e.target.value as ClinicMemberRole)}
                        className="h-8 w-[156px] text-xs"
                      >
                        {CLINIC_MEMBER_ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </SelectField>
                    ) : (
                      <span className="text-xs font-medium text-[var(--text-primary)]">{ROLE_LABELS[m.role]}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {canManageClinic && !isSelf ? (
                      <SelectField
                        aria-label={`Status for ${m.displayName}`}
                        value={m.status}
                        onChange={(e) => void handleUpdateStatus(m, e.target.value as MemberStatus)}
                        className="h-8 w-[112px] text-xs"
                      >
                        <option value="active">Active</option>
                        <option value="invited">Invited</option>
                        <option value="revoked">Revoked</option>
                      </SelectField>
                    ) : (
                      <span className={`text-xs font-medium capitalize ${m.status === 'active' ? 'text-emerald-700 dark:text-emerald-400' : 'text-[var(--text-muted)]'}`}>
                        {m.status}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {canManageClinic && !isSelf && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${m.displayName}`}
                        onClick={() => void handleRemove(m)}
                        className="h-8 w-8 text-[var(--text-muted)] hover:text-rose-700 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {/* Role Permission Reference Matrix */}
      <Card>
        <CardHeader className="border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--accent-primary)]" />
            <CardTitle>Enforced Firestore Permission Matrix</CardTitle>
          </div>
          <CardDescription>Validated server-side on every read and write via hardened security rules</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Role</TableHead>
                <TableHead>Patients</TableHead>
                <TableHead>Schedule</TableHead>
                <TableHead>Outcomes</TableHead>
                <TableHead>Staff &amp; Facility</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">Network Admin</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Full access across clinics</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Full access incl. overrides</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Create, edit, delete</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Manage all clinics</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Clinic Admin</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Create, edit, delete (non-discharged)</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Create, edit, delete</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Create, edit, delete</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Manage roster &amp; facility</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Surgeon</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Create &amp; update active cases</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Create &amp; update open slots</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Log monthly periods</TableCell>
                <TableCell className="text-xs text-[var(--text-muted)]">Read only</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Physiotherapist</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Update rehab stage, pain, mobility, notes</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Update visit status &amp; notes</TableCell>
                <TableCell className="text-xs text-[var(--text-muted)]">Read only</TableCell>
                <TableCell className="text-xs text-[var(--text-muted)]">Read only</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Care Coordinator</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Create &amp; update intake cases</TableCell>
                <TableCell className="text-xs text-[var(--text-secondary)]">Create &amp; update open slots</TableCell>
                <TableCell className="text-xs text-[var(--text-muted)]">Read only</TableCell>
                <TableCell className="text-xs text-[var(--text-muted)]">Read only</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
