import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { UserContext } from '../../context/UserContext';
import CommandLineChallenge from './CommandLineChallenge';
import EncryptionChallengeGame from './EncryptionChallengeGame';
import FirewallRulesGame from './FirewallRulesGame';
import NetworkTopologyGame from './NetworkTopologyGame';
import PortGame from './PortGame';
import ProtocolGame from './ProtocolGame';
import SubnettingChallenge from './SubnettingChallenge';
import TechAcronymQuiz from './TechAcronymQuiz';

const games = [
  ['Command line', CommandLineChallenge],
  ['Encryption', EncryptionChallengeGame],
  ['Firewall rules', FirewallRulesGame],
  ['Network topology', NetworkTopologyGame],
  ['Ports', PortGame],
  ['Protocols', ProtocolGame],
  ['Subnetting', SubnettingChallenge],
  ['Tech acronyms', TechAcronymQuiz],
];

it('switches between port recall and protocol decisions in one setup', async () => {
  const user = userEvent.setup();
  renderGame(PortGame, '/dashboard/port');
  expect(screen.getByRole('link', { name: 'Port numbers' })).toHaveAttribute('aria-current', 'page');
  await user.click(screen.getByRole('link', { name: 'Protocol decisions' }));
  expect(screen.getByRole('link', { name: 'Protocol decisions' })).toHaveAttribute('aria-current', 'page');
});

function renderGame(Game, path = '/') {
  const context = {
    addXP: vi.fn(),
    recordGameResult: vi.fn(),
  };
  return render(
    <MemoryRouter initialEntries={[path]}>
      <UserContext.Provider value={context}>
        <Game />
      </UserContext.Provider>
    </MemoryRouter>,
  );
}

vi.mock('../../services/api', () => ({ getAllGames: async () => ({ data: { data: [] } }) }));
vi.mock('../../utils/SoundManager', () => ({ default: { play: vi.fn(), setGameContext: vi.fn() } }));

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe.each(games)('%s practice flow', (_name, Game) => {
  it('opens difficulty and returns to modes', async () => {
    const user = userEvent.setup();
    renderGame(Game);
    expect(await screen.findByRole('heading', { name: /choose your pace/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /dashboard/i })).toHaveAttribute('href', '/dashboard');
    await user.click(screen.getByRole('button', { name: /choose difficulty/i }));
    if (Game === TechAcronymQuiz) await user.click(screen.getByText(/all categories/i));
    expect(screen.getByRole('heading', { name: /choose difficulty/i })).toBeInTheDocument();
    for (const level of ['easy', 'medium', 'hard']) {
      expect(screen.getByRole('button', { name: new RegExp('start ' + level, 'i') })).toBeEnabled();
    }
    await user.click(screen.getByRole('button', { name: /back/i }));
    if (Game === TechAcronymQuiz && screen.queryByText(/all categories/i)) {
      await user.click(screen.getByRole('button', { name: /back/i }));
    }
    expect(screen.getByRole('heading', { name: /choose your pace/i })).toBeInTheDocument();
  });

  it.each(['practice', 'timed'])('checks the timer or answer feedback in a %s round', async (mode) => {
    const user = userEvent.setup();
    renderGame(Game);
    const action = mode === 'practice' ? /start practice/i : /choose difficulty/i;
    await user.click(await screen.findByRole('button', { name: action }));
    if (Game === TechAcronymQuiz) await user.click(screen.getByText(/all categories/i));
    if (mode === 'timed' || screen.queryByRole('button', { name: /start easy/i })) {
      await user.click(screen.getByRole('button', { name: /start easy/i }));
    }
    // Some games build the first question on a timer before leaving setup.
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /choose your pace/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: /choose difficulty/i })).not.toBeInTheDocument();
    });
    if (mode === 'timed') {
      expect(await screen.findByRole('timer')).toBeVisible();
      return;
    }

    const feedback = document.querySelector('.pp-feedback[aria-live="polite"]');
    expect(feedback).toBeInTheDocument();
    const instructions = feedback.textContent;
    if (Game === SubnettingChallenge) {
      const fields = screen.getAllByRole('textbox');
      expect(fields).toHaveLength(4);
      for (const [index, field] of fields.entries()) {
        expect(field).toHaveAccessibleName();
        await user.type(field, '192.0.2.' + index);
      }
      await user.keyboard('{Enter}');
    } else if (Game === FirewallRulesGame) {
      const [action, protocol] = screen.getAllByRole('combobox');
      await user.selectOptions(action, 'allow');
      await user.selectOptions(protocol, 'tcp');
      await user.click(screen.getByRole('button', { name: /add rule/i }));
      await user.click(screen.getByRole('button', { name: /submit/i }));
    } else {
      const answers = await screen.findByRole('group', { name: /answers/i });
      await user.click(within(answers).getAllByRole('button')[0]);
      if (Game === NetworkTopologyGame) {
        await user.click(screen.getByRole('button', { name: /submit/i }));
      }
    }
    await waitFor(() => {
      expect(feedback.textContent).not.toBe(instructions);
      expect(feedback).toHaveTextContent(/correct|points|rules|score/i);
    });
  });
});
