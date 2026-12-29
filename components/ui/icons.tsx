import type { ReactNode } from "react";

// 22px, 2px line, square joins (docs/DESIGN.md section 6).
function Icon({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 22 22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

export function MenuIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M3 5h16M3 11h16M3 17h16" />
    </Icon>
  );
}

export function CloseIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M5 5l12 12M17 5L5 17" />
    </Icon>
  );
}

export function ChevronIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M6 9l5 5 5-5" />
    </Icon>
  );
}

export function BookIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M3 5h16v14H3zM3 10h16M7 3v3M15 3v3" />
    </Icon>
  );
}

export function ChatIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M3 4h16v11h-9l-4 4v-4H3z" />
    </Icon>
  );
}

export function CallIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M4 3h4l2 5-2.5 1.5a10 10 0 0 0 5 5L14 12l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 3 4a1 1 0 0 1 1-1z" />
    </Icon>
  );
}

/** A plan with three rooms. */
export function RoomsIcon({ className }: { className?: string }) {
  return (
    <Icon className={className}>
      <path d="M3 3h16v16H3zM11 3v16M11 11h8" />
    </Icon>
  );
}
