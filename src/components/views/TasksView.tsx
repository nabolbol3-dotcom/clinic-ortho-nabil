import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Clock, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useClinic } from '../../context/ClinicContext';
import { TASK_CATEGORIES } from '../../lib/constants';
import { parseFirestoreErrorMessage } from '../../lib/firebase';
import { deleteTask, updateTaskStatus } from '../../services/clinicService';
import type { CareTask, TaskStatus } from '../../types/clinical';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { SelectField } from '../ui/input';

const PRIORITY_STYLE = {
  low: 'text-[var(--text-muted)]',
  medium: 'text-amber-700 dark:text-amber-400',
  high: 'text-rose-700 dark:text-rose-400',
};

export function TasksView({ onNewTask }: { onNewTask: () => void }) {
  const { user } = useAuth();
  const { activeClinicId, tasks, canManageClinic } = useClinic();
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [catFilter, setCatFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (catFilter !== 'all' && t.category !== catFilter) return false;
      return true;
    });
  }, [tasks, statusFilter, catFilter]);

  const cycleStatus = async (task: CareTask) => {
    if (!activeClinicId) return;
    const next: TaskStatus = task.status === 'open' ? 'in_progress' : task.status === 'in_progress' ? 'done' : 'open';
    try {
      await updateTaskStatus(activeClinicId, task.id, next);
      toast.success(`Task moved to ${next.replace('_', ' ')}.`);
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    }
  };

  const handleDelete = async (task: CareTask) => {
    if (!activeClinicId) return;
    try {
      await deleteTask(activeClinicId, task.id);
      toast.success('Task deleted.');
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <Card className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 rounded-md bg-[var(--surface-muted)] p-1">
            {(['all', 'open', 'in_progress', 'done'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === s
                    ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {s === 'all' ? 'All' : s === 'in_progress' ? 'In Progress' : s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>

          <SelectField
            aria-label="Filter by category"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="w-[144px]"
          >
            <option value="all">All categories</option>
            {TASK_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </SelectField>
        </div>

        <Button size="sm" onClick={onNewTask}>
          <Plus className="h-3.5 w-3.5" />
          New task
        </Button>
      </Card>

      <Card className="divide-y divide-[var(--border-subtle)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-sm font-semibold text-[var(--text-primary)]">No care tasks in this view</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">Add a pre-op clearance, imaging review, or rehab milestone.</p>
          </div>
        ) : (
          filtered.map((task) => {
            const canDelete = canManageClinic || task.createdBy === user?.uid;
            return (
              <div
                key={task.id}
                className="flex items-start justify-between gap-4 px-5 py-4 hover:bg-[var(--surface-hover)] transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    aria-label={`Cycle status for ${task.title}`}
                    onClick={() => void cycleStatus(task)}
                    className="mt-0.5 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer shrink-0"
                  >
                    {task.status === 'done' ? (
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                    ) : task.status === 'in_progress' ? (
                      <Clock className="h-4.5 w-4.5 text-amber-600" />
                    ) : (
                      <Circle className="h-4.5 w-4.5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-[13px] font-medium ${
                        task.status === 'done'
                          ? 'line-through text-[var(--text-muted)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {task.category} <span aria-hidden="true">·</span> {task.assigneeName}
                      {task.patientName && (
                        <>
                          {' '}
                          <span aria-hidden="true">·</span> {task.patientName}
                        </>
                      )}
                      {task.dueDate && (
                        <>
                          {' '}
                          <span aria-hidden="true">·</span> Due{' '}
                          <span className="font-[var(--font-mono)]">{task.dueDate}</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className={`text-xs font-medium capitalize ${PRIORITY_STYLE[task.priority]}`}>
                    {task.priority}
                  </span>
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${task.title}`}
                      onClick={() => void handleDelete(task)}
                      className="h-8 w-8 text-[var(--text-muted)] hover:text-rose-700 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </Card>
    </div>
  );
}
