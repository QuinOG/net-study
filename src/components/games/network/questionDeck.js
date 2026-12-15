// Question drawing shared by the topology and subnetting games.

export function shuffle(items, rng = Math.random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const pick = (items, rng = Math.random) => items[Math.floor(rng() * items.length)];
export const between = (min, max, rng = Math.random) => min + Math.floor(rng() * (max - min + 1));

// Calls make() until it has `count` questions with different ids.
// A maker returns null when its random input does not produce a fair question.
export function collect(make, count, tries = count * 400) {
  const found = new Map();
  for (let i = 0; i < tries && found.size < count; i += 1) {
    const question = make();
    if (question && !found.has(question.id)) found.set(question.id, question);
  }
  return [...found.values()];
}

// Shuffled choices for one draw. Text-entry questions have no `wrong` list.
export const withOptions = (question, rng = Math.random) => (question.wrong
  ? { ...question, options: shuffle([question.answer, ...question.wrong.map(([text]) => text)], rng) }
  : question);

/**
 * Draws every question in a pool once before rebuilding it with build().
 * Two draws in a row never share a topic while the pool allows it: a topic that
 * fills more than half of what is left is drawn first, so it cannot pile up at the end.
 */
export function createDeck(build, rng = Math.random) {
  let remaining = [];
  let lastTopic = null;

  const draw = ({ topic } = {}) => {
    if (!remaining.length) remaining = build();
    const counts = new Map();
    remaining.forEach((q) => counts.set(q.topic, (counts.get(q.topic) || 0) + 1));
    const crowded = [...counts].find(([name, count]) => name !== lastTopic && count * 2 > remaining.length)?.[0];

    let candidates = topic ? remaining.filter((q) => q.topic === topic) : [];
    if (!candidates.length) {
      candidates = remaining.filter((q) => (crowded ? q.topic === crowded : q.topic !== lastTopic));
    }
    if (!candidates.length) candidates = remaining;

    const question = pick(candidates, rng);
    remaining = remaining.filter((q) => q !== question);
    lastTopic = question.topic;
    return withOptions(question, rng);
  };

  return { draw, left: () => remaining.length };
}
