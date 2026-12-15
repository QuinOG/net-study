import React, { useEffect, useId, useRef, useState } from 'react';
import { FiLogOut, FiSettings } from 'react-icons/fi';
import { Link } from '../../router';
import SoundManager from '../../utils/SoundManager';
import { getLevelProgress, getRankTitle } from '../../utils/progression';

const DEFAULT_AVATAR = '/avatars/avatar1.png';
const THEMES = [['light', 'Light'], ['dark', 'Dark'], ['system', 'System']];
const focusableSelector = 'a[href], button:not([disabled])';

function readStoredAvatar() {
  try { return localStorage.getItem('net-study-settings-avatar'); } catch { return null; }
}

export function getAvatarSrc(user, isGuest) {
  const stored = readStoredAvatar();
  if (!isGuest && user?.avatar) return `/avatars/${user.avatar}`;
  return stored ? `/avatars/${stored}` : DEFAULT_AVATAR;
}

export function getDisplayName(user, isGuest) {
  return user?.displayName || user?.username || (isGuest ? 'Guest' : 'Operator');
}

/**
 * Account button plus a non-modal popover with theme, sound, settings and sign out.
 * `placement` picks where the popover opens: beside the desktop rail, above the
 * phone tab bar, or below the phone top bar.
 */
export default function AccountMenu({
  user,
  isGuest,
  logout,
  userStats,
  theme = 'system',
  onThemeChange,
  placement = 'rail',
  className = '',
  triggerClassName = '',
  children,
}) {
  const [open, setOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => SoundManager.isSoundEnabled());
  const wrapRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();

  const name = getDisplayName(user, isGuest);
  const progress = getLevelProgress(userStats?.totalXP || 0);
  const rank = getRankTitle(progress.level);

  useEffect(() => {
    if (typeof SoundManager.subscribe !== 'function') return undefined;
    return SoundManager.subscribe(setSoundEnabled);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    menuRef.current?.querySelector(focusableSelector)?.focus();
    const onPointerDown = (event) => { if (!wrapRef.current?.contains(event.target)) setOpen(false); };
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const onBlur = (event) => {
    if (open && event.relatedTarget && !wrapRef.current?.contains(event.relatedTarget)) setOpen(false);
  };
  const close = () => setOpen(false);

  return (
    <div className={`nq-account nq-account--${placement} ${className}`.trim()} ref={wrapRef} onBlur={onBlur}>
      <button
        ref={triggerRef}
        type="button"
        className={`nq-account__trigger ${triggerClassName}`.trim()}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`${placement === 'rail' ? 'You, ' : ''}Account: ${name}, level ${progress.level}${isGuest ? ', guest mode' : ''}`}
        onClick={() => setOpen(value => !value)}
      >
        {children}
      </button>
      {open && (
        <div ref={menuRef} id={menuId} className="nq-account__menu" role="dialog" aria-label="Account and preferences">
          <div className="nq-account__who">
            <img className="nq-avatar" src={getAvatarSrc(user, isGuest)} alt="" />
            <div>
              <strong>{name}</strong>
              <small>Level {progress.level} · {rank}</small>
            </div>
          </div>
          {isGuest && (
            <p className="nq-account__guest">
              Guest mode. {import.meta.env.VITE_GUEST_DEMO === 'true' ? 'Progress stays in this browser.' : <Link to="/" onClick={close}>Sign in to save progress</Link>}
            </p>
          )}
          <div className="nq-account__group" role="group" aria-label="Theme">
            <span aria-hidden="true">Theme</span>
            <div className="nq-account__seg">
              {THEMES.map(([value, label]) => (
                <button key={value} type="button" aria-pressed={theme === value} onClick={() => onThemeChange?.(value)}>{label}</button>
              ))}
            </div>
          </div>
          <button
            type="button"
            className="nq-account__row"
            role="switch"
            aria-checked={soundEnabled}
            onClick={() => setSoundEnabled(SoundManager.toggleSound())}
          >
            Sound effects <span className="nq-account__state">{soundEnabled ? 'On' : 'Off'}</span>
          </button>
          <Link className="nq-account__row" to="/dashboard/settings" onClick={close}>
            <FiSettings aria-hidden="true" /> All settings
          </Link>
          {user && (
            <button type="button" className="nq-account__row nq-account__signout" onClick={() => { close(); logout?.(); }}>
              <FiLogOut aria-hidden="true" /> {isGuest ? 'Exit guest mode' : 'Sign out'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
