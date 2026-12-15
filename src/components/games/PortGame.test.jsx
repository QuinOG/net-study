import React from 'react';
import { render, screen, within, act, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserContext } from '../../context/UserContext';
import { PORT_DATA, QUESTION_TYPES } from '../../constants/gameConstants';
import { getTeachingText } from './port/portTeaching';
import PortGame from './PortGame';

const setupProps = {};

vi.mock('../../services/api', () => ({ getAllGames: vi.fn(async () => ({ data: { data: [] } })) }));
vi.mock('../../utils/SoundManager', () => ({ default: { play: vi.fn() } }));
vi.mock('../../utils/ScrollHelper', () => ({ default: vi.fn() }));
vi.mock('../ui/GameModeSelectScreen', () => ({
  default: (props) => {
    setupProps.mode = props;
    return (
      <div>
        <button type="button" onClick={props.onPracticeModeSelect}>Practice</button>
        <button type="button" onClick={props.onTimeAttackSelect}>Time attack</button>
      </div>
    );
  },
}));
vi.mock('../ui/DifficultySelectScreen', () => ({
  default: (props) => {
    setupProps.difficulty = props;
    return <button type="button" onClick={() => props.onSelectDifficulty('MEDIUM')}>Medium</button>;
  },
}));
vi.mock('../ui/GameEndScreen', () => ({
  default: ({ score, correctAnswers, totalAttempts }) => (
    <p>Game over {score} {correctAnswers}/{totalAttempts}</p>
  ),
}));

const renderGame = (value = {}) => {
  const recordGameResult = vi.fn(async () => {});
  render(
    <UserContext.Provider value={{ user: { id: 'u1' }, recordGameResult, ...value }}>
      <PortGame />
    </UserContext.Provider>
  );
  return { recordGameResult };
};

const getTiles = () => within(screen.getByRole('group', { name: 'Answers' })).getAllByRole('button');

// Reads the live question and returns the right and wrong tiles.
const splitTiles = () => {
  const prompt = screen.getByRole('heading', { level: 1 }).textContent;
  const portMatch = prompt.match(/Which port does (.+) use\?/);
  const tiles = getTiles();
  const valueOf = (tile) => tile.querySelector('.pp-tile__value').textContent;
  const isRight = portMatch
    ? (tile) => PORT_DATA[valueOf(tile)].protocol === portMatch[1]
    : (tile) => PORT_DATA[prompt.match(/port (\d+)\?/)[1]].protocol === valueOf(tile);
  return { right: tiles.find(isRight), wrong: tiles.find((t) => !isRight(t)), valueOf };
};

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(Math, 'random').mockReturnValue(0.42);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('teaching copy', () => {
  test('explains a wrong port pick with both facts', () => {
    const question = { type: QUESTION_TYPES.PORT, protocol: 'SSH', correctAnswer: '22' };
    expect(getTeachingText(question, '53', false)).toBe(
      'Port 53 is DNS. SSH runs encrypted remote sessions. It uses port 22.'
    );
  });

  test('explains a wrong protocol pick with both facts', () => {
    const question = { type: QUESTION_TYPES.PROTOCOL, port: '25', correctAnswer: 'SMTP' };
    expect(getTeachingText(question, 'Telnet', false)).toBe(
      'Telnet uses port 23. Port 25 is SMTP, which sends email between mail servers.'
    );
  });

  test('keeps multi-port services accurate', () => {
    const question = { type: QUESTION_TYPES.PORT, protocol: 'FTP', correctAnswer: '20' };
    expect(getTeachingText(question, '67', false)).toMatch(/It uses port 20 for file data\.$/);
    expect(getTeachingText(question, '20', true)).toBe('Port 20 is FTP. It moves files between hosts.');
  });

  test('covers every port in the game data', () => {
    Object.entries(PORT_DATA).forEach(([port, { protocol }]) => {
      const text = getTeachingText({ type: QUESTION_TYPES.PROTOCOL, port, correctAnswer: protocol }, protocol, true);
      expect(text).not.toMatch(/common network service|undefined/);
    });
  });
});

test('setup screens receive the topic and existing callbacks', async () => {
  const user = userEvent.setup();
  renderGame();
  expect(setupProps.mode.topic).toBe('Ports and protocols');
  expect(setupProps.mode.gameStats).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Time attack' }));
  expect(setupProps.difficulty.topic).toBe('Ports and protocols');
  expect(typeof setupProps.difficulty.onBackClick).toBe('function');
  await user.click(screen.getByRole('button', { name: 'Medium' }));
  expect(screen.getByRole('timer')).toHaveAccessibleName('45 seconds left');
  expect(screen.getByRole('button', { name: /Skip/ })).toBeEnabled();
});

test('a wrong answer marks both tiles, teaches, and Enter moves on', async () => {
  renderGame();
  fireEvent.click(screen.getByRole('button', { name: 'Practice' }));
  expect(screen.getByText('Pick an answer. Keys 1 to 4 work too.')).toBeInTheDocument();
  expect(getTiles()).toHaveLength(4);
  expect(screen.queryByRole('timer')).not.toBeInTheDocument();

  const { right, wrong, valueOf } = splitTiles();
  const wrongValue = valueOf(wrong);
  fireEvent.click(wrong);

  expect(wrong).toHaveClass('is-wrong');
  expect(right).toHaveClass('is-right');
  expect(within(wrong).getByText(/· Your answer$/)).toBeInTheDocument();
  expect(within(right).getByText(/· Correct$/)).toBeInTheDocument();
  const band = document.querySelector('.pp-feedback');
  expect(band).toHaveClass('is-incorrect');
  expect(band.textContent).toContain('Incorrect.');
  expect(band.querySelector('em').textContent).toContain(wrongValue);
  expect(screen.getAllByText('Streak reset').length).toBeGreaterThan(0);
  getTiles().forEach((tile) => expect(tile).toBeDisabled());

  fireEvent.keyDown(window, { key: 'Enter' });
  expect(document.querySelector('.pp-feedback')).toHaveClass('is-idle');
  getTiles().forEach((tile) => expect(tile).toBeEnabled());
});

test('a correct answer scores, then auto advances', () => {
  vi.useFakeTimers();
  renderGame();
  fireEvent.click(screen.getByRole('button', { name: 'Practice' }));
  fireEvent.keyDown(window, { key: String(getTiles().indexOf(splitTiles().right) + 1) });

  const band = document.querySelector('.pp-feedback');
  expect(band).toHaveClass('is-correct');
  expect(band.querySelector('strong')).toBeInTheDocument();
  expect(screen.getByText(/^\+\d+ points$/)).toBeInTheDocument();
  expect(screen.getByText('1 correct')).toBeInTheDocument();

  act(() => { vi.advanceTimersByTime(1000); });
  expect(document.querySelector('.pp-feedback')).toHaveClass('is-idle');
});

test('a penalty that uses the last seconds finishes the round once', async () => {
  vi.useFakeTimers();
  const { recordGameResult } = renderGame();
  fireEvent.click(screen.getByRole('button', { name: 'Time attack' }));
  fireEvent.click(screen.getByRole('button', { name: 'Medium' }));
  for (let i = 0; i < 40; i++) {
    act(() => { vi.advanceTimersByTime(1000); });
  }
  expect(screen.getByRole('timer')).toHaveAccessibleName('5 seconds left');
  await act(async () => { fireEvent.click(splitTiles().wrong); });
  expect(screen.getByText('Game over 0 0/1')).toBeInTheDocument();
  act(() => { vi.advanceTimersByTime(2000); });
  expect(recordGameResult).toHaveBeenCalledTimes(1);
});

test('ending the run records the real result', async () => {
  const { recordGameResult } = renderGame();
  fireEvent.click(screen.getByRole('button', { name: 'Practice' }));
  fireEvent.click(splitTiles().wrong);
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /End and collect 0 XP/ }));
  });
  expect(recordGameResult).toHaveBeenCalledWith(expect.objectContaining({ gameSlug: 'port', score: 0, correct: 0, total: 1 }));
  expect(screen.getByText('Game over 0 0/1')).toBeInTheDocument();
});
