import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from './Dashboard';
import { UserContext } from '../../context/UserContext';
import { ALL_LESSONS, COURSES, EXTRA_LESSONS } from '../../data/lessonCatalog';
import { ACTIVE_TRACK_KEY } from '../../utils/activeTrack';
import { CAREER_GOAL_KEY } from '../../utils/gamification';

vi.mock('../../utils/SoundManager', () => ({ default: { play: vi.fn() } }));

const user = { id: 'guest-states', displayName: 'Maya', isGuest: true };

function renderDashboard(userStats = {}) {
  return render(
    <MemoryRouter>
      <UserContext.Provider value={{ user, userStats, loading: false }}>
        <Dashboard />
      </UserContext.Provider>
    </MemoryRouter>
  );
}

const route = () => screen.getByRole('navigation', { name: 'Your lesson route' });

beforeEach(() => localStorage.clear());

test('first visit welcomes the learner and starts the first lesson', () => {
  renderDashboard({});
  const first = ALL_LESSONS[0];
  expect(screen.getByRole('heading', { level: 1, name: 'Welcome to NetQuest, Maya' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 2, name: first.title })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /start first lesson/i })).toHaveAttribute('href', first.path);

  const stops = within(route()).getAllByRole('link');
  expect(stops).toHaveLength(5);
  expect(stops[0]).toHaveAttribute('aria-current', 'step');
  expect(stops[0]).toHaveAccessibleName(/Up next/);
});

test('returning learner continues at the first incomplete lesson with real history only', () => {
  const done = ALL_LESSONS.slice(0, 3).map((l) => l.key);
  renderDashboard({ completedLessons: done, totalXP: 350, currentStreak: 2 });
  const next = ALL_LESSONS[3];
  const prev = ALL_LESSONS[2];

  expect(screen.getByRole('heading', { level: 1, name: 'Welcome back, Maya' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 2, name: next.title })).toBeInTheDocument();
  expect(screen.getByText(`You finished ${prev.title}. Objective ${next.networkObjective}: ${next.objectiveTitle}.`)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /continue lesson/i })).toHaveAttribute('href', next.path);

  const stops = within(route()).getAllByRole('link');
  expect(stops).toHaveLength(5);
  const window = ALL_LESSONS.slice(2, 7);
  stops.forEach((stop, i) => expect(stop).toHaveAttribute('href', window[i].path));
  expect(stops[0]).toHaveAccessibleName(/Completed, review/);
  expect(stops[1]).toHaveAttribute('aria-current', 'step');
  // Later lessons stay open: no locks, every stop is a working link.
  stops.slice(2).forEach((stop) => expect(stop).toHaveAccessibleName(/Not started/));
  expect(route().textContent).not.toMatch(/lock/i);
});

test('dashboard defaults to Network+ and tracks extra labs separately', () => {
  renderDashboard({ completedLessons: [EXTRA_LESSONS[0].key, EXTRA_LESSONS[1].key] });
  const first = ALL_LESSONS[0];

  // Lab history makes this a return visit, but the Network+ course has not started.
  expect(screen.getByRole('heading', { level: 1, name: 'Welcome back, Maya' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /start first lesson/i })).toHaveAttribute('href', first.path);
  const bar = screen.getByRole('progressbar', { name: 'Network+ N10-009 progress' });
  expect(bar).toHaveAttribute('aria-valuenow', '0');
  expect(bar).toHaveAttribute('aria-valuemax', String(ALL_LESSONS.length));
  expect(within(route()).getAllByRole('link')[0]).toHaveAccessibleName(`Objective 1.1, lesson 1: ${first.title}. Up next`);
  expect(screen.getByRole('link', { name: 'View full path' })).toHaveAttribute('href', '/dashboard/learning-paths?track=network');
  expect(screen.getByRole('link', { name: `Extra labs 2/${EXTRA_LESSONS.length} lessons done` }))
    .toHaveAttribute('href', '/dashboard/learning-paths?track=labs');
});

test('choosing a course switches the hero, route and progress, and is remembered', () => {
  const a1 = COURSES.find((c) => c.id === 'a1');
  const userStats = { completedLessons: [a1.lessons[0].key, ...ALL_LESSONS.slice(0, 3).map((l) => l.key)] };
  const first = renderDashboard(userStats);
  const picker = () => screen.getByRole('group', { name: 'Course' });
  expect(within(picker()).getByRole('button', { name: /^Network\+ 3\/97/ })).toHaveAttribute('aria-pressed', 'true');

  const expectCoreOne = () => {
    expect(within(picker()).getByRole('button', { name: /^A\+ Core 1 1\/54/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { level: 2, name: a1.lessons[1].title })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /continue lesson/i })).toHaveAttribute('href', a1.lessons[1].path);
    expect(screen.getByRole('progressbar', { name: 'A+ Core 1 220-1201 progress' })).toHaveAttribute('aria-valuenow', '1');
    expect(within(route()).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(a1.lessons.slice(0, 5).map((l) => l.path));
    expect(screen.getByRole('link', { name: 'View full path' })).toHaveAttribute('href', '/dashboard/learning-paths?track=a1');
  };
  fireEvent.click(within(picker()).getByRole('button', { name: /^A\+ Core 1/ }));
  expectCoreOne();
  expect(localStorage.getItem(ACTIVE_TRACK_KEY)).toBe('a1');

  first.unmount();
  renderDashboard(userStats);
  expectCoreOne();
});

test('all lessons complete falls back to a practice recommendation', () => {
  renderDashboard({ completedLessons: ALL_LESSONS.map((l) => l.key), totalXP: 1200 });
  expect(screen.getByText(`All ${ALL_LESSONS.length} Network+ N10-009 lessons complete`)).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 2, name: 'Ports & Protocols' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /start practice/i })).toHaveAttribute('href', '/dashboard/port');

  const stops = within(route()).getAllByRole('link');
  expect(stops).toHaveLength(5);
  stops.forEach((stop) => {
    expect(stop).toHaveAccessibleName(/Completed, review/);
    expect(stop).not.toHaveAttribute('aria-current');
  });
});

test('filters narrow the practice shelf and goal choice drives goal match', () => {
  renderDashboard({ totalXP: 40 });
  const library = screen.getByRole('heading', { name: 'Practice missions' }).closest('section');
  const filters = within(library).getByRole('group', { name: 'Filter missions' });
  const shelfLinks = () => within(library).getAllByRole('link', { name: /start mission/i });

  fireEvent.click(within(filters).getByRole('button', { name: /applied labs/i }));
  expect(shelfLinks()).toHaveLength(3);
  fireEvent.click(within(filters).getByRole('button', { name: /core drills/i }));
  expect(shelfLinks()).toHaveLength(4);

  const picker = screen.getByRole('group', { name: 'Training goal' });
  fireEvent.click(within(picker).getByRole('button', { name: 'Security / SOC' }));
  expect(within(picker).getByRole('button', { name: 'Security / SOC' })).toHaveAttribute('aria-pressed', 'true');
  expect(localStorage.getItem(CAREER_GOAL_KEY)).toBe('soc-security');
  expect(screen.getByRole('button', { name: /Security & SOC goal/ })).toBeInTheDocument();

  fireEvent.click(within(filters).getByRole('button', { name: /goal match/i }));
  const hrefs = shelfLinks().map((a) => a.getAttribute('href'));
  expect(hrefs).toEqual(['/dashboard/port', '/dashboard/firewall-rules', '/dashboard/encryption-challenge']);
});

test('welcome row shows today and streak, and jumps to goals', () => {
  const today = new Date().toISOString().slice(0, 10);
  renderDashboard({ totalXP: 75, currentStreak: 6, dailyDate: today, dailyMissionsCompletedToday: 1 });
  const todayButton = screen.getByRole('button', { name: "1 of 3 goals done today. Jump to today's goals" });
  expect(screen.getByRole('link', { name: '6 day streak. View achievements' })).toHaveAttribute('href', '/dashboard/achievements');
  fireEvent.click(todayButton);
  expect(screen.getByRole('heading', { name: 'Today’s goals' })).toHaveFocus();
});
