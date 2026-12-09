import { getLevelProgress } from './progression';

export const GUEST_USER_KEY = 'guest_user';
export const GUEST_STATS_KEY = 'guest_stats';
const LEGACY_GUEST_KEY = 'guestUser';

export const defaultUserStats = {
  totalXP: 0,
  xp: 0,
  level: 1,
  currentStreak: 0,
  streak: 0,
  lastActive: new Date().toISOString(),
  gamesPlayed: 0,
  questionsAnswered: 0,
  correctAnswers: 0,
  achievements: [],
  completedLessons: [],
  bestScores: {},
  protocolChallengesCompleted: 0,
  protocolAccuracy: 0,
  portsMatchedCorrectly: 0,
  portMatchesWithoutErrors: 0,
  subnettingChallengesCompleted: 0,
  subnettingChallengesCompletedToday: 0,
  dailyMissionsCompletedToday: 0,
  dailyQuestionsAnsweredToday: 0,
  dailyDate: '',
  activeDates: [],
  streakShields: 1,
  fastestGameCompletion: 999999,
  gameHistory: [],
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function safeParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const createGuestUser = () => {
  const guestUser = {
    id: `guest_${Date.now()}`,
    displayName: 'Guest User',
    username: 'Guest',
    isGuest: true,
    createdAt: new Date().toISOString(),
  };
  const guestStats = {
    ...defaultUserStats,
    userId: guestUser.id,
    lastActive: new Date().toISOString(),
    dailyDate: todayKey(),
  };
  localStorage.setItem(GUEST_USER_KEY, JSON.stringify(guestUser));
  localStorage.setItem(GUEST_STATS_KEY, JSON.stringify(guestStats));
  return { user: guestUser, stats: guestStats };
};

export const getGuestUser = () => {
  const guestUser = safeParse(localStorage.getItem(GUEST_USER_KEY), null);
  let guestStats = safeParse(localStorage.getItem(GUEST_STATS_KEY), null);

  if (!guestUser || !guestStats) return null;

  // Recover any XP previously written to the legacy `guestUser` key
  const legacy = safeParse(localStorage.getItem(LEGACY_GUEST_KEY), null);
  if (legacy?.stats?.totalXP && legacy.stats.totalXP > (guestStats.totalXP || 0)) {
    guestStats = { ...guestStats, ...legacy.stats };
    localStorage.setItem(GUEST_STATS_KEY, JSON.stringify(guestStats));
    localStorage.removeItem(LEGACY_GUEST_KEY);
  }

  return {
    user: guestUser,
    stats: { ...defaultUserStats, ...guestStats },
  };
};

export const updateGuestStats = (patch) => {
  const current = { ...defaultUserStats, ...safeParse(localStorage.getItem(GUEST_STATS_KEY), {}) };
  const updated = { ...current, ...patch };
  localStorage.setItem(GUEST_STATS_KEY, JSON.stringify(updated));
  return updated;
};

export const applyGameResultToStats = (currentStats, result) => {
  const base = { ...defaultUserStats, ...currentStats };
  const {
    gameSlug = 'unknown',
    score = 0,
    correct = 0,
    total = 0,
    durationMs = 0,
    difficulty = 'medium',
    xpEarned: explicitXP,
  } = result || {};

  const safeCorrect = Math.max(0, Number(correct) || 0);
  const safeTotal = Math.max(safeCorrect, Number(total) || 0);
  const accuracyPercent = safeTotal > 0 ? Math.round((safeCorrect / safeTotal) * 100) : 0;

  let xpEarned = typeof explicitXP === 'number' && explicitXP >= 0
    ? Math.round(explicitXP)
    : Math.round(safeCorrect * 10 + (accuracyPercent >= 90 ? 20 : accuracyPercent >= 75 ? 10 : 0));
  xpEarned = Math.min(xpEarned, 500);

  const newTotalXP = (base.totalXP || 0) + xpEarned;
  const { level: newLevel } = getLevelProgress(newTotalXP);

  const today = todayKey();
  const isNewDay = base.dailyDate !== today;
  const lastDay = base.lastActive ? new Date(base.lastActive).toISOString().slice(0, 10) : null;
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);

  let nextStreak = base.currentStreak || 0;
  let nextShields = typeof base.streakShields === 'number' ? base.streakShields : 1;
  if (lastDay === yesterday) {
    nextStreak += 1;
  } else if (lastDay === twoDaysAgo && nextShields > 0 && nextStreak > 0) {
    nextStreak += 1;
    nextShields -= 1;
  } else if (lastDay !== today) {
    nextStreak = 1;
  } else if (nextStreak === 0) {
    nextStreak = 1;
  }

  const prevBest = base.bestScores?.[gameSlug] || 0;
  const bestScores = {
    ...(base.bestScores || {}),
    [gameSlug]: Math.max(prevBest, Number(score) || 0),
  };

  const prevDailySubnets = isNewDay ? 0 : (base.subnettingChallengesCompletedToday || 0);
  const prevDailyMissions = isNewDay ? 0 : (base.dailyMissionsCompletedToday || 0);
  const prevDailyQuestions = isNewDay ? 0 : (base.dailyQuestionsAnsweredToday || 0);
  const activeDates = Array.from(new Set([today, ...(Array.isArray(base.activeDates) ? base.activeDates : [])])).slice(0, 30);

  // Earn a streak shield on 3-day milestones up to max 2
  if (nextStreak > (base.currentStreak || 0) && nextStreak % 3 === 0 && nextShields < 2) {
    nextShields += 1;
  }

  const historyEntry = {
    gameType: gameSlug,
    score: Number(score) || 0,
    correct: safeCorrect,
    total: safeTotal,
    accuracy: accuracyPercent,
    difficulty,
    timeSpent: Math.round((Number(durationMs) || 0) / 1000),
    xpEarned,
    completedAt: new Date().toISOString(),
  };

  const updatedStats = {
    ...base,
    totalXP: newTotalXP,
    xp: newTotalXP,
    level: newLevel,
    currentStreak: nextStreak,
    streak: nextStreak,
    lastActive: new Date().toISOString(),
    dailyDate: today,
    activeDates,
    streakShields: nextShields,
    gamesPlayed: (base.gamesPlayed || 0) + 1,
    questionsAnswered: (base.questionsAnswered || 0) + safeTotal,
    correctAnswers: (base.correctAnswers || 0) + safeCorrect,
    bestScores,
    dailyMissionsCompletedToday: prevDailyMissions + 1,
    dailyQuestionsAnsweredToday: prevDailyQuestions + safeTotal,
    subnettingChallengesCompleted:
      (base.subnettingChallengesCompleted || 0) + (gameSlug === 'subnet' ? 1 : 0),
    subnettingChallengesCompletedToday:
      prevDailySubnets + (gameSlug === 'subnet' ? 1 : 0),
    gameHistory: [historyEntry, ...(base.gameHistory || [])].slice(0, 50),
  };

  return {
    updatedStats,
    xpEarned,
    levelUp: newLevel > (base.level || 1),
  };
};

export const calculateGuestProgress = (gameResults) => {
  const current = safeParse(localStorage.getItem(GUEST_STATS_KEY), defaultUserStats);
  return applyGameResultToStats(current, {
    gameSlug: gameResults?.gameSlug || 'general',
    score: gameResults?.score || 0,
    correct: gameResults?.correctAnswers ?? gameResults?.correct ?? 0,
    total: gameResults?.totalQuestions ?? gameResults?.total ?? 0,
    durationMs: gameResults?.durationMs || 0,
    difficulty: gameResults?.difficulty || 'medium',
    xpEarned: gameResults?.xpEarned,
  });
};

export const clearGuestData = () => {
  const keys = Object.keys(localStorage);
  keys.forEach((key) => {
    if (
      key === GUEST_USER_KEY ||
      key === GUEST_STATS_KEY ||
      key === LEGACY_GUEST_KEY ||
      key.includes('_guest') ||
      key.startsWith('guest_')
    ) {
      localStorage.removeItem(key);
    }
  });
};

const guestUserUtils = {
  createGuestUser,
  getGuestUser,
  updateGuestStats,
  calculateGuestProgress,
  applyGameResultToStats,
  clearGuestData,
};

export default guestUserUtils;
