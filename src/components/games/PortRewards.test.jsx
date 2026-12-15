import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { UserProvider } from '../../context/UserContext';
import { createGuestUser, GUEST_STATS_KEY } from '../../utils/GuestUser';
import PortGame from './PortGame';

vi.mock('../../utils/SoundManager', () => ({ default: { play: vi.fn() } }));
vi.mock('../../services/api', () => ({ getAllGames: async () => ({ data: [] }) }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

test('one timed Port round saves one guest result and awards its XP only once', async () => {
  createGuestUser();
  vi.useFakeTimers();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  // A neutral sort comparator leaves the correct option first and avoids random bonuses.
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  await act(async () => {
    render(<MemoryRouter><UserProvider><PortGame /></UserProvider></MemoryRouter>);
  });
  fireEvent.click(screen.getByRole('button', { name: /choose difficulty/i }));
  fireEvent.click(screen.getByRole('button', { name: /hard/i }));
  fireEvent.keyDown(window, { key: '1' });
  fireEvent.keyDown(window, { key: '1' });
  // Flush each tick so the timer sees the updated score, cooldown and remaining time.
  for (let i = 0; i < 40; i++) {
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  }
  const stats = JSON.parse(localStorage.getItem(GUEST_STATS_KEY));
  expect(stats.gamesPlayed).toBe(1);
  expect(stats.questionsAnswered).toBe(1);
  expect(stats.correctAnswers).toBe(1);
  expect(stats.gameHistory).toHaveLength(1);
  expect(stats.totalXP).toBeGreaterThan(0);
  expect(stats.totalXP).toBe(stats.gameHistory[0].xpEarned);
  fireEvent.click(screen.getByRole('button', { name: /play again/i }));
  expect(JSON.parse(localStorage.getItem(GUEST_STATS_KEY))).toEqual(stats);
});
