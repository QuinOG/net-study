import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ObjectivePractice from './ObjectivePractice';

const QUESTIONS = [
  {
    id: '1.1',
    title: 'First scenario',
    question: 'Scenario A for 1.1?',
    choices: ['Right A', 'Wrong A1', 'Wrong A2', 'Wrong A3'],
    answer: 0,
    feedback: ['Correct. Rationale Right A.', 'Not quite. Rationale Wrong A1.', 'Incorrect. Rationale Wrong A2.', 'Rationale Wrong A3.'],
  },
  {
    id: '1.1',
    title: 'Second scenario',
    question: 'Scenario B for 1.1?',
    choices: ['Right B', 'Wrong B1', 'Wrong B2', 'Wrong B3'],
    answer: 0,
    feedback: ['Correct. Rationale Right B.', 'Rationale Wrong B1.', 'Rationale Wrong B2.', 'Rationale Wrong B3.'],
  },
  {
    id: '1.1',
    title: 'Third scenario',
    question: 'Scenario C for 1.1?',
    choices: ['Right C', 'Wrong C1', 'Wrong C2', 'Wrong C3'],
    answer: 0,
    feedback: ['Correct. Rationale Right C.', 'Rationale Wrong C1.', 'Rationale Wrong C2.', 'Rationale Wrong C3.'],
  },
  {
    id: '1.2',
    title: 'Other objective',
    question: 'Scenario for 1.2?',
    choices: ['Right 1.2', 'Wrong 1.2a', 'Wrong 1.2b', 'Wrong 1.2c'],
    answer: 0,
    feedback: ['Correct. Rationale 1.2.', 'Wrong a.', 'Wrong b.', 'Wrong c.'],
  },
];

const currentKey = () => screen.getByRole('group').textContent.match(/Scenario ([ABC]) for 1\.1/)[1];

function setup(load = vi.fn(async () => QUESTIONS), objectiveId = '1.1') {
  const result = render(
    <ObjectivePractice courseCode="TEST-1" objectiveId={objectiveId} loaders={{ 'TEST-1': load }} />
  );
  return { ...result, load, user: userEvent.setup() };
}

afterEach(() => {
  vi.restoreAllMocks();
});

const gradedBanks = import.meta.glob('../../../../docs/curriculum/graded/*.json', { import: 'default' });
test.each(['220-1201', '220-1202', 'N10-009', 'SY0-801'])('loads and grades a real %s subtopic', async courseCode => {
  const bank = await gradedBanks[`../../../../docs/curriculum/graded/${courseCode}.json`]();
  const item = bank.at(-1);
  const user = userEvent.setup();
  render(<ObjectivePractice courseCode={courseCode} objectiveId={item.id} />);
  // Put the last item first and leave the rest in order.
  vi.spyOn(Math, 'random').mockReturnValue(0.99999).mockReturnValueOnce(0);
  await user.click(screen.getByRole('button', { name: 'Practice ' + item.id }));
  expect(await screen.findByRole('group')).toHaveTextContent(item.question);
  await user.click(screen.getByRole('radio', { name: item.choices[item.answer] }));
  await user.click(screen.getByRole('button', { name: 'Check answer' }));
  expect(screen.getByRole('status')).toHaveTextContent('Correct.');
  expect(screen.getByRole('status')).toHaveTextContent(item.rationale);
});

test('reviewing a miss keeps the remaining graded questions in the queue', async () => {
  const { user } = setup(async () => Array.from({ length: 9 }, (_, i) => ({
    id: '1.1', title: 'Topic ' + i, question: 'Case ' + i + '?',
    choices: ['Right', 'Wrong', 'Third', 'Fourth'], answer: 0, rationale: 'Reason for case ' + i,
  })));
  const click = name => user.click(screen.getByRole('button', { name }));
  await click('Practice 1.1');
  await screen.findByText(/Question 1 of 8/);
  const seen = new Set();
  for (let i = 0; i < 9; i++) {
    const prompt = screen.getByText(/^Case \d\?$/).textContent.match(/Case (\d)/)[1];
    if (i === 8) expect(seen.has(prompt)).toBe(true);
    seen.add(prompt);
    await user.click(screen.getByRole('radio', { name: i ? 'Right' : 'Wrong' }));
    await click('Check answer');
    expect(screen.getByRole('status')).toHaveTextContent('Reason for case ' + prompt);
    await click(i < 7 ? 'Next question' : 'See summary');
    if (i === 7) await click('Review misses (1)');
  }
  await click('Next 1 (1 left)');
  seen.add(screen.getByText(/^Case \d\?$/).textContent.match(/Case (\d)/)[1]);
  expect(seen.size).toBe(9);
});

test('renders nothing when no loader matches the course or objective is missing', () => {
  const { container: c1 } = render(<ObjectivePractice courseCode="MISSING" objectiveId="1.1" loaders={{}} />);
  expect(c1).toBeEmptyDOMElement();
  const { container: c2 } = render(<ObjectivePractice courseCode="TEST-1" objectiveId={undefined} loaders={{ 'TEST-1': vi.fn() }} />);
  expect(c2).toBeEmptyDOMElement();
});

test('lazy loads once across sibling objectives and keeps progress while closed', async () => {
  const load = vi.fn(async () => QUESTIONS);
  const user = userEvent.setup();
  const { container } = render(
    <div>
      <ObjectivePractice courseCode="TEST-1" objectiveId="1.1" loaders={{ 'TEST-1': load }} />
      <ObjectivePractice courseCode="TEST-1" objectiveId="1.2" loaders={{ 'TEST-1': load }} />
    </div>
  );

  expect(load).not.toHaveBeenCalled();

  const toggle11 = screen.getByRole('button', { name: 'Practice 1.1' });
  const toggle12 = screen.getByRole('button', { name: 'Practice 1.2' });

  await user.click(toggle11);
  await screen.findByText(/Question 1 of 3/);
  expect(load).toHaveBeenCalledTimes(1);
  const panel11 = document.getElementById(toggle11.getAttribute('aria-controls'));
  expect(within(panel11).getByText(/Awards no XP and does not affect lesson completion/)).toBeInTheDocument();
  const firstRadio = within(panel11).getAllByRole('radio')[0];
  await user.click(firstRadio);

  await user.click(toggle11);
  expect(panel11).toHaveAttribute('hidden');
  await user.click(toggle11);
  expect(panel11).not.toHaveAttribute('hidden');
  expect(within(panel11).getByRole('radio', { checked: true })).toBe(firstRadio);

  await user.click(toggle12);
  await screen.findByText('Scenario for 1.2?');
  expect(load).toHaveBeenCalledTimes(1);

  // Every DOM id across both open practice panels must be unique.
  const ids = [...container.querySelectorAll('[id]')].map((el) => el.id);
  expect(ids.length).toBeGreaterThan(0);
  expect(new Set(ids).size).toBe(ids.length);
});

test('shuffles question order and choices while preserving feedback mapping', async () => {
  // Deterministic Math.random = 0 rotates Fisher-Yates arrays so index 0 moves away from position 0.
  vi.spyOn(Math, 'random').mockReturnValue(0);
  const { user } = setup();

  await user.click(screen.getByRole('button', { name: 'Practice 1.1' }));
  await screen.findByRole('group');

  // With 3 items and random=0, [A, B, C] becomes [B, C, A].
  expect(currentKey()).toBe('B');

  // With 4 choices and random=0, [Right B, Wrong B1, Wrong B2, Wrong B3] becomes [Wrong B1, Wrong B2, Wrong B3, Right B].
  const radioLabels = screen.getAllByRole('radio').map((input) => input.closest('label').textContent);
  expect(radioLabels[0]).toContain('Wrong B1');
  expect(radioLabels[3]).toContain('Right B');

  // Choosing shuffled 'Wrong B2' must show 'Rationale Wrong B2.' and the correct answer 'Right B' with 'Rationale Right B.'.
  await user.click(screen.getByRole('radio', { name: 'Wrong B2' }));
  await user.click(screen.getByRole('button', { name: 'Check answer' }));

  const status = screen.getByRole('status');
  expect(status).toHaveTextContent('Not quite. Rationale Wrong B2.');
  expect(status).toHaveTextContent('Correct answer: Right B. Rationale Right B.');
  screen.getAllByRole('radio').forEach((radio) => expect(radio).toBeDisabled());
});

test('requires an answer, shows per-answer rationale, and supports reviewing misses', async () => {
  const { user } = setup();
  await user.click(screen.getByRole('button', { name: 'Practice 1.1' }));
  await screen.findByRole('group');

  // Empty submit prompts the learner.
  await user.click(screen.getByRole('button', { name: 'Check answer' }));
  expect(screen.getByRole('status')).toHaveTextContent('Choose an answer first.');

  // Answer all 3 items: miss B, get A and C right.
  const seen = [];
  for (let i = 0; i < 3; i++) {
    const key = currentKey();
    seen.push(key);
    const pickLabel = key === 'B' ? 'Wrong B1' : `Right ${key}`;
    await user.click(screen.getByRole('radio', { name: pickLabel }));
    await user.click(screen.getByRole('button', { name: 'Check answer' }));

    if (key === 'B') {
      expect(screen.getByRole('status')).toHaveTextContent('Not quite. Rationale Wrong B1.');
      expect(screen.getByRole('status')).toHaveTextContent('Correct answer: Right B. Rationale Right B.');
    } else {
      expect(screen.getByRole('status')).toHaveTextContent(`Correct. Rationale Right ${key}.`);
    }

    const nextName = i === 2 ? 'See summary' : 'Next question';
    await user.click(screen.getByRole('button', { name: nextName }));
  }

  expect(seen.sort()).toEqual(['A', 'B', 'C']);

  // Summary lists the missed question and moves focus to the heading.
  const summaryHeading = screen.getByRole('heading', { level: 4, name: 'You answered 2 of 3 correctly' });
  expect(summaryHeading).toHaveFocus();
  expect(screen.getByText('Second scenario')).toBeInTheDocument();
  expect(screen.getByText('Rationale Wrong B1.')).toBeInTheDocument();
  expect(screen.getByText('Rationale Right B.')).toBeInTheDocument();
  expect(screen.queryByText('First scenario')).not.toBeInTheDocument();

  // Review misses runs only the missed item.
  await user.click(screen.getByRole('button', { name: 'Review misses (1)' }));
  expect(screen.getByText(/Review miss 1 of 1/)).toBeInTheDocument();
  expect(currentKey()).toBe('B');

  await user.click(screen.getByRole('radio', { name: 'Right B' }));
  await user.click(screen.getByRole('button', { name: 'Check answer' }));
  await user.click(screen.getByRole('button', { name: 'See summary' }));

  expect(screen.getByRole('heading', { level: 4, name: 'You answered 1 of 1 missed question correctly' })).toHaveFocus();
  expect(screen.queryByRole('button', { name: /Review misses/ })).not.toBeInTheDocument();

  // Practice all again restores the full 3-question objective.
  await user.click(screen.getByRole('button', { name: 'Practice all again' }));
  expect(screen.getByText(/Question 1 of 3/)).toBeInTheDocument();
});

test('offers retry when loading fails without caching the error', async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(QUESTIONS);
  const { user } = setup(load);

  await user.click(screen.getByRole('button', { name: 'Practice 1.1' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Practice questions did not load');

  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('group')).toBeInTheDocument();
  expect(load).toHaveBeenCalledTimes(2);
});
