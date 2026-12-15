import React from 'react';

export default function BrandMark({ className = 'nq-brand__mark', eyesClassName = 'nq-brand__eyes' }) {
  return (
    <svg className={className} viewBox="0 0 50 42" fill="none" aria-hidden="true" focusable="false">
      <path d="M12 17 7 5m31 12 5-12" stroke="#008661" strokeWidth="5" strokeLinecap="round" />
      <rect x="1" y="11" width="48" height="30" rx="13" fill="#04785c" />
      <rect x="2" y="9" width="46" height="29" rx="12" fill="#2dce96" />
      <rect x="6" y="13" width="38" height="21" rx="9" fill="#083d36" />
      <g className={eyesClassName} stroke="#fffbe3" strokeWidth="3.3" strokeLinecap="round">
        <path d="M15 20v4m20-4v4" />
        <path d="M22 25q3 4 6 0" strokeWidth="2.3" />
      </g>
      <circle cx="25" cy="36" r="1.2" fill="#ffda48" />
    </svg>
  );
}
