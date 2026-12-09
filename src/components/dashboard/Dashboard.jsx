import React, { useContext, useMemo, useState } from 'react';
import {
  FiArrowRight,
  FiBookOpen,
  FiCheck,
  FiCode,
  FiCompass,
  FiLock,
  FiServer,
  FiShare2,
  FiShield,
  FiTerminal,
  FiWifi,
  FiZap,
} from 'react-icons/fi';
import { Link } from '../../router';
import { UserContext } from '../../context/UserContext';
import { ALL_LESSONS, getCompletedLessonKeys } from '../../data/lessonCatalog';
import SoundManager from '../../utils/SoundManager';
import { formatNumber, getLevelProgress } from '../../utils/progression';
import {
  CAREER_GOALS,
  computeDailyQuests,
  computeDomainMastery,
  getCareerGoal,
  getSavedCareerGoalId,
  getWeeklyActivityStrip,
  saveCareerGoalId,
} from '../../utils/gamification';
import { Badge, ButtonLink, SectionHeader, Surface } from '../foundations/Primitives';
import CompactLeaderboard from './CompactLeaderboard';
import '../../styles/dashboard/Dashboard.css';

const missions = [
  { slug: 'port', title: 'Port Number Game', description: 'Match common networking ports with their services.', category: 'Network services', group: 'core', difficulty: 'Beginner', duration: '3-5 min', icon: <FiServer /> },
  { slug: 'protocol', title: 'Protocol Matcher', description: 'Connect networking protocols with their core functions.', category: 'Protocols', group: 'core', difficulty: 'Beginner', duration: '4-6 min', icon: <FiWifi /> },
  { slug: 'subnet', title: 'Subnetting Challenge', description: 'Calculate network ranges and broadcast addresses.', category: 'Addressing', group: 'core', difficulty: 'Intermediate', duration: '5-8 min', icon: <FiCode /> },
  { slug: 'acronym', title: 'Tech Acronym Quiz', description: 'Decode the terminology used across networking and IT.', category: 'Terminology', group: 'core', difficulty: 'Beginner', duration: '3-5 min', icon: <FiBookOpen /> },
  { slug: 'command', title: 'Command Line Challenge', description: 'Practice essential commands across systems and devices.', category: 'Operations', group: 'core', difficulty: 'Intermediate', duration: '5-8 min', icon: <FiTerminal /> },
  { slug: 'network-topology', title: 'Network Topology', description: 'Build and analyze common network arrangements.', category: 'Architecture', group: 'preview', difficulty: 'Intermediate', duration: '5-8 min', icon: <FiShare2 />, preview: true },
  { slug: 'firewall-rules', title: 'Firewall Rules', description: 'Configure access controls for realistic traffic scenarios.', category: 'Security', group: 'preview', difficulty: 'Advanced', duration: '6-10 min', icon: <FiShield />, preview: true },
  { slug: 'encryption-challenge', title: 'Encryption Challenge', description: 'Identify and work with common cryptographic methods.', category: 'Security', group: 'preview', difficulty: 'Advanced', duration: '5-8 min', icon: <FiLock />, preview: true },
];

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

function TopologyGraphic() {
  return (
    <svg className="nq-hero-svg" viewBox="0 0 260 150" fill="none" aria-hidden="true">
      <line x1="38" y1="108" x2="108" y2="46" stroke="var(--color-data-1)" strokeWidth="2" strokeOpacity="0.55" />
      <line x1="108" y1="46" x2="178" y2="92" stroke="var(--color-data-2)" strokeWidth="2" strokeOpacity="0.65" />
      <line x1="178" y1="92" x2="226" y2="44" stroke="var(--color-data-1)" strokeWidth="2" strokeOpacity="0.55" />
      <line x1="38" y1="108" x2="178" y2="92" stroke="var(--color-border-strong)" strokeWidth="1.5" strokeDasharray="4 4" strokeOpacity="0.55" />
      <circle cx="38" cy="108" r="8" fill="var(--color-surface-1)" stroke="var(--color-data-1)" strokeWidth="2.5" />
      <circle cx="108" cy="46" r="10" fill="var(--color-info-bg)" stroke="var(--color-action-primary)" strokeWidth="2.5" />
      <circle cx="108" cy="46" r="4" fill="var(--color-action-primary)" />
      <circle cx="178" cy="92" r="8" fill="var(--color-surface-1)" stroke="var(--color-data-2)" strokeWidth="2.5" />
      <circle cx="226" cy="44" r="7" fill="var(--color-surface-1)" stroke="var(--color-data-1)" strokeWidth="2" />
    </svg>
  );
}

function MissionCard({ mission, bestScore, goalMatch }) {
  return (
    <Surface className="nq-mission-card" padding="md">
      <div className="nq-mission-card__top">
        <span className="nq-mission-card__icon" aria-hidden="true">{mission.icon}</span>
        <div className="nq-mission-card__badges">
          {goalMatch && <Badge tone="xp">Goal match</Badge>}
          {mission.preview && <Badge tone="neutral">Preview</Badge>}
          <Badge tone={mission.difficulty === 'Advanced' ? 'warning' : mission.difficulty === 'Intermediate' ? 'info' : 'success'}>
            {mission.difficulty}
          </Badge>
        </div>
      </div>
      <div className="nq-mission-card__body">
        <span className="nq-eyebrow">{mission.category}</span>
        <h3>{mission.title}</h3>
        <p>{mission.description}</p>
      </div>
      <div className="nq-mission-card__meta">
        <span data-technical>{bestScore ? `BEST ${formatNumber(bestScore)}` : 'READY'}</span>
        <span>{mission.duration}</span>
      </div>
      <ButtonLink to={`/dashboard/${mission.slug}`} size="sm" onClick={() => SoundManager.play('click')}>
        Start mission <FiArrowRight aria-hidden="true" />
      </ButtonLink>
    </Surface>
  );
}

export default function Dashboard() {
  const { user, userStats } = useContext(UserContext);
  const [goalId, setGoalId] = useState(getSavedCareerGoalId);
  const [missionFilter, setMissionFilter] = useState('all');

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

  const nextLesson = ALL_LESSONS.find((lesson) => !completedLessonKeys.has(lesson.key)) || null;
  const goalMission = missions.find(
    (m) => activeGoal.focusSlugs.includes(m.slug) && readBestScore(m.slug, user, userStats) === 0
  );
  const nextMission = goalMission || missions.find((m) => readBestScore(m.slug, user, userStats) === 0) || missions[0];

  const heroRecommendation = nextLesson
    ? {
        eyebrow: `Lesson · Module ${nextLesson.moduleId}`,
        title: nextLesson.title,
        description: nextLesson.description,
        meta: [nextLesson.duration, nextLesson.difficulty, `+${nextLesson.xpReward} XP`],
        to: nextLesson.path,
        cta: completedLessonKeys.size > 0 ? 'Continue lesson' : 'Start next lesson',
      }
    : {
        eyebrow: `${nextMission.category} · ${activeGoal.shortLabel}`,
        title: nextMission.title,
        description: nextMission.description,
        meta: [nextMission.duration, nextMission.difficulty, '+60 XP'],
        to: `/dashboard/${nextMission.slug}`,
        cta: 'Start next mission',
      };

  const domainMastery = useMemo(
    () => computeDomainMastery((slug) => readBestScore(slug, user, userStats), completedLessonKeys),
    [user, userStats, completedLessonKeys]
  );
  const masteredCount = domainMastery.filter((d) => d.tier === 'Mastered').length;

  const dailyQuests = useMemo(() => computeDailyQuests(userStats), [userStats]);
  const completedQuests = dailyQuests.filter((q) => q.done).length;
  const weeklyStrip = useMemo(() => getWeeklyActivityStrip(userStats), [userStats]);

  const visibleMissions = useMemo(() => {
    if (missionFilter === 'goal') return missions.filter((m) => activeGoal.focusSlugs.includes(m.slug));
    if (missionFilter === 'core') return missions.filter((m) => m.group === 'core');
    if (missionFilter === 'preview') return missions.filter((m) => m.group === 'preview');
    return missions;
  }, [missionFilter, activeGoal.focusSlugs]);

  return (
    <div className="nq-dashboard">
      <header className="nq-dashboard__top">
        <div className="nq-dashboard__greeting">
          <span className="nq-eyebrow">Network operations academy</span>
          <h1>Welcome back, {displayName}</h1>
          <p>{activeGoal.why}</p>
        </div>

        <div className="nq-goal-picker" role="group" aria-label="Training goal">
          <span className="nq-goal-picker__label">
            <FiCompass aria-hidden="true" /> Training goal
          </span>
          <div className="nq-goal-picker__pills">
            {CAREER_GOALS.map((goal) => (
              <button
                key={goal.id}
                type="button"
                className={`nq-pill-btn ${goal.id === goalId ? 'is-active' : ''}`}
                aria-pressed={goal.id === goalId}
                onClick={() => handleSelectGoal(goal.id)}
              >
                {goal.shortLabel}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="nq-dashboard__grid">
        <div className="nq-dashboard__main">
          <Surface className="nq-dashboard__continue" padding="lg">
            <div className="nq-dashboard__continue-copy">
              <div className="nq-dashboard__continue-tags">
                <Badge tone="info">Up next</Badge>
                <span className="nq-eyebrow">{heroRecommendation.eyebrow}</span>
              </div>
              <h2>{heroRecommendation.title}</h2>
              <p>{heroRecommendation.description}</p>
              <div className="nq-dashboard__continue-meta">
                {heroRecommendation.meta.map((item) => (
                  <span key={item} data-technical={item.includes('XP') ? '' : undefined}>{item}</span>
                ))}
              </div>
              <div className="nq-dashboard__continue-actions">
                <ButtonLink to={heroRecommendation.to} size="md" onClick={() => SoundManager.play('click')}>
                  {heroRecommendation.cta} <FiArrowRight aria-hidden="true" />
                </ButtonLink>
                <ButtonLink to="/dashboard/learning-paths" variant="secondary" size="md">
                  View full path
                </ButtonLink>
              </div>
            </div>
            <div className="nq-dashboard__network" data-motion="decorative" aria-hidden="true">
              <TopologyGraphic />
            </div>
          </Surface>

          <section className="nq-dashboard__section" aria-labelledby="mastery-title">
            <SectionHeader
              title="Skill mastery map"
              description={`${masteredCount} of ${domainMastery.length} networking domains mastered. Practice drills and lessons raise each tier.`}
              headingId="mastery-title"
            />
            <div className="nq-mastery-grid">
              {domainMastery.map((domain) => (
                <Link
                  key={domain.id}
                  to={`/dashboard/${domain.slug}`}
                  className="nq-mastery-card"
                  onClick={() => SoundManager.play('click')}
                >
                  <div className="nq-mastery-card__top">
                    <span className="nq-mastery-card__title">{domain.title}</span>
                    <Badge tone={domain.tone}>{domain.tier}</Badge>
                  </div>
                  <div className="nq-mastery-card__bar" aria-hidden="true">
                    <span style={{ width: `${Math.max(domain.percent, 4)}%` }} data-tone={domain.tone} />
                  </div>
                  <div className="nq-mastery-card__foot">
                    <span data-technical>{domain.percent}%</span>
                    <span>{domain.detail}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section className="nq-dashboard__section" aria-labelledby="library-title">
            <div className="nq-dashboard__section-bar">
              <SectionHeader
                title="Practice missions"
                description="Focused 3-to-8 minute drills that build recall under real network constraints."
                headingId="library-title"
              />
              <div className="nq-filter-pills" role="group" aria-label="Filter missions">
                {[
                  { id: 'all', label: 'All (8)' },
                  { id: 'goal', label: 'Goal match' },
                  { id: 'core', label: 'Core drills' },
                  { id: 'preview', label: 'Preview labs' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`nq-pill-btn ${missionFilter === tab.id ? 'is-active' : ''}`}
                    aria-pressed={missionFilter === tab.id}
                    onClick={() => setMissionFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="nq-dashboard__library">
              {visibleMissions.map((mission) => (
                <MissionCard
                  key={mission.slug}
                  mission={mission}
                  bestScore={readBestScore(mission.slug, user, userStats)}
                  goalMatch={activeGoal.focusSlugs.includes(mission.slug)}
                />
              ))}
            </div>
          </section>
        </div>

        <aside className="nq-dashboard__rail" aria-label="Daily habits and rankings">
          <Surface padding="md" className="nq-habit-card">
            <div className="nq-habit-card__header">
              <div className="nq-habit-streak">
                <span className="nq-habit-streak__icon" aria-hidden="true"><FiZap /></span>
                <div>
                  <strong data-technical>{streak} day{streak === 1 ? '' : 's'}</strong>
                  <span>Active streak</span>
                </div>
              </div>
              <Badge tone="streak">
                <FiShield aria-hidden="true" /> {shields} shield{shields === 1 ? '' : 's'}
              </Badge>
            </div>
            <div className="nq-week-strip" aria-label="Last 7 days activity">
              {weeklyStrip.map((day) => (
                <div
                  key={day.iso}
                  className={`nq-week-day ${day.active ? 'is-active' : ''} ${day.isToday ? 'is-today' : ''}`}
                  title={`${day.iso}${day.active ? ' (active)' : ''}`}
                >
                  <span className="nq-week-day__dot">{day.active ? <FiCheck aria-hidden="true" /> : null}</span>
                  <span className="nq-week-day__label">{day.label}</span>
                </div>
              ))}
            </div>
            <div className="nq-habit-meta">
              <span>Level {progress.level}</span>
              <span data-technical>{progress.current} / {progress.required} XP</span>
            </div>
          </Surface>

          <Surface padding="md" className="nq-quests-card">
            <div className="nq-quests-card__header">
              <div>
                <h2>Daily quests</h2>
                <p>{completedQuests} of {dailyQuests.length} complete today</p>
              </div>
              <Badge tone="xp">+100 XP</Badge>
            </div>
            <ul className="nq-quests-list">
              {dailyQuests.map((quest) => {
                const pct = Math.round((quest.current / quest.target) * 100);
                return (
                  <li key={quest.id} className={`nq-quest-item ${quest.done ? 'is-done' : ''}`}>
                    <div className="nq-quest-item__top">
                      <span className="nq-quest-item__title">
                        {quest.done && <FiCheck aria-hidden="true" />} {quest.title}
                      </span>
                      <span className="nq-quest-item__xp" data-technical>+{quest.xp} XP</span>
                    </div>
                    <div className="nq-quest-item__bar-row">
                      <div
                        className="nq-quest-item__track"
                        role="progressbar"
                        aria-label={quest.title}
                        aria-valuemin={0}
                        aria-valuemax={quest.target}
                        aria-valuenow={quest.current}
                      >
                        <span style={{ width: `${pct}%` }} className={quest.done ? 'is-done' : ''} />
                      </div>
                      <span className="nq-quest-item__count" data-technical>{quest.current}/{quest.target}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Surface>

          <CompactLeaderboard />
        </aside>
      </div>
    </div>
  );
}
