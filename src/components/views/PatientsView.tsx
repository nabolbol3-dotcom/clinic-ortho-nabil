import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Eye, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useClinic } from '../../context/ClinicContext';
import { CONDITION_GROUPS } from '../../data/demoDataset';
import { PATIENT_STAGES, PRIORITY_META, PROCEDURE_TYPES, STAGE_COLORS } from '../../lib/constants';
import { parseFirestoreErrorMessage } from '../../lib/firebase';
import { downloadFile, escapeCsvCell } from '../../lib/utils';
import { deletePatient } from '../../services/clinicService';
import type { CasePriority, PatientCase, PatientStage } from '../../types/clinical';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input, SelectField } from '../ui/input';
import { Skeleton, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

interface PatientsViewProps {
  onNewPatient: () => void;
  onEditPatient: (patient: PatientCase) => void;
  onViewPatient: (patient: PatientCase) => void;
}

type SortKey = 'fullName' | 'painScore' | 'mobilityScore' | 'nextFollowUp';

export function PatientsView({ onNewPatient, onEditPatient, onViewPatient }: PatientsViewProps) {
  const { activeClinic, activeClinicId, patients, doctorApprovals, dataLoading, canManageClinic, canWriteClinical } = useClinic();

  const [search, setSearch] = useState('');
  const [conditionFilter, setConditionFilter] = useState<string>('all');
  const [stageFilter, setStageFilter] = useState<'all' | PatientStage>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | CasePriority>('all');
  const [procFilter, setProcFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('fullName');
  const [sortAsc, setSortAsc] = useState(true);

  const approvalByPatient = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of doctorApprovals) map.set(a.patientId, a.status);
    return map;
  }, [doctorApprovals]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients
      .filter((p) => {
        if (conditionFilter !== 'all' && p.conditionGroup !== conditionFilter) return false;
        if (stageFilter !== 'all' && p.stage !== stageFilter) return false;
        if (priorityFilter !== 'all' && p.priority !== priorityFilter) return false;
        if (procFilter !== 'all' && p.procedureType !== procFilter) return false;
        if (!q) return true;
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.mrn.toLowerCase().includes(q) ||
          p.diagnosis.toLowerCase().includes(q) ||
          (p.conditionGroup || '').toLowerCase().includes(q) ||
          p.surgeonName.toLowerCase().includes(q) ||
          p.procedureType.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortKey === 'fullName') cmp = a.fullName.localeCompare(b.fullName);
        if (sortKey === 'painScore') cmp = a.painScore - b.painScore;
        if (sortKey === 'mobilityScore') cmp = a.mobilityScore - b.mobilityScore;
        if (sortKey === 'nextFollowUp') cmp = (a.nextFollowUp || '9999').localeCompare(b.nextFollowUp || '9999');
        return sortAsc ? cmp : -cmp;
      });
  }, [patients, search, conditionFilter, stageFilter, priorityFilter, procFilter, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const handleExportCsv = () => {
    const headers = ['MRN', 'Full Name', 'Age', 'Sex', 'Condition Group', 'Diagnosis', 'Procedure', 'Stage', 'Priority', 'Approval Status', 'Pain', 'Mobility', 'Surgeon', 'Next Follow-Up', 'Tags'];
    const rows = filtered.map((p) => [
      p.mrn,
      p.fullName,
      p.age,
      p.sex,
      p.conditionGroup || '',
      p.diagnosis,
      p.procedureType,
      p.stage,
      p.priority,
      approvalByPatient.get(p.id) || '',
      p.painScore,
      p.mobilityScore,
      p.surgeonName,
      p.nextFollowUp,
      p.tags.join('; '),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join('\n');
    downloadFile(csv, `orthoclinic-patients-${activeClinic?.code || 'export'}.csv`, 'text/csv;charset=utf-8');
    toast.success(`Exported ${filtered.length} patient records.`);
  };

  const handleDelete = async (patient: PatientCase) => {
    if (!activeClinicId) return;
    try {
      await deletePatient(activeClinicId, patient.id);
      toast.success(`Removed ${patient.fullName}.`);
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, MRN, diagnosis, surgeon…"
                className="pl-9"
              />
            </div>

            <SelectField
              aria-label="Filter by condition group"
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value)}
              className="w-[178px]"
            >
              <option value="all">All conditions</option>
              {CONDITION_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </SelectField>

            <SelectField
              aria-label="Filter by stage"
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as 'all' | PatientStage)}
              className="w-[148px]"
            >
              <option value="all">All stages</option>
              {PATIENT_STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </SelectField>

            <SelectField
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'all' | CasePriority)}
              className="w-[136px]"
            >
              <option value="all">All priorities</option>
              <option value="urgent">Urgent</option>
              <option value="priority">Priority</option>
              <option value="routine">Routine</option>
            </SelectField>

            <SelectField
              aria-label="Filter by procedure"
              value={procFilter}
              onChange={(e) => setProcFilter(e.target.value)}
              className="w-[164px]"
            >
              <option value="all">All procedures</option>
              {PROCEDURE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </SelectField>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" onClick={handleExportCsv} disabled={filtered.length === 0}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            {canWriteClinical && (
              <Button size="sm" onClick={onNewPatient}>
                <Plus className="h-3.5 w-3.5" />
                Register patient
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Data Grid */}
      <Card className="overflow-hidden">
        {dataLoading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <Users className="h-8 w-8 text-[var(--text-muted)]" />
            <h3 className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
              {patients.length === 0 ? 'No patient cases registered' : 'No matching patient records'}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-[var(--text-muted)]">
              {patients.length === 0
                ? 'Register your first orthopaedic surgical or rehabilitation case to begin tracking outcomes.'
                : 'Try adjusting your search query or clearing stage and procedure filters.'}
            </p>
            {patients.length === 0 && canWriteClinical && (
              <Button size="sm" className="mt-4" onClick={onNewPatient}>
                <Plus className="h-3.5 w-3.5" />
                Register first patient
              </Button>
            )}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort('fullName')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-[var(--text-primary)]"
                  >
                    Patient &amp; MRN
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>Procedure &amp; Diagnosis</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Surgeon</TableHead>
                <TableHead className="text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('painScore')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-[var(--text-primary)]"
                  >
                    Pain
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('mobilityScore')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-[var(--text-primary)]"
                  >
                    Mobility
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort('nextFollowUp')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-[var(--text-primary)]"
                  >
                    Follow-Up
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => {
                const prio = PRIORITY_META[p.priority];
                const approvalStatus = approvalByPatient.get(p.id);
                const approvalLabel =
                  approvalStatus === 'approved'
                    ? 'Approved'
                    : approvalStatus === 'revision_requested'
                      ? 'Revision'
                      : approvalStatus === 'pending'
                        ? 'Pending review'
                        : null;
                const approvalClass =
                  approvalStatus === 'approved'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : approvalStatus === 'revision_requested'
                      ? 'text-rose-700 dark:text-rose-400'
                      : 'text-amber-700 dark:text-amber-400';

                return (
                  <TableRow
                    key={p.id}
                    onClick={() => onViewPatient(p)}
                    className="cursor-pointer"
                  >
                    <TableCell className="min-w-[175px]">
                      <p className="font-medium text-[var(--text-primary)]">{p.fullName}</p>
                      <p className="font-[var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                        {p.mrn} · {p.age}y {p.sex}
                        {p.isDemo ? ' · Demo' : ''}
                      </p>
                    </TableCell>
                    <TableCell className="max-w-[260px]">
                      <p className="font-medium text-[var(--text-primary)]">
                        {p.procedureType}
                        {p.conditionGroup && (
                          <span className="font-normal text-[var(--text-muted)]"> · {p.conditionGroup}</span>
                        )}
                      </p>
                      <p className="truncate text-xs text-[var(--text-muted)]" title={p.diagnosis}>
                        {p.diagnosis}
                      </p>
                    </TableCell>
                    <TableCell>
                      <span className={`block text-xs font-medium ${STAGE_COLORS[p.stage]}`}>{p.stage}</span>
                      {approvalLabel && (
                        <span className={`block text-[11px] ${approvalClass}`}>{approvalLabel}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className={`text-xs font-medium ${prio.textClass}`}>{prio.label}</span>
                    </TableCell>
                    <TableCell className="text-[var(--text-secondary)] whitespace-nowrap">
                      {p.surgeonName}
                    </TableCell>
                    <TableCell className="text-right font-[var(--font-mono)] tabular-nums">
                      <span className={p.painScore >= 7 ? 'text-rose-700 dark:text-rose-400 font-medium' : ''}>
                        {p.painScore}/10
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <div className="hidden sm:block h-1.5 w-14 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                          <div
                            className="h-full rounded-full bg-[#0D6B6E] dark:bg-[#299B9E]"
                            style={{ width: `${Math.min(100, Math.max(0, p.mobilityScore))}%` }}
                          />
                        </div>
                        <span className="font-[var(--font-mono)] text-xs tabular-nums text-[var(--text-primary)] w-9 text-right">
                          {p.mobilityScore}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)] whitespace-nowrap tabular-nums">
                      {p.nextFollowUp || '—'}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`View details for ${p.fullName}`}
                          onClick={() => onViewPatient(p)}
                          className="h-8 w-8"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${p.fullName}`}
                          onClick={() => onEditPatient(p)}
                          className="h-8 w-8"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        {canManageClinic && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${p.fullName}`}
                            onClick={() => void handleDelete(p)}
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
        {!dataLoading && filtered.length > 0 && (
          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-2.5 text-xs text-[var(--text-muted)]">
            <span>
              Showing <span className="font-[var(--font-mono)] tabular-nums">{filtered.length}</span> of{' '}
              <span className="font-[var(--font-mono)] tabular-nums">{patients.length}</span> patient cases
            </span>
            <span>Live Cloud Firestore sync</span>
          </div>
        )}
      </Card>
    </div>
  );
}
