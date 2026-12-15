import React from 'react';
import { formatNumber } from '../../../utils/progression';
import '../../../styles/ui/RankList.css';

const UNIT = { xp: 'XP', streak: 'days', level: 'level' };
const METRIC_NAME = { xp: 'XP', streak: 'streak', level: 'level' };

function scoreFor(entry, metric) {
  if (metric === 'xp') return formatNumber(entry.xp);
  if (metric === 'streak') return entry.streak;
  return entry.level;
}

/** Ranked rows shared by the dashboard board and the full leaderboard page. */
export default function RankList({ rows, metric, size = 'compact', className = '' }) {
  return (
    <ol className={`nq-ranks nq-ranks--${size} ${className}`.trim()} aria-label={`Top players by ${METRIC_NAME[metric]}`}>
      {rows.map((entry, index) => {
        const rank = index + 1;
        return (
          <li key={entry.id} className={`nq-ranks__row${entry.current ? ' is-current' : ''}`} aria-current={entry.current ? 'true' : undefined}>
            <span className="nq-ranks__rank" data-rank={rank} data-technical>
              <span className="nq-ranks__sr">Rank </span>{rank}
            </span>
            <span className="nq-ranks__name">
              <strong>{entry.name}</strong>
              {entry.current && <span className="nq-ranks__you"> (You)</span>}
              {size === 'full' && <small>Level {entry.level}</small>}
            </span>
            <span className="nq-ranks__score" data-technical>
              {scoreFor(entry, metric)} <small>{UNIT[metric]}</small>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
