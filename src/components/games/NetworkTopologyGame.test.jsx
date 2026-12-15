import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { UserContext } from '../../context/UserContext';
import NetworkTopologyGame from './NetworkTopologyGame';
import { createTopologyDeck, getAllCuratedTopologyQuestions } from './network/topologyQuestions';

vi.mock('../../utils/SoundManager', () => ({ default: { play: vi.fn(), setGameContext: vi.fn() } }));

function renderTopology(recordGameResult = vi.fn()) {
  render(
    <MemoryRouter>
      <UserContext.Provider value={{ recordGameResult, addXP: vi.fn() }}>
        <NetworkTopologyGame />
      </UserContext.Provider>
    </MemoryRouter>,
  );
  return { recordGameResult };
}

describe('topology question bank and deck', () => {
  it('validates every curated diagram, link reference, and distractor set', () => {
    const questions = getAllCuratedTopologyQuestions();
    expect(questions.length).toBeGreaterThanOrEqual(20);

    const ids = new Set();
    for (const q of questions) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(q.diagram).toBeTruthy();
      expect(q.steps.length).toBeGreaterThanOrEqual(1);
      expect(q.wrong).toHaveLength(3);

      const nodeIds = new Set(q.diagram.nodes.map((n) => n.id));
      for (const [a, b] of q.diagram.links) {
        expect(nodeIds.has(a)).toBe(true);
        expect(nodeIds.has(b)).toBe(true);
      }
      for (const failed of q.diagram.failedNodes || []) {
        expect(nodeIds.has(failed)).toBe(true);
      }

      const optionTexts = [q.answer, ...q.wrong.map(([text]) => text)];
      expect(new Set(optionTexts).size).toBe(4);
      for (const [, reason] of q.wrong) {
        expect(reason.length).toBeGreaterThan(10);
      }
    }
  });

  it('draws unique questions without repeating topics back to back', () => {
    for (const mode of ['identify', 'design']) {
      for (const diff of ['easy', 'medium', 'hard']) {
        const deck = createTopologyDeck(mode, diff);
        const count = diff === 'easy' ? 5 : diff === 'medium' ? 8 : 10;
        const drawn = Array.from({ length: count }, () => deck.draw());
        for (const question of drawn) expect(new Set(question.options).size).toBe(4);
        expect(new Set(drawn.map((q) => q.id)).size).toBe(count);
        for (let i = 1; i < drawn.length; i += 1) {
          expect(drawn[i].topic).not.toBe(drawn[i - 1].topic);
        }
      }
    }
  });
});

describe('NetworkTopologyGame', () => {
  it('renders an SVG diagram, shows worked feedback after submit, and advances without repeats', async () => {
    const user = userEvent.setup();
    const { recordGameResult } = renderTopology();

    await user.click(screen.getByRole('button', { name: /start practice/i }));
    await user.click(screen.getByRole('button', { name: /start easy/i }));

    const seenPrompts = new Set();
    for (let i = 0; i < 5; i += 1) {
      const prompt = screen.getByRole('heading', { level: 1 }).textContent;
      expect(seenPrompts.has(prompt)).toBe(false);
      seenPrompts.add(prompt);

      const diagram = screen.getByRole('img', { name: /network diagram with/i });
      expect(diagram).toBeInTheDocument();

      const choices = screen.getByRole('group', { name: /answers/i });
      const buttons = within(choices).getAllByRole('button');
      expect(buttons).toHaveLength(4);

      await user.click(buttons[0]);
      await user.click(screen.getByRole('button', { name: /submit answer/i }));

      const feedback = document.querySelector('.pp-feedback');
      expect(feedback.className).toMatch(/is-(correct|incorrect)/);
      expect(feedback.textContent.length).toBeGreaterThan(20);

      const nextButton = screen.getByRole('button', { name: i < 4 ? /next question/i : /finish round/i });
      await user.click(nextButton);
    }

    expect(recordGameResult).toHaveBeenCalledTimes(1);
    expect(recordGameResult).toHaveBeenCalledWith(expect.objectContaining({
      gameSlug: 'network-topology',
      total: 5,
      difficulty: 'easy',
    }));

    // Play again should continue drawing unseen questions without repeating the previous round
    await user.click(screen.getByRole('button', { name: /play again/i }));
    const nextRoundPrompt = screen.getByRole('heading', { level: 1 }).textContent;
    expect(seenPrompts.has(nextRoundPrompt)).toBe(false);
  });

  it('supports keyboard selection (1-4) and Enter to submit and advance', async () => {
    const user = userEvent.setup();
    renderTopology();

    await user.click(screen.getByRole('button', { name: /choose difficulty/i }));
    await user.click(screen.getByRole('button', { name: /start easy/i }));

    const firstPrompt = screen.getByRole('heading', { level: 1 }).textContent;
    await user.keyboard('1');
    await user.keyboard('{Enter}');

    expect(document.querySelector('.pp-feedback').className).toMatch(/is-(correct|incorrect)/);

    await user.keyboard('{Enter}');
    const secondPrompt = screen.getByRole('heading', { level: 1 }).textContent;
    expect(secondPrompt).not.toBe(firstPrompt);
  });
});
