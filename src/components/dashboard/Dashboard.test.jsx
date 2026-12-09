import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from './Dashboard';
import { UserContext } from '../../context/UserContext';

vi.mock('../../utils/SoundManager', () => ({ default: { play: vi.fn() } }));

test('shows current progress, daily quests, mastery map, and preserves every mission route', () => {
  const today = new Date().toISOString().slice(0, 10);
  const value = {
    user: { id: 'guest-1', displayName: 'Guest User', isGuest: true },
    userStats: {
      totalXP: 75,
      currentStreak: 4,
      streakShields: 1,
      gamesPlayed: 9,
      questionsAnswered: 42,
      dailyDate: today,
      dailyMissionsCompletedToday: 1,
      dailyQuestionsAnsweredToday: 3,
      subnettingChallengesCompletedToday: 1,
    },
    loading: false,
  };
  render(
    <MemoryRouter>
      <UserContext.Provider value={value}>
        <Dashboard />
      </UserContext.Provider>
    </MemoryRouter>
  );

  expect(screen.getByRole('heading', { name: 'Welcome back, Guest User' })).toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Training goal' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Skill mastery map' })).toBeInTheDocument();
  expect(screen.getByRole('progressbar', { name: 'Run a session today' })).toHaveAttribute('aria-valuenow', '1');
  expect(screen.getByRole('progressbar', { name: 'Answer 5 practice prompts' })).toHaveAttribute('aria-valuenow', '3');
  expect(screen.getByRole('progressbar', { name: 'Complete a Subnetting drill' })).toHaveAttribute('aria-valuenow', '1');
  expect(screen.getByText('4 days')).toBeInTheDocument();

  const library = screen.getByRole('heading', { name: 'Practice missions' }).closest('section');
  const routes = ['port', 'protocol', 'subnet', 'acronym', 'command', 'network-topology', 'firewall-rules', 'encryption-challenge'];
  expect(within(library).getAllByRole('link', { name: /start mission/i })).toHaveLength(8);
  routes.forEach((route) => expect(library.querySelector(`a[href="/dashboard/${route}"]`)).toBeInTheDocument());
  expect(screen.getByRole('link', { name: /view full leaderboard/i })).toHaveAttribute('href', '/dashboard/stats');
});
