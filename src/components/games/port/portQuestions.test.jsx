import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { PORT_DATA } from '../../../constants/gameConstants';
import { PORT_SCENARIOS } from './portScenarios';
import {
  QUESTION_KINDS, buildQuestion, createPortDeck, createQuestionSource, getQuestionKinds, getRecallCue,
} from './portQuestions';
import { getOptionPair, getTeachingCopy } from './portTeaching';

const ports = Object.keys(PORT_DATA);
const { PORT, PROTOCOL, SCENARIO } = QUESTION_KINDS;
const cardsOf = (families) => [...families].map((family, port) => ({ port: String(port), family }));
const textOf = (node) => render(<div>{node}</div>).container.textContent;
const numbersIn = (text) => text.match(/\b\d+\b/g) || [];

describe('deck', () => {
  test('covers the whole bank every cycle without neighbors from one family', () => {
    for (let run = 0; run < 40; run++) {
      const draw = createPortDeck(ports.map((port) => ({ port, ...PORT_DATA[port] })));
      const drawn = Array.from({ length: ports.length * 4 }, draw);
      for (let start = 0; start < drawn.length; start += ports.length) {
        const cycle = drawn.slice(start, start + ports.length);
        expect(new Set(cycle.map(({ port }) => port)).size).toBe(ports.length);
      }
      drawn.slice(1).forEach((card, i) => expect(card.family).not.toBe(drawn[i].family));
    }
  });

  test('orders a tight bank where one family fills half the cards', () => {
    for (let run = 0; run < 100; run++) {
      const draw = createPortDeck(cardsOf('AAABBC'));
      const drawn = Array.from({ length: 24 }, draw);
      drawn.slice(1).forEach((card, i) => expect(card.family).not.toBe(drawn[i].family));
    }
  });

  test('still deals every card when neighbors cannot be avoided', () => {
    const draw = createPortDeck(cardsOf('AAAB'));
    expect(new Set(Array.from({ length: 4 }, draw).map(({ port }) => port)).size).toBe(4);
  });
});

describe('question source', () => {
  test('asks each port in every form before repeating a form', () => {
    const next = createQuestionSource();
    const questions = Array.from({ length: ports.length * 3 }, next);
    ports.forEach((port) => {
      const kinds = questions.filter((q) => q.port === port).map((q) => q.type);
      expect([...kinds].sort()).toEqual([PORT, PROTOCOL, SCENARIO].sort());
    });
  });

  test('picks up ports added to the bank, with recall when no scenario exists', () => {
    const data = { ...PORT_DATA, 9999: { protocol: 'Example', category: 'Web', family: 'Example', exams: [], transport: 'TCP', context: 'Uses TCP 9999.' } };
    expect(getQuestionKinds('9999')).toEqual([PORT, PROTOCOL]);
    const next = createQuestionSource(data);
    const questions = Array.from({ length: ports.length + 1 }, next);
    expect(questions.filter((q) => q.port === '9999')).toHaveLength(1);
    expect(buildQuestion('9999', PORT, data).cue).toBe('');
  });
});

test('every port in the bank has a scenario, and every scenario has a port', () => {
  expect(Object.keys(PORT_SCENARIOS)).toEqual(ports);
  const texts = Object.values(PORT_SCENARIOS).map(({ text }) => text);
  expect(new Set(texts).size).toBe(texts.length);
  Object.entries(PORT_SCENARIOS).forEach(([port, { rival }]) => {
    if (rival) expect(PORT_DATA[rival], `rival of ${port}`).toBeDefined();
  });
});

describe.each(ports)('port %s', (port) => {
  const entry = PORT_DATA[port];

  test.each([PORT, PROTOCOL, SCENARIO])('builds a fair %s question', (kind) => {
    for (let run = 0; run < 25; run++) {
      const q = buildQuestion(port, kind);
      expect(q.correctAnswer).toBe(kind === PROTOCOL ? entry.protocol : port);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.correctAnswer);

      q.options.filter((option) => option !== q.correctAnswer).forEach((option) => {
        if (kind === PROTOCOL) {
          const others = Object.values(PORT_DATA).filter(({ protocol }) => protocol === option);
          others.forEach(({ family }) => expect(family).not.toBe(entry.family));
        } else if (!(kind === SCENARIO && option === String(PORT_SCENARIOS[port].rival))) {
          expect(PORT_DATA[option].family).not.toBe(entry.family);
          expect(PORT_DATA[option].protocol).not.toBe(entry.protocol);
        }
        expect(getOptionPair(q, option)).toBeTruthy();
      });

      // Ports 139 and 445 both carry SMB, so recall never sets them against each other.
      if (kind !== SCENARIO && ['SMB', 'NetBIOS'].includes(entry.family)) {
        const families = q.options.map((option) => (
          kind === PORT ? PORT_DATA[option] : Object.values(PORT_DATA).find((e) => e.protocol === option)
        ).family);
        expect(families.filter((family) => ['SMB', 'NetBIOS'].includes(family))).toHaveLength(1);
      }
    }
  });

  test('does not leak the answer before the pick', () => {
    const scenario = buildQuestion(port, SCENARIO);
    expect(numbersIn(scenario.scenario)).toEqual([]);
    expect(scenario.scenario.toLowerCase()).not.toContain(entry.protocol.toLowerCase());
    expect(scenario.cue).toBe('');

    const recall = buildQuestion(port, PORT);
    expect(recall.cue).not.toBe('');
    numbersIn(recall.cue).forEach((number) => expect(ports).not.toContain(number));
    expect(getRecallCue({ port, ...entry })).toBe(recall.cue);

    const protocol = buildQuestion(port, PROTOCOL);
    expect(protocol.cue).toBe('');
    expect(protocol.scenario).toBe('');
    expect(protocol.hint).not.toContain(entry.protocol.toLowerCase());
  });

  test('explains right and wrong picks with transport and context', () => {
    [PORT, PROTOCOL, SCENARIO].forEach((kind) => {
      const q = buildQuestion(port, kind);
      const fact = `${entry.transport} ${port} is ${entry.protocol}. ${entry.context}`;
      expect(textOf(getTeachingCopy(q, q.correctAnswer, true))).toBe(fact);
      q.options.filter((option) => option !== q.correctAnswer).forEach((option) => {
        const text = textOf(getTeachingCopy(q, option, false));
        expect(text).toContain(fact);
        expect(text).toContain(kind === PROTOCOL ? `${option} uses ` : `${option} is ${PORT_DATA[option].protocol}.`);
        expect(text).not.toMatch(/undefined/);
      });
    });
  });
});

test('a mix-up between two ports of one service explains both', () => {
  const text = textOf(getTeachingCopy(buildQuestion('67', SCENARIO), '68', false));
  expect(text).toContain(PORT_DATA[68].context);
  expect(text).toContain(PORT_DATA[67].context);
});

test('a service with two ports lists both, and the right tile names the port asked about', () => {
  expect(getOptionPair(buildQuestion('22', PROTOCOL), 'FTP')).toBe('Ports 20, 21');
  expect(getOptionPair(buildQuestion('21', PROTOCOL), 'FTP')).toBe('Port 21');
});
