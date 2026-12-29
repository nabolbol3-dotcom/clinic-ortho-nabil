import React from 'react';
import { Building2, Check, Pencil, Plus } from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import { CLINIC_STATUS_LABELS } from '../../lib/constants';
import type { Clinic } from '../../types/clinical';
import { Button } from '../ui/button';
import { Card } from '../ui/card';

interface ClinicsViewProps {
  onNewClinic: () => void;
  onEditClinic: (clinic: Clinic) => void;
}

export function ClinicsView({ onNewClinic, onEditClinic }: ClinicsViewProps) {
  const { clinics, activeClinicId, selectClinic, canManageClinic } = useClinic();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-semibold text-[var(--text-primary)]">
            Connected Orthopaedic Facilities
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Switch between isolated clinic workspaces or provision a new surgical center.
          </p>
        </div>
        <Button size="sm" onClick={onNewClinic}>
          <Plus className="h-3.5 w-3.5" />
          Add clinic facility
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {clinics.map((clinic) => {
          const isCurrent = clinic.id === activeClinicId;
          return (
            <Card
              key={clinic.id}
              className={`p-5 flex flex-col justify-between transition-colors ${
                isCurrent ? 'border-[var(--accent-primary)]' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{clinic.name}</h3>
                      <p className="font-[var(--font-mono)] text-[11px] text-[var(--text-muted)]">
                        {clinic.code} · {clinic.city}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="mt-4 text-xs text-[var(--text-secondary)]">{clinic.specialtyFocus}</p>
                <p
                  className={`mt-1 text-xs font-medium ${
                    clinic.status === 'active'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {CLINIC_STATUS_LABELS[clinic.status]}
                </p>

                <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-4">
                  <div>
                    <p className="text-[11px] text-[var(--text-muted)]">OR Suites</p>
                    <p className="font-[var(--font-mono)] text-base font-semibold tabular-nums text-[var(--text-primary)]">
                      {clinic.operatingRooms}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[var(--text-muted)]">Surgeons</p>
                    <p className="font-[var(--font-mono)] text-base font-semibold tabular-nums text-[var(--text-primary)]">
                      {clinic.activeSurgeons}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[var(--text-muted)]">Beds</p>
                    <p className="font-[var(--font-mono)] text-base font-semibold tabular-nums text-[var(--text-primary)]">
                      {clinic.bedCapacity}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2">
                <Button
                  variant={isCurrent ? 'secondary' : 'outline'}
                  size="sm"
                  className="flex-1"
                  onClick={() => void selectClinic(clinic.id)}
                  disabled={isCurrent}
                >
                  {isCurrent && <Check className="h-3.5 w-3.5" />}
                  {isCurrent ? 'Active workspace' : 'Switch to clinic'}
                </Button>
                {canManageClinic && isCurrent && (
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={`Edit ${clinic.name}`}
                    onClick={() => onEditClinic(clinic)}
                    className="h-8 w-8"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
