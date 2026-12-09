import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import {
  addUserXP,
  getCurrentUser,
  getUserStats,
  importGuestProgress,
  loginUser,
  registerUser,
  submitGameResults,
} from '../services/api';
import {
  applyGameResultToStats,
  clearGuestData,
  createGuestUser,
  defaultUserStats,
  getGuestUser,
  updateGuestStats,
} from '../utils/GuestUser';
import { getLevelProgress } from '../utils/progression';

export const UserContext = createContext();

function getCompletedLessonsKey(userId) {
  return `completedLessons_${userId || 'guest'}`;
}

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userStats, setUserStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showReward, setShowReward] = useState(false);
  const [rewardXP, setRewardXP] = useState(0);
  const [showMilestone, setShowMilestone] = useState(false);
  const [milestoneData, setMilestoneData] = useState({ type: 'level-up', data: {} });

  const checkForMilestones = useCallback((oldStats, newStats) => {
    const oldLevel = oldStats?.level || getLevelProgress(oldStats?.totalXP || 0).level;
    const newLevel = newStats?.level || getLevelProgress(newStats?.totalXP || 0).level;
    if (newLevel > oldLevel) {
      setMilestoneData({
        type: 'level-up',
        data: {
          level: newLevel,
          rewards: [
            'Higher rank badge on your profile',
            'Progress toward mastery achievements',
            'Updated level bar across the academy',
          ],
        },
      });
      setShowMilestone(true);
    }
  }, []);

  const hydrateStats = useCallback(async (userData, inlineStats) => {
    if (inlineStats) {
      setUserStats({ ...defaultUserStats, ...inlineStats });
      return inlineStats;
    }
    const uid = userData?.id || userData?._id;
    if (!uid) {
      setUserStats({ ...defaultUserStats });
      return defaultUserStats;
    }
    try {
      const res = await getUserStats(uid);
      const statsData = res?.data?.data?.stats || res?.data?.data || defaultUserStats;
      const merged = { ...defaultUserStats, ...statsData };
      setUserStats(merged);
      return merged;
    } catch {
      const fallback = { ...defaultUserStats, userId: uid };
      setUserStats(fallback);
      return fallback;
    }
  }, []);

  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const response = await getCurrentUser();
          const data = response?.data?.data;
          if (data?.user) {
            setUser(data.user);
            await hydrateStats(data.user, data.stats);
          } else {
            localStorage.removeItem('token');
          }
        } catch {
          localStorage.removeItem('token');
        } finally {
          setLoading(false);
        }
      } else {
        const guestData = getGuestUser();
        if (guestData) {
          setUser(guestData.user);
          setUserStats(guestData.stats);
        }
        setLoading(false);
      }
    };
    loadUser();
  }, [hydrateStats]);

  const migrateGuestDataIfPresent = useCallback(async () => {
    const guestData = getGuestUser();
    if (!guestData) return null;
    const guestStats = guestData.stats || {};
    const guestLessons = JSON.parse(
      localStorage.getItem(getCompletedLessonsKey(guestData.user?.id)) ||
        localStorage.getItem('completedLessons') ||
        '[]'
    );
    const hasProgress =
      (guestStats.totalXP || 0) > 0 ||
      (guestStats.gamesPlayed || 0) > 0 ||
      guestLessons.length > 0;

    clearGuestData();
    if (!hasProgress) return null;

    try {
      const res = await importGuestProgress({
        totalXP: guestStats.totalXP || 0,
        gamesPlayed: guestStats.gamesPlayed || 0,
        questionsAnswered: guestStats.questionsAnswered || 0,
        completedLessons: guestLessons,
      });
      return res?.data?.data?.stats || null;
    } catch {
      return null;
    }
  }, []);

  const login = useCallback(async (email, password) => {
    try {
      setError(null);
      const response = await loginUser({ email, password });
      const { token, data } = response.data;
      localStorage.setItem('token', token);
      setUser(data.user);
      const importedStats = await migrateGuestDataIfPresent();
      await hydrateStats(data.user, importedStats || data.stats);
      return data;
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
      throw err;
    }
  }, [hydrateStats, migrateGuestDataIfPresent]);

  const register = useCallback(async (userData) => {
    try {
      setError(null);
      const response = await registerUser(userData);
      const { token, data } = response.data;
      localStorage.setItem('token', token);
      setUser(data.user);
      const importedStats = await migrateGuestDataIfPresent();
      await hydrateStats(data.user, importedStats || data.stats);
      return data;
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
      throw err;
    }
  }, [hydrateStats, migrateGuestDataIfPresent]);

  const resetApplicationState = useCallback(() => {
    setUser(null);
    setUserStats(null);
    setError(null);
    setShowReward(false);
    setRewardXP(0);
    localStorage.removeItem('token');
    clearGuestData();
  }, []);

  const logout = useCallback(() => {
    resetApplicationState();
  }, [resetApplicationState]);

  const startGuestSession = useCallback(() => {
    resetApplicationState();
    const { user: guestUser, stats: guestStats } = createGuestUser();
    setUser(guestUser);
    setUserStats(guestStats);
    return { user: guestUser, stats: guestStats };
  }, [resetApplicationState]);

  const addXP = useCallback(async (amount) => {
    if (!user) return { error: 'No user logged in' };
    const numericAmount = Math.max(0, Math.min(500, Math.round(Number(amount) || 0)));
    if (numericAmount <= 0) return { xpEarned: 0 };

    setRewardXP(numericAmount);
    setShowReward(true);

    const oldStats = userStats || defaultUserStats;

    if (user.isGuest) {
      const newTotalXP = (oldStats.totalXP || 0) + numericAmount;
      const { level: newLevel } = getLevelProgress(newTotalXP);
      const updatedStats = updateGuestStats({
        ...oldStats,
        totalXP: newTotalXP,
        xp: newTotalXP,
        level: newLevel,
      });
      setUserStats(updatedStats);
      checkForMilestones(oldStats, updatedStats);
      return { xpEarned: numericAmount, levelUp: newLevel > (oldStats.level || 1) };
    }

    try {
      const response = await addUserXP(numericAmount);
      const newStats = response?.data?.data;
      if (newStats) {
        const merged = { ...oldStats, ...newStats };
        setUserStats(merged);
        checkForMilestones(oldStats, merged);
        return { xpEarned: numericAmount, levelUp: merged.level > (oldStats.level || 1) };
      }
    } catch {
      const newTotalXP = (oldStats.totalXP || 0) + numericAmount;
      const { level: newLevel } = getLevelProgress(newTotalXP);
      const fallbackStats = { ...oldStats, totalXP: newTotalXP, xp: newTotalXP, level: newLevel };
      setUserStats(fallbackStats);
      checkForMilestones(oldStats, fallbackStats);
      return { xpEarned: numericAmount, levelUp: newLevel > (oldStats.level || 1), clientSideOnly: true };
    }

    return { xpEarned: numericAmount };
  }, [user, userStats, checkForMilestones]);

  const recordGameResult = useCallback(async (result) => {
    if (!user) return { error: 'No user logged in' };
    const oldStats = userStats || defaultUserStats;
    const { updatedStats, xpEarned, levelUp } = applyGameResultToStats(oldStats, result);

    if (xpEarned > 0) {
      setRewardXP(xpEarned);
      setShowReward(true);
    }

    if (user.isGuest) {
      updateGuestStats(updatedStats);
      setUserStats(updatedStats);
      checkForMilestones(oldStats, updatedStats);
      return { stats: updatedStats, xpEarned, levelUp };
    }

    setUserStats(updatedStats);
    checkForMilestones(oldStats, updatedStats);

    try {
      if (result?.gameId) {
        await submitGameResults(result.gameId, {
          score: result.score || 0,
          correctAnswers: result.correct || 0,
          totalQuestions: result.total || 0,
          timeSpent: Math.round((result.durationMs || 0) / 1000),
          difficulty: result.difficulty || 'medium',
          xpEarned,
        });
      } else if (xpEarned > 0) {
        await addUserXP(xpEarned);
      }
    } catch {
      // Keep optimistic client state if backend is unreachable
    }

    return { stats: updatedStats, xpEarned, levelUp };
  }, [user, userStats, checkForMilestones]);

  const updateStats = useCallback(
    async (gameId, gameResults) =>
      recordGameResult({
        gameId,
        gameSlug: gameResults?.gameSlug || 'general',
        score: gameResults?.score || 0,
        correct: gameResults?.correctAnswers ?? gameResults?.correct ?? 0,
        total: gameResults?.totalQuestions ?? gameResults?.total ?? 0,
        durationMs: gameResults?.durationMs || 0,
        difficulty: gameResults?.difficulty || 'medium',
        xpEarned: gameResults?.xpEarned,
      }),
    [recordGameResult]
  );

  const handleRewardComplete = useCallback(() => setShowReward(false), []);

  const contextValue = useMemo(
    () => ({
      user,
      userStats,
      loading,
      error,
      isLoggedIn: !!user,
      isGuest: Boolean(user?.isGuest),
      showReward,
      rewardXP,
      login,
      register,
      logout,
      startGuestSession,
      addXP,
      recordGameResult,
      updateStats,
      handleRewardComplete,
      resetApplicationState,
      showMilestone,
      setShowMilestone,
      milestoneData,
      setMilestoneData,
    }),
    [
      user,
      userStats,
      loading,
      error,
      showReward,
      rewardXP,
      login,
      register,
      logout,
      startGuestSession,
      addXP,
      recordGameResult,
      updateStats,
      handleRewardComplete,
      resetApplicationState,
      showMilestone,
      milestoneData,
    ]
  );

  return <UserContext.Provider value={contextValue}>{children}</UserContext.Provider>;
};
