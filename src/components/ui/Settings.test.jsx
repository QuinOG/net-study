import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Settings from './Settings';
import { ThemeProvider, THEME_STORAGE_KEY } from '../../hooks/useTheme';
import { UserContext } from '../../context/UserContext';
import { updateUserProfile } from '../../services/api';

vi.mock('../../services/api', () => ({ updateUserProfile: vi.fn(() => Promise.resolve({})) }));
vi.mock('../../utils/SoundManager', () => ({ default: { isSoundEnabled: () => false, play: vi.fn() } }));

const user = { id: 'user-1', username: 'Ada', displayName: 'Ada', email: 'ada@example.com', avatar: 'avatar1.png', isGuest: false };
function renderSettings(match = false) {
  window.matchMedia = () => ({ matches: match, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  return render(<ThemeProvider><UserContext.Provider value={{ user, loading: false }}><Settings /></UserContext.Provider></ThemeProvider>);
}

beforeEach(() => { localStorage.clear(); document.body.className = ''; vi.clearAllMocks(); });

test('renders theme radios and applies each choice immediately', () => {
  renderSettings();
  expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
  fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(document.body).toHaveClass('dark-mode');
  expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  fireEvent.click(screen.getByRole('radio', { name: 'Light' }));
  expect(document.documentElement.dataset.theme).toBe('light');
  expect(document.body).toHaveClass('light-mode');
});

test('reset restores system preference', () => {
  renderSettings();
  fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));
  fireEvent.click(screen.getByRole('button', { name: /reset to default/i }));
  expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
  expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('system');
});

test('saves theme-only preference with resolved dark compatibility value', async () => {
  renderSettings(true);
  expect(document.documentElement.dataset.theme).toBe('dark');
  fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
  await waitFor(() => expect(updateUserProfile).toHaveBeenCalled());
  const [, payload] = updateUserProfile.mock.calls[0];
  expect(payload.preferences.theme).toBe('system');
  expect(payload.preferences.darkMode).toBe(true);
});

test('groups controls under labeled sections with accessible toggles', () => {
  renderSettings();
  expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
  expect(screen.queryByText(/account & preferences/i)).not.toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Default difficulty' })).toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Avatar' })).toBeInTheDocument();
  const sound = screen.getByRole('button', { name: 'Sound effects Disabled' });
  expect(sound).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(sound);
  expect(screen.getByRole('button', { name: 'Sound effects Enabled' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Use avatar 3' }));
  expect(screen.getByRole('button', { name: 'Use avatar 3' })).toHaveAttribute('aria-pressed', 'true');
  expect(localStorage.getItem('net-study-settings-avatar')).toBe('avatar3.png');
});

test('signed-in email is read-only with a hint, and guests see the local-only note', () => {
  const { unmount } = renderSettings();
  expect(screen.getByLabelText('Email (account reference)')).toBeDisabled();
  expect(screen.getByLabelText('Email (account reference)')).toHaveAccessibleDescription('Your account manages this address.');
  expect(screen.queryByText(/guest mode\./i)).not.toBeInTheDocument();
  unmount();
  render(<ThemeProvider><UserContext.Provider value={{ user: { isGuest: true }, loading: false }}><Settings /></UserContext.Provider></ThemeProvider>);
  expect(screen.getByLabelText('Email (account reference)')).toBeEnabled();
  expect(screen.getByText(/your settings stay on this device/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
  expect(updateUserProfile).not.toHaveBeenCalled();
});

test('a failed save shows an alert', async () => {
  updateUserProfile.mockRejectedValueOnce(new Error('nope'));
  renderSettings();
  fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Failed to save settings. Please try again.');
  expect(screen.getByRole('button', { name: /save changes/i })).toBeEnabled();
});
