import React from 'react';

export const STAT_ICON_OPTIONS = [
  { value: 'mic', label: 'Microphone' },
  { value: 'users', label: 'Communauté' },
  { value: 'handshake', label: 'Partenariat' },
  { value: 'storefront', label: 'Exposants' },
  { value: 'clapperboard', label: 'Documentaire' },
  { value: 'calendar', label: 'Édition' },
  { value: 'globe', label: 'Audience en ligne' },
] as const;

export type StatIconName = (typeof STAT_ICON_OPTIONS)[number]['value'];

type StatIconProps = {
  name?: string | null;
  className?: string;
};

export function StatIcon({ name, className = '' }: StatIconProps) {
  const paths: Record<StatIconName, React.ReactNode> = {
    mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    handshake: <><path d="m11 17 2 2a2 2 0 0 0 3-3" /><path d="m14 14 4 4a2 2 0 0 0 3-3l-7-7-4 1-3-3-5 5 5 5 3-1" /><path d="m2 12 4 4m16-4-2 2M8 6l2-2a2 2 0 0 1 3 0l1 1" /></>,
    storefront: <><path d="M3 10v10h18V10M2 10l2-7h16l2 7" /><path d="M2 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /><path d="M9 20v-6h6v6" /></>,
    clapperboard: <><path d="M4 4h16v16H4zM4 9h16M8 4l3 5m2-5 3 5m2-5 3 5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
    globe: <><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" /></>,
  };

  if (!name || !(name in paths)) return null;

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
    >
      {paths[name as StatIconName]}
    </svg>
  );
}
