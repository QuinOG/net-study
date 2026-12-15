import { shuffle } from './roundDeck';
import { formatObjectives } from './objectives';

const CHOICE_COUNT = 4;

export function formatObjectiveLabel(objective) {
  if (typeof objective !== 'string' || !objective.trim()) return '';
  const trimmed = objective.trim();
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    const formatted = formatObjectives([trimmed]);
    if (formatted && !formatted.includes('undefined')) return formatted;
  }
  return trimmed;
}

export function normalizeCaseBank(rawCases) {
  if (!Array.isArray(rawCases)) return [];
  const seenIds = new Set();
  const normalized = [];

  for (const item of rawCases) {
    if (!item || typeof item !== 'object') continue;
    const id = item.id !== undefined && item.id !== null ? String(item.id).trim() : '';
    const question = typeof item.question === 'string' ? item.question.trim() : '';
    const why = typeof item.why === 'string' ? item.why.trim() : '';
    const objective = typeof item.objective === 'string' ? item.objective.trim() : '';
    const choices = Array.isArray(item.choices)
      ? item.choices.map((choice) => (typeof choice === 'string' ? choice.trim() : '')).filter(Boolean)
      : [];
    const uniqueChoices = new Set(choices);
    const answer = item.answer;

    if (
      !id
      || seenIds.has(id)
      || !question
      || !why
      || choices.length !== CHOICE_COUNT
      || uniqueChoices.size !== CHOICE_COUNT
      || !Number.isInteger(answer)
      || answer < 0
      || answer >= CHOICE_COUNT
    ) {
      continue;
    }

    seenIds.add(id);
    normalized.push({
      id,
      question,
      choices,
      answer,
      correctAnswer: choices[answer],
      why,
      objective,
    });
  }

  return normalized;
}

export function resolveCaseBank(overrideCases, loadedBank, fallbackCases) {
  const override = normalizeCaseBank(overrideCases);
  if (override.length > 0) return override;
  const loaded = normalizeCaseBank(loadedBank);
  if (loaded.length > 0) return loaded;
  return normalizeCaseBank(fallbackCases);
}

/**
 * Draws every case in the bank once before repeating any case.
 * Avoids repeating the same case across a cycle boundary and avoids
 * consecutive cases from the same objective when another is available.
 */
export function createCaseDeck(cases, random = Math.random) {
  const bank = [...cases];
  let remaining = [];
  let lastId = null;
  let lastObjective = null;

  return () => {
    if (!bank.length) return null;
    if (!remaining.length) {
      remaining = shuffle(bank, random);
      if (remaining.length > 1 && remaining[0].id === lastId) {
        remaining.push(remaining.shift());
      }
    }

    let pickIndex = 0;
    if (lastObjective && remaining.length > 1 && remaining[0].objective === lastObjective) {
      const altIndex = remaining.findIndex(
        (item) => item.objective !== lastObjective && item.id !== lastId,
      );
      if (altIndex !== -1) pickIndex = altIndex;
    }

    const [selected] = remaining.splice(pickIndex, 1);
    lastId = selected.id;
    lastObjective = selected.objective || null;

    return {
      ...selected,
      options: shuffle(selected.choices, random),
      showObjective: false,
    };
  };
}
