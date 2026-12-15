import React, { useContext, useId } from 'react';
import { Link } from '../../router';
import { UserContext } from '../../context/UserContext';
import BrandMark from '../layout/BrandMark';
import '../../styles/ui/PracticeSetup.css';

function TrophyIcon() {
  const id = useId();
  return (
    <svg className="nq-setup__stat-icon" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset=".55" stopColor="#f3b432" />
          <stop offset="1" stopColor="#c9851a" />
        </linearGradient>
      </defs>
      <path d="M9 6h14v6a7 7 0 0 1-14 0z" fill={`url(#${id})`} />
      <path d="M9 8H5.5a1 1 0 0 0-1 1.2C5 12.5 7 14.5 10 14.8M23 8h3.5a1 1 0 0 1 1 1.2c-.5 3.3-2.5 5.3-5.5 5.6" fill="none" stroke="#c9851a" strokeWidth="2" strokeLinecap="round" />
      <path d="M14 18.5h4l.8 4h-5.6z" fill="#c9851a" />
      <rect className="nq-setup__trophy-base" x="10" y="22.5" width="12" height="4.5" rx="1.6" />
      <path d="M12 7.5h2.5v6.5a5 5 0 0 1-2.5-4z" fill="#fff" opacity=".45" />
      <path d="M16 8.6l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z" fill="#fff" opacity=".9" />
    </svg>
  );
}

function FlameIcon() {
  const id = useId();
  return (
    <svg className="nq-setup__stat-icon" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#f0503c" />
          <stop offset=".6" stopColor="#ff8a3d" />
          <stop offset="1" stopColor="#ffc24a" />
        </linearGradient>
      </defs>
      <path d="M16 3c1 4.5 7.5 7.5 7.5 15a7.5 7.5 0 0 1-15 0c0-3.6 1.8-5.6 3.4-7 .2 2 1.2 3.4 2.6 3.8C13.5 10.5 15 7 16 3z" fill={`url(#${id})`} />
      <path d="M16 14.5c.6 2.4 4 3.8 4 7.4a4 4 0 0 1-8 0c0-2 1-3 2-3.8.3 1 .8 1.6 1.5 1.8-.3-2.2-.1-3.8.5-5.4z" fill="#ffe08a" />
    </svg>
  );
}

export function ArrowIcon() {
  return (
    <svg className="nq-setup__arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M4 12h15m-6-6 6 6-6 6" />
    </svg>
  );
}

export function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M20 12H5m6-6-6 6 6 6" />
    </svg>
  );
}

/**
 * Shared frame for game setup screens: top bar with brand, topic, stats and a
 * dashboard exit, followed by the screen body.
 */
function PracticeSetupFrame({ topic = 'Practice', gameStats, screen, labelledBy, children }) {
  const userStats = useContext(UserContext)?.userStats;
  const streak = Number(userStats?.currentStreak) || 0;
  const bestScore = gameStats ? Number(gameStats.bestScore) || 0 : null;

  return (
    <div className="nq-setup" data-setup-screen={screen}>
      <header className="nq-setup__bar">
        <div className="nq-setup__brand">
          <BrandMark className="nq-setup__mark" eyesClassName="nq-setup__eyes" />
          <span>NetQuest</span>
        </div>
        <p className="nq-setup__topic">{topic}</p>
        <div className="nq-setup__bar-end">
          {bestScore !== null && (
            <div className="nq-setup__stat">
              <TrophyIcon />
              <b>{bestScore}</b>
              <span>personal best</span>
            </div>
          )}
          <div className="nq-setup__stat">
            <FlameIcon />
            <b>{streak}</b>
            <span>day streak</span>
          </div>
          <Link to="/dashboard" className="nq-setup__close" aria-label="Back to dashboard">
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M3 3l10 10M13 3 3 13" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </Link>
        </div>
      </header>
      <section className="nq-setup__body" aria-labelledby={labelledBy}>
        {children}
      </section>
    </div>
  );
}

export default PracticeSetupFrame;
