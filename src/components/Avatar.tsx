import React, { useState } from 'react';
import { cn } from '../lib/utils';

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.replace(/^Dr\.\s*/i, '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ src, name, size = 'md', className }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  const dims =
    size === 'sm' ? 'h-7 w-7 text-[11px]' : size === 'lg' ? 'h-11 w-11 text-sm' : 'h-8 w-8 text-xs';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn(
          'rounded-full object-cover object-top shrink-0 border border-[var(--border-subtle)] bg-[var(--surface-muted)]',
          dims,
          className,
        )}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-[#EDF6F6] font-semibold text-[#0D6B6E] border border-[#CBE4E4] dark:bg-[#132B2E] dark:text-[#66C2C5] dark:border-[#1E4448]',
        dims,
        className,
      )}
    >
      {getInitials(name)}
    </div>
  );
}
