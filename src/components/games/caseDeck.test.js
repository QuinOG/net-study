import { describe, expect, it } from 'vitest';
import {
  createCaseDeck,
  formatObjectiveLabel,
  normalizeCaseBank,
  resolveCaseBank,
} from './caseDeck';

const sampleCases = [
  {
    id: 'c1',
    question: 'Scenario one?',
    choices: ['Alpha', 'Beta', 'Gamma', 'Delta'],
    answer: 0,
    why: 'Alpha is right for scenario one.',
    objective: 'N10-009 1.4',
  },
  {
    id: 'c2',
    question: 'Scenario two?',
    choices: ['One', 'Two', 'Three', 'Four'],
    answer: 2,
    why: 'Three is right for scenario two.',
    objective: 'N10-009 3.2',
  },
  {
    id: 'c3',
    question: 'Scenario three?',
    choices: ['Red', 'Blue', 'Green', 'Gold'],
    answer: 3,
    why: 'Gold is right for scenario three.',
    objective: 'N10-009 5.4',
  },
];

describe('caseDeck utilities', () => {
  it('formats known exam objective codes and preserves unknown ones', () => {
    expect(formatObjectiveLabel('N10-009 1.4')).toBe('Network+ 1.4');
    expect(formatObjectiveLabel('220-1202 1.8')).toBe('A+ Core 2 1.8');
    expect(formatObjectiveLabel('CUSTOM-101 2.1')).toBe('CUSTOM-101 2.1');
    expect(formatObjectiveLabel('')).toBe('');
  });

  it('normalizes valid cases and drops malformed or duplicate entries', () => {
    const normalized = normalizeCaseBank([
      ...sampleCases,
      { ...sampleCases[0] }, // duplicate id
      { id: 'bad-choices', question: 'Q?', choices: ['A', 'B', 'C'], answer: 0, why: 'Only three.' },
      { id: 'dup-choices', question: 'Q?', choices: ['A', 'A', 'B', 'C'], answer: 0, why: 'Duplicate choice.' },
      { id: 'bad-answer', question: 'Q?', choices: ['A', 'B', 'C', 'D'], answer: 4, why: 'Out of bounds.' },
      { id: 'no-why', question: 'Q?', choices: ['A', 'B', 'C', 'D'], answer: 1, why: '' },
    ]);

    expect(normalized).toHaveLength(3);
    expect(normalized[1].correctAnswer).toBe('Three');
    expect(normalized[2].correctAnswer).toBe('Gold');
  });

  it('prefers override, then loaded bank, then fallback bank', () => {
    const fallback = [sampleCases[2]];
    const loaded = [sampleCases[1]];
    const override = [sampleCases[0]];

    expect(resolveCaseBank(override, loaded, fallback).map((c) => c.id)).toEqual(['c1']);
    expect(resolveCaseBank(undefined, loaded, fallback).map((c) => c.id)).toEqual(['c2']);
    expect(resolveCaseBank(undefined, undefined, fallback).map((c) => c.id)).toEqual(['c3']);
    expect(resolveCaseBank(undefined, [], fallback).map((c) => c.id)).toEqual(['c3']);
  });

  it('rotates through the full bank before repeating and avoids boundary repeats', () => {
    const normalized = normalizeCaseBank(sampleCases);
    const draw = createCaseDeck(normalized, () => 0);

    const firstCycle = [draw(), draw(), draw()];
    expect(new Set(firstCycle.map((q) => q.id)).size).toBe(3);

    const nextDraw = draw();
    expect(nextDraw.id).not.toBe(firstCycle[2].id);
    expect(nextDraw.options).toHaveLength(4);
    expect(nextDraw.options).toContain(nextDraw.correctAnswer);
  });
});
