// Objective references look like "SY0-801 1.3". Codes and ids match docs/curriculum/*.json.
const EXAM_NAMES = {
  '220-1201': 'A+ Core 1',
  '220-1202': 'A+ Core 2',
  'N10-009': 'Network+',
  'SY0-801': 'Security+',
};

export function formatObjectives(objectives) {
  return objectives.map((reference) => {
    const [exam, id] = reference.split(' ');
    return `${EXAM_NAMES[exam]} ${id}`;
  }).join(', ');
}
