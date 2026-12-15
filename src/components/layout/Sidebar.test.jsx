import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import Sidebar from './Sidebar';
import { UserContext } from '../../context/UserContext';

function renderRail(path = '/dashboard', value = { userStats: {} }, props = {}) {
  return render(<MemoryRouter initialEntries={[path]}><UserContext.Provider value={value}><Sidebar {...props} /></UserContext.Provider></MemoryRouter>);
}

test('announces the active route', () => {
  renderRail('/dashboard/stats');
  expect(screen.getByRole('link', { name: 'Ranks, Leaderboard' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Home, Dashboard' })).not.toHaveAttribute('aria-current');
});

test('rail exposes every destination, settings and the account control', () => {
  renderRail('/dashboard/settings');
  for (const name of ['NetQuest dashboard', 'Home, Dashboard', 'Paths, Learning paths', 'Ranks, Leaderboard', 'Awards, Achievements']) expect(screen.getByRole('link', { name })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('button', { name: /^You, Account:/ })).toHaveAttribute('aria-expanded', 'false');
});

test('account menu sets theme, closes on Escape and restores focus', async () => {
  const user = userEvent.setup();
  const onThemeChange = vi.fn();
  renderRail('/dashboard', { user: { username: 'ada' }, userStats: { totalXP: 0 }, logout: vi.fn() }, { theme: 'system', onThemeChange });
  const trigger = screen.getByRole('button', { name: /^You, Account: ada/ });
  await user.click(trigger);
  const menu = screen.getByRole('dialog', { name: 'Account and preferences' });
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await waitFor(() => expect(menu).toContainElement(document.activeElement));
  expect(screen.getByRole('button', { name: 'System' })).toHaveAttribute('aria-pressed', 'true');
  await user.click(screen.getByRole('button', { name: 'Dark' }));
  expect(onThemeChange).toHaveBeenCalledWith('dark');
  expect(screen.getByRole('link', { name: 'All settings' })).toHaveAttribute('href', '/dashboard/settings');
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});

test('guest menu offers sign in and exits guest mode', async () => {
  const user = userEvent.setup();
  const logout = vi.fn();
  renderRail('/dashboard', { user: { isGuest: true }, isGuest: true, userStats: {}, logout });
  await user.click(screen.getByRole('button', { name: /guest mode/ }));
  expect(screen.getByRole('link', { name: 'Sign in to save progress' })).toHaveAttribute('href', '/');
  await user.click(screen.getByRole('button', { name: 'Exit guest mode' }));
  expect(logout).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
