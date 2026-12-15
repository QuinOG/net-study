import React from 'react';
import { render, screen, within, act, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserContext } from '../../context/UserContext';
import { PORT_DATA } from '../../constants/gameConstants';
import { PORT_SCENARIOS } from './port/portScenarios';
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
  default: ({ score, correctAnswers, totalAttempts, onPlayAgain }) => (
    <>
      <p>Game over {score} {correctAnswers}/{totalAttempts}</p>
      <button type="button" onClick={onPlayAgain}>Play again</button>
    </>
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

// Works out the port being taught from what the player can see.
const readQuestion = () => {
  const prompt = screen.getByRole('heading', { level: 1 }).textContent;
  const values = getTiles().map((tile) => tile.querySelector('.pp-tile__value').textContent);
  const asked = prompt.match(/port (\d+)\?$/);
  if (asked) return { port: asked[1], answer: PORT_DATA[asked[1]].protocol };
  const named = prompt.match(/^Which (?:\S+ )?port does (.+) use\?$/);
  const port = values.find((value) => (named
    ? PORT_DATA[value].protocol === named[1]
    : PORT_SCENARIOS[value].text === prompt));
  return { port, answer: port };
};

const splitTiles = () => {
  const { port, answer } = readQuestion();
  const tiles = getTiles();
  const valueOf = (tile) => tile.querySelector('.pp-tile__value').textContent;
  const isRight = (tile) => valueOf(tile) === answer;
  return { port, right: tiles.find(isRight), wrong: tiles.find((t) => !isRight(t)), valueOf };
};

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(Math, 'random').mockReturnValue(0.42);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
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

test('a correct timed answer scores, then auto advances', () => {
  vi.useFakeTimers();
  renderGame();
  fireEvent.click(screen.getByRole('button', { name: 'Time attack' }));
  fireEvent.click(screen.getByRole('button', { name: 'Medium' }));
  fireEvent.keyDown(window, { key: String(getTiles().indexOf(splitTiles().right) + 1) });

  const band = document.querySelector('.pp-feedback');
  expect(band).toHaveClass('is-correct');
  expect(band.querySelector('strong')).toBeInTheDocument();
  expect(screen.getByText(/^\+\d+ points · \+5s$/)).toBeInTheDocument();
  expect(screen.getByText('1 correct')).toBeInTheDocument();

  act(() => { vi.advanceTimersByTime(1000); });
  expect(document.querySelector('.pp-feedback')).toHaveClass('is-idle');
});

test('practice holds the rationale until the player moves on', () => {
  vi.useFakeTimers();
  renderGame();
  fireEvent.click(screen.getByRole('button', { name: 'Practice' }));
  const { port, right } = splitTiles();
  expect(document.body.textContent).not.toContain(PORT_DATA[port].context);
  fireEvent.click(right);
  act(() => { vi.advanceTimersByTime(60000); });
  expect(document.querySelector('.pp-feedback').textContent).toContain(PORT_DATA[port].context);
  fireEvent.click(screen.getByRole('button', { name: /Next/ }));
  expect(document.querySelector('.pp-feedback')).toHaveClass('is-idle');
});

test('replays continue through the whole bank, and the counter stays honest', async () => {
  vi.mocked(Math.random).mockRestore();
  const total = Object.keys(PORT_DATA).length;
  renderGame();
  fireEvent.click(screen.getByRole('button', { name: 'Practice' }));
  expect(screen.getByText(`0 of ${total} ports answered`)).toBeInTheDocument();

  const seen = [];
  const answer = () => {
    const { port, right, wrong } = splitTiles();
    seen.push(port);
    fireEvent.click(seen.length % 2 ? right : wrong);
  };
  for (let i = 0; i < total; i++) {
    answer();
    expect(screen.getByText(`${i + 1} of ${total} ports answered`)).toBeInTheDocument();
    if (i % 7 === 6) {
      // End on an answered question and start another round from the end screen.
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: /End and collect/ })); });
      fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
    } else {
      fireEvent.keyDown(window, { key: 'Enter' });
    }
  }
  expect(new Set(seen).size).toBe(total);
  answer();
  expect(screen.getByText(`${total} of ${total} ports answered`)).toBeInTheDocument();
  seen.slice(1).forEach((port, i) => expect(PORT_DATA[port].family).not.toBe(PORT_DATA[seen[i]].family));
});

test('a skipped port is not counted, scored, or asked again in the cycle', () => {
  vi.useFakeTimers();
  const total = Object.keys(PORT_DATA).length;
  renderGame();
  fireEvent.click(screen.getByRole('button', { name: 'Time attack' }));
  fireEvent.click(screen.getByRole('button', { name: 'Medium' }));
  const skipped = splitTiles().port;
  fireEvent.click(screen.getByRole('button', { name: /Skip/ }));
  expect(screen.getByText(`0 of ${total} ports answered`)).toBeInTheDocument();
  expect(screen.getByText('0 correct')).toBeInTheDocument();

  let last = skipped;
  for (let i = 1; i < total; i++) {
    const { port, right } = splitTiles();
    expect(port).not.toBe(skipped);
    expect(PORT_DATA[port].family).not.toBe(PORT_DATA[last].family);
    last = port;
    fireEvent.click(right);
    act(() => { vi.advanceTimersByTime(1000); });
  }
  expect(screen.getByText(`${total - 1} of ${total} ports answered`)).toBeInTheDocument();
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
