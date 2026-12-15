import React, { useId } from 'react';

/** Gold trophy from the Astra practice direction. Decorative. */
export function TrophyIcon({ className }) {
  const gradientId = `nq-trophy-${useId().replace(/:/g, '')}`;
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset=".55" stopColor="#f3b432" />
          <stop offset="1" stopColor="#c9851a" />
        </linearGradient>
      </defs>
      <path d="M9 6h14v6a7 7 0 0 1-14 0z" fill={`url(#${gradientId})`} />
      <path d="M9 8H5.5a1 1 0 0 0-1 1.2C5 12.5 7 14.5 10 14.8M23 8h3.5a1 1 0 0 1 1 1.2c-.5 3.3-2.5 5.3-5.5 5.6" fill="none" stroke="#c9851a" strokeWidth="2" strokeLinecap="round" />
      <path d="M14 18.5h4l.8 4h-5.6z" fill="#c9851a" />
      <rect x="10" y="22.5" width="12" height="4.5" rx="1.6" className="nq-trophy__base" />
      <path d="M12 7.5h2.5v6.5a5 5 0 0 1-2.5-4z" fill="#fff" opacity=".45" />
      <path d="M16 8.6l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z" fill="#fff" opacity=".9" />
    </svg>
  );
}

export function BoltIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M13.5 2 4.5 13.5h6l-1 8.5 9-11.5h-6z" fill="currentColor" />
    </svg>
  );
}
