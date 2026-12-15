import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiInfo } from 'react-icons/fi';
import { formatNumber, getLevelProgress, getRankTitle } from '../../utils/progression';
import { LoadingState, Tabs } from '../foundations/Primitives';
import RankList from './leaderboard/RankList';
import { LEADERBOARD_METRICS, useGlobalLeaderboard } from './leaderboard/useGlobalLeaderboard';
import '../../styles/ui/Leaderboard.css';

/** Curved running lanes behind the scoreboard. Decorative. */
function TrackLanes() {
  return (
    <svg className="nq-board__lanes" viewBox="0 0 640 220" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor">
        {[0, 1, 2, 3, 4, 5].map(lane => {
          const r = 70 + lane * 22;
          return <path key={lane} d={`M0 ${110 - r}H440A${r} ${r} 0 0 1 440 ${110 + r}H0`} strokeWidth="1.5" opacity={0.5 - lane * 0.05} />;
        })}
        <path d="M300 0V220" strokeWidth="3" strokeDasharray="6 6" opacity=".35" />
      </g>
    </svg>
  );
}

export default function Leaderboard({ minimized = false }) {
  const [activeTab, setActiveTab] = useState('xp');
  const { user, userStats, isGuest, apiUnavailable, loading, rows, userRank, live } = useGlobalLeaderboard({
    fetchLimit: minimized ? 5 : 25,
    showLimit: minimized ? 3 : 25,
    metric: activeTab,
  });

  if (loading) {
    return <div className="nq-board"><LoadingState label="Loading leaderboard..." /></div>;
  }

  const personalXP = Number(userStats?.totalXP) || 0;
  const levelProgress = getLevelProgress(personalXP);
  const personalStreak = Number(userStats?.currentStreak) || 0;
  const levelPercent = levelProgress.required > 0 ? Math.min(100, Math.round(levelProgress.current / levelProgress.required * 100)) : 0;
  const ranked = Boolean(live && userRank);
  const standing = ranked
    ? 'Global rank'
    : live ? 'Outside the displayed rankings' : apiUnavailable ? 'Backend offline' : 'No entries yet';
  const playerName = isGuest ? 'Playing as guest' : user?.displayName || user?.username || 'Your progress';
  const statusReason = isGuest
    ? 'Sign in to see the leaderboard and join the rankings.'
    : apiUnavailable
      ? 'Could not reach the backend leaderboard service. Global rankings populate when connected to the backend.'
      : 'No global rankings have been recorded yet. Complete missions while connected to the backend to populate the board.';

  return (
    <div className="nq-board">
      <header className="nq-board__scoreboard">
        <TrackLanes />
        <div className="nq-page__in nq-board__score-in">
          <div className="nq-board__id">
            <h1 className="nq-board__title">Rankings</h1>
            <p className="nq-board__player">{playerName}</p>
          </div>
          {!isGuest && (
            <p className={`nq-board__rank${ranked ? ' is-ranked' : ''}`}>
              <span className="nq-board__rank-label">{standing}</span>
              {ranked && <strong data-technical>#{userRank}</strong>}
            </p>
          )}
          <dl className="nq-board__cells">
            <div className="nq-board__cell">
              <dt>Total XP</dt>
              <dd data-technical>{formatNumber(personalXP)}</dd>
              <dd className="nq-board__cell-note">
                <span className="nq-page__meter nq-page__meter--gold" aria-hidden="true"><span style={{ width: `${levelPercent}%` }} /></span>
                {levelProgress.current} / {levelProgress.required} to next level
              </dd>
            </div>
            <div className="nq-board__cell">
              <dt>Level</dt>
              <dd data-technical>{levelProgress.level}</dd>
              <dd className="nq-board__cell-note">{getRankTitle(levelProgress.level)}</dd>
            </div>
            <div className="nq-board__cell">
              <dt>Day streak</dt>
              <dd data-technical>{personalStreak}</dd>
              <dd className="nq-board__cell-note">{personalStreak ? `${personalStreak === 1 ? 'day' : 'days'} in a row` : 'Complete a mission today'}</dd>
            </div>
          </dl>
        </div>
      </header>

      <div className="nq-page__in nq-page__body">
        <section className="nq-page__section" aria-labelledby="board-rankings-title">
          <div className="nq-page__head">
            <h2 id="board-rankings-title">Top players</h2>
            {live && (
              <div className="nq-page__head-end">
                <Tabs label="Sort leaderboard by" items={LEADERBOARD_METRICS} activeId={activeTab} onChange={setActiveTab} />
              </div>
            )}
          </div>

          {live ? (
            <div role="region" aria-label="Global leaderboard rankings">
              <RankList rows={rows} metric={activeTab} size="full" />
            </div>
          ) : (
            <div className="nq-page__note" role="status">
              <FiInfo aria-hidden="true" />
              <span>
                <strong>Global rankings are not available.</strong> {statusReason}
                <Link className="nq-board__progress-link" to="/dashboard/achievements">View your achievements</Link>
              </span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
