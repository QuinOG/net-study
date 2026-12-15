import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LearningPaths from './LearningPaths';
import { UserContext } from '../../context/UserContext';
import { ALL_LESSONS, LESSON_MODULES } from '../../data/lessonCatalog';

vi.mock('../../utils/SoundManager', () => ({ default: { play: vi.fn() } }));

function renderPaths({ user = { id: 'learner-1', displayName: 'Maya' }, userStats = {} } = {}) {
  return render(
    <MemoryRouter>
      <UserContext.Provider value={{ user, userStats, loading: false }}>
        <LearningPaths />
      </UserContext.Provider>
    </MemoryRouter>
  );
}

const lessonItem = (lesson) => screen.getByRole('heading', { level: 3, name: lesson.title }).closest('li');

beforeEach(() => localStorage.clear());

test('first visit starts the first lesson and keeps every lesson open', () => {
  renderPaths();
  const first = ALL_LESSONS[0];

  expect(screen.getByRole('heading', { level: 1, name: 'Your networking path' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /start first lesson/i })).toHaveAttribute('href', first.path);
  expect(screen.getByRole('progressbar', { name: 'Curriculum progress' })).toHaveAttribute('aria-valuenow', '0');
  expect(lessonItem(first)).toHaveAttribute('aria-current', 'step');

  // No lesson is locked: each one links to its reader route.
  for (const lesson of ALL_LESSONS) {
    const link = within(lessonItem(lesson)).getByRole('link', { name: new RegExp(`lesson: ${lesson.title}`) });
    expect(link).toHaveAttribute('href', lesson.path);
  }
  for (const mod of LESSON_MODULES) {
    expect(screen.getByRole('heading', { level: 2, name: mod.title })).toBeInTheDocument();
  }
});

test('returning learner resumes at the first incomplete lesson from stats and stored progress', () => {
  localStorage.setItem('completedLessons_learner-1', JSON.stringify([ALL_LESSONS[0].key]));
  renderPaths({ userStats: { completedLessons: [ALL_LESSONS[1].key, ALL_LESSONS[2].key] } });
  const next = ALL_LESSONS[3];

  expect(screen.getByRole('link', { name: /^continue lesson$/i })).toHaveAttribute('href', next.path);
  expect(screen.getByRole('progressbar', { name: 'Curriculum progress' })).toHaveAttribute('aria-valuenow', '3');
  expect(lessonItem(next)).toHaveAttribute('aria-current', 'step');
  expect(within(lessonItem(ALL_LESSONS[0])).getByRole('link', { name: `Review lesson: ${ALL_LESSONS[0].title}` })).toBeInTheDocument();
  expect(within(lessonItem(ALL_LESSONS[4])).getByRole('link', { name: `Open lesson: ${ALL_LESSONS[4].title}` })).toBeInTheDocument();

  const mod1 = LESSON_MODULES[0];
  expect(screen.getByRole('progressbar', { name: `${mod1.title} progress` })).toHaveAttribute('aria-valuenow', String(mod1.lessons.length));
});

test('completed path offers review and marks every lesson done', () => {
  renderPaths({ userStats: { completedLessons: ALL_LESSONS.map((l) => l.key) } });

  expect(screen.getByRole('link', { name: /review first lesson/i })).toHaveAttribute('href', ALL_LESSONS[0].path);
  expect(screen.queryByText(/^Up next:/)).not.toBeInTheDocument();
  expect(screen.getAllByRole('link', { name: /^Review lesson:/ })).toHaveLength(ALL_LESSONS.length);
  expect(screen.queryByRole('listitem', { current: 'step' })).not.toBeInTheDocument();
});

test('guest progress reads the guest storage key', () => {
  localStorage.setItem('completedLessons_guest', JSON.stringify([ALL_LESSONS[0].key]));
  renderPaths({ user: null });

  expect(screen.getByRole('link', { name: /^continue lesson$/i })).toHaveAttribute('href', ALL_LESSONS[1].path);
});

test('practice drills link to their games', () => {
  renderPaths();
  const lesson = ALL_LESSONS.find((l) => l.relatedGame);
  expect(within(lessonItem(lesson)).getByRole('link', { name: `Practice: ${lesson.relatedGame.label}` }))
    .toHaveAttribute('href', `/dashboard/${lesson.relatedGame.slug}`);
});

test('level filter and lesson toggle keep working', () => {
  renderPaths();
  const [foundational, intermediate] = LESSON_MODULES;

  fireEvent.click(screen.getByRole('button', { name: 'Intermediate' }));
  expect(screen.getByRole('button', { name: 'Intermediate' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByRole('heading', { level: 2, name: foundational.title })).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 2, name: intermediate.title })).toBeInTheDocument();

  const toggle = screen.getByRole('button', { name: `Hide lessons for ${intermediate.title}` });
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(toggle);
  expect(screen.getByRole('button', { name: `Show lessons for ${intermediate.title}` })).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('heading', { level: 3, name: intermediate.lessons[0].title })).not.toBeInTheDocument();
});
