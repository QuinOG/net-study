import { PORT_DATA, QUESTION_TYPES } from '../../../constants/gameConstants';
import { PORT_SCENARIOS } from './portScenarios';

export const QUESTION_KINDS = { ...QUESTION_TYPES, SCENARIO: 'scenario' };

const OPTION_COUNT = 4;

// Port 139 carries SMB over NetBIOS, so neither family is a fair wrong answer for the other.
const OVERLAPPING_FAMILIES = [['SMB', 'NetBIOS']];

const randomItem = (items) => items[Math.floor(Math.random() * items.length)];

const shuffle = (items) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

const toCards = (data) => Object.entries(data).map(([port, entry]) => ({ port, ...entry }));

const overlaps = (a, b) => a.family === b.family || a.protocol === b.protocol
  || OVERLAPPING_FAMILIES.some((group) => group.includes(a.family) && group.includes(b.family));

/**
 * Draws every card once per cycle and never repeats a family back to back,
 * including where one cycle ends and the next starts.
 */
export function createPortDeck(cards) {
  let remaining = [];
  let lastFamily = null;

  return () => {
    if (!remaining.length) remaining = [...cards];
    const counts = {};
    remaining.forEach(({ family }) => { counts[family] = (counts[family] || 0) + 1; });
    const left = remaining.length - 1;

    // A pick is safe when the cards left over can still be ordered without neighbors.
    const isSafe = ({ family }) => family !== lastFamily && Object.entries(counts).every(
      ([name, count]) => (name === family ? count - 1 <= Math.floor(left / 2) : count <= Math.ceil(left / 2)),
    );
    // The fallbacks only matter for a bank where one family fills more than half the cards.
    const pool = [
      remaining.filter(isSafe),
      remaining.filter(({ family }) => family !== lastFamily),
      remaining,
    ].find((group) => group.length);

    const card = randomItem(pool);
    remaining = remaining.filter((item) => item !== card);
    lastFamily = card.family;
    return card;
  };
}

/** First clause of the bank context that does not name a port from the bank. */
export function getRecallCue(card, data = PORT_DATA) {
  const authored = PORT_SCENARIOS[card.port]?.cue;
  if (authored) return authored;
  return (card.context || '').split(/[;.](?:\s+|$)/)
    .find((clause) => clause && !(clause.match(/\b\d+\b/g) || []).some((number) => number in data)) || '';
}

/** Question kinds a port supports. A port without a written scenario still gets recall. */
export const getQuestionKinds = (port) => [
  QUESTION_KINDS.PORT,
  QUESTION_KINDS.PROTOCOL,
  ...(PORT_SCENARIOS[port] ? [QUESTION_KINDS.SCENARIO] : []),
];

export function buildQuestion(port, type, data = PORT_DATA) {
  const cards = toCards(data);
  const card = cards.find((item) => item.port === String(port));
  const valueOf = (item) => (type === QUESTION_KINDS.PROTOCOL ? item.protocol : item.port);
  const options = [valueOf(card)];

  if (type === QUESTION_KINDS.SCENARIO) {
    const rival = String(PORT_SCENARIOS[card.port].rival);
    if (rival in data) options.push(rival);
  }

  const others = shuffle(cards.filter((item) => !overlaps(item, card)));
  // One wrong answer from the same category keeps the category hint from solving the question.
  const neighbor = others.find((item) => item.category === card.category);
  [neighbor, ...others].filter(Boolean).forEach((item) => {
    if (options.length < OPTION_COUNT && !options.includes(valueOf(item))) options.push(valueOf(item));
  });

  return {
    type,
    port: card.port,
    protocol: card.protocol,
    transport: card.transport,
    category: card.category,
    hint: card.category.toLowerCase(),
    cue: type === QUESTION_KINDS.PORT ? getRecallCue(card, data) : '',
    scenario: type === QUESTION_KINDS.SCENARIO ? PORT_SCENARIOS[card.port].text : '',
    correctAnswer: valueOf(card),
    options: shuffle(options),
    showCategory: false,
  };
}

/**
 * Endless question source for one sitting. Each time a port comes back it uses
 * a kind it has not used yet, until it has used them all.
 */
export function createQuestionSource(data = PORT_DATA) {
  const draw = createPortDeck(toCards(data));
  const unusedKinds = {};
  let lastKind = null;

  return () => {
    const { port } = draw();
    if (!unusedKinds[port]?.length) unusedKinds[port] = getQuestionKinds(port);
    const fresh = unusedKinds[port].filter((kind) => kind !== lastKind);
    lastKind = randomItem(fresh.length ? fresh : unusedKinds[port]);
    unusedKinds[port] = unusedKinds[port].filter((kind) => kind !== lastKind);
    return buildQuestion(port, lastKind, data);
  };
}
