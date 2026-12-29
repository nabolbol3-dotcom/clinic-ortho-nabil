import React, { useState } from 'react';
import { Building2, Database, Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useClinic } from '../context/ClinicContext';
import { parseFirestoreErrorMessage } from '../lib/firebase';
import { seedSampleClinicWorkspace } from '../services/clinicService';
import { Button } from './ui/button';
import { Card } from './ui/card';

export function ClinicOnboarding({ onOpenNewClinic }: { onOpenNewClinic: () => void }) {
  const { user, profile } = useAuth();
  const { refreshClinics } = useClinic();
  const [seeding, setSeeding] = useState(false);

  const handleLoadSample = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const clinicId = await seedSampleClinicWorkspace({
        uid: user.uid,
        displayName: profile?.displayName || user.displayName || 'Clinic Director',
        specialty: profile?.specialty || 'Clinical Operations',
        avatarUrl: profile?.avatarUrl || user.photoURL || '',
      });
      await refreshClinics(clinicId);
      toast.success('Sample clinic loaded into Cloud Firestore.');
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
      <Card className="w-full max-w-xl p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)]">
          <Building2 className="h-5 w-5" />
        </div>
        <h2 className="mt-5 font-[var(--font-display)] text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Initialize your first orthopaedic clinic
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          Your workspace is connected to Cloud Firestore. Create a blank facility tailored to your practice, or load a realistic sample clinic populated with patients, OR schedules, outcome metrics, and care tasks.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button
            size="lg"
            className="w-full"
            onClick={() => void handleLoadSample()}
            disabled={seeding}
          >
            {seeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
            {seeding ? 'Loading data…' : 'Load sample clinic'}
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="w-full"
            onClick={onOpenNewClinic}
            disabled={seeding}
          >
            <Plus className="h-4 w-4" />
            Create blank clinic
          </Button>
        </div>

        <p className="mt-5 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)]">
          You will be assigned Clinic Admin permissions on the facility you create, allowing you to manage surgical rosters, patient records, and role access.
        </p>
      </Card>
    </div>
  );
}
