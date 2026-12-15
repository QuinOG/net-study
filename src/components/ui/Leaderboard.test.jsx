import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Leaderboard from './Leaderboard';
import CompactLeaderboard from '../dashboard/CompactLeaderboard';
import { UserContext } from '../../context/UserContext';
import { getGlobalLeaderboard } from '../../services/api';

vi.mock('../../services/api', () => ({ getGlobalLeaderboard: vi.fn() }));

const member = { id: 'u2', username: 'ada', displayName: 'Ada', isGuest: false };
const board = [
  { userId: 'u1', displayName: 'Grace', totalXP: 900, currentStreak: 2, level: 6 },
  { userId: 'u2', displayName: 'Ada', totalXP: 500, currentStreak: 9, level: 4 },
  { userId: 'u3', displayName: 'Linus', totalXP: 300, currentStreak: 4, level: 3 },
  { userId: 'u4', displayName: 'Barbara', totalXP: 100, currentStreak: 1, level: 2 },
];

function renderWith(ui, user = member) {
  return render(
    <MemoryRouter>
      <UserContext.Provider value={{ user, userStats: { totalXP: 500, currentStreak: 9 }, loading: false }}>{ui}</UserContext.Provider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  getGlobalLeaderboard.mockResolvedValue({ data: { data: { leaderboard: board } } });
});

test('full leaderboard ranks players with shared rows and re-sorts by metric', async () => {
  renderWith(<Leaderboard />);
  const list = await screen.findByRole('list', { name: 'Top players by XP' });
  expect(getGlobalLeaderboard).toHaveBeenCalledWith({ limit: 25 });
  const rows = within(list).getAllByRole('listitem');
  expect(rows).toHaveLength(4);
  expect(rows[0]).toHaveTextContent('Grace');
  expect(rows[1]).toHaveTextContent('Ada (You)');
  expect(rows[1]).toHaveAttribute('aria-current', 'true');
  expect(screen.getByRole('heading', { level: 1, name: 'Rankings' })).toBeInTheDocument();
  expect(screen.getByText('Global rank')).toBeInTheDocument();
  expect(screen.getByText('#2')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: 'Streak' }));
  const streakRows = within(screen.getByRole('list', { name: 'Top players by streak' })).getAllByRole('listitem');
  expect(streakRows[0]).toHaveTextContent('Ada (You)');
  expect(screen.getByText('#1')).toBeInTheDocument();
});

test('compact board shows the top three with the same rows', async () => {
  renderWith(<CompactLeaderboard />);
  const list = await screen.findByRole('list', { name: 'Top players by XP' });
  expect(getGlobalLeaderboard).toHaveBeenCalledWith({ limit: 10 });
  expect(list).toHaveClass('nq-ranks', 'nq-ranks--compact');
  expect(within(list).getAllByRole('listitem')).toHaveLength(3);
  expect(screen.getByText('Your rank: #2')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /view full leaderboard/i })).toHaveAttribute('href', '/dashboard/stats');
});

test('guests see their own stats and never call the rankings API', () => {
  renderWith(<Leaderboard />, { isGuest: true });
  expect(getGlobalLeaderboard).not.toHaveBeenCalled();
  expect(screen.getByText('Playing as guest')).toBeInTheDocument();
  expect(screen.queryByText(/^#\d+$/)).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(/sign in to see the leaderboard/i);
  expect(screen.getByRole('link', { name: 'View your achievements' })).toHaveAttribute('href', '/dashboard/achievements');
  expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  expect(screen.getByText('Total XP')).toBeInTheDocument();
});

test('a populated board can omit the current player without reporting an empty board', async () => {
  renderWith(<Leaderboard />, { ...member, id: 'outside', username: 'visitor' });
  expect(await screen.findByText('Outside the displayed rankings')).toBeInTheDocument();
  expect(screen.getByRole('list', { name: 'Top players by XP' })).toBeInTheDocument();
  expect(screen.queryByText('No entries yet')).not.toBeInTheDocument();
});

test('an unreachable service shows the offline message on both sizes', async () => {
  getGlobalLeaderboard.mockRejectedValue(new Error('offline'));
  renderWith(<><Leaderboard /><CompactLeaderboard /></>);
  expect(await screen.findByText('Backend offline')).toBeInTheDocument();
  expect(screen.getByText(/could not reach the backend leaderboard service/i)).toBeInTheDocument();
  expect(await screen.findByText('Offline')).toBeInTheDocument();
});

test('an empty board explains that no rankings exist yet', async () => {
  getGlobalLeaderboard.mockResolvedValue({ data: { leaderboard: [] } });
  renderWith(<Leaderboard />);
  expect(await screen.findByText('No entries yet')).toBeInTheDocument();
  expect(screen.getByText(/no global rankings have been recorded yet/i)).toBeInTheDocument();
});
