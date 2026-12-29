import React from 'react';
import { cn } from '../lib/utils';

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-7 w-7 shrink-0', className)}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="#0D6B6E" />
      <path
        d="M16 7.5C13.5 7.5 11.5 9.5 11.5 12V20C11.5 22.5 13.5 24.5 16 24.5C18.5 24.5 20.5 22.5 20.5 20V12C20.5 9.5 18.5 7.5 16 7.5Z"
        stroke="white"
        strokeWidth="1.75"
        strokeOpacity="0.92"
      />
      <path d="M11.5 16H20.5" stroke="white" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="16" cy="12.2" r="1.4" fill="white" />
      <circle cx="16" cy="19.8" r="1.4" fill="white" />
    </svg>
  );
}
