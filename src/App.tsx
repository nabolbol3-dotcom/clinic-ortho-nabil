/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { AlertCircle, Bell, Database, Loader2, Menu, Plus, RotateCcw, X } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ClinicProvider, useClinic } from './context/ClinicContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { Sidebar } from './components/Sidebar';
import { ClinicOnboarding } from './components/ClinicOnboarding';
import { ClinicModal } from './components/modals/ClinicModal';
import { PatientModal } from './components/modals/PatientModal';
import { PatientDetailModal } from './components/modals/PatientDetailModal';
import { NotificationsDialog } from './components/modals/NotificationsDialog';
import { AppointmentModal } from './components/modals/AppointmentModal';
import { TaskModal } from './components/modals/TaskModal';
import { OverviewView } from './components/views/OverviewView';
import { PatientsView } from './components/views/PatientsView';
import { ScheduleView } from './components/views/ScheduleView';
import { OutcomesView } from './components/views/OutcomesView';
import { TasksView } from './components/views/TasksView';
import { TeamView } from './components/views/TeamView';
import { ClinicsView } from './components/views/ClinicsView';
import { ExportDocsView } from './components/views/ExportDocsView';
import { Button } from './components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './components/ui/dialog';
import { parseFirestoreErrorMessage } from './lib/firebase';
import { loadDemoDataIntoClinic, resetDemoDataInClinic } from './services/clinicService';
import type { Clinic, NavSection, PatientCase } from './types/clinical';

const NAV_TITLES: Record<NavSection, string> = {
  overview: 'Overview',
  patients: 'Patients',
  schedule: 'Schedule',
  outcomes: 'Outcomes',
  tasks: 'Care Tasks',
  team: 'Team & Roles',
  clinics: 'Clinics',
  export: 'Export & Docs',
};

function DashboardShell() {
  const { user, profile, authReady } = useAuth();
  const {
    activeClinic,
    activeClinicId,
    clinics,
    patients,
    clinicsLoading,
    error,
    clearError,
    canManageClinic,
    canWriteClinical,
    isDemoMode,
    unreadNotificationsCount,
  } = useClinic();

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('orthoclinic-theme') === 'dark';
    } catch {
      return false;
    }
  });

  // Modals
  const [clinicModalOpen, setClinicModalOpen] = useState(false);
  const [editingClinic, setEditingClinic] = useState<Clinic | null>(null);
  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<PatientCase | null>(null);
  const [detailPatient, setDetailPatient] = useState<PatientCase | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoStatusLabel, setDemoStatusLabel] = useState('');
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('orthoclinic-theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
  }, [darkMode]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--surface-canvas)]">
        <div className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
          Initializing OrthoClinic AI…
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const openNewClinic = () => {
    setEditingClinic(null);
    setClinicModalOpen(true);
  };

  const openEditClinic = (clinic: Clinic) => {
    setEditingClinic(clinic);
    setClinicModalOpen(true);
  };

  const openNewPatient = () => {
    setEditingPatient(null);
    setPatientModalOpen(true);
  };

  const openEditPatient = (patient: PatientCase) => {
    setEditingPatient(patient);
    setPatientModalOpen(true);
  };

  const openPatientDetail = (patient: PatientCase) => {
    setDetailPatient(patient);
    setDetailModalOpen(true);
  };

  const handleLoadDemoData = async () => {
    if (!activeClinicId || !user || demoBusy) return;
    setDemoBusy(true);
    setDemoStatusLabel('Preparing demo records…');
    try {
      const result = await loadDemoDataIntoClinic(
        activeClinicId,
        {
          uid: user.uid,
          displayName: profile?.displayName || user.displayName || 'Clinic Director',
        },
        (label) => setDemoStatusLabel(label),
      );
      toast.success(
        result.totalWritten === 0
          ? `All ${result.totalSkipped} demo records already exist (no duplicates created).`
          : result.totalSkipped > 0
            ? `Added ${result.totalWritten} missing demo records (${result.totalSkipped} existing preserved).`
            : `Loaded ${result.totalWritten} synthetic demo records across all collections.`,
      );
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    } finally {
      setDemoBusy(false);
      setDemoStatusLabel('');
    }
  };

  const handleConfirmResetDemoData = async () => {
    if (!activeClinicId || demoBusy) return;
    setDemoBusy(true);
    setDemoStatusLabel('Removing demo records…');
    try {
      const deletedCount = await resetDemoDataInClinic(activeClinicId, (label) => setDemoStatusLabel(label));
      setResetConfirmOpen(false);
      if (detailPatient?.isDemo) {
        setDetailModalOpen(false);
        setDetailPatient(null);
      }
      toast.success(`Removed ${deletedCount} synthetic demo records. Non-demo records preserved.`);
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    } finally {
      setDemoBusy(false);
      setDemoStatusLabel('');
    }
  };

  const showPrimaryAction = Boolean(activeClinic && canWriteClinical && activeNav !== 'export' && activeNav !== 'team');

  const renderPrimaryAction = () => {
    if (!showPrimaryAction) return null;
    if (activeNav === 'schedule') {
      return (
        <Button size="sm" onClick={() => setAppointmentModalOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Book slot
        </Button>
      );
    }
    if (activeNav === 'tasks') {
      return (
        <Button size="sm" onClick={() => setTaskModalOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          New task
        </Button>
      );
    }
    if (activeNav === 'clinics') {
      return (
        <Button size="sm" onClick={openNewClinic}>
          <Plus className="h-3.5 w-3.5" />
          Add clinic
        </Button>
      );
    }
    return (
      <Button size="sm" onClick={openNewPatient}>
        <Plus className="h-3.5 w-3.5" />
        New patient
      </Button>
    );
  };

  return (
    <div className="flex min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <Sidebar
        activeNav={activeNav}
        onNavigate={setActiveNav}
        onOpenNewClinic={openNewClinic}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((v) => !v)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface-card)]/95 px-4 sm:px-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] lg:hidden cursor-pointer shrink-0"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div className="flex items-center gap-2 min-w-0 text-sm">
              {activeClinic && (
                <>
                  <span className="hidden sm:inline truncate max-w-[220px] text-[var(--text-muted)]">
                    {activeClinic.name}
                  </span>
                  <span className="hidden sm:inline text-[var(--text-muted)]" aria-hidden="true">
                    /
                  </span>
                </>
              )}
              <h1 className="font-[var(--font-display)] text-[15px] font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
                {NAV_TITLES[activeNav]}
              </h1>
              {isDemoMode && (
                <span className="font-[var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400 whitespace-nowrap">
                  DEMO MODE
                </span>
              )}
              {demoBusy && demoStatusLabel && (
                <span className="hidden xl:inline text-xs text-[var(--text-muted)] whitespace-nowrap">
                  {demoStatusLabel}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeClinic && canManageClinic && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleLoadDemoData()}
                  disabled={demoBusy}
                  className="hidden sm:inline-flex"
                >
                  {demoBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Database className="h-3.5 w-3.5" />}
                  Load Demo Data
                </Button>
                {isDemoMode && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setResetConfirmOpen(true)}
                    disabled={demoBusy}
                    className="hidden md:inline-flex text-rose-700 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Demo Data
                  </Button>
                )}
              </>
            )}
            {activeClinic && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setNotificationsOpen(true)}
                aria-label={`Open notifications (${unreadNotificationsCount} unread)`}
                className="gap-1.5 px-2.5"
              >
                <Bell className="h-4 w-4 text-[var(--text-secondary)]" />
                {unreadNotificationsCount > 0 && (
                  <span className="font-[var(--font-mono)] text-xs font-semibold tabular-nums text-[var(--accent-primary)]">
                    {unreadNotificationsCount}
                  </span>
                )}
              </Button>
            )}
            {renderPrimaryAction()}
          </div>
        </header>

        {/* Live Firestore Error Banner */}
        {error && (
          <div className="mx-4 mt-4 sm:mx-6 flex items-start justify-between gap-3 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              aria-label="Dismiss error"
              onClick={clearError}
              className="rounded p-0.5 hover:bg-rose-100 dark:hover:bg-rose-900/40 cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto flex flex-col">
          {clinicsLoading ? (
            <div className="flex flex-1 items-center justify-center py-20">
              <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
                Loading clinics…
              </div>
            </div>
          ) : clinics.length === 0 && activeNav !== 'export' ? (
            <ClinicOnboarding onOpenNewClinic={openNewClinic} />
          ) : (
            <>
              {activeNav === 'overview' && (
                <OverviewView
                  onNavigate={setActiveNav}
                  onOpenNewPatient={openNewPatient}
                  onOpenNewAppointment={() => setAppointmentModalOpen(true)}
                  onOpenNewTask={() => setTaskModalOpen(true)}
                  onSelectPatient={(id) => {
                    const found = patients.find((p) => p.id === id);
                    if (found) openPatientDetail(found);
                  }}
                />
              )}
              {activeNav === 'patients' && (
                <PatientsView
                  onNewPatient={openNewPatient}
                  onEditPatient={openEditPatient}
                  onViewPatient={openPatientDetail}
                />
              )}
              {activeNav === 'schedule' && (
                <ScheduleView onNewAppointment={() => setAppointmentModalOpen(true)} />
              )}
              {activeNav === 'outcomes' && <OutcomesView />}
              {activeNav === 'tasks' && <TasksView onNewTask={() => setTaskModalOpen(true)} />}
              {activeNav === 'team' && <TeamView />}
              {activeNav === 'clinics' && (
                <ClinicsView onNewClinic={openNewClinic} onEditClinic={openEditClinic} />
              )}
              {activeNav === 'export' && <ExportDocsView />}
            </>
          )}
        </main>
      </div>

      {/* Interactive Modals */}
      <ClinicModal open={clinicModalOpen} onOpenChange={setClinicModalOpen} editingClinic={editingClinic} />
      <PatientModal open={patientModalOpen} onOpenChange={setPatientModalOpen} editingPatient={editingPatient} />
      <PatientDetailModal
        patient={detailPatient}
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
        onEdit={openEditPatient}
      />
      <NotificationsDialog open={notificationsOpen} onOpenChange={setNotificationsOpen} />
      <AppointmentModal open={appointmentModalOpen} onOpenChange={setAppointmentModalOpen} />
      <TaskModal open={taskModalOpen} onOpenChange={setTaskModalOpen} />

      <Dialog open={resetConfirmOpen} onOpenChange={setResetConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Demo Data</DialogTitle>
            <DialogDescription>
              This deletes only the synthetic demo records (100 patients, cases, AI assessments, doctor approvals, appointments, reports, notifications, outcomes, and tasks) inside{' '}
              <span className="font-medium text-[var(--text-primary)]">{activeClinic?.name || 'this clinic'}</span>. Any non-demo records you created manually will be preserved.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetConfirmOpen(false)} disabled={demoBusy}>
              Cancel
            </Button>
            <Button
              onClick={() => void handleConfirmResetDemoData()}
              disabled={demoBusy}
              className="bg-rose-700 hover:bg-rose-800 text-white dark:bg-rose-600 dark:hover:bg-rose-700"
            >
              {demoBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
              {demoBusy ? 'Resetting…' : 'Confirm reset'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Toaster position="bottom-right" theme={darkMode ? 'dark' : 'light'} richColors closeButton />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ClinicProvider>
          <DashboardShell />
        </ClinicProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
