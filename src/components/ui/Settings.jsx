import React, { useContext, useEffect, useState } from 'react';
import { FiAlertCircle, FiBell, FiBellOff, FiCheck, FiInfo, FiMonitor, FiMoon, FiRefreshCw, FiSun, FiVolume2, FiVolumeX } from 'react-icons/fi';
import '../../styles/ui/Settings.css';
import { UserContext } from '../../context/UserContext';
import { updateUserProfile } from '../../services/api';
import SoundManager from '../../utils/SoundManager';
import { useTheme } from '../../hooks/useTheme';
import { LoadingState } from '../foundations/Primitives';
import SupportingPage from './SupportingPage';

const PREFIX = 'net-study-settings-';
const SOUND_KEY = `${PREFIX}soundEnabled`;
const NOTIFICATIONS_KEY = `${PREFIX}notificationsEnabled`;
const DIFFICULTY_KEY = `${PREFIX}defaultDifficulty`;
const USERNAME_KEY = `${PREFIX}username`;
const EMAIL_KEY = `${PREFIX}email`;
const AVATAR_KEY = `${PREFIX}avatar`;

function readBool(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function Settings() {
  const { user, loading } = useContext(UserContext);
  const { theme, resolvedTheme, setTheme } = useTheme();

  const [soundEnabled, setSoundEnabled] = useState(() => readBool(SOUND_KEY, SoundManager.isSoundEnabled()));
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => readBool(NOTIFICATIONS_KEY, true));
  const [defaultDifficulty, setDefaultDifficulty] = useState(() => localStorage.getItem(DIFFICULTY_KEY) || 'medium');
  const [username, setUsername] = useState(() => localStorage.getItem(USERNAME_KEY) || '');
  const [email, setEmail] = useState(() => localStorage.getItem(EMAIL_KEY) || '');
  const [selectedAvatar, setSelectedAvatar] = useState(() => localStorage.getItem(AVATAR_KEY) || 'avatar1.png');
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      setUsername((prev) => prev || user.displayName || user.username || '');
      setEmail((prev) => prev || user.email || '');
    }
  }, [user, loading]);

  useEffect(() => {
    if (typeof SoundManager.setSoundEnabled === 'function') {
      SoundManager.setSoundEnabled(soundEnabled);
    } else {
      localStorage.setItem(SOUND_KEY, JSON.stringify(soundEnabled));
      localStorage.setItem('netQuestSoundEnabled', String(soundEnabled));
    }
  }, [soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notificationsEnabled));
      localStorage.setItem(DIFFICULTY_KEY, defaultDifficulty);
      localStorage.setItem(USERNAME_KEY, username || '');
      localStorage.setItem(EMAIL_KEY, email || '');
      localStorage.setItem(AVATAR_KEY, selectedAvatar || 'avatar1.png');
    } catch { /* ignore storage errors */ }
  }, [notificationsEnabled, defaultDifficulty, username, email, selectedAvatar]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (typeof SoundManager.setSoundEnabled === 'function') SoundManager.setSoundEnabled(next);
    if (next) SoundManager.play('click');
  };

  const handleAvatarSelect = (avatar) => {
    setSelectedAvatar(avatar);
    localStorage.setItem(AVATAR_KEY, avatar);
    if (soundEnabled) SoundManager.play('click');
  };

  const saveSettings = async () => {
    setIsSaving(true);
    setErrorMessage('');
    try {
      if (user && !user.isGuest && (user.id || user._id)) {
        await updateUserProfile(user.id || user._id, {
          displayName: username,
          avatar: selectedAvatar,
          preferences: {
            theme,
            darkMode: resolvedTheme === 'dark',
            soundEnabled,
            notificationsEnabled,
            defaultDifficulty,
          },
        });
      }
      setShowSuccessMessage(true);
      setTimeout(() => setShowSuccessMessage(false), 3000);
      if (soundEnabled) SoundManager.play('correct');
    } catch {
      setErrorMessage('Failed to save settings. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const resetSettings = () => {
    setTheme('system');
    setSoundEnabled(true);
    if (typeof SoundManager.setSoundEnabled === 'function') SoundManager.setSoundEnabled(true);
    setNotificationsEnabled(true);
    setDefaultDifficulty('medium');
    setSelectedAvatar('avatar1.png');
    if (!user || user.isGuest) {
      setUsername('');
      setEmail('');
    }
    setErrorMessage('');
    if (soundEnabled) SoundManager.play('click');
  };

  if (loading) {
    return <SupportingPage title="Settings" className="nq-settings"><div className="nq-page__in"><LoadingState label="Loading settings..." /></div></SupportingPage>;
  }

  const isGuest = !user || Boolean(user.isGuest);
  const themes = [['system', 'System', FiMonitor], ['dark', 'Dark', FiMoon], ['light', 'Light', FiSun]];

  return (
    <SupportingPage title="Settings" className="nq-settings">
      <div className="nq-page__in nq-page__body">
        {(showSuccessMessage || errorMessage || isGuest) && (
          <div className="nq-settings__notes">
            {showSuccessMessage && (
              <div className="nq-page__note nq-page__note--success" role="status" aria-live="polite">
                <FiCheck aria-hidden="true" /><span>Settings saved successfully!</span>
              </div>
            )}
            {errorMessage && (
              <div className="nq-page__note nq-page__note--error" role="alert">
                <FiAlertCircle aria-hidden="true" /><span>{errorMessage}</span>
              </div>
            )}
            {isGuest && (
              <p className="nq-page__note">
                <FiInfo aria-hidden="true" />
                <span><strong>Guest mode.</strong> Your settings stay on this device.{import.meta.env.VITE_GUEST_DEMO !== 'true' && ' Sign in to save them to your account.'}</span>
              </p>
            )}
          </div>
        )}

        <section className="nq-settings__group" aria-labelledby="settings-profile-title">
          <div className="nq-settings__intro">
            <h2 id="settings-profile-title">Profile</h2>
            <p>How you appear on the leaderboard and in the app.</p>
          </div>
          <div className="nq-settings__controls">
            <div className="nq-settings__field">
              <label htmlFor="username">Display name</label>
              <input
                type="text"
                id="username"
                className="nq-settings__input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter display name"
                disabled={loading}
              />
            </div>
            <div className="nq-settings__field">
              <label htmlFor="email">Email (account reference)</label>
              <input
                type="email"
                id="email"
                className="nq-settings__input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email"
                disabled={!isGuest}
                aria-describedby={!isGuest ? 'email-hint' : undefined}
              />
              {!isGuest && <small id="email-hint" className="nq-settings__hint">Your account manages this address.</small>}
            </div>
            <fieldset className="nq-settings__field">
              <legend>Avatar</legend>
              <div className="nq-settings__avatars">
                {[1, 2, 3, 4, 5, 6].map((num) => {
                  const avatarFile = `avatar${num}.png`;
                  const selected = selectedAvatar === avatarFile;
                  return (
                    <button
                      type="button"
                      key={num}
                      className={`nq-settings__avatar${selected ? ' is-selected' : ''}`}
                      onClick={() => handleAvatarSelect(avatarFile)}
                      aria-label={`Use avatar ${num}`}
                      aria-pressed={selected}
                    >
                      <img src={`/avatars/${avatarFile}`} alt="" />
                      {selected && <span className="nq-settings__avatar-check" aria-hidden="true"><FiCheck /></span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>
        </section>

        <section className="nq-settings__group" aria-labelledby="settings-appearance-title">
          <div className="nq-settings__intro">
            <h2 id="settings-appearance-title">Appearance</h2>
            <p>System follows your device setting.</p>
          </div>
          <div className="nq-settings__controls">
            <fieldset className="nq-settings__field">
              <legend>Theme</legend>
              <div className="nq-settings__choices">
                {themes.map(([value, label, Icon]) => (
                  <label key={value} className={`nq-settings__choice${theme === value ? ' is-active' : ''}`}>
                    <input type="radio" name="theme" value={value} checked={theme === value} onChange={() => setTheme(value)} />
                    <Icon aria-hidden="true" /><span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </section>

        <section className="nq-settings__group" aria-labelledby="settings-sound-title">
          <div className="nq-settings__intro">
            <h2 id="settings-sound-title">Sound and notifications</h2>
            <p>Audio feedback during practice and daily reminders.</p>
          </div>
          <div className="nq-settings__controls">
            <div className="nq-settings__row">
              <span id="sound-label" className="nq-settings__row-label">Sound effects</span>
              <button type="button" className={`nq-settings__toggle${soundEnabled ? ' is-on' : ''}`} onClick={toggleSound} aria-pressed={soundEnabled} aria-labelledby="sound-label sound-state">
                {soundEnabled ? <FiVolume2 aria-hidden="true" /> : <FiVolumeX aria-hidden="true" />}
                <span id="sound-state">{soundEnabled ? 'Enabled' : 'Disabled'}</span>
              </button>
            </div>
            <div className="nq-settings__row">
              <span id="notifications-label" className="nq-settings__row-label">Daily challenges</span>
              <button type="button" className={`nq-settings__toggle${notificationsEnabled ? ' is-on' : ''}`} onClick={() => setNotificationsEnabled(!notificationsEnabled)} aria-pressed={notificationsEnabled} aria-labelledby="notifications-label notifications-state">
                {notificationsEnabled ? <FiBell aria-hidden="true" /> : <FiBellOff aria-hidden="true" />}
                <span id="notifications-state">{notificationsEnabled ? 'Enabled' : 'Disabled'}</span>
              </button>
            </div>
          </div>
        </section>

        <section className="nq-settings__group" aria-labelledby="settings-game-title">
          <div className="nq-settings__intro">
            <h2 id="settings-game-title">Game preferences</h2>
            <p>Where new practice rounds start.</p>
          </div>
          <div className="nq-settings__controls">
            <fieldset className="nq-settings__field">
              <legend>Default difficulty</legend>
              <div className="nq-settings__choices">
                {['easy', 'medium', 'hard'].map((level) => (
                  <label key={level} className={`nq-settings__choice${defaultDifficulty === level ? ' is-active' : ''}`}>
                    <input type="radio" name="difficulty" value={level} checked={defaultDifficulty === level} onChange={() => setDefaultDifficulty(level)} />
                    <span>{level.charAt(0).toUpperCase() + level.slice(1)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </section>

        <div className="nq-settings__actions">
          <button type="button" className="nq-page__quiet" onClick={resetSettings} disabled={isSaving}>
            <FiRefreshCw aria-hidden="true" /><span>Reset to Default</span>
          </button>
          <button type="button" className="nq-page__cta" onClick={saveSettings} disabled={isSaving}>
            <FiCheck aria-hidden="true" /><span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>
    </SupportingPage>
  );
}
