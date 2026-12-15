import React from 'react';
import '../../styles/ui/SupportingPage.css';

/**
 * Shared frame for achievements, rankings and settings: tokens, fonts and controls only.
 * Each page draws its own header. Pass `title` for a plain utility heading.
 */
export default function SupportingPage({ title, className = '', children }) {
  return (
    <div className={`nq-page ${className}`.trim()}>
      {title && (
        <header className="nq-page__in nq-page__plain-head">
          <h1 className="nq-page__title">{title}</h1>
        </header>
      )}
      {children}
    </div>
  );
}
