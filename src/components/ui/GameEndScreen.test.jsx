import React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { UserContext } from '../../context/UserContext';
import GameEndScreen from './GameEndScreen';
import MilestoneCelebration from './MilestoneCelebration';
import RewardAnimation from './RewardAnimation';

const baseProps = {
  gameTitle: 'Subnetting Challenge',
  score: 180,
  bestScore: 150,
  xpEarned: 18,
  correctAnswers: 9,
  totalAttempts: 12,
  bestStreak: 5,
  isNewHighScore: true,
};

function renderResults(props = {}) {
  const handlers = { onPlayAgain: vi.fn(), onBackToMenu: vi.fn() };
  render(
    <UserContext.Provider value={{ userStats: { username: 'quin' } }}>
      <MemoryRouter initialEntries={['/games/subnet']}>
        <Routes>
          <Route path="/games/subnet" element={<GameEndScreen {...baseProps} {...handlers} {...props} />} />
          <Route path="/dashboard" element={<p>Dashboard home</p>} />
        </Routes>
      </MemoryRouter>
    </UserContext.Provider>
  );
  return handlers;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('shows one score, XP once and secondary stats', () => {
  renderResults();
  expect(screen.getByRole('heading', { name: 'New personal best' })).toBeInTheDocument();
  expect(screen.getByTestId('results-score')).toHaveTextContent('180');
  expect(screen.getAllByText('+18 XP')).toHaveLength(1);
  expect(screen.getByText('Accuracy').nextElementSibling).toHaveTextContent('75%');
  expect(screen.getByText('Correct').nextElementSibling).toHaveTextContent('9/12');
  expect(screen.getByText('Best streak').nextElementSibling).toHaveTextContent('5');
  expect(screen.getByTestId('results-xp')).not.toHaveAttribute('aria-live');
});

test('hides the streak stat when the game has no streak', () => {
  renderResults({ bestStreak: 1, isNewHighScore: false });
  expect(screen.queryByText('Best streak')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Strong round' })).toBeInTheDocument();
});

test('actions keep their existing behavior', async () => {
  const user = userEvent.setup();
  const { onPlayAgain, onBackToMenu } = renderResults();
  await user.click(screen.getByRole('button', { name: 'Play again' }));
  expect(onPlayAgain).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole('button', { name: 'Change mode' }));
  expect(onBackToMenu).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole('button', { name: 'Home' }));
  expect(screen.getByText('Dashboard home')).toBeInTheDocument();
});

test('share dialog copies the card text, opens social links and returns focus', async () => {
  const user = userEvent.setup();
  const writeText = vi.fn(() => Promise.resolve());
  const open = vi.fn();
  vi.stubGlobal('open', open);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  renderResults();

  const trigger = screen.getByRole('button', { name: 'Challenge friends' });
  await user.click(trigger);
  const copy = screen.getByRole('button', { name: 'Copy to clipboard' });
  expect(copy).toHaveFocus();
  await user.click(copy);
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('score of 180 with 75% accuracy on Subnetting Challenge'));
  expect(await screen.findByText('Card content copied to clipboard.')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Twitter' }));
  expect(open).toHaveBeenCalledWith(expect.stringContaining('https://twitter.com/intent/tweet'), '_blank');

  await user.click(screen.getByRole('button', { name: 'Close share options' }));
  expect(screen.queryByRole('button', { name: 'Copy to clipboard' })).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});

test('milestone dialog takes focus, closes on Continue and returns focus', async () => {
  const user = userEvent.setup();
  const onComplete = vi.fn();
  function Harness({ show }) {
    return <><button type="button">Before</button><MilestoneCelebration show={show} data={{ level: 4 }} onComplete={onComplete} /></>;
  }
  const { rerender } = render(<Harness show={false} />);
  screen.getByRole('button', { name: 'Before' }).focus();
  rerender(<Harness show />);
  expect(screen.getByRole('heading', { name: 'Level up' })).toBeInTheDocument();
  expect(screen.getByText('Level 4')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Continue' })).toHaveFocus();
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  expect(onComplete).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('button', { name: 'Continue' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
});

test('milestone auto-close timer survives parent rerenders with new callbacks', () => {
  vi.useFakeTimers();
  const first = vi.fn();
  const second = vi.fn();
  const { rerender } = render(<MilestoneCelebration show onComplete={first} />);
  act(() => vi.advanceTimersByTime(3000));
  rerender(<MilestoneCelebration show onComplete={second} />);
  act(() => vi.advanceTimersByTime(1000));
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledTimes(1);
});

test('XP toast is a polite status that does not take focus', () => {
  vi.useFakeTimers();
  const onComplete = vi.fn();
  render(<><button type="button">Answer</button><RewardAnimation show xpGained={25} onComplete={onComplete} /></>);
  const answer = screen.getByRole('button', { name: 'Answer' });
  answer.focus();
  const toast = screen.getByTestId('xp-toast');
  expect(toast).toHaveAttribute('role', 'status');
  expect(toast).toHaveAttribute('aria-live', 'polite');
  expect(toast).toHaveTextContent('+25 XP');
  expect(toast.parentElement).toBe(document.body);
  expect(answer).toHaveFocus();
  act(() => vi.advanceTimersByTime(2500));
  expect(onComplete).toHaveBeenCalledTimes(1);
});

test('XP toast renders nothing unless shown', () => {
  render(<RewardAnimation xpGained={25} />);
  expect(screen.queryByTestId('xp-toast')).not.toBeInTheDocument();
});
