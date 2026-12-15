import React from 'react';
import { FiSettings } from 'react-icons/fi';
import { Link } from '../../router';
import AccountMenu, { getAvatarSrc, getDisplayName } from './AccountMenu';
import BrandMark from './BrandMark';

/**
 * Phone-only sticky brand bar (hidden above 860px). The dashboard owns today
 * and streak, so this bar carries settings and the account menu.
 */
export default function AppHeader({ user, isGuest, logout, userStats, theme, onThemeChange }) {
  const displayName = getDisplayName(user, isGuest);
  return (
    <header className="nq-mobilebar">
      <Link className="nq-brand" to="/dashboard" aria-label="NetQuest dashboard">
        <BrandMark />
        <span className="nq-brand__name" aria-hidden="true">NetQuest</span>
      </Link>
      <div className="nq-mobilebar__end">
        <Link className="nq-mobilebar__icon" to="/dashboard/settings" aria-label="Settings">
          <FiSettings aria-hidden="true" />
        </Link>
        <AccountMenu
          user={user}
          isGuest={isGuest}
          logout={logout}
          userStats={userStats}
          theme={theme}
          onThemeChange={onThemeChange}
          placement="top"
          triggerClassName="nq-mobilebar__avatar"
        >
          <img className="nq-avatar" src={getAvatarSrc(user, isGuest)} alt={`${displayName} avatar`} />
        </AccountMenu>
      </div>
    </header>
  );
}
