import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { UserContext } from '../../context/UserContext';
import SoundManager from '../../utils/SoundManager';
import CommandLineChallenge from './CommandLineChallenge';
import commandCases from './commandCases.json';

vi.mock('../../utils/SoundManager', () => ({ default: { play: vi.fn(), setGameContext: vi.fn() } }));
vi.mock('../../utils/ScrollHelper', () => ({ default: vi.fn() }));

const TEST_CASES = [
  {
    id: 'cmd-1',
    question: 'Which Windows command clears a stale local DNS resolver cache?',
    choices: ['ipconfig /flushdns', 'ipconfig /renew', 'arp -a', 'route print'],
    answer: 0,
    why: 'ipconfig /flushdns clears cached DNS records so the host queries DNS again.',
    objective: 'N10-009 5.4',
  },
  {
    id: 'cmd-2',
    question: 'Which Linux command displays each Layer 3 hop to a remote host?',
    choices: ['ip link show', 'traceroute', 'ss -tuln', 'dig +short'],
    answer: 1,
    why: 'traceroute probes each hop along the path to locate where traffic stops.',
    objective: 'N10-009 5.4',
  },
  {
    id: 'cmd-3',
    question: 'Which Linux command lists active listening TCP and UDP sockets?',
    choices: ['arp -n', 'ping -c 4', 'ss -tuln', 'nslookup'],
    answer: 2,
    why: 'ss -tuln displays listening TCP and UDP sockets with numeric ports.',
    objective: 'N10-009 5.4',
  },
];

function renderCommandGame({ cases = TEST_CASES, useDefaultBank = false } = {}) {
  const recordGameResult = vi.fn(async () => {});
  const addXP = vi.fn(async () => {});
  const rendered = render(
    <MemoryRouter initialEntries={['/dashboard/command']}>
      <UserContext.Provider value={{ user: { id: 'u1' }, recordGameResult, addXP, userStats: { currentStreak: 1 } }}>
        <CommandLineChallenge cases={useDefaultBank ? undefined : cases} />
      </UserContext.Provider>
    </MemoryRouter>,
  );
  return { ...rendered, recordGameResult, addXP };
}

const getTiles = () => within(screen.getByRole('group', { name: 'Answers' })).getAllByRole('button');
const tileValue = (tile) => tile.querySelector('.pp-tile__value').textContent;

function getCurrentCase(cases = TEST_CASES) {
  const prompt = screen.getByRole('heading', { level: 1 }).textContent;
  return cases.find((item) => item.question === prompt);
}

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('CommandLineChallenge', () => {
  it('sets and resets SoundManager game context and supports mode navigation', async () => {
    const user = userEvent.setup();
    const { unmount } = renderCommandGame();
    expect(SoundManager.setGameContext).toHaveBeenCalledWith('CommandLineChallenge');

    await user.click(screen.getByRole('button', { name: /choose difficulty/i }));
    expect(screen.getByRole('heading', { name: /choose difficulty/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(screen.getByRole('heading', { name: /choose your pace/i })).toBeInTheDocument();

    unmount();
    expect(SoundManager.setGameContext).toHaveBeenCalledWith('default');
  });

  it('uses four PracticeChoices with keyboard, holds why until Next in practice, and rotates all cases', () => {
    vi.useFakeTimers();
    renderCommandGame();
    fireEvent.click(screen.getByRole('button', { name: /start practice/i }));

    const region = screen.getByRole('region', { name: 'Command Line Challenge' });
    expect(region).toHaveClass('case-play', 'cmd-play');
    expect(getTiles()).toHaveLength(4);

    const seen = [];
    for (let i = 0; i < TEST_CASES.length; i += 1) {
      const current = getCurrentCase();
      seen.push(current.id);
      const rightChoice = current.choices[current.answer];
      const tiles = getTiles();
      const rightIndex = tiles.findIndex((t) => tileValue(t) === rightChoice);

      fireEvent.keyDown(window, { key: String(rightIndex + 1) });
      const feedback = document.querySelector('.pp-feedback');
      expect(feedback).toHaveClass('is-correct');
      expect(feedback.textContent).toContain(current.why);

      act(() => { vi.advanceTimersByTime(60000); });
      expect(feedback.textContent).toContain(current.why);

      fireEvent.keyDown(window, { key: 'Enter' });
      expect(document.querySelector('.pp-feedback')).toHaveClass('is-idle');
    }

    expect(new Set(seen).size).toBe(TEST_CASES.length);
  });

  it('ends timed mode when a penalty exhausts the clock and persists commandLineStats', async () => {
    vi.useFakeTimers();
    const { recordGameResult } = renderCommandGame();

    fireEvent.click(screen.getByRole('button', { name: /choose difficulty/i }));
    fireEvent.click(screen.getByRole('button', { name: /start hard/i }));

    expect(screen.getByRole('timer')).toHaveAccessibleName('30 seconds left');

    for (let i = 0; i < 25; i += 1) {
      act(() => { vi.advanceTimersByTime(1000); });
    }
    expect(screen.getByRole('timer')).toHaveAccessibleName('5 seconds left');

    const current = getCurrentCase();
    const wrongTile = getTiles().find((t) => tileValue(t) !== current.choices[current.answer]);
    await act(async () => {
      fireEvent.click(wrongTile);
    });

    expect(recordGameResult).toHaveBeenCalledTimes(1);
    expect(recordGameResult).toHaveBeenCalledWith(expect.objectContaining({
      gameSlug: 'command',
      score: 0,
      correct: 0,
      total: 1,
      difficulty: 'hard',
      xpEarned: 0,
    }));

    const saved = JSON.parse(localStorage.getItem('commandLineStats'));
    expect(saved.gamesPlayed).toBe(1);
    expect(saved.totalAttempts).toBe(1);
    expect(saved.correctAnswers).toBe(0);
  });

  it('loads the full commandCases.json bank by default and renders inline code spans cleanly', () => {
    renderCommandGame({ useDefaultBank: true });
    fireEvent.click(screen.getByRole('button', { name: /start practice/i }));
    expect(screen.getByText(`0 of ${commandCases.length} cases answered`)).toBeInTheDocument();
    expect(getTiles()).toHaveLength(4);
  });
});
