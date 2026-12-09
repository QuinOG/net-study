import React, { useContext, useEffect, useMemo, useState } from 'react';
import { FiArrowRight } from 'react-icons/fi';
import { UserContext } from '../../context/UserContext';
import { getGlobalLeaderboard } from '../../services/api';
import { formatNumber, getLevelProgress } from '../../utils/progression';
import { Badge, ButtonLink, EmptyState, LoadingState, StatTile, Surface, Tabs } from '../foundations/Primitives';

const tabItems = [{ id: 'xp', label: 'XP' }, { id: 'streak', label: 'Streak' }, { id: 'level', label: 'Level' }];

export default function CompactLeaderboard() {
  const { user, userStats, loading } = useContext(UserContext);
  const [activeTab, setActiveTab] = useState('xp');
  const [entries, setEntries] = useState([]);
  const [fetching, setFetching] = useState(false);
  const [apiUnavailable, setApiUnavailable] = useState(false);

  const isGuest = !user || Boolean(user.isGuest);
  const currentUserId = user?.id || user?._id;
  const personalXP = Number(userStats?.totalXP) || 0;
  const personalLevel = getLevelProgress(personalXP).level;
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

    getGlobalLeaderboard({ limit: 10 })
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
  }, [loading, isGuest, currentUserId]);

  const { rows, userRank } = useMemo(() => {
    if (entries.length === 0) return { rows: [], userRank: null };
    const sorted = [...entries].sort((a, b) => (
      activeTab === 'xp'
        ? b.xp - a.xp
        : activeTab === 'streak'
          ? b.streak - a.streak || b.xp - a.xp
          : b.level - a.level || b.xp - a.xp
    ));
    const idx = sorted.findIndex((player) => player.current);
    return { rows: sorted.slice(0, 3), userRank: idx >= 0 ? idx + 1 : null };
  }, [activeTab, entries]);

  if (loading || fetching) {
    return (
      <Surface className="nq-compact-board" padding="sm">
        <LoadingState label="Loading leaderboard…" />
      </Surface>
    );
  }

  const valueLabel = activeTab === 'xp' ? 'XP' : activeTab === 'streak' ? 'days' : 'level';
  const showLiveRankings = !isGuest && !apiUnavailable && rows.length > 0;
  const offlineMessage = isGuest
    ? 'You are in guest mode. Sign in and connect to the backend to view global rankings.'
    : apiUnavailable
      ? 'Leaderboard service is currently offline. Global rankings populate when connected to the backend.'
      : 'No ranked players yet. Global rankings populate once players complete missions while connected to the backend.';

  return (
    <Surface className="nq-compact-board" padding="md">
      <div className="nq-compact-board__header">
        <div>
          <span className="nq-eyebrow">Community signal</span>
          <h2>Leaderboard</h2>
        </div>
        {showLiveRankings && userRank ? (
          <Badge tone="info">Your rank: #{userRank}</Badge>
        ) : (
          <Badge tone="neutral">{isGuest ? 'Guest session' : apiUnavailable ? 'Offline' : 'Awaiting rankings'}</Badge>
        )}
      </div>

      {showLiveRankings ? (
        <>
          <Tabs label="Leaderboard metric" items={tabItems} activeId={activeTab} onChange={setActiveTab} />
          <ol className="nq-compact-board__list" aria-label={`Top players by ${activeTab}`}>
            {rows.map((player, index) => (
              <li key={player.id} className={player.current ? 'nq-compact-board__current' : undefined}>
                <span className="nq-compact-board__rank" data-rank={index + 1} data-technical>{index + 1}</span>
                <strong>{player.current ? `${player.name} (You)` : player.name}</strong>
                <span className="nq-compact-board__score" data-technical>
                  {activeTab === 'xp' ? formatNumber(player.xp) : activeTab === 'streak' ? player.streak : player.level}{' '}
                  <small>{valueLabel}</small>
                </span>
                <span className="nq-compact-board__change" data-technical>L{player.level}</span>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <>
          <div className="nq-dashboard__stats" aria-label="Your personal progress summary">
            <StatTile label="Your XP" value={formatNumber(personalXP)} tone="xp" />
            <StatTile label="Level" value={personalLevel} />
            <StatTile label="Streak" value={personalStreak} detail={personalStreak === 1 ? 'day active' : 'days active'} tone="streak" />
          </div>
          <EmptyState title="Global rankings unavailable">{offlineMessage}</EmptyState>
        </>
      )}

      <ButtonLink to="/dashboard/stats" variant="quiet" size="sm">
        View full leaderboard <FiArrowRight aria-hidden="true" />
      </ButtonLink>
    </Surface>
  );
}
