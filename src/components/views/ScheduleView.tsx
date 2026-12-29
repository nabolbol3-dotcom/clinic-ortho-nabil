import React, { useMemo, useState } from 'react';
import { CalendarDays, Check, Clock, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useClinic } from '../../context/ClinicContext';
import { APPOINTMENT_TYPES } from '../../lib/constants';
import { parseFirestoreErrorMessage } from '../../lib/firebase';
import { formatShortDate, formatTime } from '../../lib/utils';
import { deleteAppointment, updateAppointmentStatus } from '../../services/clinicService';
import type { Appointment, AppointmentStatus } from '../../types/clinical';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { SelectField } from '../ui/input';
import { Skeleton, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

const STATUS_META: Record<AppointmentStatus, { label: string; className: string }> = {
  confirmed: { label: 'Confirmed', className: 'text-teal-700 dark:text-teal-400' },
  in_progress: { label: 'In Progress', className: 'text-amber-700 dark:text-amber-400' },
  completed: { label: 'Completed', className: 'text-emerald-700 dark:text-emerald-400' },
  cancelled: { label: 'Cancelled', className: 'text-slate-500 dark:text-slate-400 line-through' },
};

export function ScheduleView({ onNewAppointment }: { onNewAppointment: () => void }) {
  const { activeClinicId, appointments, dataLoading, canManageClinic, canWriteClinical, effectiveRole } =
    useClinic();
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    return appointments.filter((a) => {
      if (typeFilter !== 'all' && a.appointmentType !== typeFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      return true;
    });
  }, [appointments, typeFilter, statusFilter]);

  const handleStatus = async (apt: Appointment, next: AppointmentStatus) => {
    if (!activeClinicId) return;
    try {
      await updateAppointmentStatus(activeClinicId, apt.id, next);
      toast.success(`Marked ${apt.procedureTitle} as ${STATUS_META[next].label.toLowerCase()}.`);
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    }
  };

  const handleDelete = async (apt: Appointment) => {
    if (!activeClinicId) return;
    try {
      await deleteAppointment(activeClinicId, apt.id);
      toast.success('Appointment removed.');
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    }
  };

  const counts = useMemo(
    () => ({
      confirmed: appointments.filter((a) => a.status === 'confirmed').length,
      inProgress: appointments.filter((a) => a.status === 'in_progress').length,
      completed: appointments.filter((a) => a.status === 'completed').length,
    }),
    [appointments],
  );

  return (
    <div className="space-y-5">
      {/* Compact Schedule Summary Row */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="px-5 py-4">
          <p className="text-xs text-[var(--text-muted)]">Confirmed Slots</p>
          <p className="mt-1 font-[var(--font-display)] text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {counts.confirmed}
          </p>
        </Card>
        <Card className="px-5 py-4">
          <p className="text-xs text-[var(--text-muted)]">In Progress</p>
          <p className="mt-1 font-[var(--font-display)] text-2xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
            {counts.inProgress}
          </p>
        </Card>
        <Card className="px-5 py-4">
          <p className="text-xs text-[var(--text-muted)]">Completed</p>
          <p className="mt-1 font-[var(--font-display)] text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {counts.completed}
          </p>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <SelectField
            aria-label="Filter by visit type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-[168px]"
          >
            <option value="all">All visit types</option>
            {APPOINTMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </SelectField>
          <SelectField
            aria-label="Filter by appointment status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-[152px]"
          >
            <option value="all">All statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </SelectField>
        </div>

        {canWriteClinical && (
          <Button size="sm" onClick={onNewAppointment}>
            <Plus className="h-3.5 w-3.5" />
            Book slot
          </Button>
        )}
      </Card>

      {/* Schedule Table */}
      <Card className="overflow-hidden">
        {dataLoading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <CalendarDays className="h-8 w-8 text-[var(--text-muted)]" />
            <h3 className="mt-3 text-sm font-semibold text-[var(--text-primary)]">No scheduled procedures</h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Book an operating room procedure, consult, or physiotherapy session.
            </p>
            {canWriteClinical && (
              <Button size="sm" className="mt-4" onClick={onNewAppointment}>
                <Plus className="h-3.5 w-3.5" />
                Schedule first slot
              </Button>
            )}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Date &amp; Time</TableHead>
                <TableHead>Procedure / Visit</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Type &amp; Room</TableHead>
                <TableHead>Clinician</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((apt) => {
                const isTerminal = apt.status === 'completed' || apt.status === 'cancelled';
                const canTransition = !isTerminal || effectiveRole === 'super_admin';
                return (
                  <TableRow key={apt.id}>
                    <TableCell className="whitespace-nowrap">
                      <p className="font-[var(--font-mono)] text-xs font-medium tabular-nums text-[var(--text-primary)]">
                        {formatTime(apt.scheduledStart)}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {formatShortDate(apt.scheduledStart)} · {apt.durationMinutes}m
                      </p>
                    </TableCell>
                    <TableCell className="max-w-[260px]">
                      <p className="font-medium text-[var(--text-primary)]">{apt.procedureTitle}</p>
                      {apt.notes && (
                        <p className="truncate text-xs text-[var(--text-muted)]" title={apt.notes}>
                          {apt.notes}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <p className="text-[var(--text-primary)]">{apt.patientName}</p>
                      <p className="font-[var(--font-mono)] text-[11px] text-[var(--text-muted)]">{apt.mrn}</p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <p className="text-[13px] text-[var(--text-primary)]">{apt.appointmentType}</p>
                      <p className="font-[var(--font-mono)] text-[11px] text-[var(--text-muted)]">{apt.room}</p>
                    </TableCell>
                    <TableCell className="text-[var(--text-secondary)] whitespace-nowrap">
                      {apt.clinicianName}
                    </TableCell>
                    <TableCell>
                      <span className={`text-xs font-medium ${STATUS_META[apt.status].className}`}>
                        {STATUS_META[apt.status].label}
                      </span>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {canTransition && apt.status === 'confirmed' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Mark In Progress"
                            aria-label="Mark In Progress"
                            onClick={() => void handleStatus(apt, 'in_progress')}
                            className="h-8 w-8"
                          >
                            <Clock className="h-3.5 w-3.5 text-amber-600" />
                          </Button>
                        )}
                        {canTransition && (apt.status === 'confirmed' || apt.status === 'in_progress') && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Mark Completed"
                              aria-label="Mark Completed"
                              onClick={() => void handleStatus(apt, 'completed')}
                              className="h-8 w-8"
                            >
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Cancel Appointment"
                              aria-label="Cancel Appointment"
                              onClick={() => void handleStatus(apt, 'cancelled')}
                              className="h-8 w-8"
                            >
                              <X className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                            </Button>
                          </>
                        )}
                        {canManageClinic && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete"
                            aria-label="Delete Appointment"
                            onClick={() => void handleDelete(apt)}
                            className="h-8 w-8 text-[var(--text-muted)] hover:text-rose-700 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
