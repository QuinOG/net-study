import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import a from '../../../../docs/curriculum/a.json';
import network from '../../../../docs/curriculum/network.json';
import security from '../../../../docs/curriculum/security.json';
import CourseCheck from './CourseCheck';

const IDS = ['1.1', '1.2', '2.1'];
const LESSONS = IDS.flatMap((id) => [1, 2].map((n) => ({
  courseCode: 'TEST-1', courseTitle: 'Test', networkObjective: id, objectiveTitle: `Objective title ${id}`,
  title: `Lesson ${id}-${n}`, path: `/lesson/${id}-${n}`,
})));
const QUESTIONS = IDS.map((id) => ({
  id, title: `Title ${id}`, question: `Scenario ${id}?`,
  choices: ['right', 'wrong x', 'wrong y', 'wrong z'].map((c) => `${c} ${id}`),
  answer: 0,
  feedback: [`Correct. Because ${id}.`, `Not x ${id}.`, `Not y ${id}.`, `Not z ${id}.`],
}));

const toggle = () => screen.getByRole('button', { name: 'Test your knowledge' });
const button = (name) => screen.getByRole('button', { name });
const currentId = () => screen.getByRole('group').textContent.match(/Scenario (\d\.\d)/)[1];
const pick = (user, kind) => user.click(screen.getByRole('radio', { name: `${kind} ${currentId()}` }));

function setup(load = vi.fn(async () => QUESTIONS)) {
  render(<MemoryRouter><CourseCheck lessons={LESSONS} loaders={{ 'TEST-1': load }} /></MemoryRouter>);
  return { load, user: userEvent.setup() };
}

async function answerAll(user, wrongId) {
  await screen.findByRole('group');
  for (let i = 0; i < IDS.length; i++) {
    await pick(user, currentId() === wrongId ? 'wrong x' : 'right');
    if (i < IDS.length - 1) await user.click(button('Next'));
  }
}

test('renders nothing for a course without questions', () => {
  const { container } = render(<CourseCheck lessons={[{ title: 'Lab' }]} loaders={{}} />);
  expect(container).toBeEmptyDOMElement();
});

test('loads once on first open and keeps answers while closed', async () => {
  const { load, user } = setup();
  expect(load).not.toHaveBeenCalled();
  await user.click(toggle());
  await screen.findByRole('group');
  expect(screen.getByText(/small, fixed practice set/)).toHaveTextContent(/no performance-based questions.*does not predict.*no XP/);
  await pick(user, 'right');
  await user.click(toggle());
  expect(screen.queryByRole('group')).not.toBeInTheDocument();
  await user.click(toggle());
  expect(screen.getByRole('radio', { checked: true })).toBeInTheDocument();
  expect(load).toHaveBeenCalledTimes(1);
});

test('requires every answer and moves focus to the first blank question', async () => {
  const { user } = setup();
  await user.click(toggle());
  await screen.findByRole('group');
  await pick(user, 'right');
  await user.click(button('Question 3, not answered'));
  await user.click(button('Grade answers'));
  expect(screen.getByRole('status')).toHaveTextContent('2 questions left');
  expect(button('Question 2, not answered')).toHaveAttribute('aria-current', 'step');
  expect(document.activeElement).toHaveTextContent('Question 2 of 3');
  expect(screen.queryByText(/correctly/)).not.toBeInTheDocument();
});

test('hides feedback until grading, then explains the miss and links its objective', async () => {
  const { user } = setup();
  await user.click(toggle());
  await answerAll(user, '1.2');
  expect(screen.queryByText(/Not x|Because/)).not.toBeInTheDocument();

  await user.click(button('Grade answers'));
  const score = screen.getByRole('heading', { name: 'You answered 2 of 3 correctly' });
  expect(score).toHaveFocus();
  const domains = within(screen.getByRole('list', { name: 'Results by domain' })).getAllByRole('listitem');
  expect(domains.map((d) => d.textContent)).toEqual(['Domain 1 1 of 2', 'Domain 2 1 of 1']);
  expect(screen.getByText('Not x 1.2.')).toBeInTheDocument();
  expect(screen.getByText('Because 1.2.')).toBeInTheDocument();
  expect(screen.queryByText('Because 1.1.')).not.toBeInTheDocument();
  expect(screen.getAllByRole('link')).toHaveLength(1);
  expect(screen.getByRole('link')).toHaveAttribute('href', '/lesson/1.2-1');
});

test('grades a changed answer, and a retake starts blank', async () => {
  const { user } = setup();
  await user.click(toggle());
  await answerAll(user, '1.1');
  while (currentId() !== '1.1') await user.click(button('Previous'));
  await pick(user, 'right');
  await user.click(button('Grade answers'));
  expect(screen.getByRole('heading', { name: 'You answered 3 of 3 correctly' })).toBeInTheDocument();
  expect(screen.queryByText('Review your missed questions')).not.toBeInTheDocument();

  await user.click(button('Retake'));
  expect(document.activeElement).toHaveTextContent('Question 1 of 3');
  expect(screen.queryByRole('radio', { checked: true })).not.toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /not answered/ })).toHaveLength(3);
});

test('offers a retry when loading fails', async () => {
  const { user } = setup(vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(QUESTIONS));
  await user.click(toggle());
  expect(await screen.findByRole('alert')).toHaveTextContent('The questions did not load');
  await user.click(button('Try again'));
  expect(await screen.findByRole('group')).toBeInTheDocument();
});

test('every shipped question file covers each objective once with a usable answer key', () => {
  const files = import.meta.glob('../../../../docs/curriculum/checks/*.json', { import: 'default', eager: true });
  const courses = [...network, ...a, ...security];
  for (const [path, questions] of Object.entries(files)) {
    const course = courses.find(({ code }) => path.endsWith(`/${code}.json`));
    expect(course, path).toBeDefined();
    const ids = course.domains.flatMap((domain) => domain.items.map((item) => item.id));
    expect(questions.map((q) => q.id).sort(), path).toEqual(ids.sort());
    for (const q of questions) {
      const label = `${path} ${q.id}`;
      expect(q.title && q.question, label).toBeTruthy();
      expect(new Set(q.choices).size, label).toBe(4);
      expect(q.feedback.filter(Boolean), label).toHaveLength(4);
      expect([0, 1, 2, 3], label).toContain(q.answer);
    }
  }
});

test('mock attempts keep two questions on the same objective independent', async () => {
  const user = userEvent.setup();
  const load = vi.fn(async () => QUESTIONS.slice(0, 2).map(q => ({ ...q, id: '1.1' })));
  render(<MemoryRouter><CourseCheck mock lessons={LESSONS} loaders={{ 'TEST-1': load }} /></MemoryRouter>);
  expect(load).not.toHaveBeenCalled();
  await user.click(button('Mock exam'));
  await screen.findByRole('group');
  await pick(user, 'right');
  await user.click(button('Next'));
  expect(screen.getAllByRole('radio').every(r => !r.checked)).toBe(true);
  await pick(user, 'wrong x');
  expect(screen.queryByText(/Correct answer/)).toBeNull();
  await user.click(button('Grade answers'));
  expect(screen.getByText(/1 of 2 correctly/)).toBeVisible();
  expect(screen.getByRole('link', { name: /Review objective 1.1/ })).toBeVisible();
});

test.each([...network, ...a, ...security].map(exam => exam.code))('loads the shipped %s mock', async (courseCode) => {
  const user = userEvent.setup();
  const lessons = LESSONS.map(lesson => ({ ...lesson, courseCode }));
  render(<MemoryRouter><CourseCheck mock lessons={lessons} /></MemoryRouter>);
  await user.click(button('Mock exam'));
  expect(await screen.findByText('Question 1 of 50')).toBeVisible();
  expect(screen.getAllByRole('radio')).toHaveLength(4);
});
