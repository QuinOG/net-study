import { expect, test } from 'vitest';
import { ALL_LESSONS, COURSES, EXTRA_LESSONS, LESSON_MODULES, findLesson, getNextLesson } from './lessonCatalog';
import { loadNetworkLesson } from './networkCourse';

test('Network+ covers five domains with stable links separate from the original labs', () => {
  expect(LESSON_MODULES.map(m => m.lessons.length)).toEqual([27, 17, 20, 13, 20]);
  const all = [...ALL_LESSONS, ...EXTRA_LESSONS];
  expect(new Set(all.map(l => l.key)).size).toBe(104);
  expect(new Set(all.map(l => l.path)).size).toBe(104);
  expect(new Set(ALL_LESSONS.map(l => l.networkObjective)).size).toBe(25);
  for (const [i, lesson] of ALL_LESSONS.entries()) {
    expect(findLesson(lesson.moduleId, lesson.id)).toBe(lesson);
    expect(getNextLesson(lesson.moduleId, lesson.id)).toBe(ALL_LESSONS[i + 1] ?? null);
  }
});

test('each course has its own lessons, links and next-lesson order', () => {
  expect(COURSES.map(c => [c.id, c.title, c.modules.map(m => m.lessons.length)])).toEqual([
    ['a1', 'A+ Core 1 220-1201', [6, 16, 16, 4, 12]],
    ['a2', 'A+ Core 2 220-1202', [22, 22, 8, 20]],
    ['network', 'Network+ N10-009', [27, 17, 20, 13, 20]],
    ['security', 'Security+ SY0-801', [12, 24, 16, 32, 24]],
  ]);
  const all = [...COURSES.flatMap(c => c.lessons), ...EXTRA_LESSONS];
  expect(new Set(all.map(l => l.key)).size).toBe(all.length);
  expect(new Set(all.map(l => l.path)).size).toBe(all.length);
  for (const course of COURSES) {
    expect(course.path).toBe('/dashboard/learning-paths?track=' + course.id);
    expect(course.modules.every(m => m.description)).toBe(true);
    for (const [i, lesson] of course.lessons.entries()) {
      expect(lesson).toMatchObject({ trackId: course.id, courseCode: course.code, courseTitle: course.shortTitle });
      expect(findLesson(lesson.moduleId, lesson.id)).toBe(lesson);
      expect(getNextLesson(lesson.moduleId, lesson.id)).toBe(course.lessons[i + 1] ?? null);
    }
  }
  expect(getNextLesson('2', '5')).toBeNull();
  expect(getNextLesson('net1', 'missing')).toBeNull();
});

test('saved Network+ keys and links stay the same', () => {
  expect(ALL_LESSONS[0]).toMatchObject({ key: 'N10-009:1.1-1', path: '/dashboard/learning/module/net1/lesson/1.1-1' });
});

// Lesson files are written one objective at a time, so check each one that exists.
test('lesson files for every course match the catalog', async () => {
  const files = Object.keys(import.meta.glob('../../docs/curriculum/*-lessons/*.json'));
  const problems = [];
  for (const course of COURSES) {
    const folder = (course.id === 'network' ? 'network' : course.code) + '-lessons/';
    for (const lesson of course.lessons) {
      if (!files.some(f => f.endsWith('/' + folder + lesson.networkObjective + '.json'))) {
        await expect(loadNetworkLesson(lesson)).rejects.toThrow('No lesson file for ' + lesson.key);
        continue;
      }
      try {
        const entry = await loadNetworkLesson(lesson);
        const { choices, feedback, answer } = entry;
        if (choices.length < 3 || feedback.length !== choices.length) problems.push(lesson.key + ': choices and feedback do not line up');
        if (!choices[answer]) problems.push(lesson.key + ': answer does not point to a choice');
      } catch (error) { problems.push(lesson.key + ': ' + error.message); }
    }
  }
  expect(problems).toEqual([]);
});

test('every live lesson loads the mapped question and matching explanations', async () => {
  const sources = import.meta.glob('../../docs/curriculum/network-lessons/*.json', { import: 'default' });
  for (const lesson of ALL_LESSONS) {
    const source = await sources['../../docs/curriculum/network-lessons/' + lesson.networkObjective + '.json']();
    const original = source[lesson.networkIndex];
    const entry = await loadNetworkLesson(lesson);
    expect(entry.title).toBe(lesson.title);
    expect(entry.choices[entry.answer]).toBe(original.choices[original.answer]);
    expect(entry.choices).toHaveLength(3);
    entry.choices.forEach((choice, i) => {
      expect(entry.feedback[i]).toBe(original.feedback[original.choices.indexOf(choice)]);
    });
  }
});

test('Network+ lesson credit appears in practice skills without overwriting lab progress', async () => {
  const { computeDomainMastery } = await import('../utils/gamification');
  const keys = new Set(ALL_LESSONS.filter(l => l.networkObjective === '1.1').map(l => l.key));
  const skills = computeDomainMastery(() => 0, keys);
  expect(skills.find(d => d.id === 'protocols').percent).toBeGreaterThan(0);
  expect(skills.find(d => d.id === 'ports').percent).toBe(0);
  expect(skills.every(d => Number.isFinite(d.percent))).toBe(true);
});
