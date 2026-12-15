import React, { useContext, useMemo, useState } from 'react';
import { Link } from '../../router';
import { UserContext } from '../../context/UserContext';
import { ALL_LESSONS, getCompletedLessonKeys, LESSON_MODULES } from '../../data/lessonCatalog';
import SoundManager from '../../utils/SoundManager';
import { DeviceArt, DeviceDefs, Icon, LESSON_ART } from '../dashboard/DashboardArt';
import '../../styles/ui/LearningPaths.css';

const LEVEL_FILTERS = [
  { id: 'all', label: 'All levels' },
  { id: 'foundational', label: 'Foundational' },
  { id: 'intermediate', label: 'Intermediate' },
];

const playClick = () => SoundManager.play('click');

function Bar({ label, value, max }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div
      className="nq-paths__bar"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

function LessonRow({ lesson, index, state }) {
  const status = state === 'done' ? 'Completed' : state === 'now' ? 'Up next' : 'Not started';
  const action = state === 'done' ? 'Review lesson' : state === 'now' ? 'Continue lesson' : 'Open lesson';
  return (
    <li className={`nq-paths__lesson is-${state}`} aria-current={state === 'now' ? 'step' : undefined}>
      <span className="nq-paths__node" aria-hidden="true">
        <DeviceArt name={LESSON_ART[lesson.key]} />
        {state === 'done' && <span className="nq-paths__check"><Icon name="check" /></span>}
      </span>
      <div className="nq-paths__lesson-body">
        <p className="nq-paths__lesson-n">
          <span className="nq-paths__mono">{lesson.moduleId}.{index}</span>
          <span className="nq-paths__status"> · {status}</span>
        </p>
        <h3>{lesson.title}</h3>
        <p className="nq-paths__lesson-d">{lesson.description}</p>
        <p className="nq-paths__lesson-meta">
          <span className="nq-paths__mono">{lesson.duration}</span>
          <span>{lesson.difficulty}</span>
          <span className="nq-paths__mono nq-paths__xp">+{lesson.xpReward} XP</span>
        </p>
        <div className="nq-paths__lesson-actions">
          <Link
            to={lesson.path}
            className={`nq-paths__open${state === 'now' ? ' is-primary' : ''}`}
            onClick={playClick}
          >
            {action}<span className="nq-paths__sr">: {lesson.title}</span>
            <Icon name="arrow" />
          </Link>
          {lesson.relatedGame && (
            <Link to={`/dashboard/${lesson.relatedGame.slug}`} className="nq-paths__drill" onClick={playClick}>
              <span className="nq-paths__drill-k">Practice:</span> {lesson.relatedGame.label}
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

export default function LearningPaths() {
  const { user, userStats } = useContext(UserContext);
  const [expandedModules, setExpandedModules] = useState(() =>
    Object.fromEntries(LESSON_MODULES.map((m) => [m.id, true]))
  );
  const [levelFilter, setLevelFilter] = useState('all');

  const completedKeys = useMemo(
    () =>
      new Set([
        ...getCompletedLessonKeys(user?.id),
        ...(Array.isArray(userStats?.completedLessons) ? userStats.completedLessons : []),
      ]),
    [user?.id, userStats?.completedLessons]
  );

  const total = ALL_LESSONS.length;
  const completedCount = ALL_LESSONS.filter((l) => completedKeys.has(l.key)).length;
  const percent = total ? Math.round((completedCount / total) * 100) : 0;
  const nextLesson = ALL_LESSONS.find((l) => !completedKeys.has(l.key)) || null;
  const state = !nextLesson ? 'complete' : completedCount > 0 ? 'returning' : 'first';

  const nextModule = nextLesson && LESSON_MODULES.find((m) => m.id === nextLesson.moduleId);
  const nextIndex = nextModule ? nextModule.lessons.findIndex((l) => l.key === nextLesson.key) + 1 : 0;

  const hero = {
    first: {
      cta: 'Start first lesson',
      to: nextLesson?.path,
      context: `${total} lessons across ${LESSON_MODULES.length} modules, from network fundamentals to switching and dynamic routing. Every lesson pairs with a practice drill.`,
      pip: 'Start with the basics!',
    },
    returning: {
      cta: 'Continue lesson',
      to: nextLesson?.path,
      context: `You have finished ${completedCount} of ${total} lessons. Pick up where you left off.`,
      pip: `${percent}% of the way there!`,
    },
    complete: {
      cta: 'Review first lesson',
      to: ALL_LESSONS[0]?.path,
      context: `You finished all ${total} lessons. Review any lesson or keep your recall sharp with its practice drill.`,
      pip: 'Every lesson done. Nice work!',
    },
  }[state];

  const visibleModules = useMemo(() => {
    if (levelFilter === 'all') return LESSON_MODULES;
    return LESSON_MODULES.filter((m) => m.skillLevel.toLowerCase() === levelFilter);
  }, [levelFilter]);

  const toggleModule = (id) => setExpandedModules((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="nq-paths" data-state={state}>
      <DeviceDefs />
      <header className="nq-paths__mast">
        <div className="nq-paths__in nq-paths__hero">
          <div className="nq-paths__copy">
            <p className="nq-paths__eyebrow">Learning paths</p>
            <h1 className="nq-paths__title">Your networking path</h1>
            <p className="nq-paths__context">{hero.context}</p>

            <div className="nq-paths__overall">
              <Bar label="Curriculum progress" value={completedCount} max={total} />
              <p className="nq-paths__overall-label">
                <span className="nq-paths__mono">{completedCount}/{total}</span> lessons
                <span aria-hidden="true"> · </span>
                <span className="nq-paths__mono">{percent}%</span> complete
              </p>
            </div>

            <div className="nq-paths__actions">
              {hero.to && (
                <Link to={hero.to} className="nq-paths__cta" onClick={playClick}>
                  {hero.cta}
                  <Icon name="arrow" />
                </Link>
              )}
              {nextLesson && (
                <p className="nq-paths__up-next">
                  Up next: <span className="nq-paths__mono">{nextLesson.moduleId}.{nextIndex}</span> {nextLesson.title}
                </p>
              )}
            </div>
          </div>
          <div className="nq-paths__pip">
            <span className="nq-paths__glow" aria-hidden="true" />
            <img src="/pip/pip-reading.webp" width="300" height="300" alt="Pip, the NetQuest router mascot, reading a networking book" />
            <p className="nq-paths__talk" aria-hidden="true">{hero.pip}</p>
          </div>
        </div>
      </header>

      <div className="nq-paths__in nq-paths__body">
        <div className="nq-paths__filters" role="group" aria-label="Filter modules by level">
          {LEVEL_FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={levelFilter === f.id} onClick={() => setLevelFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>

        {visibleModules.map((mod) => {
          const modDone = mod.lessons.filter((l) => completedKeys.has(l.key)).length;
          const isExpanded = Boolean(expandedModules[mod.id]);
          const headingId = `nq-paths-module-${mod.id}`;
          const listId = `nq-paths-lessons-${mod.id}`;
          return (
            <section key={mod.id} className="nq-paths__module" aria-labelledby={headingId}>
              <div className="nq-paths__module-head">
                <div className="nq-paths__module-copy">
                  <p className="nq-paths__module-eyebrow">
                    Module {mod.id} · {mod.skillLevel} · <span className="nq-paths__mono nq-paths__xp">+{mod.xpReward} XP</span>
                  </p>
                  <h2 id={headingId}>{mod.title}</h2>
                  <p className="nq-paths__module-d">{mod.description}</p>
                </div>
                <div className="nq-paths__module-progress">
                  <Bar label={`${mod.title} progress`} value={modDone} max={mod.lessons.length} />
                  <span>
                    <span className="nq-paths__mono">{modDone} of {mod.lessons.length}</span> lessons
                  </span>
                  <button
                    type="button"
                    className="nq-paths__toggle"
                    aria-expanded={isExpanded}
                    aria-controls={listId}
                    onClick={() => toggleModule(mod.id)}
                  >
                    {isExpanded ? 'Hide lessons' : 'Show lessons'}{' '}
                    <span className="nq-paths__sr">for {mod.title}</span>
                  </button>
                </div>
              </div>

              {isExpanded && (
                <ol className="nq-paths__lessons" id={listId}>
                  {mod.lessons.map((lesson, i) => {
                    const lessonState = completedKeys.has(lesson.key)
                      ? 'done'
                      : nextLesson?.key === lesson.key
                        ? 'now'
                        : 'ahead';
                    return <LessonRow key={lesson.key} lesson={lesson} index={i + 1} state={lessonState} />;
                  })}
                </ol>
              )}
            </section>
          );
        })}

        <section className="nq-paths__roadmap" aria-labelledby="nq-paths-roadmap">
          <h2 id="nq-paths-roadmap">Upcoming modules</h2>
          <p>Network Security Fundamentals and Cloud Architecture units will unlock here as their lessons are authored.</p>
        </section>
      </div>
    </div>
  );
}
