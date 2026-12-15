// Short codes used in the question banks. Titles live in docs/curriculum/*.json.
const EXAMS = { A1: '220-1201', A2: '220-1202', N: 'N10-009', S: 'SY0-801' };

// refs('A1 2.5', 'N 1.2') returns ['220-1201 2.5', 'N10-009 1.2'].
export const refs = (...codes) => codes.map((code) => {
  const [exam, item] = code.split(' ');
  if (!EXAMS[exam] || !item) throw new Error(`Unknown objective ${code}`);
  return `${EXAMS[exam]} ${item}`;
});

// Objectives each game must cover. The tests fail if one loses its last question.
export const TOPOLOGY_OBJECTIVES = refs(
  'A1 2.1', 'A1 2.2', 'A1 2.3', 'A1 2.4', 'A1 2.5', 'A1 2.6', 'A1 2.7', 'A1 2.8', 'A1 3.2', 'A1 4.1', 'A1 4.2', 'A1 5.5',
  'A2 1.7', 'A2 2.3', 'A2 2.10', 'A2 4.2', 'A2 4.9',
  'N 1.1', 'N 1.2', 'N 1.3', 'N 1.4', 'N 1.5', 'N 1.6', 'N 1.8',
  'N 2.1', 'N 2.2', 'N 2.3', 'N 2.4', 'N 3.1', 'N 3.2', 'N 3.3', 'N 3.4', 'N 3.5',
  'N 4.1', 'N 4.2', 'N 4.3', 'N 5.1', 'N 5.2', 'N 5.3', 'N 5.4', 'N 5.5',
  'S 1.1', 'S 1.2', 'S 2.3', 'S 2.4', 'S 2.5', 'S 3.1', 'S 3.2', 'S 3.3', 'S 3.4', 'S 4.1', 'S 4.4', 'S 4.5', 'S 4.6', 'S 4.7',
);

export const SUBNET_OBJECTIVES = refs(
  'A1 2.3', 'A1 2.4', 'A1 2.6', 'A1 5.5', 'A2 1.5', 'A2 1.7', 'A2 2.10',
  'N 1.3', 'N 1.4', 'N 1.7', 'N 1.8', 'N 2.1', 'N 2.2', 'N 3.1', 'N 3.4', 'N 4.1', 'N 4.3', 'N 5.3', 'N 5.5',
  'S 2.5', 'S 3.1', 'S 3.2', 'S 4.1',
);
