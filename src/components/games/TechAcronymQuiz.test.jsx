import React from 'react';
import { render, screen, within, act, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { UserContext } from '../../context/UserContext';
import acronymCases from './acronymCases.json';
import TechAcronymQuiz, {
  buildAcronymQuestion,
  createAcronymQuestionSource,
} from './TechAcronymQuiz';

vi.mock('../../services/api', () => ({ getAllGames: vi.fn(async () => ({ data: { data: [] } })) }));
vi.mock('../../utils/SoundManager', () => ({ default: { play: vi.fn() } }));
vi.mock('../../utils/ScrollHelper', () => ({ default: vi.fn() }));

const CASES_BY_QUESTION = new Map(acronymCases.map((item) => [item.question, item]));
const CASES_BY_ID = new Map(acronymCases.map((item) => [item.id, item]));

const renderQuiz = (value = {}) => {
  const recordGameResult = vi.fn(async () => {});
  render(
    <MemoryRouter>
      <UserContext.Provider value={{ user: { id: 'u1' }, recordGameResult, ...value }}>
        <TechAcronymQuiz />
      </UserContext.Provider>
    </MemoryRouter>,
  );
  return { recordGameResult };
};

const getTiles = () => within(screen.getByRole('group', { name: 'Answers' })).getAllByRole('button');

const readCurrentCase = () => {
  const prompt = screen.getByRole('heading', { level: 1 }).textContent;
  const entry = CASES_BY_QUESTION.get(prompt);
  expect(entry).toBeDefined();
  const tiles = getTiles();
  const valueOf = (tile) => tile.querySelector('.pp-tile__value').textContent;
  const right = tiles.find((tile) => valueOf(tile) === entry.id);
  const wrong = tiles.find((tile) => valueOf(tile) !== entry.id);
  return { entry, tiles, right, wrong, valueOf };
};

const startRound = (modeLabel, categoryLabel = 'All categories', difficultyLabel = /start easy/i) => {
  fireEvent.click(screen.getByRole('button', { name: modeLabel }));
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${categoryLabel}\\b`, 'i') }));
  fireEvent.click(screen.getByRole('button', { name: difficultyLabel }));
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('acronym question generation', () => {
  it('samples 3 unique distractors from the same category', () => {
    for (const item of acronymCases) {
      const question = buildAcronymQuestion(item, acronymCases);
      expect(question.options).toHaveLength(4);
      expect(new Set(question.options).size).toBe(4);
      expect(question.options).toContain(item.id);
      for (const option of question.options) {
        expect(CASES_BY_ID.get(option).category).toBe(item.category);
      }
    }
  });

  it('rotates through a category without replacement and avoids back-to-back repeats on refill', () => {
    const draw = createAcronymQuestionSource(acronymCases);
    const softwareCases = acronymCases.filter((item) => item.category === 'Software');
    const firstCycle = [];

    for (let i = 0; i < softwareCases.length; i += 1) {
      const q = draw('Software');
      expect(q.category).toBe('Software');
      firstCycle.push(q.id);
    }

    expect(new Set(firstCycle).size).toBe(softwareCases.length);
    const nextAfterRefill = draw('Software');
    expect(nextAfterRefill.id).not.toBe(firstCycle.at(-1));
  });

  it('rotates through all categories without replacement while keeping same-category distractors', () => {
    const draw = createAcronymQuestionSource(acronymCases);
    const seen = [];

    for (let i = 0; i < acronymCases.length; i += 1) {
      const q = draw(null);
      seen.push(q.id);
      expect(q.options).toHaveLength(4);
      for (const option of q.options) {
        expect(CASES_BY_ID.get(option).category).toBe(q.category);
      }
    }

    expect(new Set(seen).size).toBe(acronymCases.length);
  });
});

describe('TechAcronymQuiz gameplay', () => {
  it('shows all four categories on the category screen and filters scenarios by category', async () => {
    const user = userEvent.setup();
    renderQuiz();

    await user.click(screen.getByRole('button', { name: /start practice/i }));
    expect(screen.getByRole('heading', { name: /choose a category/i })).toBeInTheDocument();
    for (const label of ['All categories', 'Networking', 'Hardware', 'Software', 'Security']) {
      expect(screen.getByRole('button', { name: new RegExp(`^${label}\\b`, 'i') })).toBeInTheDocument();
    }

    await user.click(screen.getByRole('button', { name: /^software\b/i }));
    await user.click(screen.getByRole('button', { name: /start easy/i }));

    const { entry, tiles, valueOf } = readCurrentCase();
    expect(entry.category).toBe('Software');
    expect(tiles).toHaveLength(4);
    tiles.forEach((tile) => {
      expect(CASES_BY_ID.get(valueOf(tile)).category).toBe('Software');
    });
  });

  it('reveals full expansion and explanation after selection and waits for manual Next in practice', () => {
    vi.useFakeTimers();
    renderQuiz();
    startRound(/start practice/i, 'Networking', /start medium/i);

    const { entry, right } = readCurrentCase();
    expect(document.body.textContent).not.toContain(entry.expansion);
    expect(document.body.textContent).not.toContain(entry.hint);

    fireEvent.click(right);

    const band = document.querySelector('.pp-feedback');
    expect(band).toHaveClass('is-correct');
    expect(band.textContent).toContain(entry.id);
    expect(band.textContent).toContain(entry.expansion);
    expect(band.textContent).toContain(entry.hint);
    expect(right).toHaveClass('is-right');
    getTiles().forEach((tile) => expect(tile).toBeDisabled());

    // Practice mode must not auto-advance.
    act(() => { vi.advanceTimersByTime(60000); });
    expect(document.querySelector('.pp-feedback')).toHaveClass('is-correct');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(entry.question);

    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(document.querySelector('.pp-feedback')).toHaveClass('is-idle');
    expect(screen.getByRole('heading', { level: 1 }).textContent).not.toBe(entry.question);
    getTiles().forEach((tile) => expect(tile).toBeEnabled());
  });

  it('marks wrong and right tiles, explains both, and advances on Enter in practice', () => {
    renderQuiz();
    startRound(/start practice/i, 'Security', /start medium/i);

    const { entry, right, wrong, valueOf } = readCurrentCase();
    const wrongId = valueOf(wrong);
    fireEvent.click(wrong);

    expect(wrong).toHaveClass('is-wrong');
    expect(right).toHaveClass('is-right');
    const band = document.querySelector('.pp-feedback');
    expect(band).toHaveClass('is-incorrect');
    expect(band.textContent).toContain('Incorrect.');
    expect(band.textContent).toContain(wrongId);
    expect(band.textContent).toContain(CASES_BY_ID.get(wrongId).expansion);
    expect(band.textContent).toContain(entry.expansion);
    expect(band.textContent).toContain(entry.hint);

    fireEvent.keyDown(window, { key: 'Enter' });
    expect(document.querySelector('.pp-feedback')).toHaveClass('is-idle');
    expect(screen.getByRole('heading', { level: 1 }).textContent).not.toBe(entry.question);
  });

  it('scores, adds time, and auto-advances in time attack via keyboard shortcuts', () => {
    vi.useFakeTimers();
    renderQuiz();
    startRound(/choose difficulty/i, 'Hardware', /start medium/i);

    expect(screen.getByRole('timer')).toHaveAccessibleName('15 seconds left');
    const { entry, tiles, right } = readCurrentCase();
    const rightIndex = tiles.indexOf(right);

    fireEvent.keyDown(window, { key: String(rightIndex + 1) });

    const band = document.querySelector('.pp-feedback');
    expect(band).toHaveClass('is-correct');
    expect(band.textContent).toContain(entry.expansion);
    expect(screen.getByText(/^\+\d+ points · \+2s$/)).toBeInTheDocument();
    expect(screen.getByText('1 correct')).toBeInTheDocument();

    act(() => { vi.advanceTimersByTime(1500); });
    expect(document.querySelector('.pp-feedback')).toHaveClass('is-idle');
    expect(screen.getByRole('heading', { level: 1 }).textContent).not.toBe(entry.question);
  });

  it('supports category reveal and skip power-ups without counting skipped scenarios', () => {
    renderQuiz();
    startRound(/start practice/i, 'All categories', /start hard/i);

    const { entry } = readCurrentCase();
    expect(screen.queryByText(`Category: ${entry.category}`)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /category/i }));
    expect(screen.getAllByText(`Category: ${entry.category}`).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /skip/i }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).not.toBe(entry.question);
    expect(screen.getByText('0 correct')).toBeInTheDocument();
  });

  it('persists stats and records the game result when ending a practice round', async () => {
    const { recordGameResult } = renderQuiz();
    startRound(/start practice/i, 'Networking', /start easy/i);

    const { right } = readCurrentCase();
    fireEvent.click(right);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /end and collect/i }));
    });

    expect(recordGameResult).toHaveBeenCalledWith(expect.objectContaining({
      gameSlug: 'acronym',
      correct: 1,
      total: 1,
    }));
    const saved = JSON.parse(localStorage.getItem('acronymQuizStats_u1'));
    expect(saved.gamesPlayed).toBe(1);
    expect(saved.correctAnswers).toBe(1);
    expect(saved.totalAttempts).toBe(1);
    expect(saved.bestScore).toBeGreaterThan(0);
  });
});
