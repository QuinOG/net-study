import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import App from './App';
import { getCurrentUser } from './services/api';
import { ALL_LESSONS } from './data/lessonCatalog';

vi.mock('./services/api', async (load) => ({ ...await load(), getCurrentUser: vi.fn() }));

const FIRST = ALL_LESSONS[0];

function storeGuest() {
  localStorage.setItem('guest_user', JSON.stringify({ id: 'guest_7', displayName: 'Guest User', isGuest: true }));
  localStorage.setItem('guest_stats', JSON.stringify({ totalXP: 25, userId: 'guest_7' }));
  localStorage.setItem('completedLessons_guest_7', JSON.stringify([FIRST.key]));
}

function open(url) {
  window.history.replaceState({}, '', url);
  return render(<React.StrictMode><App /></React.StrictMode>);
}

describe('opening the app with ?mode=guest', () => {
  beforeEach(() => {
    localStorage.clear();
    getCurrentUser.mockReset();
  });

  test.each(['/dashboard', '/dashboard?mode=guest'])('%s shows the lesson a stored guest finished', async (url) => {
    storeGuest();
    open(url);
    expect(await screen.findByRole('progressbar', { name: /Network\+ N10-009 progress/ })).toHaveAttribute('aria-valuenow', '1');
    expect(screen.queryByRole('heading', { level: 2, name: FIRST.title })).not.toBeInTheDocument();
    expect(window.location.search).toBe('');
    expect(JSON.parse(localStorage.getItem('guest_stats')).totalXP).toBe(25);
  });

  test('learning paths keep the progress of a stored guest and the other query values', async () => {
    storeGuest();
    open('/dashboard/learning-paths?mode=guest&track=network');
    expect(await screen.findByRole('progressbar', { name: 'Network+ N10-009 progress' }, { timeout: 5000 })).toHaveAttribute('aria-valuenow', '1');
    expect(window.location.search).toBe('?track=network');
  });

  test('a deep link still starts a guest session for a new visitor', async () => {
    open('/dashboard?mode=guest');
    expect(await screen.findByRole('heading', { name: /welcome to netquest, guest user/i })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/dashboard');
    expect(JSON.parse(localStorage.getItem('guest_user')).isGuest).toBe(true);
  });

  test('a signed-in learner stays signed in', async () => {
    localStorage.setItem('token', 'abc');
    getCurrentUser.mockResolvedValue({ data: { data: { user: { id: 'u1', username: 'Ada' }, stats: { totalXP: 900 } } } });
    open('/dashboard?mode=guest');
    expect(await screen.findByRole('heading', { name: 'Welcome back, Ada' })).toBeInTheDocument();
    await waitFor(() => expect(window.location.search).toBe(''));
    expect(localStorage.getItem('token')).toBe('abc');
    expect(localStorage.getItem('guest_user')).toBeNull();
  });
});
