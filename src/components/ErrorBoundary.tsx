import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { parseFirestoreErrorMessage } from '../lib/firebase';
import { Button } from './ui/button';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: parseFirestoreErrorMessage(error),
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('OrthoClinic UI ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface-canvas)] p-6">
          <div className="w-full max-w-md rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6">
            <div className="flex items-center gap-3 text-rose-700 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h2 className="text-base font-semibold">Clinical workspace interrupted</h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {this.state.message || 'An unexpected error occurred while synchronizing with Cloud Firestore.'}
            </p>
            <div className="mt-5 flex items-center gap-2">
              <Button onClick={() => window.location.reload()}>
                <RotateCcw className="h-4 w-4" />
                Reload workspace
              </Button>
              <Button variant="outline" onClick={() => this.setState({ hasError: false, message: '' })}>
                Try recovering
              </Button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
