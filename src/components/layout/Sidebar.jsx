import React, { useContext } from 'react';
import { FiAward, FiBarChart2, FiHome, FiMap, FiSettings } from 'react-icons/fi';
import { Link, useLocation } from '../../router';
import { UserContext } from '../../context/UserContext';
import AccountMenu, { getAvatarSrc } from './AccountMenu';
import BrandMark from './BrandMark';

/**
 * Direction B navigation: an 88px icon rail on desktop that becomes a fixed
 * bottom tab bar at 860px and below. Labels stay short on screen; the
 * accessible name carries the full destination.
 */
export default function Sidebar({ theme, onThemeChange }) {
  const location = useLocation();
  const { user, isGuest, logout, userStats } = useContext(UserContext) || {};
  const guest = isGuest ?? user?.isGuest;
  const path = location.pathname;

  const nav = [
    { to: '/dashboard', short: 'Home', label: 'Dashboard', Icon: FiHome, active: path === '/dashboard' },
    { to: '/dashboard/learning-paths', short: 'Paths', label: 'Learning paths', Icon: FiMap, active: path.startsWith('/dashboard/learning') },
    { to: '/dashboard/stats', short: 'Ranks', label: 'Leaderboard', Icon: FiBarChart2, active: path === '/dashboard/stats' },
    { to: '/dashboard/achievements', short: 'Awards', label: 'Achievements', Icon: FiAward, active: path === '/dashboard/achievements' },
  ];
  const settingsActive = path === '/dashboard/settings';

  return (
    <aside id="primary-sidebar" className="nq-rail" aria-label="Primary navigation">
      <Link className="nq-brand nq-rail__brand" to="/dashboard" aria-label="NetQuest dashboard">
        <BrandMark />
      </Link>
      <nav className="nq-rail__nav" aria-label="Main">
        {nav.map(({ to, short, label, Icon, active }) => (
          <Link key={to} className="nq-rail__item" to={to} aria-label={`${short}, ${label}`} aria-current={active ? 'page' : undefined} title={label}>
            <Icon className="nq-rail__icon" aria-hidden="true" />
            <span aria-hidden="true">{short}</span>
          </Link>
        ))}
      </nav>
      <div className="nq-rail__foot">
        <Link className="nq-rail__item nq-rail__settings" to="/dashboard/settings" aria-current={settingsActive ? 'page' : undefined}>
          <FiSettings className="nq-rail__icon" aria-hidden="true" />
          <span>Settings</span>
        </Link>
        <AccountMenu
          user={user}
          isGuest={guest}
          logout={logout}
          userStats={userStats}
          theme={theme}
          onThemeChange={onThemeChange}
          placement="rail"
          triggerClassName="nq-rail__item"
        >
          <img className="nq-avatar" src={getAvatarSrc(user, guest)} alt="" />
          <span aria-hidden="true">You</span>
        </AccountMenu>
      </div>
    </aside>
  );
}
