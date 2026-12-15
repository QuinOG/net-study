import React, { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { UserContext } from '../../../context/UserContext';
import { findLesson, getNextLesson } from '../../../data/lessonCatalog';
import { loadNetworkLesson } from '../../../data/networkCourse';
import LessonDetail from '../LessonDetail';

vi.mock('../../../data/networkCourse', async (importOriginal) => ({ ...(await importOriginal()), loadNetworkLesson: vi.fn() }));
vi.mock('../../../data/lessonCatalog', async (importOriginal) => ({ ...(await importOriginal()), findLesson: vi.fn(), getNextLesson: vi.fn() }));

const BASE = '/dashboard/learning/module/net1/lesson';
const FIRST = { id: 'a', key: 'N10-009:1.1-1', title: 'Follow a frame', networkObjective: '1.1', networkIndex: 0, duration: '3 min', xpReward: 25, path: `${BASE}/a` };
const SECOND = { ...FIRST, id: 'b', key: 'N10-009:1.1-2', title: 'Follow a packet', networkIndex: 1, path: `${BASE}/b` };
const contentFor = (lesson) => ({
  title: lesson.title,
  visual: { kind: 'flow', title: 'Traffic', items: [{ label: 'Laptop', detail: 'Send' }, { label: 'Switch', detail: 'Forward' }] },
  opening: `Opening for ${lesson.title}.`,
  paragraphs: ['A switch reads the MAC address.', 'A router reads the IP address.'],
  example: 'Laptop A sends a frame to printer B.',
  question: 'Which device forwards frames?',
  choices: ['A router', 'A switch', 'A patch panel'],
  answer: 1,
  feedback: ['A router forwards packets.', 'Correct. It uses MAC addresses.', 'A panel only joins cables.'],
});

function Harness({ path, addXP, completedLessons }) {
  // Like the real provider, awarding XP replaces userStats and renders the reader again.
  const [userStats, setUserStats] = useState({ completedLessons, totalXP: 0 });
  const award = (xp) => { addXP(xp); setUserStats((stats) => ({ ...stats, totalXP: stats.totalXP + xp })); };
  return (
    <UserContext.Provider value={{ user: { id: 'learner' }, userStats, addXP: award }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/dashboard/learning/module/:moduleId/lesson/:lessonId" element={<LessonDetail />} />
        </Routes>
      </MemoryRouter>
    </UserContext.Provider>
  );
}

function renderLesson({ path = FIRST.path, completedLessons = [] } = {}) {
  const addXP = vi.fn();
  return { addXP, ...render(<Harness path={path} addXP={addXP} completedLessons={completedLessons} />) };
}

const check = () => screen.getByRole('button', { name: 'Check answer' });

beforeEach(() => {
  localStorage.clear();
  findLesson.mockImplementation((moduleId, id) => ({ a: FIRST, b: SECOND })[id] || null);
  getNextLesson.mockImplementation((moduleId, id) => (id === 'a' ? SECOND : null));
  loadNetworkLesson.mockReset().mockImplementation(async (lesson) => contentFor(lesson));
});

test('shows the reading, worked example, question and links', async () => {
  renderLesson();
  expect(screen.getByText('Loading lesson')).toBeInTheDocument();
  expect(await screen.findByRole('heading', { level: 1, name: 'Follow a frame' })).toBeInTheDocument();
  expect(screen.getByText('Network+ · Objective 1.1 · Lesson 1')).toBeInTheDocument();
  expect(screen.getByRole('list', { name: 'Traffic' })).toHaveTextContent('Laptop');
  const explanation = screen.getByText('In-depth explanation');
  expect(explanation.parentElement.open).toBe(false);
  await userEvent.click(explanation);
  expect(screen.getByText('A router reads the IP address.')).toBeVisible();
  expect(screen.getByRole('region', { name: 'Worked example' })).toHaveTextContent('Laptop A sends a frame');
  expect(screen.getByRole('group', { name: 'Which device forwards frames?' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Learning paths' })).toHaveAttribute('href', '/dashboard/learning-paths');
  expect(screen.getByRole('link', { name: /next: follow a packet/i })).toHaveAttribute('href', SECOND.path);
  expect(screen.queryByRole('button', { name: /mark lesson complete/i })).not.toBeInTheDocument();
});

test('explains the selected mistake, allows a retry and completes on the correct answer once', async () => {
  const user = userEvent.setup();
  const { addXP } = renderLesson();
  await screen.findByRole('heading', { level: 1 });
  await user.click(check());
  expect(screen.getByRole('status')).toHaveTextContent('Choose an answer first.');

  await user.click(screen.getByRole('radio', { name: 'A router' }));
  await user.click(check());
  expect(screen.getByRole('status')).toHaveTextContent('Not quite. A router forwards packets.');
  expect(screen.getByRole('status')).not.toHaveTextContent('MAC addresses');
  expect(addXP).not.toHaveBeenCalled();
  expect(localStorage.getItem('completedLessons_learner')).toBeNull();

  await user.click(screen.getByRole('radio', { name: 'A switch' }));
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  await user.click(check());
  expect(screen.getByRole('status')).toHaveTextContent(/^Correct\. It uses MAC addresses\.$/);
  expect(screen.getByRole('heading', { name: 'Lesson complete' })).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('completedLessons_learner'))).toEqual([FIRST.key]);

  await user.click(check());
  expect(addXP).toHaveBeenCalledTimes(1);
  expect(addXP).toHaveBeenCalledWith(25);
  expect(loadNetworkLesson).toHaveBeenCalledTimes(1);
});

test('the question works with the keyboard alone', async () => {
  const user = userEvent.setup();
  const { addXP } = renderLesson();
  await screen.findByRole('heading', { level: 1 });
  screen.getByRole('radio', { name: 'A router' }).focus();
  await user.keyboard(' {ArrowDown}');
  expect(screen.getByRole('radio', { name: 'A switch' })).toBeChecked();
  await user.tab();
  expect(check()).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(addXP).toHaveBeenCalledTimes(1);
  expect(check()).toHaveFocus();
});

test.each([
  ['this device', () => localStorage.setItem('completedLessons_learner', JSON.stringify([FIRST.key])), []],
  ['the account', () => localStorage.setItem('completedLessons_learner', JSON.stringify(['module1_lesson1'])), [FIRST.key]],
])('a revisit completed on %s awards no more XP', async (_, seed, completedLessons) => {
  seed();
  const user = userEvent.setup();
  const { addXP } = renderLesson({ completedLessons });
  expect(await screen.findByRole('heading', { name: 'Lesson complete' })).toBeInTheDocument();
  await user.click(screen.getByRole('radio', { name: 'A switch' }));
  await user.click(check());
  expect(screen.getByRole('status')).toHaveTextContent('Correct.');
  expect(addXP).not.toHaveBeenCalled();
});

test('opening the next lesson resets the question, and the last lesson leads back to the paths', async () => {
  const user = userEvent.setup();
  renderLesson();
  await screen.findByRole('heading', { level: 1 });
  await user.click(screen.getByRole('radio', { name: 'A switch' }));
  await user.click(check());
  await user.click(screen.getByRole('link', { name: /next: follow a packet/i }));
  expect(await screen.findByRole('heading', { level: 1, name: 'Follow a packet' })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'A switch' })).not.toBeChecked();
  expect(screen.queryByRole('heading', { name: 'Lesson complete' })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /next:/i })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Back to learning paths' })).toHaveAttribute('href', '/dashboard/learning-paths');
  await user.click(screen.getByRole('radio', { name: 'A switch' }));
  await user.click(check());
  expect(screen.getByText(/last lesson in the path/i)).toBeInTheDocument();
});

test('a failed load offers a retry', async () => {
  const user = userEvent.setup();
  loadNetworkLesson.mockRejectedValueOnce(new Error('offline'));
  renderLesson();
  expect(await screen.findByRole('alert')).toHaveTextContent('This lesson did not load');
  expect(screen.getByRole('link', { name: 'Back to learning paths' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('heading', { level: 1, name: 'Follow a frame' })).toBeInTheDocument();
});
