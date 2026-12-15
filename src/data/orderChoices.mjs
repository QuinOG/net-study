// Stable question layout in both the app and the standalone review copy.
export function orderChoices(lesson) {
  let hash = 2166136261;
  for (const char of lesson.title) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const order = lesson.choices.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = (hash >>> 0) % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
    // Preserve the existing three-choice Network+ layout.
    hash = i === 2 ? ~hash : Math.imul(hash ^ (hash >>> 16), 16777619);
  }
  return {
    ...lesson,
    choices: order.map(i => lesson.choices[i]),
    feedback: order.map(i => lesson.feedback[i]),
    answer: order.indexOf(lesson.answer),
  };
}
