import React, { useEffect, useState } from 'react';
import { FiLogOut, FiMenu, FiMoon, FiSun, FiVolume2, FiVolumeX, FiX } from 'react-icons/fi';
import { Link } from '../../router';
import logo from '../../assets/images/netquest.png';
import SoundManager from '../../utils/SoundManager';
import { Button, IconButton } from '../foundations/Primitives';

const DEFAULT_AVATAR = '/avatars/avatar1.png';

export default function AppHeader({
  user,
  isGuest,
  logout,
  menuOpen = false,
  onToggleMenu,
  menuButtonRef,
  resolvedTheme = 'dark',
  onToggleTheme,
}) {
  const [soundEnabled, setSoundEnabled] = useState(() => SoundManager.isSoundEnabled());

  useEffect(() => {
    if (typeof SoundManager.subscribe !== 'function') return undefined;
    return SoundManager.subscribe(setSoundEnabled);
  }, []);

  const toggleSound = () => setSoundEnabled(SoundManager.toggleSound());
  const storedAvatar = localStorage.getItem('net-study-settings-avatar');
  const avatar = isGuest
    ? (storedAvatar ? `/avatars/${storedAvatar}` : DEFAULT_AVATAR)
    : (user?.avatar ? `/avatars/${user.avatar}` : storedAvatar ? `/avatars/${storedAvatar}` : DEFAULT_AVATAR);

  const displayName = user?.displayName || user?.username || (isGuest ? 'Guest' : 'Operator');

  return (
    <header className="nq-app-header">
      <div className="nq-app-header__brand-group">
        <IconButton
          ref={menuButtonRef}
          className="nq-app-header__menu"
          label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-sidebar"
          onClick={onToggleMenu}
        >
          {menuOpen ? <FiX /> : <FiMenu />}
        </IconButton>
        <Link className="nq-app-brand" to="/dashboard" aria-label="NetQuest dashboard">
          <img src={logo} alt="" />
          <span>NetQuest</span>
        </Link>
      </div>
      <div className="nq-app-header__utilities" aria-label="Account and application controls">
        <IconButton
          label={`Use ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
          onClick={onToggleTheme}
        >
          {resolvedTheme === 'dark' ? <FiSun /> : <FiMoon />}
        </IconButton>
        <IconButton
          label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          aria-pressed={!soundEnabled}
          onClick={toggleSound}
        >
          {soundEnabled ? <FiVolume2 /> : <FiVolumeX />}
        </IconButton>
        {isGuest && (
          <div className="nq-app-header__session">
            <span>Guest mode</span>
            <Link to="/">Sign in to save progress</Link>
          </div>
        )}
        <img className="nq-app-header__avatar" src={avatar} alt={`${displayName} avatar`} />
        {user && (
          <Button size="sm" variant="secondary" onClick={logout}>
            <FiLogOut aria-hidden="true" /> {isGuest ? 'Exit guest' : 'Logout'}
          </Button>
        )}
      </div>
    </header>
  );
}
