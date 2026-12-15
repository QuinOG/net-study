import { formatNumber } from './progression';
import { ALL_LESSONS } from '../data/lessonCatalog';

export const CAREER_GOAL_KEY = 'nq-career-goal';

export const CAREER_GOALS = [
  {
    id: 'network-plus',
    label: 'CompTIA Network+',
    shortLabel: 'Network+ Prep',
    why: 'Build exam-ready recall across ports, protocols, subnetting, and switching.',
    focusSlugs: ['port', 'protocol', 'subnet', 'acronym'],
  },
  {
    id: 'cloud-devops',
    label: 'Cloud & DevOps',
    shortLabel: 'Cloud / DevOps',
    why: 'Master CIDR planning, DNS/TLS troubleshooting, and CLI diagnostics for production.',
    focusSlugs: ['subnet', 'command', 'port', 'network-topology'],
  },
  {
    id: 'soc-security',
    label: 'Security & SOC',
    shortLabel: 'Security / SOC',
    why: 'Spot exposed services, firewall misconfigurations, and cryptographic weaknesses fast.',
    focusSlugs: ['port', 'firewall-rules', 'encryption-challenge', 'protocol'],
  },
  {
    id: 'cs-fundamentals',
    label: 'CS Fundamentals',
    shortLabel: 'CS Foundations',
    why: 'Connect theory to live packet flow, routing behavior, and network terminology.',
    focusSlugs: ['port', 'protocol', 'acronym', 'subnet', 'network-topology'],
  },
];

export function getSavedCareerGoalId() {
  try {
    const saved = localStorage.getItem(CAREER_GOAL_KEY);
    if (CAREER_GOALS.some((g) => g.id === saved)) return saved;
  } catch {
    // ignore storage failures
  }
  return CAREER_GOALS[0].id;
}

export function saveCareerGoalId(goalId) {
  try {
    localStorage.setItem(CAREER_GOAL_KEY, goalId);
  } catch {
    // ignore storage failures
  }
}

export function getCareerGoal(goalId) {
  return CAREER_GOALS.find((g) => g.id === goalId) || CAREER_GOALS[0];
}

const courseKeys = (...objectives) => ALL_LESSONS
  .filter(lesson => objectives.includes(lesson.networkObjective))
  .map(lesson => lesson.key);

export const SKILL_DOMAINS = [
  {
    id: 'ports',
    courseKeys: courseKeys('1.4', '3.4'),
    title: 'Services & Ports',
    slug: 'port',
    lessonKeys: ['module2_lesson1'],
    targetScore: 1000,
  },
  {
    id: 'protocols',
    courseKeys: courseKeys('1.1', '2.1', '2.2'),
    title: 'Protocols & Layers',
    slug: 'protocol',
    lessonKeys: ['module1_lesson2', 'module2_lesson3', 'module2_lesson4'],
    targetScore: 1000,
  },
  {
    id: 'subnetting',
    courseKeys: courseKeys('1.7', '5.3'),
    title: 'IP & Subnetting',
    slug: 'subnet',
    lessonKeys: ['module2_lesson2', 'module2_lesson5'],
    targetScore: 1000,
  },
  {
    id: 'terminology',
    courseKeys: courseKeys('1.2', '1.3', '1.5', '1.8'),
    title: 'Terminology',
    slug: 'acronym',
    lessonKeys: ['module1_lesson1'],
    targetScore: 1000,
  },
  {
    id: 'operations',
    courseKeys: courseKeys('5.5'),
    title: 'CLI Operations',
    slug: 'command',
    lessonKeys: [],
    targetScore: 1000,
  },
  {
    id: 'security',
    courseKeys: courseKeys('4.1', '4.2', '4.3'),
    title: 'Architecture & Security',
    slug: 'firewall-rules',
    lessonKeys: [],
    targetScore: 800,
  },
];

function masteryTier(percent) {
  if (percent >= 85) return { label: 'Mastered', tone: 'success' };
  if (percent >= 50) return { label: 'Proficient', tone: 'info' };
  if (percent > 0) return { label: 'Familiar', tone: 'warning' };
  return { label: 'Uncharted', tone: 'neutral' };
}

export function computeDomainMastery(bestScoreReader, completedLessonKeys = new Set()) {
  return SKILL_DOMAINS.map((domain) => {
    const score = Number(bestScoreReader(domain.slug)) || 0;
    const scoreRatio = Math.min(1, score / domain.targetScore);
    const hasLessons = domain.lessonKeys.length > 0;
    // Keep earned lab credit when the new course becomes the default path.
    const countDone = keys => keys.filter(k => completedLessonKeys.has(k)).length;
    const labCount = countDone(domain.lessonKeys);
    const courseCount = countDone(domain.courseKeys);
    const courseRatio = courseCount / domain.courseKeys.length;
    const labRatio = hasLessons ? labCount / domain.lessonKeys.length : 0;
    const lessonRatio = Math.max(courseRatio, hasLessons ? labRatio : scoreRatio);
    const progress = courseRatio > labRatio
      ? [courseCount, domain.courseKeys.length]
      : [labCount, domain.lessonKeys.length];

    const percent = Math.round((scoreRatio * 0.65 + lessonRatio * 0.35) * 100);
    const tier = masteryTier(percent);

    return {
      ...domain,
      score,
      percent,
      tier: tier.label,
      tone: tier.tone,
      detail: score > 0 ? `Best ${formatNumber(score)}` : progress[0] > 0 ? `${progress.join('/')} lessons` : 'Start drill',
    };
  });
}

function todayIsoKey() {
  return new Date().toISOString().slice(0, 10);
}

export function computeDailyQuests(userStats) {
  const isToday = userStats?.dailyDate === todayIsoKey();
  const missionsToday = isToday ? Number(userStats?.dailyMissionsCompletedToday) || 0 : 0;
  const questionsToday = isToday ? Number(userStats?.dailyQuestionsAnsweredToday) || 0 : 0;
  const subnetsToday = isToday ? Number(userStats?.subnettingChallengesCompletedToday) || 0 : 0;

  return [
    {
      id: 'show-up',
      title: 'Run a session today',
      current: Math.min(1, missionsToday),
      target: 1,
      xp: 25,
      done: missionsToday >= 1,
    },
    {
      id: 'questions',
      title: 'Answer 5 practice prompts',
      current: Math.min(5, questionsToday),
      target: 5,
      xp: 35,
      done: questionsToday >= 5,
    },
    {
      id: 'subnet-drill',
      title: 'Complete a Subnetting drill',
      current: Math.min(1, subnetsToday),
      target: 1,
      xp: 40,
      done: subnetsToday >= 1,
    },
  ];
}

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function getWeeklyActivityStrip(userStats) {
  const activeSet = new Set(Array.isArray(userStats?.activeDates) ? userStats.activeDates : []);
  if (userStats?.dailyDate && (userStats?.dailyMissionsCompletedToday > 0 || userStats?.gamesPlayed > 0)) {
    activeSet.add(userStats.dailyDate);
  }
  const today = new Date();
  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(today.getTime() - offset * 86400000);
    const iso = d.toISOString().slice(0, 10);
    days.push({
      iso,
      label: DAY_LETTERS[d.getDay()],
      active: activeSet.has(iso),
      isToday: offset === 0,
    });
  }
  return days;
}
