import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { UserContext } from '../../../context/UserContext';
import EncryptionChallengeGame from '../EncryptionChallengeGame';
import { ENCRYPTION_CASES, getEncryptionPool, prepareEncryptionCase } from './scenarios';
import { createRoundDeck } from '../roundDeck';
import { formatObjectives } from '../objectives';

vi.mock('../../../utils/SoundManager', () => ({ default: { play: vi.fn(), setGameContext: vi.fn() } }));

function renderEncryption(overrides = {}) {
  const context = {
    addXP: vi.fn(),
    recordGameResult: vi.fn(),
    ...overrides,
  };
  const utils = render(
    <MemoryRouter>
      <UserContext.Provider value={context}>
        <EncryptionChallengeGame />
      </UserContext.Provider>
    </MemoryRouter>,
  );
  return { ...utils, context };
}

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('applied cryptography scenario bank', () => {
  it('provides well-formed defensive cases with 4 unique choices and rationales', () => {
    expect(ENCRYPTION_CASES.length).toBeGreaterThanOrEqual(24);
    const ids = new Set();

    for (const item of ENCRYPTION_CASES) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(item.choices).toHaveLength(4);
      expect(new Set(item.choices.map(c => c.text)).size).toBe(4);
      for (const choice of item.choices) {
        expect(choice.text.trim().length).toBeGreaterThan(8);
        expect(choice.rationale.trim().length).toBeGreaterThan(15);
      }
      expect(item.choices.some(c => c.text === item.answer)).toBe(true);
      expect(item.hint.trim().length).toBeGreaterThan(10);
      expect(item.takeaway.trim().length).toBeGreaterThan(10);
      expect(formatObjectives(item.objectives)).not.toContain('undefined');

      const prepared = prepareEncryptionCase(item);
      expect(prepared.optionTexts).toHaveLength(4);
      expect(prepared.rationalesByText[item.answer]).toBeTruthy();
    }
  });

  it('rotates through the entire easy pool before repeating any case', () => {
    const pool = getEncryptionPool('easy');
    expect(pool.length).toBe(8);
    const deck = createRoundDeck();
    const round1 = deck.draw(pool, 4).map(c => c.id);
    const round2 = deck.draw(pool, 4).map(c => c.id);
    expect(new Set([...round1, ...round2]).size).toBe(8);
  });
});

describe('EncryptionChallengeGame UI', () => {
  it('presents realistic choices, rationales, and records results in practice mode without repeats across rounds', async () => {
    const user = userEvent.setup();
    const { context } = renderEncryption();

    await user.click(screen.getByRole('button', { name: /start practice/i }));
    await user.click(screen.getByRole('button', { name: /start easy/i }));

    expect(screen.queryByRole('timer')).not.toBeInTheDocument();

    const roundOneTitles = [];
    for (let i = 0; i < 4; i += 1) {
      const label = document.querySelector('.pp-label').textContent;
      const title = label.split(' · ')[1];
      roundOneTitles.push(title);

      const item = ENCRYPTION_CASES.find(c => c.title === title);
      expect(item).toBeDefined();

      if (i === 0) {
        await user.click(screen.getByRole('button', { name: /show hint/i }));
        expect(screen.getByRole('status')).toHaveTextContent(item.hint);
      }

      const group = screen.getByRole('group', { name: /answers/i });
      const buttons = within(group).getAllByRole('button');
      expect(buttons).toHaveLength(4);

      if (i === 0) {
        // Pick an incorrect option on the first case to verify wrong + right rationale display
        const wrongBtn = buttons.find(btn => !btn.textContent.includes(item.answer));
        await user.click(wrongBtn);
        const feedback = document.querySelector('.pp-feedback[aria-live="polite"]');
        expect(feedback).toHaveTextContent(/not quite/i);
        expect(feedback).toHaveTextContent(/best choice/i);
      } else {
        const rightBtn = buttons.find(btn => btn.textContent.includes(item.answer));
        await user.click(rightBtn);
        const feedback = document.querySelector('.pp-feedback[aria-live="polite"]');
        expect(feedback).toHaveTextContent(/correct/i);
        expect(feedback).toHaveTextContent(item.takeaway);
      }

      const feedback = document.querySelector('.pp-feedback[aria-live="polite"]');
      await user.click(within(feedback).getByRole('button', { name: i === 3 ? /see results/i : /next case/i }));
    }

    expect(context.recordGameResult).toHaveBeenCalledTimes(1);
    expect(context.recordGameResult).toHaveBeenCalledWith(expect.objectContaining({
      gameSlug: 'encryption-challenge',
      score: 3,
      correct: 3,
      total: 4,
      difficulty: 'easy',
      xpEarned: 30,
    }));

    await user.click(screen.getByRole('button', { name: /play again/i }));
    const nextTitle = document.querySelector('.pp-label').textContent.split(' · ')[1];
    expect(roundOneTitles).not.toContain(nextTitle);
  });

  it('runs a timer and deducts 15 seconds for hints in time attack mode', async () => {
    const user = userEvent.setup();
    renderEncryption();

    await user.click(screen.getByRole('button', { name: /choose difficulty/i }));
    await user.click(screen.getByRole('button', { name: /start easy/i }));

    const timer = screen.getByRole('timer');
    expect(timer).toHaveAttribute('aria-label', '180 seconds left');

    await user.click(screen.getByRole('button', { name: /show hint/i }));
    expect(screen.getByRole('timer')).toHaveAttribute('aria-label', '165 seconds left');
  });
});
