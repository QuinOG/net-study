import React, { useId, useMemo, useState } from 'react';
import { FiAward, FiCheck, FiCompass, FiLock, FiRadio, FiTarget, FiZap } from 'react-icons/fi';
import { Tabs } from '../foundations/Primitives';
import '../../styles/ui/Achievements.css';

const achievements = [
  ['proto_beginner', 'First signal', 'Complete 5 protocol challenges', 5, 'protocol', FiRadio], ['proto_novice', 'Protocol operator', 'Complete 15 protocol challenges', 15, 'protocol', FiRadio], ['proto_expert', 'Protocol specialist', 'Complete 50 protocol challenges', 50, 'protocol', FiAward], ['proto_master', 'Protocol mastery', 'Complete 100 protocol challenges', 100, 'protocol', FiAward],
  ['port_beginner', 'Port explorer', 'Match 10 ports correctly', 10, 'port', FiCompass], ['port_novice', 'Port navigator', 'Match 30 ports correctly', 30, 'port', FiCompass], ['port_expert', 'Port authority', 'Match 100 ports correctly', 100, 'port', FiAward], ['port_master', 'Port mastery', 'Match 250 ports correctly', 250, 'port', FiAward],
  ['subnet_beginner', 'Subnet starter', 'Complete 5 subnetting challenges', 5, 'subnet', FiTarget], ['subnet_novice', 'Subnet solver', 'Complete 15 subnetting challenges', 15, 'subnet', FiTarget], ['subnet_expert', 'Subnet specialist', 'Complete 30 subnetting challenges', 30, 'subnet', FiAward], ['subnet_master', 'Subnet mastery', 'Complete 75 subnetting challenges', 75, 'subnet', FiAward],
  ['streak_beginner', 'Habit forming', 'Maintain a 3-day streak', 3, 'streak', FiZap], ['streak_novice', 'Connected week', 'Maintain a 7-day streak', 7, 'streak', FiZap], ['streak_expert', 'Dedicated operator', 'Maintain a 14-day streak', 14, 'streak', FiZap], ['streak_master', 'Unstoppable', 'Maintain a 30-day streak', 30, 'streak', FiAward],
].map(([id, name, description, requirement, category, Icon]) => ({ id, name, description, requirement, category, Icon }));
const filters = [{ id: 'all', label: 'All' }, { id: 'earned', label: 'Earned' }, { id: 'in-progress', label: 'In progress' }];
const emptyText = {
  earned: 'No achievements earned yet. Finish a few practice rounds to earn your first one.',
  'in-progress': 'Every achievement is earned. Nothing left in progress.',
};
const progressFor = (stats, category) => ({ protocol: stats?.protocolChallengesCompleted, port: stats?.portsMatchedCorrectly, subnet: stats?.subnettingChallengesCompleted, streak: stats?.currentStreak }[category] || 0);

const SPARKLE = 'M0 -10C1.2 -2.6 2.6 -1.2 10 0C2.6 1.2 1.2 2.6 0 10C-1.2 2.6 -2.6 1.2 -10 0C-2.6 -1.2 -1.2 -2.6 0 -10Z';
const STAR = 'M0 -22L5.6 -7.7L20.9 -6.8L9 2.9L12.9 17.8L0 9.5L-12.9 17.8L-9 2.9L-20.9 -6.8L-5.6 -7.7Z';

/** Dimensional gold medal on two ribbons, drawn for the cabinet header. Decorative. */
function CabinetMedal() {
  const id = useId().replace(/:/g, '');
  const g = name => `${id}-${name}`;
  return (
    <svg className="nq-medal" viewBox="0 0 200 236" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={g('ribbon-l')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0f5b4a" /><stop offset="1" stopColor="#073a30" />
        </linearGradient>
        <linearGradient id={g('ribbon-r')} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b4c3e" /><stop offset="1" stopColor="#052b23" />
        </linearGradient>
        <linearGradient id={g('rim')} x1=".15" y1=".05" x2=".85" y2=".95">
          <stop offset="0" stopColor="#fff1b8" /><stop offset=".32" stopColor="#f6c443" /><stop offset=".7" stopColor="#d8920f" /><stop offset="1" stopColor="#9c6206" />
        </linearGradient>
        <linearGradient id={g('bevel')} x1=".85" y1=".95" x2=".15" y2=".05">
          <stop offset="0" stopColor="#fff0b0" /><stop offset=".45" stopColor="#efb526" /><stop offset="1" stopColor="#a96b08" />
        </linearGradient>
        <radialGradient id={g('face')} cx=".38" cy=".32" r=".8">
          <stop offset="0" stopColor="#ffe68a" /><stop offset=".55" stopColor="#f3b82a" /><stop offset="1" stopColor="#c9850c" />
        </radialGradient>
        <linearGradient id={g('star')} x1=".2" y1="0" x2=".8" y2="1">
          <stop offset="0" stopColor="#fff6cf" /><stop offset=".5" stopColor="#ffd45a" /><stop offset="1" stopColor="#d99510" />
        </linearGradient>
        <radialGradient id={g('glow')} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#ffd866" stopOpacity=".55" /><stop offset="1" stopColor="#ffd866" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="nq-medal__glow" cx="100" cy="160" r="84" fill={`url(#${g('glow')})`} />
      <path d="M44 2H92L120 118L92 128Z" fill={`url(#${g('ribbon-l')})`} />
      <path d="M60 2H72L104 124L96 127Z" fill="#f2c14e" opacity=".9" />
      <path d="M156 2H108L80 118L108 128Z" fill={`url(#${g('ribbon-r')})`} />
      <path d="M140 2H128L96 124L104 127Z" fill="#e2ad2f" opacity=".85" />
      <path d="M44 2H92L94 10H46Z" fill="#000" opacity=".18" />
      <path d="M108 2H156L154 10H106Z" fill="#000" opacity=".22" />
      <circle cx="100" cy="106" r="9" fill="none" stroke={`url(#${g('rim')})`} strokeWidth="5" />
      <circle cx="102" cy="164" r="60" fill="#6b4205" opacity=".25" />
      <circle cx="100" cy="160" r="60" fill={`url(#${g('rim')})`} />
      <circle cx="100" cy="160" r="54" fill="none" stroke="#a96d09" strokeWidth="2.5" strokeDasharray="1.6 4.1" opacity=".7" />
      <circle cx="100" cy="160" r="47" fill={`url(#${g('bevel')})`} />
      <circle cx="100" cy="160" r="41" fill={`url(#${g('face')})`} />
      <circle cx="100" cy="160" r="41" fill="none" stroke="#fff4c4" strokeWidth="1.2" opacity=".55" />
      <path d={STAR} transform="translate(101.5 162)" fill="#8a5500" opacity=".35" />
      <path d={STAR} transform="translate(100 160)" fill={`url(#${g('star')})`} stroke="#b97a0b" strokeWidth="1" strokeLinejoin="round" />
      <path d="M62 136A46 46 0 0 1 112 112" fill="none" stroke="#fffbe6" strokeWidth="5" strokeLinecap="round" opacity=".55" />
      <g className="nq-medal__sparkles" fill="#fff4c2">
        <path d={SPARKLE} transform="translate(168 118) scale(1.15)" />
        <path d={SPARKLE} transform="translate(34 196) scale(.7)" />
        <path d={SPARKLE} transform="translate(176 206) scale(.55)" />
        <path d={SPARKLE} transform="translate(78 140) scale(.5)" />
      </g>
    </svg>
  );
}

export default function AchievementSystem({ userStats }) {
  const [filter, setFilter] = useState('all');
  const items = useMemo(() => achievements.map(item => ({ ...item, progress: progressFor(userStats, item.category), earned: progressFor(userStats, item.category) >= item.requirement })), [userStats]);
  const earned = items.filter(item => item.earned).length;
  const visible = items.filter(item => filter === 'all' || (filter === 'earned' ? item.earned : !item.earned));
  const closest = items.filter(item => !item.earned).sort((a, b) => b.progress / b.requirement - a.progress / a.requirement)[0];
  const streak = userStats?.currentStreak || 0;
  const percent = Math.round(earned / items.length * 100);

  return <div className="nq-awards">
    <header className="nq-awards__cabinet">
      <div className="nq-page__in nq-awards__cabinet-in">
        <CabinetMedal />
        <div className="nq-awards__tally">
          <h1 className="nq-awards__title">Achievements</h1>
          <p className="nq-awards__count">
            <strong data-technical>{earned}</strong>
            <span>of {items.length} earned</span>
          </p>
          <div className="nq-awards__meter">
            <span className="nq-page__meter nq-page__meter--gold" role="progressbar" aria-label="Achievements earned" aria-valuemin="0" aria-valuemax={items.length} aria-valuenow={earned} aria-valuetext={`${earned} / ${items.length}`}>
              <span style={{ width: `${percent}%` }} />
            </span>
            <span data-technical>{percent}% complete</span>
          </div>
          <dl className="nq-awards__facts">
            <div>
              <dt>Next up</dt>
              <dd>{closest ? <>{closest.name} <span>· {closest.requirement - closest.progress} to go</span></> : 'Every medal earned'}</dd>
            </div>
            <div>
              <dt>Streak</dt>
              <dd><span data-technical>{streak}</span> day{streak === 1 ? '' : 's'}</dd>
            </div>
          </dl>
        </div>
      </div>
    </header>

    <div className="nq-page__in nq-page__body">
      <section className="nq-page__section" aria-labelledby="achievement-list-title">
        <div className="nq-page__head">
          <h2 id="achievement-list-title">Collection</h2>
          <div className="nq-page__head-end"><Tabs label="Achievement status" items={filters} activeId={filter} onChange={setFilter} /></div>
        </div>
        {visible.length === 0
          ? <p className="nq-page__note" role="status">{emptyText[filter]}</p>
          : <ul className="nq-awards__list">{visible.map(item => {
            const bounded = Math.min(item.progress, item.requirement);
            const percentDone = Math.round(bounded / item.requirement * 100);
            return <li key={item.id} className={`nq-award ${item.earned ? 'is-earned' : 'is-locked'}`}>
              <span className="nq-award__icon" aria-hidden="true"><item.Icon /></span>
              <div className="nq-award__body">
                <div className="nq-award__top">
                  <h3>{item.name}</h3>
                  <span className="nq-award__state">{item.earned ? <><FiCheck aria-hidden="true" /> Earned</> : <><FiLock aria-hidden="true" /> Locked</>}</span>
                </div>
                <p>{item.description}</p>
                <div className="nq-award__progress">
                  <span className="nq-page__meter" role="progressbar" aria-label={`${item.name} progress`} aria-valuemin="0" aria-valuemax={item.requirement} aria-valuenow={bounded} aria-valuetext={`${bounded} / ${item.requirement}`}>
                    <span style={{ width: `${percentDone}%` }} />
                  </span>
                  <span data-technical>{bounded} / {item.requirement}</span>
                </div>
              </div>
            </li>;
          })}</ul>}
      </section>
    </div>
  </div>;
}
