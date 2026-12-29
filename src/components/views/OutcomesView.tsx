import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useClinic } from '../../context/ClinicContext';
import { parseFirestoreErrorMessage } from '../../lib/firebase';
import { downloadFile, escapeCsvCell } from '../../lib/utils';
import { validateOutcomeInput } from '../../lib/validation';
import { upsertOutcomeMetric } from '../../services/clinicService';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input, Label } from '../ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

export function OutcomesView() {
  const { user } = useAuth();
  const { activeClinic, activeClinicId, outcomes, canManageClinic, effectiveRole } = useClinic();
  const canAddOutcome = canManageClinic || effectiveRole === 'surgeon';

  const [showForm, setShowForm] = useState(false);
  const [period, setPeriod] = useState('2027-01');
  const [label, setLabel] = useState('Jan 2027');
  const [surgeriesCompleted, setSurgeriesCompleted] = useState(162);
  const [avgRecoveryScore, setAvgRecoveryScore] = useState(88.4);
  const [readmissionRate, setReadmissionRate] = useState(1.5);
  const [avgWaitDays, setAvgWaitDays] = useState(10);
  const [patientSatisfaction, setPatientSatisfaction] = useState(95.8);
  const [orUtilization, setOrUtilization] = useState(92);
  const [clinicRevenueK, setClinicRevenueK] = useState(2040);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeClinicId) return;
    const err = validateOutcomeInput({
      period,
      label,
      surgeriesCompleted,
      avgRecoveryScore,
      readmissionRate,
      avgWaitDays,
      patientSatisfaction,
      orUtilization,
      clinicRevenueK,
    });
    if (err) {
      toast.error(err);
      return;
    }
    const existing = outcomes.some((o) => o.period === period);
    setSaving(true);
    try {
      await upsertOutcomeMetric(
        activeClinicId,
        {
          period,
          label,
          surgeriesCompleted,
          avgRecoveryScore,
          readmissionRate,
          avgWaitDays,
          patientSatisfaction,
          orUtilization,
          clinicRevenueK,
        },
        user.uid,
        existing,
      );
      toast.success(existing ? `Updated metrics for ${label}.` : `Logged metrics for ${label}.`);
      setShowForm(false);
    } catch (error) {
      toast.error(parseFirestoreErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    const headers = ['Period', 'Label', 'Surgeries', 'Recovery Score', 'Readmission %', 'Avg Wait Days', 'Satisfaction %', 'OR Utilization %', 'Revenue ($K)'];
    const rows = outcomes.map((o) => [
      o.period,
      o.label,
      o.surgeriesCompleted,
      o.avgRecoveryScore,
      o.readmissionRate,
      o.avgWaitDays,
      o.patientSatisfaction,
      o.orUtilization,
      o.clinicRevenueK,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join('\n');
    downloadFile(csv, `orthoclinic-outcomes-${activeClinic?.code || 'export'}.csv`, 'text/csv;charset=utf-8');
    toast.success('Outcome report exported.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-semibold text-[var(--text-primary)]">
            Clinical Outcomes &amp; Operational Efficiency
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Live longitudinal tracking across surgical volume, recovery scores, readmissions, and OR utilization.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExport} disabled={outcomes.length === 0}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          {canAddOutcome && (
            <Button size="sm" onClick={() => setShowForm((v) => !v)}>
              <Plus className="h-3.5 w-3.5" />
              {showForm ? 'Close form' : 'Log monthly KPI'}
            </Button>
          )}
        </div>
      </div>

      {showForm && (
        <Card className="p-5">
          <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <div className="space-y-1">
                <Label htmlFor="out-period">Period (YYYY-MM)</Label>
                <Input id="out-period" value={period} onChange={(e) => setPeriod(e.target.value)} className="font-[var(--font-mono)]" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="out-label">Display label</Label>
                <Input id="out-label" value={label} onChange={(e) => setLabel(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="out-surg">Surgeries</Label>
                <Input id="out-surg" type="number" value={surgeriesCompleted} onChange={(e) => setSurgeriesCompleted(Number(e.target.value))} className="font-[var(--font-mono)] tabular-nums" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="out-rec">Recovery (0–100)</Label>
                <Input id="out-rec" type="number" step="0.1" value={avgRecoveryScore} onChange={(e) => setAvgRecoveryScore(Number(e.target.value))} className="font-[var(--font-mono)] tabular-nums" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="out-readm">Readmission %</Label>
                <Input id="out-readm" type="number" step="0.1" value={readmissionRate} onChange={(e) => setReadmissionRate(Number(e.target.value))} className="font-[var(--font-mono)] tabular-nums" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="out-wait">Avg wait (days)</Label>
                <Input id="out-wait" type="number" value={avgWaitDays} onChange={(e) => setAvgWaitDays(Number(e.target.value))} className="font-[var(--font-mono)] tabular-nums" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="out-sat">Satisfaction %</Label>
                <Input id="out-sat" type="number" step="0.1" value={patientSatisfaction} onChange={(e) => setPatientSatisfaction(Number(e.target.value))} className="font-[var(--font-mono)] tabular-nums" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="out-or">OR Utilization %</Label>
                <Input id="out-or" type="number" value={orUtilization} onChange={(e) => setOrUtilization(Number(e.target.value))} className="font-[var(--font-mono)] tabular-nums" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="out-rev">Revenue ($K)</Label>
                <Input id="out-rev" type="number" value={clinicRevenueK} onChange={(e) => setClinicRevenueK(Number(e.target.value))} className="font-[var(--font-mono)] tabular-nums" />
              </div>
              <div className="flex items-end">
                <Button type="submit" className="w-full" disabled={saving}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save period
                </Button>
              </div>
            </div>
          </form>
        </Card>
      )}

      {/* Dual Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>30-Day Readmission &amp; Surgical Wait Time</CardTitle>
            <CardDescription>Lower values indicate tighter clinical pathway execution</CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            {outcomes.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={outcomes} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface-card)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Line type="monotone" dataKey="avgWaitDays" name="Avg Wait (days)" stroke="#0D6B6E" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="readmissionRate" name="Readmission (%)" stroke="#B45309" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">No outcome series yet</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Operating Room Utilization &amp; Revenue ($K)</CardTitle>
            <CardDescription>Monthly surgical throughput efficiency</CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            {outcomes.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={outcomes} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface-card)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Bar dataKey="clinicRevenueK" name="Revenue ($K)" fill="#0D6B6E" radius={[4, 4, 0, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">No revenue records yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Period Table */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Period</TableHead>
              <TableHead className="text-right">Procedures</TableHead>
              <TableHead className="text-right">Recovery Score</TableHead>
              <TableHead className="text-right">Readmission</TableHead>
              <TableHead className="text-right">Avg Wait</TableHead>
              <TableHead className="text-right">Satisfaction</TableHead>
              <TableHead className="text-right">OR Utilization</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {outcomes.map((o) => (
              <TableRow key={o.id}>
                <TableCell className="font-medium text-[var(--text-primary)]">
                  {o.label}
                  <span className="ml-2 font-[var(--font-mono)] text-[11px] text-[var(--text-muted)]">{o.period}</span>
                </TableCell>
                <TableCell className="text-right font-[var(--font-mono)] tabular-nums">{o.surgeriesCompleted}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] tabular-nums">{o.avgRecoveryScore}</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] tabular-nums">{o.readmissionRate}%</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] tabular-nums">{o.avgWaitDays}d</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] tabular-nums">{o.patientSatisfaction}%</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] tabular-nums">{o.orUtilization}%</TableCell>
                <TableCell className="text-right font-[var(--font-mono)] tabular-nums">${o.clinicRevenueK.toLocaleString()}K</TableCell>
              </TableRow>
            ))}
            {outcomes.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="py-12 text-center text-xs text-[var(--text-muted)]">
                  No monthly KPI records logged yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
