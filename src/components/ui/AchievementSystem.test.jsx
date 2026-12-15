import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import AchievementSystem from './AchievementSystem';

const stats = { protocolChallengesCompleted: 16, portsMatchedCorrectly: 4, subnettingChallengesCompleted: 0, currentStreak: 3 };

test('cabinet header shows the real earned count and exposes progress', () => {
  render(<AchievementSystem userStats={stats} />);
  expect(screen.getByRole('heading', { level: 1, name: 'Achievements' })).toBeInTheDocument();
  expect(screen.getByText('of 16 earned').previousSibling).toHaveTextContent('3');
  expect(screen.getByRole('progressbar', { name: 'Achievements earned' })).toHaveAttribute('aria-valuetext', '3 / 16');
  expect(screen.getByText('19% complete')).toBeInTheDocument();
  expect(screen.getByText('Next up').nextSibling).toHaveTextContent('Connected week · 4 to go');
  const bar = screen.getByRole('progressbar', { name: 'Protocol operator progress' });
  expect(bar).toHaveAttribute('aria-valuenow', '15');
  expect(bar).toHaveAttribute('aria-valuetext', '15 / 15');
  expect(screen.getByRole('progressbar', { name: 'Port explorer progress' })).toHaveAttribute('aria-valuenow', '4');
});

test('filters by status and explains an empty filter', () => {
  render(<AchievementSystem userStats={{}} />);
  expect(screen.getAllByRole('listitem')).toHaveLength(16);
  fireEvent.click(screen.getByRole('tab', { name: 'Earned' }));
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(/no achievements earned yet/i);
  fireEvent.click(screen.getByRole('tab', { name: 'In progress' }));
  const items = within(screen.getByRole('list')).getAllByRole('listitem');
  expect(items).toHaveLength(16);
  expect(items[0]).toHaveTextContent('Locked');
});

test('marks earned items with gold styling hooks', () => {
  render(<AchievementSystem userStats={stats} />);
  fireEvent.click(screen.getByRole('tab', { name: 'Earned' }));
  const items = screen.getAllByRole('listitem');
  expect(items).toHaveLength(3);
  items.forEach(item => { expect(item).toHaveClass('is-earned'); expect(item).toHaveTextContent('Earned'); });
});
