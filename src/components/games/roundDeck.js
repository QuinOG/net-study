export function shuffle(items, random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Draws rounds from a bank without replacement.
 * An item returns only after its pool runs out. When the pool refills, items from
 * the previous round go last, so back-to-back rounds share nothing if the pool
 * holds at least two rounds.
 */
export function createRoundDeck(random = Math.random) {
  const seen = new Set();
  let previousRound = [];

  return {
    draw(pool, count) {
      const round = shuffle(pool.filter(item => !seen.has(item.id)), random).slice(0, count);
      if (round.length < count) {
        const taken = new Set(round.map(item => item.id));
        const previous = new Set(previousRound);
        const rest = shuffle(pool.filter(item => !taken.has(item.id)), random);
        rest.sort((a, b) => previous.has(a.id) - previous.has(b.id));
        pool.forEach(item => seen.delete(item.id));
        round.push(...rest.slice(0, count - round.length));
      }
      // Small pools can force a repeat. Keep it away from the round boundary.
      if (round.length > 1 && round[0].id === previousRound.at(-1)) round.push(round.shift());
      round.forEach(item => seen.add(item.id));
      previousRound = round.map(item => item.id);
      return round;
    },
  };
}
