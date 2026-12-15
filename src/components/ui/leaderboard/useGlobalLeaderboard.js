import { useContext, useEffect, useMemo, useState } from 'react';
import { UserContext } from '../../../context/UserContext';
import { getGlobalLeaderboard } from '../../../services/api';
import { getLevelProgress } from '../../../utils/progression';

export const LEADERBOARD_METRICS = [
  { id: 'xp', label: 'XP' },
  { id: 'streak', label: 'Streak' },
  { id: 'level', label: 'Level' },
];

function normalize(list, currentUserId) {
  if (!Array.isArray(list)) return [];
  return list.map((entry) => {
    const xp = Number(entry.totalXP ?? entry.xp) || 0;
    return {
      id: String(entry.userId || entry._id || entry.username || Math.random()),
      name: entry.displayName || entry.username || 'Operator',
      xp,
      streak: Number(entry.currentStreak ?? entry.streak) || 0,
      level: Number(entry.level) || getLevelProgress(xp).level,
      current: Boolean(currentUserId && String(entry.userId) === String(currentUserId)),
    };
  });
}

export function rankEntries(entries, metric, limit) {
  if (entries.length === 0) return { rows: [], userRank: null };
  const sorted = [...entries].sort((a, b) => (
    metric === 'xp'
      ? b.xp - a.xp
      : metric === 'streak'
        ? b.streak - a.streak || b.xp - a.xp
        : b.level - a.level || b.xp - a.xp
  ));
  const index = sorted.findIndex((entry) => entry.current);
  return { rows: sorted.slice(0, limit), userRank: index >= 0 ? index + 1 : null };
}

/**
 * Loads global rankings for signed-in learners. Guests never call the API.
 * Shared by the dashboard board and the full leaderboard page.
 */
export function useGlobalLeaderboard({ fetchLimit, showLimit, metric }) {
  const { user, userStats, loading } = useContext(UserContext);
  const [entries, setEntries] = useState([]);
  const [fetching, setFetching] = useState(false);
  const [apiUnavailable, setApiUnavailable] = useState(false);

  const isGuest = !user || Boolean(user.isGuest);
  const currentUserId = user?.id || user?._id;

  useEffect(() => {
    if (loading || isGuest) {
      setEntries([]);
      setFetching(false);
      setApiUnavailable(false);
      return undefined;
    }

    let cancelled = false;
    setFetching(true);
    setApiUnavailable(false);

    getGlobalLeaderboard({ limit: fetchLimit })
      .then((res) => {
        if (cancelled) return;
        setEntries(normalize(res?.data?.data?.leaderboard || res?.data?.leaderboard || [], currentUserId));
      })
      .catch(() => {
        if (cancelled) return;
        setEntries([]);
        setApiUnavailable(true);
      })
      .finally(() => {
        if (!cancelled) setFetching(false);
      });

    return () => { cancelled = true; };
  }, [loading, isGuest, currentUserId, fetchLimit]);

  const { rows, userRank } = useMemo(() => rankEntries(entries, metric, showLimit), [entries, metric, showLimit]);

  return {
    user,
    userStats,
    isGuest,
    apiUnavailable,
    loading: loading || fetching,
    rows,
    userRank,
    live: !isGuest && !apiUnavailable && rows.length > 0,
  };
}
