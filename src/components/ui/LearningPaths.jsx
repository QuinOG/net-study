import React, { useContext, useMemo, useState } from 'react';
import { FiArrowRight, FiBookOpen, FiCheck, FiChevronDown, FiCircle, FiLayers, FiPlay, FiWifi } from 'react-icons/fi';
import { UserContext } from '../../context/UserContext';
import { ALL_LESSONS, getCompletedLessonKeys, LESSON_MODULES } from '../../data/lessonCatalog';
import { Badge, ButtonLink, PageHeader, ProgressBar, SectionHeader, StatTile, Surface } from '../foundations/Primitives';
import '../../styles/ui/LearningPaths.css';

const MODULE_ICONS = {
  '1': <FiWifi />,
  '2': <FiLayers />,
};

export default function LearningPaths() {
  const { user, userStats } = useContext(UserContext);
  const [expandedModules, setExpandedModules] = useState({ '1': true, '2': true });
  const [levelFilter, setLevelFilter] = useState('all');

  const completedKeys = useMemo(
    () =>
      new Set([
        ...getCompletedLessonKeys(user?.id),
        ...(Array.isArray(userStats?.completedLessons) ? userStats.completedLessons : []),
      ]),
    [user?.id, userStats?.completedLessons]
  );

  const completedCount = ALL_LESSONS.filter((l) => completedKeys.has(l.key)).length;
  const overallPercent = ALL_LESSONS.length ? Math.round((completedCount / ALL_LESSONS.length) * 100) : 0;
  const nextLesson = ALL_LESSONS.find((l) => !completedKeys.has(l.key)) || ALL_LESSONS[0];

  const visibleModules = useMemo(() => {
    if (levelFilter === 'all') return LESSON_MODULES;
    return LESSON_MODULES.filter((m) => m.skillLevel.toLowerCase() === levelFilter);
  }, [levelFilter]);

  const toggleModule = (id) => {
    setExpandedModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="nq-paths">
      <PageHeader
        eyebrow="Structured curriculum"
        title="Learning Paths"
        description="Follow a connected progression from network fundamentals to switching and dynamic routing, with a practice drill paired to every unit."
        actions={
          nextLesson && (
            <ButtonLink to={nextLesson.path}>
              {completedCount > 0 ? 'Continue next lesson' : 'Start first lesson'} <FiArrowRight aria-hidden="true" />
            </ButtonLink>
          )
        }
      />

      <section className="nq-paths__summary" aria-label="Curriculum progress summary">
        <StatTile label="Lessons completed" value={`${completedCount} / ${ALL_LESSONS.length}`} detail={`${overallPercent}% of shipped curriculum`} tone="success" />
        <StatTile label="Modules available" value={LESSON_MODULES.length} detail="Fundamentals + Routing & Switching" />
        <StatTile label="Up next" value={nextLesson ? `M${nextLesson.moduleId}.${nextLesson.id}` : 'Complete'} detail={nextLesson ? nextLesson.title : 'All lessons completed'} tone="xp" />
      </section>

      <div className="nq-paths__filters" role="group" aria-label="Filter modules by level">
        {['all', 'foundational', 'intermediate'].map((lvl) => (
          <button
            key={lvl}
            type="button"
            className={`nq-pill-btn ${levelFilter === lvl ? 'is-active' : ''}`}
            aria-pressed={levelFilter === lvl}
            onClick={() => setLevelFilter(lvl)}
          >
            {lvl === 'all' ? 'All levels' : lvl.charAt(0).toUpperCase() + lvl.slice(1)}
          </button>
        ))}
      </div>

      <div className="nq-paths__modules">
        {visibleModules.map((mod) => {
          const modCompleted = mod.lessons.filter((l) => completedKeys.has(l.key)).length;
          const isExpanded = Boolean(expandedModules[mod.id]);

          return (
            <Surface key={mod.id} padding="lg" className="nq-path-module">
              <div className="nq-path-module__header">
                <div className="nq-path-module__intro">
                  <span className="nq-path-module__icon" aria-hidden="true">{MODULE_ICONS[mod.id] || <FiBookOpen />}</span>
                  <div className="nq-path-module__copy">
                    <div className="nq-path-module__badges">
                      <Badge tone={mod.skillLevel === 'Foundational' ? 'success' : 'info'}>{mod.skillLevel}</Badge>
                      <Badge tone="xp">+{mod.xpReward} XP</Badge>
                    </div>
                    <h2>{mod.title}</h2>
                    <p>{mod.description}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="nq-button nq-button--secondary nq-button--sm"
                  aria-expanded={isExpanded}
                  onClick={() => toggleModule(mod.id)}
                >
                  <span className="nq-button__label">
                    {isExpanded ? 'Hide lessons' : 'Show lessons'}
                    <FiChevronDown aria-hidden="true" className={isExpanded ? 'is-rotated' : ''} />
                  </span>
                </button>
              </div>

              <ProgressBar
                label={`${mod.title} progress`}
                value={modCompleted}
                max={mod.lessons.length}
                valueLabel={`${modCompleted} of ${mod.lessons.length} lessons`}
                tone="success"
              />

              {isExpanded && (
                <ol className="nq-path-rail">
                  {mod.lessons.map((lesson, idx) => {
                    const done = completedKeys.has(lesson.key);
                    const isNext = nextLesson?.key === lesson.key && !done;
                    return (
                      <li
                        key={lesson.key}
                        className={`nq-path-node ${done ? 'is-done' : isNext ? 'is-next' : 'is-upcoming'}`}
                      >
                        <div className="nq-path-node__marker" aria-hidden="true">
                          <span className="nq-path-node__dot">
                            {done ? <FiCheck /> : isNext ? <FiPlay /> : <FiCircle />}
                          </span>
                          {idx < mod.lessons.length - 1 && <span className="nq-path-node__line" />}
                        </div>
                        <div className="nq-path-node__card">
                          <div className="nq-path-node__body">
                            <div className="nq-path-node__title-row">
                              <span className="nq-path-node__num" data-technical>{mod.id}.{idx + 1}</span>
                              <h3>{lesson.title}</h3>
                              {done && <Badge tone="success">Completed</Badge>}
                              {isNext && <Badge tone="info">Up next</Badge>}
                            </div>
                            <p>{lesson.description}</p>
                            <div className="nq-path-node__meta">
                              <span>{lesson.duration}</span>
                              <span>{lesson.difficulty}</span>
                              <span data-technical>+{lesson.xpReward} XP</span>
                            </div>
                          </div>
                          <div className="nq-path-node__actions">
                            <ButtonLink to={lesson.path} size="sm" variant={done ? 'secondary' : 'primary'}>
                              {done ? 'Review lesson' : 'Open lesson'} <FiArrowRight aria-hidden="true" />
                            </ButtonLink>
                            {lesson.relatedGame && (
                              <ButtonLink to={`/dashboard/${lesson.relatedGame.slug}`} size="sm" variant="quiet">
                                <FiPlay aria-hidden="true" /> {lesson.relatedGame.label}
                              </ButtonLink>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Surface>
          );
        })}
      </div>

      <section className="nq-paths__roadmap">
        <SectionHeader
          title="Upcoming modules"
          description="Network Security Fundamentals and Cloud Architecture units will unlock here as their lessons are authored."
        />
      </section>
    </div>
  );
}
