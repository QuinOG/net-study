import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { UserProvider } from '../../context/UserContext';
import { createGuestUser, GUEST_STATS_KEY } from '../../utils/GuestUser';
import { PORT_DATA } from '../../constants/gameConstants';
import { PORT_SCENARIOS } from './port/portScenarios';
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
  // A fixed value keeps random bonuses out of the score.
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  await act(async () => {
    render(<MemoryRouter><UserProvider><PortGame /></UserProvider></MemoryRouter>);
  });
  fireEvent.click(screen.getByRole('button', { name: /choose difficulty/i }));
  fireEvent.click(screen.getByRole('button', { name: /hard/i }));
  const prompt = screen.getByRole('heading', { level: 1 }).textContent;
  const asked = prompt.match(/port (\d+)\?$/)?.[1];
  const named = prompt.match(/^Which (?:\S+ )?port does (.+) use\?$/)?.[1];
  const tiles = within(screen.getByRole('group', { name: 'Answers' })).getAllByRole('button');
  const right = tiles.findIndex((tile) => {
    const value = tile.querySelector('.pp-tile__value').textContent;
    if (asked) return value === PORT_DATA[asked].protocol;
    return named ? PORT_DATA[value].protocol === named : PORT_SCENARIOS[value].text === prompt;
  });
  // The second press must not score again.
  fireEvent.keyDown(window, { key: String(right + 1) });
  fireEvent.keyDown(window, { key: String(right + 1) });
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
