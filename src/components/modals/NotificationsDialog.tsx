import React from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useClinic } from '../../context/ClinicContext';
import { parseFirestoreErrorMessage } from '../../lib/firebase';
import { markAllNotificationsRead, markNotificationRead } from '../../services/clinicService';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';

interface NotificationsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NotificationsDialog({ open, onOpenChange }: NotificationsDialogProps) {
  const { activeClinicId, notifications, unreadNotificationsCount } = useClinic();

  const handleMarkOne = async (id: string, currentlyRead: boolean) => {
    if (!activeClinicId) return;
    try {
      await markNotificationRead(activeClinicId, id, !currentlyRead);
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    }
  };

  const handleMarkAll = async () => {
    if (!activeClinicId) return;
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    try {
      await markAllNotificationsRead(activeClinicId, unreadIds);
      toast.success('All notifications marked read.');
    } catch (err) {
      toast.error(parseFirestoreErrorMessage(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--accent-primary)]" />
              Notifications
            </DialogTitle>
            {unreadNotificationsCount > 0 && (
              <Button variant="ghost" size="sm" onClick={() => void handleMarkAll()}>
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </Button>
            )}
          </div>
          <DialogDescription>
            {unreadNotificationsCount} unread alert{unreadNotificationsCount === 1 ? '' : 's'} synced live from Cloud Firestore.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[55vh] overflow-y-auto divide-y divide-[var(--border-subtle)] -mx-2 px-2">
          {notifications.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--text-muted)]">
              No notifications yet.
            </p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`py-3 flex items-start justify-between gap-3 ${n.read ? 'opacity-65' : ''}`}
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-[var(--text-primary)]">{n.title}</p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">{n.message}</p>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    <span
                      className={
                        n.severity === 'urgent'
                          ? 'font-medium text-rose-700 dark:text-rose-400'
                          : n.severity === 'warning'
                            ? 'font-medium text-amber-700 dark:text-amber-400'
                            : 'text-[var(--text-secondary)]'
                      }
                    >
                      {n.severity.charAt(0).toUpperCase() + n.severity.slice(1)}
                    </span>{' '}
                    · {n.category} · {n.createdLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleMarkOne(n.id, n.read)}
                  className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {n.read ? 'Mark unread' : 'Mark read'}
                </button>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
