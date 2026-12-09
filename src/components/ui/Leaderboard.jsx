import React, { useContext, useEffect, useMemo, useState } from 'react';
import { UserContext } from '../../context/UserContext';
import { getGlobalLeaderboard } from '../../services/api';
import { formatNumber, getLevelProgress, getRankTitle } from '../../utils/progression';
import { Badge, EmptyState, LoadingState, StatTile, Surface, Tabs } from '../foundations/Primitives';
import '../../styles/ui/Leaderboard.css';

const TAB_ITEMS = [
  { id: 'xp', label: 'XP' },
  { id: 'streak', label: 'Streak' },
  { id: 'level', label: 'Level' },
];

export default function Leaderboard({ minimized = false }) {
  const { user, userStats, loading } = useContext(UserContext);
  const [entries, setEntries] = useState([]);
  const [activeTab, setActiveTab] = useState('xp');
  const [fetching, setFetching] = useState(false);
  const [apiUnavailable, setApiUnavailable] = useState(false);

  const isGuest = !user || Boolean(user.isGuest);
  const currentUserId = user?.id || user?._id;
  const personalXP = Number(userStats?.totalXP) || 0;
  const levelProgress = getLevelProgress(personalXP);
  const personalStreak = Number(userStats?.currentStreak) || 0;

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

    getGlobalLeaderboard({ limit: minimized ? 5 : 25 })
      .then((res) => {
        if (cancelled) return;
        const list = res?.data?.data?.leaderboard || res?.data?.leaderboard || [];
        const normalized = Array.isArray(list)
          ? list.map((entry) => {
              const xp = Number(entry.totalXP ?? entry.xp) || 0;
              return {
                id: String(entry.userId || entry._id || entry.username || Math.random()),
                name: entry.displayName || entry.username || 'Operator',
                xp,
                streak: Number(entry.currentStreak ?? entry.streak) || 0,
                level: Number(entry.level) || getLevelProgress(xp).level,
                current: Boolean(currentUserId && String(entry.userId) === String(currentUserId)),
              };
            })
          : [];
        setEntries(normalized);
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
  }, [loading, isGuest, currentUserId, minimized]);

  const { sortedRows, userRank } = useMemo(() => {
    if (entries.length === 0) return { sortedRows: [], userRank: null };
    const sorted = [...entries].sort((a, b) => (
      activeTab === 'xp'
        ? b.xp - a.xp
        : activeTab === 'streak'
          ? b.streak - a.streak || b.xp - a.xp
          : b.level - a.level || b.xp - a.xp
    ));
    const rankIndex = sorted.findIndex((entry) => entry.current);
    const limit = minimized ? 3 : 25;
    return {
      sortedRows: sorted.slice(0, limit),
      userRank: rankIndex >= 0 ? rankIndex + 1 : null,
    };
  }, [entries, activeTab, minimized]);

  if (loading || fetching) {
    return (
      <Surface padding="lg">
        <LoadingState label="Loading leaderboard..." />
      </Surface>
    );
  }

  const hasLiveRankings = !isGuest && !apiUnavailable && sortedRows.length > 0;
  const statusReason = isGuest
    ? 'You are currently using guest mode. Sign in and connect to the backend to appear on and view global rankings.'
    : apiUnavailable
      ? 'Could not reach the backend leaderboard service. Global rankings populate when connected to the backend.'
      : 'No global rankings have been recorded yet. Complete missions while connected to the backend to populate the board.';

  return (
    <div style={{ display: 'grid', gap: 'var(--space-5)' }}>
      <Surface padding="md" style={{ display: 'grid', gap: 'var(--space-4)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
          <div>
            <span className="nq-eyebrow">Your standing</span>
            <h2 style={{ marginTop: 'var(--space-1)', fontSize: 'var(--font-size-lg)' }}>
              {user?.displayName || user?.username || 'Personal summary'}
            </h2>
          </div>
          {hasLiveRankings && userRank ? (
            <Badge tone="info">Global rank #{userRank}</Badge>
          ) : (
            <Badge tone="neutral">{isGuest ? 'Guest session' : apiUnavailable ? 'Backend offline' : 'No entries yet'}</Badge>
          )}
        </div>

        <div className="nq-dashboard__stats">
          <StatTile label="Total XP" value={formatNumber(personalXP)} detail={`${levelProgress.current} / ${levelProgress.required} to next level`} tone="xp" />
          <StatTile label="Level" value={levelProgress.level} detail={getRankTitle(levelProgress.level)} />
          <StatTile label="Day streak" value={`${personalStreak} day${personalStreak === 1 ? '' : 's'}`} detail={personalStreak ? 'Active learning streak' : 'Complete a mission today'} tone="streak" />
        </div>
      </Surface>

      <Surface padding="md" style={{ display: 'grid', gap: 'var(--space-4)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
          <div>
            <span className="nq-eyebrow">Global standings</span>
            <h2 style={{ marginTop: 'var(--space-1)', fontSize: 'var(--font-size-lg)' }}>Rankings</h2>
          </div>
          {hasLiveRankings && (
            <Tabs label="Sort leaderboard by" items={TAB_ITEMS} activeId={activeTab} onChange={setActiveTab} />
          )}
        </div>

        {hasLiveRankings ? (
          <div className="leaderboard-table" role="region" aria-label="Global leaderboard rankings">
            <div className="leaderboard-row header">
              <div className="rank-cell">Rank</div>
              <div className="name-cell">Operator</div>
              <div className="score-cell">{activeTab === 'xp' ? 'XP' : activeTab === 'streak' ? 'Streak' : 'Level'}</div>
            </div>
            {sortedRows.map((entry, index) => (
              <div key={entry.id} className={`leaderboard-row ${entry.current ? 'current-user' : ''}`}>
                <div className="rank-cell" data-technical>#{index + 1}</div>
                <div className="name-cell">{entry.current ? `${entry.name} (You)` : entry.name}</div>
                <div className="score-cell" data-technical>
                  {activeTab === 'xp' ? formatNumber(entry.xp) : activeTab === 'streak' ? `${entry.streak}d` : `L${entry.level}`}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="Global rankings are not available">
            {statusReason}
          </EmptyState>
        )}
      </Surface>
    </div>
  );
}
