import { describe, expect, test, beforeEach } from 'vitest';
import { applyGameResultToStats, clearGuestData, createGuestUser, defaultUserStats, getGuestUser } from './utils/GuestUser';
import { getLevelProgress, getRankTitle } from './utils/progression';
import { EXTRA_LESSONS, findLesson, getNextLesson } from './data/lessonCatalog';
import { parseQuizQuestions } from './components/ui/LessonDetail';
import { computeDailyQuests, computeDomainMastery, getWeeklyActivityStrip } from './utils/gamification';

describe('progression and guest storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('applyGameResultToStats increments gamesPlayed, questions, bestScores, and subnet daily count', () => {
    const { updatedStats, xpEarned } = applyGameResultToStats(defaultUserStats, {
      gameSlug: 'subnet',
      score: 420,
      correct: 8,
      total: 10,
      durationMs: 45000,
      difficulty: 'medium',
    });
    expect(xpEarned).toBeGreaterThan(0);
    expect(updatedStats.gamesPlayed).toBe(1);
    expect(updatedStats.questionsAnswered).toBe(10);
    expect(updatedStats.bestScores.subnet).toBe(420);
    expect(updatedStats.subnettingChallengesCompletedToday).toBe(1);
    expect(updatedStats.gameHistory).toHaveLength(1);
  });

  test('clearGuestData removes guest keys without wiping theme or sound preferences', () => {
    createGuestUser();
    localStorage.setItem('net-study-settings-theme', 'dark');
    localStorage.setItem('netQuestSoundEnabled', 'false');
    clearGuestData();
    expect(getGuestUser()).toBeNull();
    expect(localStorage.getItem('net-study-settings-theme')).toBe('dark');
    expect(localStorage.getItem('netQuestSoundEnabled')).toBe('false');
  });

  test('getRankTitle scales with level', () => {
    expect(getRankTitle(1)).toBe('Network Novice');
    expect(getRankTitle(4)).toBe('Network Operator');
    expect(getRankTitle(12)).toBe('Systems Engineer');
    expect(getRankTitle(20)).toBe('Principal Architect');
    expect(getLevelProgress(0).level).toBe(1);
  });
});

describe('lesson catalog and quiz parser', () => {
  test('extra catalog has 7 shipped lessons and valid next-lesson transitions', () => {
    expect(EXTRA_LESSONS).toHaveLength(7);
    expect(findLesson('2', '1')?.title).toBe('VLANs Fundamentals');
    expect(getNextLesson('1', '2')?.key).toBe('module2_lesson1');
    expect(getNextLesson('2', '5')).toBeNull();
  });

  test('parseQuizQuestions handles CRLF markdown line endings', () => {
    const sample = [
      '##### Knowledge Check',
      '',
      '1. Which port does HTTPS use?',
      '   a) 22',
      '   b) 80',
      '   c) 443',
      '   d) 3389',
      '   Answer: c) 443 is used for HTTPS',
      '',
      '2. Explain why VLANs segment broadcast domains.',
      '   Answer: VLANs separate Layer 2 broadcast traffic logically.',
      '',
      '##### Additional Resources',
    ].join('\r\n');

    const questions = parseQuizQuestions(sample);
    expect(questions).toHaveLength(2);
    expect(questions[0].type).toBe('multiple-choice');
    expect(questions[0].correctAnswer).toBe('c');
    expect(questions[1].type).toBe('open-ended');
  });
});

describe('gamification mechanics', () => {
  test('streak shield preserves streak across a single missed day', () => {
    const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString();
    const { updatedStats } = applyGameResultToStats(
      { ...defaultUserStats, currentStreak: 4, streakShields: 1, lastActive: twoDaysAgo },
      { gameSlug: 'port', score: 300, correct: 5, total: 5 }
    );
    expect(updatedStats.currentStreak).toBe(5);
    expect(updatedStats.streakShields).toBe(0);
    expect(updatedStats.activeDates).toHaveLength(1);
  });

  test('computeDomainMastery and computeDailyQuests reflect real user progress', () => {
    const today = new Date().toISOString().slice(0, 10);
    const quests = computeDailyQuests({
      dailyDate: today,
      dailyMissionsCompletedToday: 1,
      dailyQuestionsAnsweredToday: 6,
      subnettingChallengesCompletedToday: 1,
    });
    expect(quests.every((q) => q.done)).toBe(true);

    const mastery = computeDomainMastery(
      (slug) => (slug === 'port' ? 1000 : 0),
      new Set(['module2_lesson1'])
    );
    const ports = mastery.find((d) => d.id === 'ports');
    expect(ports.percent).toBe(100);
    expect(ports.tier).toBe('Mastered');

    const strip = getWeeklyActivityStrip({ activeDates: [today] });
    expect(strip).toHaveLength(7);
    expect(strip[6].active).toBe(true);
    expect(strip[6].isToday).toBe(true);
  });
});
