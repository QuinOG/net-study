import React, { useState } from 'react';
import { formatNumber, getLevelProgress } from '../../utils/progression';
import { Link } from '../../router';
import { LoadingState, Tabs } from '../foundations/Primitives';
import RankList from '../ui/leaderboard/RankList';
import { LEADERBOARD_METRICS, useGlobalLeaderboard } from '../ui/leaderboard/useGlobalLeaderboard';

export default function CompactLeaderboard() {
  const [activeTab, setActiveTab] = useState('xp');
  const { userStats, isGuest, apiUnavailable, loading, rows, userRank, live } = useGlobalLeaderboard({ fetchLimit: 10, showLimit: 3, metric: activeTab });

  if (loading) {
    return (
      <section className="nq-compact-board" aria-label="Leaderboard">
        <LoadingState label="Loading leaderboard…" />
      </section>
    );
  }

  const personalXP = Number(userStats?.totalXP) || 0;
  const personalLevel = getLevelProgress(personalXP).level;
  const personalStreak = Number(userStats?.currentStreak) || 0;
  const offlineMessage = isGuest
    ? 'You are in guest mode. Sign in and connect to the backend to view global rankings.'
    : apiUnavailable
      ? 'Leaderboard service is currently offline. Global rankings populate when connected to the backend.'
      : 'No ranked players yet. Global rankings populate once players complete missions while connected to the backend.';

  return (
    <section className="nq-compact-board" aria-labelledby="nq-compact-board-title">
      <div className="nq-compact-board__header">
        <h2 id="nq-compact-board-title">Leaderboard</h2>
        <span className="nq-compact-board__status">
          {live && userRank ? `Your rank: #${userRank}` : isGuest ? 'Guest session' : apiUnavailable ? 'Offline' : 'Awaiting rankings'}
        </span>
      </div>

      {live ? (
        <>
          <Tabs label="Leaderboard metric" items={LEADERBOARD_METRICS} activeId={activeTab} onChange={setActiveTab} />
          <RankList rows={rows} metric={activeTab} size="compact" />
        </>
      ) : (
        <>
          <dl className="nq-compact-board__stats" aria-label="Your personal progress summary">
            <div><dt>Your XP</dt><dd data-technical>{formatNumber(personalXP)}</dd></div>
            <div><dt>Level</dt><dd data-technical>{personalLevel}</dd></div>
            <div><dt>Day streak</dt><dd data-technical>{personalStreak}</dd></div>
          </dl>
          <p className="nq-compact-board__note"><strong>Global rankings unavailable.</strong> {offlineMessage}</p>
        </>
      )}

      <Link to="/dashboard/stats" className="nq-compact-board__more">
        View full leaderboard <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
