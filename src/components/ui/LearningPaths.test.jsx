import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LearningPaths from './LearningPaths';
import { UserContext } from '../../context/UserContext';
import { ALL_LESSONS, COURSES, EXTRA_LESSONS, EXTRA_MODULES, LESSON_MODULES } from '../../data/lessonCatalog';
import { ACTIVE_TRACK_KEY } from '../../utils/activeTrack';

vi.mock('../../utils/SoundManager', () => ({ default: { play: vi.fn() } }));

const PATHS = '/dashboard/learning-paths';
const LABS = `${PATHS}?track=labs`;

function renderPaths({ user = { id: 'learner-1', displayName: 'Maya' }, userStats = {}, at = PATHS, practiceLoaders } = {}) {
  return render(
    <MemoryRouter initialEntries={[at]}>
      <UserContext.Provider value={{ user, userStats, loading: false }}>
        <LearningPaths practiceLoaders={practiceLoaders} />
      </UserContext.Provider>
    </MemoryRouter>
  );
}

const lessonHrefs = () =>
  [...document.querySelectorAll('.nq-paths__row')].map((link) => link.getAttribute('href'));
const paths = (lessons) => lessons.map((l) => l.path);
const toggle = (mod) => screen.getByRole('button', { name: mod.title });
const progress = (name) => screen.getByRole('progressbar', { name: `${name} progress` });

beforeEach(() => localStorage.clear());

test('defaults to Network+ with five domains and only the first one open', () => {
  renderPaths();
  const first = ALL_LESSONS[0];

  expect(screen.getByRole('heading', { level: 1, name: 'Network+ N10-009' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Start first lesson' })).toHaveAttribute('href', first.path);
  expect(progress('Network+ N10-009')).toHaveAttribute('aria-valuemax', '97');
  expect([...document.querySelectorAll('.nq-paths__module h2')].map((h) => h.textContent)).toEqual(LESSON_MODULES.map((m) => m.title));
  expect(LESSON_MODULES).toHaveLength(5);
  LESSON_MODULES.forEach((mod, i) => expect(toggle(mod)).toHaveAttribute('aria-expanded', String(i === 0)));
  expect(lessonHrefs()).toEqual(paths(LESSON_MODULES[0].lessons));
});

test('every Network+ lesson is reachable and grouped under its objective', () => {
  renderPaths();
  LESSON_MODULES.slice(1).forEach((mod) => fireEvent.click(toggle(mod)));
  expect(lessonHrefs()).toEqual(paths(ALL_LESSONS));

  const objectives = [...new Set(ALL_LESSONS.map((l) => l.networkObjective))];
  expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(objectives.length);
  objectives.forEach((id) => {
    const lessons = ALL_LESSONS.filter((l) => l.networkObjective === id);
    const list = screen.getByRole('list', { name: `${id} ${lessons[0].objectiveTitle}` });
    expect(within(list).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(paths(lessons));
  });
});

test('resumes at the first incomplete lesson from stats and stored progress', () => {
  const [domain1, domain2] = LESSON_MODULES;
  const done = domain1.lessons.map((l) => l.key);
  localStorage.setItem('completedLessons_learner-1', JSON.stringify(done.slice(0, 2)));
  // A later lesson is also done, so the next lesson is not just "the one after the last".
  renderPaths({ userStats: { completedLessons: [...done.slice(2), domain2.lessons[1].key] } });
  const next = domain2.lessons[0];

  expect(screen.getByRole('link', { name: 'Continue lesson' })).toHaveAttribute('href', next.path);
  expect(progress('Network+ N10-009')).toHaveAttribute('aria-valuenow', String(done.length + 1));
  expect(progress(domain1.title)).toHaveAttribute('aria-valuenow', String(done.length));
  expect(toggle(domain1)).toHaveAttribute('aria-expanded', 'false');
  expect(toggle(domain2)).toHaveAttribute('aria-expanded', 'true');

  const current = screen.getByRole('listitem', { current: 'step' });
  expect(within(current).getByRole('link', { name: `${next.title} Up next` })).toHaveAttribute('href', next.path);
  expect(screen.getByRole('link', { name: `${domain2.lessons[1].title} Completed` })).toBeInTheDocument();
});

test('a domain toggles open and closed', () => {
  renderPaths();
  const [domain1] = LESSON_MODULES;
  fireEvent.click(toggle(domain1));
  expect(toggle(domain1)).toHaveAttribute('aria-expanded', 'false');
  expect(lessonHrefs()).toEqual([]);
  fireEvent.click(toggle(domain1));
  expect(document.getElementById(toggle(domain1).getAttribute('aria-controls'))).toBeInTheDocument();
  expect(lessonHrefs()).toEqual(paths(domain1.lessons));
});

test('completed course offers review with every domain closed', () => {
  renderPaths({ userStats: { completedLessons: ALL_LESSONS.map((l) => l.key) } });

  expect(screen.getByRole('link', { name: 'Review first lesson' })).toHaveAttribute('href', ALL_LESSONS[0].path);
  expect(screen.queryByText(/^Up next/)).not.toBeInTheDocument();
  expect(lessonHrefs()).toEqual([]);
  fireEvent.click(toggle(LESSON_MODULES[0]));
  expect(screen.getAllByRole('link', { name: / Completed$/ })).toHaveLength(LESSON_MODULES[0].lessons.length);
  expect(progress('Network+ N10-009')).toHaveAttribute('aria-valuenow', '97');
});

test('guest progress reads the guest storage key', () => {
  localStorage.setItem('completedLessons_guest', JSON.stringify([ALL_LESSONS[0].key]));
  renderPaths({ user: null });
  expect(screen.getByRole('link', { name: 'Continue lesson' })).toHaveAttribute('href', ALL_LESSONS[1].path);
});

test('extra labs keep their original URLs, drills and separate progress', () => {
  renderPaths({ at: LABS, userStats: { completedLessons: [EXTRA_LESSONS[0].key, ...ALL_LESSONS.slice(0, 3).map((l) => l.key)] } });

  expect(screen.getByRole('heading', { level: 1, name: 'Extra labs' })).toBeInTheDocument();
  expect(progress('Extra labs')).toHaveAttribute('aria-valuenow', '1');
  expect(progress('Extra labs')).toHaveAttribute('aria-valuemax', '7');
  expect(screen.getByRole('link', { name: 'Continue lesson' })).toHaveAttribute('href', '/dashboard/learning/module/1/lesson/2');

  fireEvent.click(toggle(EXTRA_MODULES[1]));
  expect(lessonHrefs()).toEqual([
    '/dashboard/learning/module/1/lesson/1',
    '/dashboard/learning/module/1/lesson/2',
    ...[1, 2, 3, 4, 5].map((n) => `/dashboard/learning/module/2/lesson/${n}`),
  ]);
  const { relatedGame } = EXTRA_LESSONS[0];
  expect(screen.getAllByRole('link', { name: `Practice: ${relatedGame.label}` })[0])
    .toHaveAttribute('href', `/dashboard/${relatedGame.slug}`);
});

test('the track switcher moves between Network+ and extra labs', () => {
  renderPaths();
  const tracks = screen.getByRole('navigation', { name: 'Learning tracks' });
  const network = within(tracks).getByRole('link', { name: /^Network\+/ });
  const labs = within(tracks).getByRole('link', { name: /^Extra labs/ });
  expect(network).toHaveAttribute('aria-current', 'page');
  expect(labs).toHaveAttribute('href', LABS);

  fireEvent.click(labs);
  expect(screen.getByRole('heading', { level: 1, name: 'Extra labs' })).toBeInTheDocument();
  expect(labs).toHaveAttribute('aria-current', 'page');
  fireEvent.click(network);
  expect(screen.getByRole('heading', { level: 1, name: 'Network+ N10-009' })).toBeInTheDocument();
});

test.each(COURSES.map((c) => [c.id, c]))('?track=%s shows that course with its own progress', (id, course) => {
  const others = COURSES.filter((c) => c !== course).map((c) => c.lessons[0].key);
  renderPaths({ at: `${PATHS}?track=${id}`, userStats: { completedLessons: others } });

  expect(screen.getByRole('heading', { level: 1, name: course.title })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Start first lesson' })).toHaveAttribute('href', course.lessons[0].path);
  expect(progress(course.title)).toHaveAttribute('aria-valuenow', '0');
  expect(progress(course.title)).toHaveAttribute('aria-valuemax', String(course.lessons.length));
  expect(lessonHrefs()).toEqual(paths(course.modules[0].lessons));
  expect(screen.getByRole('link', { name: `${course.shortTitle} 0/${course.lessons.length} lessons done` })).toHaveAttribute('aria-current', 'page');
});

test('the plain Paths link reopens the last course, and extra labs do not replace it', () => {
  const first = renderPaths({ at: `${PATHS}?track=a2` });
  fireEvent.click(screen.getByRole('link', { name: /^Extra labs/ }));
  expect(localStorage.getItem(ACTIVE_TRACK_KEY)).toBe('a2');
  first.unmount();

  renderPaths();
  expect(screen.getByRole('heading', { level: 1, name: 'A+ Core 2 220-1202' })).toBeInTheDocument();
});

test('an unknown or stale track falls back to Network+', () => {
  localStorage.setItem(ACTIVE_TRACK_KEY, 'retired');
  renderPaths({ at: `${PATHS}?track=nope` });
  expect(screen.getByRole('heading', { level: 1, name: 'Network+ N10-009' })).toBeInTheDocument();
});

test.each(COURSES.map((c) => [c.id, c]))('?track=%s offers optional objective practice without XP or completion and keeps CourseCheck separate', async (id, course) => {
  const firstObjective = course.modules[0].lessons[0].networkObjective;
  const loader = vi.fn(async () => [
    {
      id: firstObjective,
      title: `Practice ${firstObjective}`,
      question: `Question for ${course.code} ${firstObjective}?`,
      choices: ['Correct option', 'Wrong 1', 'Wrong 2', 'Wrong 3'],
      answer: 0,
      feedback: ['Correct. Good reason.', 'Not 1.', 'Not 2.', 'Not 3.'],
    },
  ]);

  const { container } = renderPaths({
    at: `${PATHS}?track=${id}`,
    practiceLoaders: { [course.code]: loader },
  });

  // CourseCheck remains separate and collapsed.
  expect(screen.getByRole('button', { name: 'Test your knowledge' })).toHaveAttribute('aria-expanded', 'false');

  // Every objective in the open first domain has a Practice button.
  const firstDomainObjectives = [...new Set(course.modules[0].lessons.map((l) => l.networkObjective))];
  for (const objId of firstDomainObjectives) {
    expect(screen.getByRole('button', { name: `Practice ${objId}` })).toHaveAttribute('aria-expanded', 'false');
  }

  // Open targeted practice on the first objective and complete a question.
  fireEvent.click(screen.getByRole('button', { name: `Practice ${firstObjective}` }));
  await screen.findByText(`Question for ${course.code} ${firstObjective}?`);
  fireEvent.click(screen.getByRole('radio', { name: 'Correct option' }));
  fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));
  expect(screen.getByRole('status')).toHaveTextContent('Correct. Good reason.');

  // No XP or completion recorded, and no duplicate DOM IDs.
  expect(progress(course.title)).toHaveAttribute('aria-valuenow', '0');
  expect(localStorage.getItem('completedLessons_learner-1')).toBeNull();
  const ids = [...container.querySelectorAll('[id]')].map((el) => el.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test('extra labs do not render objective practice buttons', () => {
  renderPaths({
    at: LABS,
    practiceLoaders: { 'N10-009': vi.fn(async () => []) },
  });
  expect(screen.queryByRole('button', { name: /^Practice / })).not.toBeInTheDocument();
});
