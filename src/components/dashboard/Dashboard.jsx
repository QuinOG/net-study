import React, { useContext, useMemo, useRef, useState } from 'react';
import { Link } from '../../router';
import { UserContext } from '../../context/UserContext';
import { ALL_LESSONS, LESSON_MODULES, getCompletedLessonKeys } from '../../data/lessonCatalog';
import SoundManager from '../../utils/SoundManager';
import { formatNumber, getLevelProgress, getRankTitle } from '../../utils/progression';
import {
  CAREER_GOALS,
  computeDailyQuests,
  computeDomainMastery,
  getCareerGoal,
  getSavedCareerGoalId,
  getWeeklyActivityStrip,
  saveCareerGoalId,
} from '../../utils/gamification';
import CompactLeaderboard from './CompactLeaderboard';
import { DeviceArt, DeviceDefs, Icon, LESSON_ART } from './DashboardArt';
import '../../styles/dashboard/Dashboard.css';
import '../../styles/dashboard/DashboardHome.css';

const missions = [
  { slug: 'port', title: 'Port Number Game', description: 'Match common networking ports with their services.', category: 'Network services', group: 'core', difficulty: 'Beginner', duration: '3-5 min', tint: '#e3f5ef' },
  { slug: 'protocol', title: 'Protocol Matcher', description: 'Connect networking protocols with their core functions.', category: 'Protocols', group: 'core', difficulty: 'Beginner', duration: '4-6 min', tint: '#e1f8ec' },
  { slug: 'subnet', title: 'Subnetting Challenge', description: 'Calculate network ranges and broadcast addresses.', category: 'Addressing', group: 'core', difficulty: 'Intermediate', duration: '5-8 min', tint: '#e6f1fd' },
  { slug: 'acronym', title: 'Tech Acronym Quiz', description: 'Decode the terminology used across networking and IT.', category: 'Terminology', group: 'core', difficulty: 'Beginner', duration: '3-5 min', tint: '#fdeee7' },
  { slug: 'command', title: 'Command Line Challenge', description: 'Practice essential commands across systems and devices.', category: 'Operations', group: 'core', difficulty: 'Intermediate', duration: '5-8 min', tint: '#e8f0ee' },
  { slug: 'network-topology', title: 'Network Topology', description: 'Build and analyze common network arrangements.', category: 'Architecture', group: 'preview', difficulty: 'Intermediate', duration: '5-8 min', tint: '#efebfd', preview: true },
  { slug: 'firewall-rules', title: 'Firewall Rules', description: 'Configure access controls for realistic traffic scenarios.', category: 'Security', group: 'preview', difficulty: 'Advanced', duration: '6-10 min', tint: '#fdeee7', preview: true },
  { slug: 'encryption-challenge', title: 'Encryption Challenge', description: 'Identify and work with common cryptographic methods.', category: 'Security', group: 'preview', difficulty: 'Advanced', duration: '5-8 min', tint: '#fdf5df', preview: true },
];

const ROUTE_SIZE = 5;

function readBestScore(slug, user, userStats) {
  const recorded = Number(userStats?.bestScores?.[slug]) || 0;
  if (recorded > 0) return recorded;
  const userKey = user?.id || user?.guestId || 'guest';
  const legacyKeys = {
    port: `portGameStats_${userKey}`,
    protocol: `protocolGameStats_${userKey}`,
    acronym: `acronymQuizStats_${userKey}`,
    subnet: 'subnettingGameStats',
    command: 'commandLineStats',
  };
  const key = legacyKeys[slug];
  if (!key) return 0;
  try {
    return Number(JSON.parse(localStorage.getItem(key) || 'null')?.bestScore) || 0;
  } catch {
    return 0;
  }
}

function prefersReducedMotion() {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

function lessonPosition(lesson) {
  const mod = LESSON_MODULES.find((m) => m.id === lesson.moduleId);
  const index = mod ? mod.lessons.findIndex((l) => l.key === lesson.key) + 1 : Number(lesson.id) || 1;
  return { moduleTitle: mod?.title || '', index, count: mod?.lessons.length || 1 };
}

// Five consecutive lessons around the next one. With every lesson done, the last five.
function routeWindow(nextIndex) {
  const anchor = nextIndex < 0 ? ALL_LESSONS.length : nextIndex;
  const start = Math.max(0, Math.min(anchor - 1, ALL_LESSONS.length - ROUTE_SIZE));
  return ALL_LESSONS.slice(start, start + ROUTE_SIZE);
}

// Cable through the stop centres of a 1000 x 100 box, alternating above and below the midline.
function cablePath(count, upTo) {
  const step = 1000 / count;
  const x = (k) => step * k + step / 2;
  let d = `M${x(0)} 50`;
  for (let k = 1; k <= Math.min(upTo, count - 1); k += 1) {
    d += k === 1
      ? `C${x(0) + step / 4} 18 ${x(1) - step / 4} 18 ${x(1)} 50`
      : `S${x(k) - step / 4} ${k % 2 === 0 ? 82 : 18} ${x(k)} 50`;
  }
  return d;
}

function LessonRoute({ stops, completed, nextKey }) {
  const nowIndex = stops.findIndex((l) => l.key === nextKey);
  const doneUpTo = nowIndex < 0 ? stops.length - 1 : nowIndex;
  const progress = stops.length > 1 ? Math.round((doneUpTo / (stops.length - 1)) * 100) : 100;
  return (
    <nav className="nq-dash__route" aria-label="Your lesson route">
      <svg className="nq-dash__cable" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={cablePath(stops.length, stops.length - 1)} className="nq-dash__cable-rest" />
        {doneUpTo > 0 && <path d={cablePath(stops.length, doneUpTo)} className="nq-dash__cable-done" />}
      </svg>
      <ol style={{ '--nqd-cols': stops.length, '--nqd-p': `${progress}%` }}>
        {stops.map((lesson) => {
          const { index } = lessonPosition(lesson);
          const state = lesson.key === nextKey ? 'now' : completed.has(lesson.key) ? 'done' : 'ahead';
          const status = state === 'done' ? 'Completed, review' : state === 'now' ? 'Up next' : 'Not started';
          return (
            <li key={lesson.key} className={`is-${state}`}>
              <Link
                to={lesson.path}
                className="nq-dash__stop"
                aria-label={`Module ${lesson.moduleId}, lesson ${index}: ${lesson.title}. ${status}`}
                aria-current={state === 'now' ? 'step' : undefined}
                onClick={() => SoundManager.play('click')}
              >
                <span className="nq-dash__node">
                  <DeviceArt name={LESSON_ART[lesson.key]} />
                  {state === 'done' && <span className="nq-dash__check"><Icon name="check" /></span>}
                </span>
                <span className="nq-dash__stop-n">
                  {lesson.moduleId}.{index}
                  {state === 'now' && <span className="nq-dash__stop-next"> · up next</span>}
                </span>
                <span className="nq-dash__stop-t">{lesson.title}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function ShelfItem({ mission, bestScore, goalMatch, order }) {
  const label = `${mission.title}. ${mission.category}${mission.preview ? ', preview lab' : ''}${goalMatch ? ', matches your goal' : ''}. ${bestScore ? `Best score ${formatNumber(bestScore)}` : 'Not played yet'}. ${mission.duration}. Start mission`;
  return (
    <li>
      <Link
        to={`/dashboard/${mission.slug}`}
        className="nq-dash__item"
        style={{ animationDelay: `${order * 30}ms` }}
        aria-label={label}
        onClick={() => SoundManager.play('click')}
      >
        <span className="nq-dash__art" style={{ '--nqd-tint': mission.tint }}>
          <DeviceArt name={mission.slug} />
        </span>
        <span className="nq-dash__item-title">{mission.title}</span>
        <span className="nq-dash__item-sub">
          {mission.category}
          {goalMatch && <em className="nq-dash__goal-tag"> · Goal</em>}
          {mission.preview && ' · Preview'}
        </span>
        <span className="nq-dash__best">
          {bestScore ? (
            <>
              <span className="nq-dash__meter" aria-hidden="true"><i style={{ width: `${Math.min(100, bestScore / 10)}%` }} /></span>
              <b className="nq-dash__mono">{formatNumber(bestScore)}</b>
            </>
          ) : (
            <span className="nq-dash__new">Not played</span>
          )}
        </span>
      </Link>
    </li>
  );
}

function Bar({ label, value, max, tone }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div className={`nq-dash__bar${tone ? ` nq-dash__bar--${tone}` : ''}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function Dashboard() {
  const { user, userStats } = useContext(UserContext);
  const [goalId, setGoalId] = useState(getSavedCareerGoalId);
  const [missionFilter, setMissionFilter] = useState('all');
  const goalsHeadingRef = useRef(null);
  const goalPickerRef = useRef(null);

  const activeGoal = getCareerGoal(goalId);
  const progress = getLevelProgress(userStats?.totalXP || 0);
  const streak = userStats?.currentStreak || 0;
  const shields = typeof userStats?.streakShields === 'number' ? userStats.streakShields : 1;
  const displayName = user?.displayName || user?.username || 'Explorer';

  const handleSelectGoal = (nextId) => {
    setGoalId(nextId);
    saveCareerGoalId(nextId);
    SoundManager.play('click');
  };

  const completedLessonKeys = useMemo(
    () =>
      new Set([
        ...getCompletedLessonKeys(user?.id),
        ...(Array.isArray(userStats?.completedLessons) ? userStats.completedLessons : []),
      ]),
    [user?.id, userStats?.completedLessons]
  );

  const nextIndex = ALL_LESSONS.findIndex((lesson) => !completedLessonKeys.has(lesson.key));
  const nextLesson = nextIndex >= 0 ? ALL_LESSONS[nextIndex] : null;
  const prevLesson = nextIndex > 0 ? ALL_LESSONS[nextIndex - 1] : null;
  const goalMission = missions.find(
    (m) => activeGoal.focusSlugs.includes(m.slug) && readBestScore(m.slug, user, userStats) === 0
  );
  const nextMission = goalMission || missions.find((m) => readBestScore(m.slug, user, userStats) === 0) || missions[0];

  const hasLessonHistory = completedLessonKeys.size > 0;
  const isFirstVisit = !hasLessonHistory && !(Number(userStats?.totalXP) > 0) && !(Number(userStats?.gamesPlayed) > 0);
  const welcome = isFirstVisit ? `Welcome to NetQuest, ${displayName}` : `Welcome back, ${displayName}`;

  let hero;
  if (nextLesson) {
    const pos = lessonPosition(nextLesson);
    hero = {
      state: hasLessonHistory ? 'returning' : 'first',
      eyebrow: `Module ${nextLesson.moduleId} · ${pos.moduleTitle}`,
      title: nextLesson.title,
      context: prevLesson && completedLessonKeys.has(prevLesson.key)
        ? `You finished ${prevLesson.title}. ${nextLesson.description}`
        : nextLesson.description,
      to: nextLesson.path,
      cta: hasLessonHistory ? 'Continue lesson' : 'Start first lesson',
      meta: [nextLesson.duration, `+${nextLesson.xpReward} XP`],
      pip: hasLessonHistory ? 'Pick up where you left off!' : 'Hi, I’m Pip! Start here.',
    };
  } else {
    hero = {
      state: 'complete',
      eyebrow: `All ${ALL_LESSONS.length} lessons complete · ${activeGoal.shortLabel}`,
      title: nextMission.title,
      context: `${nextMission.description} Keep your recall sharp with a practice drill.`,
      to: `/dashboard/${nextMission.slug}`,
      cta: 'Start practice',
      meta: [nextMission.duration, nextMission.difficulty],
      pip: 'Every lesson done. Nice work!',
    };
  }

  const domainMastery = useMemo(
    () => computeDomainMastery((slug) => readBestScore(slug, user, userStats), completedLessonKeys),
    [user, userStats, completedLessonKeys]
  );
  const masteredCount = domainMastery.filter((d) => d.tier === 'Mastered').length;

  const dailyQuests = useMemo(() => computeDailyQuests(userStats), [userStats]);
  const completedQuests = dailyQuests.filter((q) => q.done).length;
  const questXp = dailyQuests.reduce((sum, q) => sum + q.xp, 0);
  const weeklyStrip = useMemo(() => getWeeklyActivityStrip(userStats), [userStats]);

  const filters = [
    { id: 'all', label: 'All', count: missions.length },
    { id: 'goal', label: 'Goal match', count: activeGoal.focusSlugs.length },
    { id: 'core', label: 'Core drills', count: missions.filter((m) => m.group === 'core').length },
    { id: 'preview', label: 'Preview labs', count: missions.filter((m) => m.group === 'preview').length },
  ];

  const visibleMissions = useMemo(() => {
    if (missionFilter === 'goal') return missions.filter((m) => activeGoal.focusSlugs.includes(m.slug));
    if (missionFilter === 'core') return missions.filter((m) => m.group === 'core');
    if (missionFilter === 'preview') return missions.filter((m) => m.group === 'preview');
    return missions;
  }, [missionFilter, activeGoal.focusSlugs]);

  const jumpTo = (target) => {
    const el = target.current;
    if (!el) return;
    el.scrollIntoView?.({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    el.focus({ preventScroll: true });
  };

  const stops = routeWindow(nextIndex);

  return (
    <div className="nq-dash" data-state={hero.state}>
      <DeviceDefs />
      <div className="nq-dash__mast">
        <div className="nq-dash__in">
          <div className="nq-dash__top">
            <div className="nq-dash__hello-row">
              <h1 className="nq-dash__hello">{welcome}</h1>
              <button type="button" className="nq-dash__goal-link" onClick={() => jumpTo(goalPickerRef)}>
                <span aria-hidden="true">· </span>{activeGoal.label} goal<span className="nq-dash__sr">. Change training goal</span>
              </button>
            </div>
            <div className="nq-dash__top-end">
              <button
                type="button"
                className="nq-dash__today"
                aria-label={`${completedQuests} of ${dailyQuests.length} goals done today. Jump to today's goals`}
                onClick={() => jumpTo(goalsHeadingRef)}
              >
                <span className="nq-dash__ticks" aria-hidden="true">
                  {dailyQuests.map((q) => <i key={q.id} className={q.done ? 'is-on' : undefined} />)}
                </span>
                <span><b className="nq-dash__mono">{completedQuests}/{dailyQuests.length}</b> today</span>
              </button>
              <Link
                to="/dashboard/achievements"
                className={`nq-dash__streak${streak ? '' : ' is-zero'}`}
                aria-label={`${streak} day streak. View achievements`}
              >
                <Icon name="flame" />
                <span><span className="nq-dash__mono">{streak}</span> day streak</span>
              </Link>
            </div>
          </div>

          <section className="nq-dash__hero" aria-labelledby="nq-dash-title">
            <div className="nq-dash__copy">
              <p className="nq-dash__eyebrow">{hero.eyebrow}</p>
              <h2 id="nq-dash-title" className="nq-dash__title">{hero.title}</h2>
              <p className="nq-dash__context">{hero.context}</p>
              <div className="nq-dash__actions">
                <Link to={hero.to} className="nq-dash__cta" onClick={() => SoundManager.play('click')}>
                  {hero.cta}
                  <Icon name="arrow" />
                </Link>
                <span className="nq-dash__meta">
                  <span className="nq-dash__mono">{hero.meta[0]}</span>
                  {' · '}
                  <span className={`nq-dash__mono${hero.meta[1].includes('XP') ? ' nq-dash__xp' : ''}`}>{hero.meta[1]}</span>
                </span>
                <Link to="/dashboard/learning-paths" className="nq-dash__quiet">View full path</Link>
              </div>
            </div>
            <div className="nq-dash__pip">
              <span className="nq-dash__glow" aria-hidden="true" />
              <img src="/pip/pip-reading.webp" width="340" height="340" alt="Pip, the NetQuest router mascot, reading a networking book" />
              <p className="nq-dash__talk" aria-hidden="true">{hero.pip}</p>
            </div>
          </section>
        </div>
      </div>

      <div className="nq-dash__in nq-dash__body">
        <LessonRoute stops={stops} completed={completedLessonKeys} nextKey={nextLesson?.key} />

        <section className="nq-dash__practice" aria-labelledby="nq-dash-library">
          <div className="nq-dash__head">
            <h2 id="nq-dash-library">Practice missions</h2>
            <p>Focused drills for ports, protocols, subnetting and more.</p>
            <div className="nq-dash__tabs" role="group" aria-label="Filter missions">
              {filters.map((f) => (
                <button key={f.id} type="button" aria-pressed={missionFilter === f.id} onClick={() => setMissionFilter(f.id)}>
                  {f.label} <span className="nq-dash__mono">{f.count}</span>
                </button>
              ))}
            </div>
          </div>
          <ul className="nq-dash__shelf" aria-live="polite">
            {visibleMissions.map((mission, i) => (
              <ShelfItem
                key={mission.slug}
                mission={mission}
                order={i}
                bestScore={readBestScore(mission.slug, user, userStats)}
                goalMatch={activeGoal.focusSlugs.includes(mission.slug)}
              />
            ))}
          </ul>
        </section>

        <section className="nq-dash__goals" aria-labelledby="nq-dash-goals">
          <div className="nq-dash__head">
            <h2 id="nq-dash-goals" ref={goalsHeadingRef} tabIndex={-1}>Today’s goals</h2>
            <p>
              {completedQuests} of {dailyQuests.length} done · <span className="nq-dash__mono">+{questXp} XP</span> available
            </p>
          </div>
          <ol className="nq-dash__quests">
            {dailyQuests.map((quest) => (
              <li key={quest.id} className={quest.done ? 'is-done' : undefined}>
                <span className="nq-dash__tick"><Icon name="check" /></span>
                <span className="nq-dash__q">
                  <b>{quest.title}</b>
                  <Bar label={quest.title} value={quest.current} max={quest.target} />
                  <span className="nq-dash__mono">{quest.current}/{quest.target} · +{quest.xp} XP</span>
                </span>
              </li>
            ))}
            <li className="nq-dash__lv">
              <span className="nq-dash__lvn nq-dash__mono" aria-hidden="true">{progress.level}</span>
              <span className="nq-dash__q">
                <b>Level {progress.level} · {getRankTitle(progress.level)}</b>
                <Bar label={`XP toward level ${progress.level + 1}`} value={progress.current} max={progress.required} tone="green" />
                <span className="nq-dash__mono">{progress.current} / {progress.required} XP</span>
              </span>
            </li>
          </ol>

          <div className="nq-dash__goal-picker" ref={goalPickerRef} tabIndex={-1} role="group" aria-label="Training goal">
            <span className="nq-dash__goal-label">Training goal</span>
            <div className="nq-dash__pills">
              {CAREER_GOALS.map((goal) => (
                <button key={goal.id} type="button" aria-pressed={goal.id === goalId} onClick={() => handleSelectGoal(goal.id)}>
                  {goal.shortLabel}
                </button>
              ))}
            </div>
            <p className="nq-dash__goal-why">{activeGoal.why}</p>
          </div>
        </section>

        <div className="nq-dash__below">
          <section className="nq-dash__mastery" aria-labelledby="nq-dash-mastery">
            <div className="nq-dash__head">
              <h2 id="nq-dash-mastery">Skill mastery map</h2>
              <p>{masteredCount} of {domainMastery.length} networking domains mastered. Practice drills and lessons raise each tier.</p>
            </div>
            <ul className="nq-dash__domains">
              {domainMastery.map((domain) => (
                <li key={domain.id}>
                  <Link to={`/dashboard/${domain.slug}`} className="nq-dash__domain" onClick={() => SoundManager.play('click')}>
                    <span className="nq-dash__domain-top">
                      <span className="nq-dash__domain-title">{domain.title}</span>
                      <span className="nq-dash__tier" data-tone={domain.tone}>{domain.tier}</span>
                    </span>
                    <span className="nq-dash__meter" aria-hidden="true"><i style={{ width: `${Math.max(domain.percent, 4)}%` }} data-tone={domain.tone} /></span>
                    <span className="nq-dash__domain-foot">
                      <span className="nq-dash__mono">{domain.percent}%</span>
                      <span>{domain.detail}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <aside className="nq-dash__side" aria-label="Activity and rankings">
            <section className="nq-dash__activity" aria-labelledby="nq-dash-activity">
              <h2 id="nq-dash-activity">Activity</h2>
              <div className="nq-dash__streak-row">
                <span className="nq-dash__flame" aria-hidden="true"><Icon name="flame" /></span>
                <span>
                  <strong className="nq-dash__mono">{streak} day{streak === 1 ? '' : 's'}</strong>
                  <small>Active streak</small>
                </span>
                <span className="nq-dash__shields">
                  <Icon name="shield" /> {shields} shield{shields === 1 ? '' : 's'}
                </span>
              </div>
              <div className="nq-dash__week" aria-label="Last 7 days activity">
                {weeklyStrip.map((day) => (
                  <span
                    key={day.iso}
                    className={`${day.active ? 'is-on' : ''} ${day.isToday ? 'is-today' : ''}`.trim() || undefined}
                    title={`${day.iso}${day.active ? ' (active)' : ''}`}
                  >
                    <i aria-hidden="true" />
                    <b aria-hidden="true">{day.label}</b>
                    <span className="nq-dash__sr">{day.iso}{day.isToday ? ' (today)' : ''}: {day.active ? 'active' : 'no activity'}</span>
                  </span>
                ))}
              </div>
            </section>
            <CompactLeaderboard />
          </aside>
        </div>
      </div>
    </div>
  );
}
