import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { UserContext } from '../../context/UserContext';
import ProtocolGame from './ProtocolGame';
import protocolCases from './protocolCases.json';

vi.mock('../../services/api', () => ({ getAllGames: vi.fn(async () => ({ data: { data: [] } })) }));
vi.mock('../../utils/SoundManager', () => ({ default: { play: vi.fn(), setGameContext: vi.fn() } }));
vi.mock('../../utils/ScrollHelper', () => ({ default: vi.fn() }));

const TEST_CASES = [
  {
    id: 'p-1',
    question: 'Which protocol encrypts interactive CLI sessions to a branch router?',
    choices: ['SSH', 'Telnet', 'TFTP', 'HTTP'],
    answer: 0,
    why: 'SSH encrypts credentials and commands, whereas Telnet sends them in cleartext.',
    objective: 'N10-009 1.4',
  },
  {
    id: 'p-2',
    question: 'Which protocol provides authenticated and encrypted MIB polling?',
    choices: ['SNMPv1', 'SNMPv3', 'ICMP', 'ARP'],
    answer: 1,
    why: 'SNMPv3 supports authPriv for authenticated, encrypted polling.',
    objective: 'N10-009 3.2',
  },
  {
    id: 'p-3',
    question: 'Which protocol keeps firewall and switch log timestamps synchronized?',
    choices: ['DHCP', 'DNS', 'NTP', 'LDAP'],
    answer: 2,
    why: 'NTP synchronizes clocks across network devices to a common time source.',
    objective: 'N10-009 1.4',
  },
];

function renderProtocolGame({ cases = TEST_CASES, useDefaultBank = false, user = { id: 'u1' }, route = '/dashboard/protocol' } = {}) {
  const recordGameResult = vi.fn(async () => {});
  const addXP = vi.fn(async () => {});
  render(
    <MemoryRouter initialEntries={[route]}>
      <UserContext.Provider value={{ user, recordGameResult, addXP, userStats: { currentStreak: 2 } }}>
        <ProtocolGame cases={useDefaultBank ? undefined : cases} />
      </UserContext.Provider>
    </MemoryRouter>,
  );
  return { recordGameResult, addXP };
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

describe('ProtocolGame', () => {
  it('renders as the Protocol decisions tab inside Ports & Protocols with no port recall', () => {
    renderProtocolGame();
    expect(screen.getByText('Ports & Protocols')).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: /ports and protocols practice/i });
    expect(within(nav).getByRole('link', { name: /port numbers/i })).toHaveAttribute('href', '/dashboard/port');
    expect(within(nav).getByRole('link', { name: /protocol decisions/i })).toHaveAttribute('aria-current', 'page');
  });

  it('supports keyboard 1-4 selection, holds why rationale in practice until Next or Enter, and rotates without repeats', () => {
    vi.useFakeTimers();
    renderProtocolGame();
    fireEvent.click(screen.getByRole('button', { name: /start practice/i }));

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(getTiles()).toHaveLength(4);
    expect(screen.getByText('0 of 3 cases answered')).toBeInTheDocument();

    const seenIds = [];
    for (let i = 0; i < TEST_CASES.length; i += 1) {
      const current = getCurrentCase();
      seenIds.push(current.id);
      const correctChoice = current.choices[current.answer];
      const tiles = getTiles();
      const targetTile = i === 0
        ? tiles.find((t) => tileValue(t) !== correctChoice)
        : tiles.find((t) => tileValue(t) === correctChoice);

      fireEvent.keyDown(window, { key: String(tiles.indexOf(targetTile) + 1) });

      const feedback = document.querySelector('.pp-feedback');
      expect(feedback.textContent).toContain(current.why);
      expect(feedback).toHaveClass(i === 0 ? 'is-incorrect' : 'is-correct');
      expect(screen.getByText(`${i + 1} of 3 cases answered`)).toBeInTheDocument();

      // Practice must hold rationale indefinitely until Next or Enter.
      act(() => { vi.advanceTimersByTime(60000); });
      expect(feedback.textContent).toContain(current.why);

      if (i % 2 === 0) {
        fireEvent.click(screen.getByRole('button', { name: /next/i }));
      } else {
        fireEvent.keyDown(window, { key: 'Enter' });
      }
      expect(document.querySelector('.pp-feedback')).toHaveClass('is-idle');
    }

    expect(new Set(seenIds).size).toBe(TEST_CASES.length);
  });

  it('runs timed mode with power-ups, auto-advance, and records stats and XP once', async () => {
    vi.useFakeTimers();
    const { recordGameResult } = renderProtocolGame();

    fireEvent.click(screen.getByRole('button', { name: /choose difficulty/i }));
    fireEvent.click(screen.getByRole('button', { name: /start medium/i }));

    expect(screen.getByRole('timer')).toHaveAccessibleName('45 seconds left');

    // Skip does not count toward answered cases.
    const skippedId = getCurrentCase().id;
    fireEvent.click(screen.getByRole('button', { name: /skip/i }));
    expect(screen.getByText('0 of 3 cases answered')).toBeInTheDocument();
    expect(getCurrentCase().id).not.toBe(skippedId);

    // Answer correctly and verify timed auto-advance.
    const current = getCurrentCase();
    const rightTile = getTiles().find((t) => tileValue(t) === current.choices[current.answer]);
    fireEvent.click(rightTile);
    expect(document.querySelector('.pp-feedback')).toHaveClass('is-correct');
    act(() => { vi.advanceTimersByTime(1400); });
    expect(document.querySelector('.pp-feedback')).toHaveClass('is-idle');

    // End round and verify stats & recordGameResult payload.
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /end and collect/i }));
    });

    expect(recordGameResult).toHaveBeenCalledTimes(1);
    expect(recordGameResult).toHaveBeenCalledWith(expect.objectContaining({
      gameSlug: 'protocol',
      correct: 1,
      total: 1,
      difficulty: 'medium',
    }));

    const saved = JSON.parse(localStorage.getItem('protocolGameStats_u1'));
    expect(saved.gamesPlayed).toBe(1);
    expect(saved.correctAnswers).toBe(1);
    expect(saved.bestScore).toBeGreaterThan(0);
  });

  it('navigates between mode select and difficulty select cleanly', async () => {
    const user = userEvent.setup();
    renderProtocolGame();
    await user.click(screen.getByRole('button', { name: /choose difficulty/i }));
    expect(screen.getByRole('heading', { name: /choose difficulty/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(screen.getByRole('heading', { name: /choose your pace/i })).toBeInTheDocument();
  });

  it('loads the full protocolCases.json bank by default', () => {
    renderProtocolGame({ useDefaultBank: true });
    fireEvent.click(screen.getByRole('button', { name: /start practice/i }));
    expect(screen.getByText(`0 of ${protocolCases.length} cases answered`)).toBeInTheDocument();
    expect(getTiles()).toHaveLength(4);
  });
});
