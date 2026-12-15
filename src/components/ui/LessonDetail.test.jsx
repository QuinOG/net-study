import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { UserContext } from '../../context/UserContext';
import LessonDetail from './LessonDetail';

vi.mock('./learning/LessonLab', () => ({
  default: ({ lessonKey }) => <div data-testid="lesson-lab">Lab for {lessonKey}</div>,
}));

const QUIZ_LESSON = `Intro paragraph.
##### Routing
Connect two VLANs.

\`\`\`bash
show vlan brief
\`\`\`

| Port | VLAN |
| --- | --- |
| Gi0/1 | 10 |
##### Knowledge Check
1. What separates broadcast domains?
   a) A hub
   b) A VLAN
   c) A cable
   d) A repeater
   Answer: b) Each VLAN is its own broadcast domain.
2. Which device routes between VLANs?
   a) A router
   b) A hub
   c) A patch panel
   d) A modem
   Answer: a) Routing joins VLANs.
`;

function renderLesson({ body = QUIZ_LESSON, addXP = vi.fn(), status = 200, path = '/dashboard/learning/module/2/lesson/2' } = {}) {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { status })));
  render(
    <UserContext.Provider value={{ user: { id: 'guest' }, addXP }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/dashboard/learning/module/:moduleId/lesson/:lessonId" element={<LessonDetail />} />
        </Routes>
      </MemoryRouter>
    </UserContext.Provider>
  );
  return { addXP };
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

test('the dashboard lesson route opens a multi-section lesson and supports keyboard navigation', async () => {
  const user = userEvent.setup();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('Intro\n##### Routing\nConnect two VLANs.')));
  render(
    <UserContext.Provider value={{ user: { id: 'guest' } }}>
      <MemoryRouter initialEntries={['/dashboard/learning/module/2/lesson/2']}>
        <Routes>
          <Route path="/dashboard/learning/module/:moduleId/lesson/:lessonId" element={<LessonDetail />} />
        </Routes>
      </MemoryRouter>
    </UserContext.Provider>
  );
  const overview = await screen.findByRole('tab', { name: 'Overview', selected: true });
  expect(screen.getByRole('heading', { name: 'Inter-VLAN Routing' })).toBeInTheDocument();
  overview.focus();
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('tab', { name: 'Routing', selected: true })).toHaveFocus();
  expect(screen.getByText('Connect two VLANs.')).toBeVisible();
  await user.keyboard('{ArrowUp}');
  expect(screen.getByRole('tab', { name: 'Overview', selected: true })).toHaveFocus();
  await user.keyboard('{End}');
  expect(screen.getByRole('tab', { name: 'Routing', selected: true })).toHaveFocus();
});

test('shows a compact header, back path, XP and section progress', async () => {
  renderLesson();
  await screen.findByRole('tab', { name: 'Overview', selected: true });
  expect(screen.getByRole('link', { name: /extra labs/i })).toHaveAttribute('href', '/dashboard/learning-paths?track=labs');
  expect(screen.getAllByText('+150 XP')[0]).toBeInTheDocument();
  expect(screen.getByText('Section 1 of 3')).toBeInTheDocument();
});

test('uses catalog numbering and duration without duplicating the handout header', async () => {
  renderLesson({ body: `### Module 1: Routing and Switching Essentials

#### Lesson 1.2: Inter-VLAN Routing

**Learning Goal:** Route between VLANs.

**Duration:** 45-50 minutes

##### Introduction
Routing example.` });
  await screen.findByRole('heading', { name: 'Inter-VLAN Routing' });
  expect(screen.getByText('Module 2 · Lesson 2 · Intermediate')).toBeInTheDocument();
  expect(screen.getByText('30-35 min')).toBeInTheDocument();
  expect(screen.queryByText(/45-50 minutes|Lesson 1\.2|Module 1:/)).not.toBeInTheDocument();
  expect(screen.getByText(/Route between VLANs/)).toBeInTheDocument();
  expect(screen.getByText('Routing and Switching Essentials')).toBeInTheDocument();
});

test('places the lesson lab once, in the opening section', async () => {
  const user = userEvent.setup();
  renderLesson();
  await screen.findByRole('tab', { name: 'Overview', selected: true });
  expect(screen.getAllByTestId('lesson-lab')).toHaveLength(1);
  expect(screen.getByTestId('lesson-lab')).toHaveTextContent('Lab for module2_lesson2');
  await user.click(screen.getByRole('tab', { name: 'Routing' }));
  expect(screen.queryByTestId('lesson-lab')).not.toBeInTheDocument();
});

test('the mobile contents toggle opens the index and closes it after a choice or Escape', async () => {
  const user = userEvent.setup();
  renderLesson();
  const toggle = await screen.findByRole('button', { name: /contents/i });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await user.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await user.click(screen.getByRole('tab', { name: 'Routing' }));
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await user.click(toggle);
  screen.getByRole('tab', { name: 'Routing' }).focus();
  await user.keyboard('{Escape}');
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(toggle).toHaveFocus();
});

test('section steps move focus to the new section', async () => {
  const user = userEvent.setup();
  renderLesson();
  await screen.findByRole('tab', { name: 'Overview', selected: true });
  await user.click(screen.getByRole('button', { name: /next section.*routing/i }));
  expect(screen.getByRole('tab', { name: 'Routing', selected: true })).toBeInTheDocument();
  expect(screen.getByRole('tabpanel')).toHaveFocus();
  expect(screen.getByRole('heading', { level: 2, name: 'Routing' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Scrollable table' })).toBeInTheDocument();
});

test('code blocks keep the copy action', async () => {
  const user = userEvent.setup();
  const writeText = vi.fn(() => Promise.resolve());
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  renderLesson();
  await user.click(await screen.findByRole('tab', { name: 'Routing' }));
  await user.click(screen.getByRole('button', { name: 'Copy code to clipboard' }));
  expect(writeText).toHaveBeenCalledWith('show vlan brief');
  expect(await screen.findByRole('button', { name: 'Code copied' })).toBeInTheDocument();
});

test('the knowledge check explains mistakes, then completes the lesson once on a passing score', async () => {
  const user = userEvent.setup();
  const { addXP } = renderLesson();
  await user.click(await screen.findByRole('tab', { name: 'Knowledge Check' }));
  expect(screen.getByText(/answer 2 of 2 multiple choice questions/i)).toBeInTheDocument();

  const q1 = screen.getByRole('group', { name: /what separates broadcast domains/i });
  await user.click(within(q1).getByLabelText(/a hub/i));
  await user.click(screen.getByRole('button', { name: 'Check answers' }));
  expect(screen.getByRole('status')).toHaveTextContent('Score: 0 / 2');
  expect(screen.getByRole('status')).toHaveTextContent(/you need 2 correct/i);
  expect(within(q1).getByText('Not quite.')).toBeInTheDocument();
  expect(within(q1).getByText(/the answer is b, a vlan/i)).toBeInTheDocument();
  expect(addXP).not.toHaveBeenCalled();

  await user.click(within(q1).getByLabelText(/a vlan/i));
  const q2 = screen.getByRole('group', { name: /which device routes/i });
  await user.click(within(q2).getByLabelText(/a router/i));
  await user.click(screen.getByRole('button', { name: 'Check answers' }));
  expect(screen.getByRole('status')).toHaveTextContent('Score: 2 / 2');
  expect(screen.getByRole('heading', { name: 'Lesson complete' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /mark lesson complete/i })).not.toBeInTheDocument();
  expect(addXP).toHaveBeenCalledTimes(1);
  expect(addXP).toHaveBeenCalledWith(150);

  await user.click(screen.getByRole('button', { name: 'Check answers' }));
  expect(addXP).toHaveBeenCalledTimes(1);
});

test('mark lesson complete awards XP once and persists completion', async () => {
  const user = userEvent.setup();
  const { addXP } = renderLesson();
  await user.click(await screen.findByRole('button', { name: /mark lesson complete/i }));
  expect(addXP).toHaveBeenCalledWith(150);
  expect(screen.getByText('Completed')).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('completedLessons_guest'))).toContain('module2_lesson2');
});

test('a missing lesson shows the unavailable state with a way back', async () => {
  renderLesson({ body: 'missing', status: 404, path: '/dashboard/learning/module/9/lesson/9' });
  expect(await screen.findByText('Lesson not available yet')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /back to learning paths/i })).toHaveAttribute('href', '/dashboard/learning-paths');
});
