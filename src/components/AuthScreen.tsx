import React from 'react';
import { AlertCircle, ArrowRight, Building2, ShieldCheck, Activity } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ASSETS } from '../lib/constants';
import { BrandMark } from './BrandMark';
import { Button } from './ui/button';

export function AuthScreen() {
  const { signInWithGoogle, signingIn, authError } = useAuth();
  const [heroFailed, setHeroFailed] = React.useState(false);

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[var(--surface-canvas)]">
      {/* Left Architectural Image Panel */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 overflow-hidden bg-[#162229]">
        {!heroFailed ? (
          <img
            src={ASSETS.clinicHero}
            alt="Modern orthopaedic surgical center lobby bathed in natural daylight"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#0B2D30] via-[#0F1E26] to-[#19303B]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#081319]/90 via-[#081319]/35 to-[#081319]/15" />

        <div className="absolute inset-x-0 bottom-0 p-10 xl:p-14 text-white">
          <p className="font-[var(--font-mono)] text-[11px] tracking-[0.14em] text-white/75">
            Orthopaedic Clinical Operations
          </p>
          <h1 className="mt-3 max-w-xl font-[var(--font-display)] text-3xl xl:text-4xl font-semibold leading-[1.15] tracking-tight text-white">
            Multi-clinic precision for surgical scheduling, patient recovery, and care teams.
          </h1>

          <div className="mt-8 grid grid-cols-3 gap-6 border-t border-white/20 pt-6 max-w-xl">
            <div>
              <p className="text-xs text-white/70">Data Sync</p>
              <p className="mt-1 text-sm font-medium text-white">Live Firestore</p>
            </div>
            <div>
              <p className="text-xs text-white/70">Access Control</p>
              <p className="mt-1 text-sm font-medium text-white">Clinic-Scoped RBAC</p>
            </div>
            <div>
              <p className="text-xs text-white/70">Export Ready</p>
              <p className="mt-1 text-sm font-medium text-white">CSV &amp; Source ZIP</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="flex flex-col justify-between p-8 sm:p-12 lg:col-span-6 xl:col-span-5 bg-[var(--surface-card)]">
        <div className="flex items-center gap-2.5">
          <BrandMark />
          <span className="font-[var(--font-display)] text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            OrthoClinic AI
          </span>
        </div>

        <div className="mx-auto w-full max-w-sm py-12">
          <h2 className="font-[var(--font-display)] text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Sign in to your clinic workspace
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            Authenticate with your verified Google account to access real-time surgical schedules, patient registries, and outcome dashboards.
          </p>

          {authError && (
            <div className="mt-5 flex items-start gap-2.5 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <div className="mt-7 space-y-3">
            <Button
              size="lg"
              className="w-full h-11 justify-between px-5"
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
            >
              <span className="flex items-center gap-2.5">
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1H12v2.98h5.36c-.23 1.24-.94 2.3-2 3.01v2.5h3.23c1.89-1.74 2.98-4.3 2.98-7.35 0-.71-.07-1.4-.22-2.14Z"
                  />
                  <path
                    fill="currentColor"
                    fillOpacity="0.8"
                    d="M12 22c2.7 0 4.96-.9 6.62-2.42l-3.23-2.5c-.9.6-2.04.96-3.39.96-2.6 0-4.81-1.76-5.6-4.12H3.06v2.58A10 10 0 0 0 12 22Z"
                  />
                  <path
                    fill="currentColor"
                    fillOpacity="0.65"
                    d="M6.4 13.92A6 6 0 0 1 6.08 12c0-.67.12-1.31.32-1.92V7.5H3.06A10 10 0 0 0 2 12c0 1.61.39 3.14 1.06 4.5l3.34-2.58Z"
                  />
                  <path
                    fill="currentColor"
                    fillOpacity="0.9"
                    d="M12 5.96c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.95 2.99 14.7 2 12 2a10 10 0 0 0-8.94 5.5l3.34 2.58C7.19 7.72 9.4 5.96 12 5.96Z"
                  />
                </svg>
                {signingIn ? 'Connecting…' : 'Continue with Google'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="mt-9 space-y-4 border-t border-[var(--border-subtle)] pt-6">
            <div className="flex items-start gap-3">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">Multi-Clinic Isolation</p>
                <p className="text-xs text-[var(--text-muted)]">Each clinic operates under isolated membership rules in Cloud Firestore.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">Role-Based Clinical Access</p>
                <p className="text-xs text-[var(--text-muted)]">Granular permissions for Network Admins, Clinic Admins, Surgeons, Physios, and Coordinators.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Activity className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">Live Outcomes &amp; Export</p>
                <p className="text-xs text-[var(--text-muted)]">Real-time surgical KPIs, interactive charts, CSV exports, and complete source ZIP bundle.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>OrthoClinic AI Clinical Operations</span>
          <span>Secured by Firebase Auth</span>
        </div>
      </div>
    </div>
  );
}
