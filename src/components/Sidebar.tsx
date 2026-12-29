import React from 'react';
import {
  Activity,
  Building2,
  CalendarDays,
  CheckSquare,
  Download,
  LayoutDashboard,
  LogOut,
  Moon,
  Plus,
  Sun,
  Users,
  UserCog,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useClinic } from '../context/ClinicContext';
import { ROLE_LABELS } from '../lib/constants';
import { cn } from '../lib/utils';
import type { NavSection } from '../types/clinical';
import { Avatar } from './Avatar';
import { BrandMark } from './BrandMark';
import { SelectField } from './ui/input';

interface SidebarProps {
  activeNav: NavSection;
  onNavigate: (section: NavSection) => void;
  onOpenNewClinic: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'patients', label: 'Patients', icon: Users },
  { id: 'schedule', label: 'Schedule', icon: CalendarDays },
  { id: 'outcomes', label: 'Outcomes', icon: Activity },
  { id: 'tasks', label: 'Care Tasks', icon: CheckSquare },
  { id: 'team', label: 'Team & Roles', icon: UserCog },
  { id: 'clinics', label: 'Clinics', icon: Building2 },
  { id: 'export', label: 'Export & Docs', icon: Download },
];

export function Sidebar({
  activeNav,
  onNavigate,
  onOpenNewClinic,
  darkMode,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { user, profile, signOut } = useAuth();
  const { clinics, activeClinicId, selectClinic, effectiveRole, tasks, patients } = useClinic();

  const openTaskCount = tasks.filter((t) => t.status !== 'done').length;
  const activePatientCount = patients.filter((p) => p.stage !== 'Discharged').length;

  const sidebarContent = (
    <aside className="flex h-full w-[248px] flex-col border-r border-[var(--border-subtle)] bg-[var(--surface-card)]">
      {/* Brand Header */}
      <div className="flex h-15 items-center justify-between px-4 border-b border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => {
            onNavigate('overview');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-none"
        >
          <BrandMark />
          <span className="font-[var(--font-display)] text-[15px] font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            OrthoClinic AI
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-muted)] lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Clinic Switcher */}
      <div className="px-3 py-3 border-b border-[var(--border-subtle)]">
        <div className="flex items-center justify-between mb-1.5 px-1">
          <span className="text-[11px] font-medium text-[var(--text-muted)]">Active Facility</span>
          <button
            type="button"
            onClick={() => {
              onOpenNewClinic();
              onCloseMobile();
            }}
            className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            New
          </button>
        </div>
        {clinics.length > 0 ? (
          <SelectField
            aria-label="Select active clinic"
            value={activeClinicId}
            onChange={(e) => void selectClinic(e.target.value)}
            className="h-9 text-xs font-medium bg-[var(--surface-muted)] border-transparent"
          >
            {clinics.map((clinic) => (
              <option key={clinic.id} value={clinic.id}>
                {clinic.name}
              </option>
            ))}
          </SelectField>
        ) : (
          <p className="px-1 text-xs text-[var(--text-muted)]">No clinic selected</p>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          const count =
            item.id === 'patients'
              ? activePatientCount
              : item.id === 'tasks'
                ? openTaskCount
                : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile();
              }}
              className={cn(
                'flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap',
                isActive
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]',
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {count !== null && count > 0 && (
                <span
                  className={cn(
                    'font-[var(--font-mono)] text-[11px] tabular-nums',
                    isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]',
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Account Footer */}
      <div className="border-t border-[var(--border-subtle)] p-3 space-y-2">
        <div className="flex items-center gap-2.5 px-1 py-1">
          <Avatar
            src={profile?.avatarUrl || user?.photoURL}
            name={profile?.displayName || user?.displayName || 'Clinician'}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
              {profile?.displayName || user?.displayName || 'Clinician'}
            </p>
            <p className="truncate text-[11px] text-[var(--text-muted)]">
              {ROLE_LABELS[effectiveRole]}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {darkMode ? 'Light' : 'Dark'}
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 dark:hover:border-rose-900/50 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <div className="hidden lg:block lg:shrink-0 h-screen sticky top-0">{sidebarContent}</div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B1117]/45 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
