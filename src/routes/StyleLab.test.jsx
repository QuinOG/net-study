import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../hooks/useTheme';
import StyleLab from './StyleLab';

test('visual laboratory covers primitive families and switches resolved themes', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><ThemeProvider><StyleLab /></ThemeProvider></MemoryRouter>);
  expect(screen.getByRole('heading', { name: 'NetQuest visual laboratory' })).toBeInTheDocument();
  for (const heading of ['Foundations', 'Actions and navigation', 'Forms and selection', 'Progress and data', 'Feedback and overlays', 'Tabs, loading, empty, and error', 'Game components', 'Practice screens']) expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  await user.click(screen.getByRole('radio', { name: /dark/i }));
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(localStorage.getItem('net-study-settings-theme')).toBe('dark');
  await user.click(screen.getByRole('tab', { name: 'Difficulty' }));
  await user.click(screen.getByRole('button', { name: /start hard/i }));
  await user.click(screen.getByRole('button', { name: /change mode/i }));
  expect(screen.getByRole('heading', { name: 'Choose your pace' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /start practice/i }));
  await user.click(screen.getByRole('button', { name: 'FTP' }));
  expect(screen.getByText('DNS uses port 53.')).toBeVisible();
  expect(screen.getByRole('button', { name: 'FTP' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Results' }));
  expect(screen.getByRole('button', { name: /change mode/i })).toBeVisible();
  expect(localStorage.getItem('guest_stats')).toBeNull();
});
