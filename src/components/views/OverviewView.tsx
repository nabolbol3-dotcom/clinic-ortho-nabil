import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, CalendarClock, CheckCircle2, Circle, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useClinic } from '../../context/ClinicContext';
import { PRIORITY_META, STAGE_COLORS } from '../../lib/constants';
import { parseFirestoreErrorMessage } from '../../lib/firebase';
import { formatShortDate, formatTime } from '../../lib/utils';
import { updateTaskStatus } from '../../services/clinicService';
import type { NavSection } from '../../types/clinical';
import { Avatar } from '../Avatar';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Skeleton } from '../ui/table';

interface OverviewViewProps {
  onNavigate: (section: NavSection) => void;
  onOpenNewPatient: () => void;
  onOpenNewAppointment: () => void;
  onOpenNewTask: () => void;
  onSelectPatient: (patientId: string) => void;
}

export function OverviewView({
  onNavigate,
  onOpenNewPatient,
  onOpenNewAppointment,
  onOpenNewTask,
  onSelectPatient,
}: OverviewViewProps) {
  const {
    activeClinic,
    activeClinicId,
    patients,
    clinicalCases,
    aiAssessments,
    doctorApprovals,
    appointments,
    reports,
    outcomes,
    tasks,
    members,
    dataLoading,
    canWriteClinical,
  } = useClinic();

  const latestOutcome = outcomes[outcomes.length - 1];
  const prevOutcome = outcomes.length >= 2 ? outcomes[outcomes.length - 2] : undefined;

  const surgeryDelta =
    latestOutcome && prevOutcome
      ? latestOutcome.surgeriesCompleted - prevOutcome.surgeriesCompleted
      : null;
  const recoveryDelta =
    latestOutcome && prevOutcome
      ? Number((latestOutcome.avgRecoveryScore - prevOutcome.avgRecoveryScore).toFixed(1))
      : null;

  const activePatients = patients.filter((p) => p.stage !== 'Discharged');
  const urgentCases = activePatients.filter((p) => p.priority === 'urgent').length;
  const pendingApprovals = doctorApprovals.filter((a) => a.status === 'pending').length;
  const highRiskAssessments = aiAssessments.filter((a) => a.riskLevel === 'high').length;
  const upcomingAppointments = useMemo(
    () =>
      appointments
        .filter((a) => a.status === 'confirmed' || a.status === 'in_progress')
        .slice(0, 5),
    [appointments],
  );
  const openTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'done').slice(0, 5),
    [tasks],
  );

  // Compute live case breakdown by conditionGroup (or fallback to procedureType)
  const procedureBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    const hasConditionGroups = patients.some((p) => Boolean(p.conditionGroup));
    for (const p of patients) {
      const label = hasConditionGroups
        ? (p.conditionGroup || p.procedureType)
            .replace(' Syndrome', '')
            .replace(' / Sciatica', '')
        : p.procedureType.replace(' Reconstruction', '').replace(' Replacement', '');
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, cases]) => ({ name, cases }))
      .sort((a, b) => b.cases - a.cases);
  }, [patients]);

  const handleToggleTask = async (taskId: string, currentStatus: string) => {
    if (!activeClinicId) return;
    const next = currentStatus === 'done' ? 'open' : 'done';
    try {
      await updateTaskStatus(activeClinicId, taskId, next);
      toast.success(next === 'done' ? 'Task completed.' : 'Task reopened.');
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    }
  };

  if (dataLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-[108px] w-full rounded-lg" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Skeleton className="h-[320px] rounded-lg lg:col-span-8" />
          <Skeleton className="h-[320px] rounded-lg lg:col-span-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Metric Strip — single-level hairline cards, tabular numerals */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">Active Surgical Cases</p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-[var(--font-display)] text-3xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
              {activePatients.length}
            </span>
            <span className="text-xs text-[var(--text-secondary)]">
              {urgentCases > 0 ? `${urgentCases} urgent` : '0 urgent'}
            </span>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            {patients.length} patients · {clinicalCases.length} clinical cases in {activeClinic?.code || 'clinic'}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">Pending Approvals</p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-[var(--font-display)] text-3xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
              {doctorApprovals.length > 0 ? pendingApprovals : (latestOutcome?.surgeriesCompleted ?? '—')}
            </span>
            {doctorApprovals.length > 0 ? (
              <span className="font-[var(--font-mono)] text-xs font-medium text-amber-700 dark:text-amber-400 tabular-nums">
                {highRiskAssessments} high risk
              </span>
            ) : (
              surgeryDelta !== null && (
                <span className="font-[var(--font-mono)] text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {surgeryDelta >= 0 ? `+${surgeryDelta}` : surgeryDelta} vs prior
                </span>
              )
            )}
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            {doctorApprovals.length > 0
              ? `${aiAssessments.length} assessments · ${reports.length} reports`
              : latestOutcome
                ? `OR utilization at ${latestOutcome.orUtilization}% · ${latestOutcome.label}`
                : 'Add outcome records to track'}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">Avg Recovery Score</p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-[var(--font-display)] text-3xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
              {latestOutcome ? `${latestOutcome.avgRecoveryScore}` : '—'}
              {latestOutcome && <span className="text-base font-normal text-[var(--text-muted)]">/100</span>}
            </span>
            {recoveryDelta !== null && (
              <span className="font-[var(--font-mono)] text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                {recoveryDelta >= 0 ? `+${recoveryDelta}` : recoveryDelta} pts
              </span>
            )}
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            {latestOutcome ? `${latestOutcome.readmissionRate}% 30-day readmission` : 'No period logged'}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">Upcoming Schedule</p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-[var(--font-display)] text-3xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
              {appointments.filter((a) => a.status === 'confirmed' || a.status === 'in_progress').length}
            </span>
            <span className="text-xs text-[var(--text-secondary)]">
              {openTasks.length} open tasks
            </span>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            {activeClinic ? `${activeClinic.operatingRooms} operating rooms active` : 'Facility ready'}
          </p>
        </Card>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Surgical Volume &amp; Recovery Trajectory</CardTitle>
              <CardDescription>Completed procedures vs. mean functional recovery score by month</CardDescription>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('outcomes')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View outcomes
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </CardHeader>
          <CardContent className="h-[270px]">
            {outcomes.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={outcomes} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="tealGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D6B6E" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#0D6B6E" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface-card)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="surgeriesCompleted"
                    name="Procedures"
                    stroke="#0D6B6E"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#tealGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="avgRecoveryScore"
                    name="Recovery Score"
                    stroke="#64748B"
                    strokeWidth={1.75}
                    fill="transparent"
                    strokeDasharray="4 4"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <p className="text-sm font-medium text-[var(--text-primary)]">No monthly outcomes logged yet</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">Add monthly metrics in Outcomes to visualize trends.</p>
                <Button variant="outline" size="sm" className="mt-4" onClick={() => onNavigate('outcomes')}>
                  Open Outcomes
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Case Mix by Procedure</CardTitle>
            <CardDescription>Distribution across registered patient cases</CardDescription>
          </CardHeader>
          <CardContent className="h-[270px]">
            {procedureBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={procedureBreakdown}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={92}
                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface-card)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Bar dataKey="cases" name="Cases" fill="#0D6B6E" radius={[0, 4, 4, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <p className="text-sm font-medium text-[var(--text-primary)]">No cases registered</p>
                {canWriteClinical && (
                  <Button variant="outline" size="sm" className="mt-3" onClick={onOpenNewPatient}>
                    <Plus className="h-3.5 w-3.5" />
                    Register patient
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Operational Lists Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Upcoming OR & Clinic Schedule */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <CardTitle>Upcoming Procedures &amp; Visits</CardTitle>
              <CardDescription>Live queue synced across operating rooms and outpatient suites</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {canWriteClinical && (
                <Button variant="outline" size="sm" onClick={onOpenNewAppointment}>
                  <Plus className="h-3.5 w-3.5" />
                  Book slot
                </Button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                All
              </button>
            </div>
          </CardHeader>
          <div className="divide-y divide-[var(--border-subtle)]">
            {upcomingAppointments.length > 0 ? (
              upcomingAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[var(--surface-hover)] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                      {apt.procedureTitle}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {apt.patientName} <span aria-hidden="true">·</span>{' '}
                      <span className="font-[var(--font-mono)]">{apt.mrn}</span>{' '}
                      <span aria-hidden="true">·</span> {apt.room} <span aria-hidden="true">·</span>{' '}
                      {apt.clinicianName}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-[var(--font-mono)] text-xs font-medium text-[var(--text-primary)] tabular-nums">
                      {formatTime(apt.scheduledStart)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {formatShortDate(apt.scheduledStart)} · {apt.durationMinutes}m
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-12 px-5 text-center">
                <CalendarClock className="h-6 w-6 text-[var(--text-muted)]" />
                <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">No upcoming appointments</p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">Schedule your next OR procedure or consult.</p>
              </div>
            )}
          </div>
        </Card>

        {/* Care Coordination Tasks & Active Staff */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <CardTitle>Open Care Tasks</CardTitle>
              <CardDescription>Clearances, imaging checks, and rehab milestones</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={onOpenNewTask}>
              <Plus className="h-3.5 w-3.5" />
              Task
            </Button>
          </CardHeader>
          <div className="divide-y divide-[var(--border-subtle)]">
            {openTasks.length > 0 ? (
              openTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start gap-3 px-5 py-3.5 hover:bg-[var(--surface-hover)] transition-colors"
                >
                  <button
                    type="button"
                    aria-label={`Mark ${task.title} complete`}
                    onClick={() => void handleToggleTask(task.id, task.status)}
                    className="mt-0.5 text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer shrink-0"
                  >
                    {task.status === 'done' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-[var(--text-primary)] leading-snug">
                      {task.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {task.category} <span aria-hidden="true">·</span> {task.assigneeName}
                      {task.dueDate ? (
                        <>
                          {' '}
                          <span aria-hidden="true">·</span> Due{' '}
                          <span className="font-[var(--font-mono)]">{task.dueDate}</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-10 px-5 text-center">
                <p className="text-sm font-medium text-[var(--text-primary)]">All care tasks complete</p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">New clearances will appear here live.</p>
              </div>
            )}
          </div>

          {members.length > 0 && (
            <div className="border-t border-[var(--border-subtle)] px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center -space-x-2">
                {members.slice(0, 4).map((m) => (
                  <Avatar key={m.id} src={m.avatarUrl} name={m.displayName} size="sm" />
                ))}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('team')}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap cursor-pointer"
              >
                {members.length} active staff
              </button>
            </div>
          )}
        </Card>
      </div>

      {/* Recent Patient Watchlist (Flat hairline table, zero pill clutter) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <CardTitle>Active Case Watchlist</CardTitle>
            <CardDescription>Snapshot of pain and functional mobility progression</CardDescription>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('patients')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap cursor-pointer"
          >
            Full registry
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)]/60">
                <th className="h-9 px-5 text-left text-[11px] font-semibold text-[var(--text-muted)]">Patient</th>
                <th className="h-9 px-4 text-left text-[11px] font-semibold text-[var(--text-muted)]">Procedure</th>
                <th className="h-9 px-4 text-left text-[11px] font-semibold text-[var(--text-muted)]">Stage</th>
                <th className="h-9 px-4 text-left text-[11px] font-semibold text-[var(--text-muted)]">Priority</th>
                <th className="h-9 px-4 text-right text-[11px] font-semibold text-[var(--text-muted)]">Pain</th>
                <th className="h-9 px-5 text-right text-[11px] font-semibold text-[var(--text-muted)]">Mobility</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {patients.slice(0, 5).map((p) => {
                const prio = PRIORITY_META[p.priority];
                return (
                  <tr
                    key={p.id}
                    onClick={() => onSelectPatient(p.id)}
                    className="hover:bg-[var(--surface-hover)] cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3">
                      <p className="text-[13px] font-medium text-[var(--text-primary)]">{p.fullName}</p>
                      <p className="font-[var(--font-mono)] text-[11px] text-[var(--text-muted)]">{p.mrn}</p>
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[var(--text-secondary)]">
                      <span>{p.procedureType}</span>
                      {p.conditionGroup && (
                        <span className="block text-[11px] text-[var(--text-muted)]">{p.conditionGroup}</span>
                      )}
                    </td>
                    <td className={`px-4 py-3 text-[13px] font-medium ${STAGE_COLORS[p.stage]}`}>{p.stage}</td>
                    <td className={`px-4 py-3 text-xs font-medium ${prio.textClass}`}>{prio.label}</td>
                    <td className="px-4 py-3 text-right font-[var(--font-mono)] text-[13px] tabular-nums text-[var(--text-primary)]">
                      {p.painScore}/10
                    </td>
                    <td className="px-5 py-3 text-right font-[var(--font-mono)] text-[13px] tabular-nums text-[var(--text-primary)]">
                      {p.mobilityScore}%
                    </td>
                  </tr>
                );
              })}
              {patients.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-[var(--text-muted)]">
                    No patients registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
