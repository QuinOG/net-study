import React, { useContext, useEffect, useState } from 'react';
import { FiBell, FiBellOff, FiCheck, FiMonitor, FiMoon, FiRefreshCw, FiSliders, FiSun, FiUser, FiVolume2, FiVolumeX, FiX } from 'react-icons/fi';
import '../../styles/ui/Settings.css';
import { UserContext } from '../../context/UserContext';
import { updateUserProfile } from '../../services/api';
import SoundManager from '../../utils/SoundManager';
import { useTheme } from '../../hooks/useTheme';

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
    return (
      <div className="content">
        <h3 className="section-title">Settings</h3>
        <div className="settings-container"><div className="loading-message">Loading settings...</div></div>
      </div>
    );
  }

  return (
    <div className="content">
      <header className="settings-page-header">
        <span className="nq-eyebrow">Account & preferences</span>
        <h1 className="section-title">Settings</h1>
        <p>Manage your profile, experience, and gameplay defaults.</p>
      </header>

      {showSuccessMessage && (
        <div className="settings-success-message" role="status" aria-live="polite">
          <FiCheck size={18} /><span>Settings saved successfully!</span>
        </div>
      )}
      {errorMessage && (
        <div className="settings-error-message" role="alert">
          <FiX size={18} /><span>{errorMessage}</span>
        </div>
      )}

      <div className="settings-container">
        <div className="settings-section">
          <h4 className="settings-section-title"><FiUser size={20} /><span>Profile</span></h4>
          <div className="settings-option">
            <label htmlFor="username">Display name</label>
            <input
              type="text"
              id="username"
              className="settings-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter display name"
              disabled={loading}
            />
          </div>
          <div className="settings-option">
            <label htmlFor="email">Email (account reference)</label>
            <input
              type="email"
              id="email"
              className="settings-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email"
              disabled={Boolean(user && !user.isGuest)}
            />
          </div>
          <div className="settings-option avatar-selection">
            <span id="avatar-label">Select Avatar</span>
            <div className="avatar-options">
              {[1, 2, 3, 4, 5, 6].map((num) => {
                const avatarFile = `avatar${num}.png`;
                return (
                  <button
                    type="button"
                    key={num}
                    className={`avatar-option ${selectedAvatar === avatarFile ? 'selected' : ''}`}
                    onClick={() => handleAvatarSelect(avatarFile)}
                    aria-label={`Use avatar ${num}`}
                    aria-pressed={selectedAvatar === avatarFile}
                  >
                    <img src={`/avatars/${avatarFile}`} alt={`Avatar ${num}`} title={`Avatar ${num}`} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="settings-section">
          <h4 className="settings-section-title"><FiSliders size={20} /><span>Appearance</span></h4>
          <fieldset className="settings-option theme-choice">
            <legend>Theme</legend>
            <div className="settings-radio-group" role="radiogroup" aria-label="Theme preference">
              <label className={theme === 'system' ? 'active' : ''}><input type="radio" name="theme" value="system" checked={theme === 'system'} onChange={() => setTheme('system')} /><FiMonitor size={18} /><span>System</span></label>
              <label className={theme === 'dark' ? 'active' : ''}><input type="radio" name="theme" value="dark" checked={theme === 'dark'} onChange={() => setTheme('dark')} /><FiMoon size={18} /><span>Dark</span></label>
              <label className={theme === 'light' ? 'active' : ''}><input type="radio" name="theme" value="light" checked={theme === 'light'} onChange={() => setTheme('light')} /><FiSun size={18} /><span>Light</span></label>
            </div>
          </fieldset>
        </div>

        <div className="settings-section">
          <h4 className="settings-section-title"><FiVolume2 size={20} /><span>Sound</span></h4>
          <div className="settings-option">
            <span>Sound Effects</span>
            <button type="button" className={`settings-toggle-btn ${soundEnabled ? 'active' : ''}`} onClick={toggleSound} aria-pressed={soundEnabled}>
              {soundEnabled ? <><FiVolume2 size={18} /><span>Enabled</span></> : <><FiVolumeX size={18} /><span>Disabled</span></>}
            </button>
          </div>
        </div>

        <div className="settings-section">
          <h4 className="settings-section-title"><FiBell size={20} /><span>Notifications</span></h4>
          <div className="settings-option">
            <span>Daily Challenges</span>
            <button type="button" className={`settings-toggle-btn ${notificationsEnabled ? 'active' : ''}`} onClick={() => setNotificationsEnabled(!notificationsEnabled)} aria-pressed={notificationsEnabled}>
              {notificationsEnabled ? <><FiBell size={18} /><span>Enabled</span></> : <><FiBellOff size={18} /><span>Disabled</span></>}
            </button>
          </div>
        </div>

        <div className="settings-section">
          <h4 className="settings-section-title"><FiSliders size={20} /><span>Game Preferences</span></h4>
          <div className="settings-option">
            <span>Default Difficulty</span>
            <div className="settings-radio-group">
              {['easy', 'medium', 'hard'].map((level) => (
                <label key={level} className={defaultDifficulty === level ? 'active' : ''}>
                  <input type="radio" name="difficulty" value={level} checked={defaultDifficulty === level} onChange={() => setDefaultDifficulty(level)} />
                  <span>{level.charAt(0).toUpperCase() + level.slice(1)}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="settings-actions">
          <button type="button" className="settings-btn settings-reset" onClick={resetSettings} disabled={isSaving}>
            <FiRefreshCw size={18} /><span>Reset to Default</span>
          </button>
          <button type="button" className="settings-btn settings-save" onClick={saveSettings} disabled={isSaving}>
            <FiCheck size={18} /><span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
