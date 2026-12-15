import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from '../../router';
import { UserContext } from '../../context/UserContext';
import { COURSES, EXTRA_LESSONS, EXTRA_MODULES, getCompletedLessonKeys } from '../../data/lessonCatalog';
import { findCourse, getActiveCourse, saveActiveTrack } from '../../utils/activeTrack';
import SoundManager from '../../utils/SoundManager';
import { DeviceArt, DeviceDefs, Icon, LESSON_ART } from '../dashboard/DashboardArt';
import '../../styles/ui/LearningPaths.css';
import CourseCheck from './learning/CourseCheck';
import ObjectivePractice from './learning/ObjectivePractice';
import TopicReview from './learning/TopicReview';

const LABS = {
  id: 'labs',
  title: 'Extra labs',
  shortTitle: 'Extra labs',
  path: '/dashboard/learning-paths?track=labs',
  unit: 'Module',
  modules: EXTRA_MODULES,
  lessons: EXTRA_LESSONS,
  intro: `${EXTRA_LESSONS.length} longer lessons, each with a practice drill. Lesson progress here is separate from the courses.`,
};

const TRACKS = [
  ...COURSES.map((course) => ({
    ...course,
    unit: 'Domain',
    intro: `${course.lessons.length} short lessons across ${course.modules.length} exam domains. Open a domain to see its lessons by objective.`,
  })),
  LABS,
];

const playClick = () => SoundManager.play('click');

const countDone = (lessons, completedKeys) => lessons.filter((l) => completedKeys.has(l.key)).length;

// Consecutive lessons that share an exam objective. Labs have no objective, so they form one group.
function groupByObjective(lessons) {
  const groups = [];
  for (const lesson of lessons) {
    const last = groups[groups.length - 1];
    if (last && last.id === lesson.networkObjective) last.lessons.push(lesson);
    else groups.push({ id: lesson.networkObjective, title: lesson.objectiveTitle, lessons: [lesson] });
  }
  return groups;
}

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

function LessonRow({ lesson, state }) {
  const status = { done: 'Completed', now: 'Up next', ahead: 'Not started' }[state];
  const isLab = !lesson.networkObjective;
  return (
    <li className={`nq-paths__lesson is-${state}`} aria-current={state === 'now' ? 'step' : undefined}>
      <Link to={lesson.path} className="nq-paths__row" onClick={playClick}>
        <span className="nq-paths__mark" aria-hidden="true">{state === 'done' && <Icon name="check" />}</span>
        <span className="nq-paths__row-copy">
          <span className="nq-paths__row-title">{lesson.title}</span>
          {isLab && (
            <span className="nq-paths__row-meta">
              {' '}<span className="nq-paths__mono">{lesson.duration}</span>
              {' '}<span className="nq-paths__mono nq-paths__xp">+{lesson.xpReward} XP</span>
            </span>
          )}
        </span>{' '}
        <span className={state === 'now' ? 'nq-paths__status' : 'nq-paths__sr'}>{status}</span>
      </Link>
      {isLab && lesson.relatedGame && (
        <Link to={`/dashboard/${lesson.relatedGame.slug}`} className="nq-paths__drill" onClick={playClick}>
          Practice: {lesson.relatedGame.label}
        </Link>
      )}
    </li>
  );
}

function ModuleSection({ mod, number, unit, courseCode, practiceLoaders, completedKeys, nextKey, isOpen, onToggle }) {
  const done = countDone(mod.lessons, completedKeys);
  const isDone = done === mod.lessons.length;
  const headingId = `nq-paths-module-${mod.id}`;
  const bodyId = `nq-paths-lessons-${mod.id}`;
  const lessonState = (lesson) => (completedKeys.has(lesson.key) ? 'done' : lesson.key === nextKey ? 'now' : 'ahead');
  const firstLesson = mod.lessons[0];

  return (
    <section className={`nq-paths__module${isDone ? ' is-complete' : ''}`} aria-labelledby={headingId}>
      <div className="nq-paths__module-head">
        <span className="nq-paths__node" aria-hidden="true">
          <DeviceArt name={firstLesson.art || LESSON_ART[firstLesson.key]} />
          {isDone && <span className="nq-paths__check"><Icon name="check" /></span>}
        </span>
        <div className="nq-paths__module-copy">
          <p className="nq-paths__module-eyebrow">
            {unit} {number} · {mod.skillLevel} · <span className="nq-paths__mono nq-paths__xp">+{mod.xpReward} XP</span>
          </p>
          <h2 id={headingId}>
            <button
              type="button"
              className="nq-paths__toggle"
              aria-expanded={isOpen}
              aria-controls={isOpen ? bodyId : undefined}
              onClick={onToggle}
            >
              {mod.title}
            </button>
          </h2>
          <p className="nq-paths__module-d">{mod.description}</p>
        </div>
        <div className="nq-paths__module-progress">
          <Bar label={`${mod.title} progress`} value={done} max={mod.lessons.length} />
          <span><span className="nq-paths__mono">{done} of {mod.lessons.length}</span> lessons</span>
        </div>
        <span className="nq-paths__chevron" aria-hidden="true"><Icon name="arrow" /></span>
      </div>

      {isOpen && (
        <div className="nq-paths__groups" id={bodyId}>
          {groupByObjective(mod.lessons).map((group) => {
            const groupId = `nq-paths-objective-${group.id || mod.id}`;
            return (
              <div key={groupId} className={`nq-paths__group${group.id ? '' : ' is-flat'}`}>
                {group.id && (
                  <div className="nq-paths__group-head">
                    <h3 id={groupId}><span className="nq-paths__mono">{group.id}</span> {group.title}</h3>
                    <p>{countDone(group.lessons, completedKeys)} of {group.lessons.length} done</p>
                  </div>
                )}
                <ol className="nq-paths__lessons" aria-labelledby={group.id ? groupId : headingId}>
                  {group.lessons.map((lesson) => (
                    <LessonRow key={lesson.key} lesson={lesson} state={lessonState(lesson)} />
                  ))}
                </ol>
                {group.id && courseCode && (
                  <ObjectivePractice
                    key={`${courseCode}-${group.id}`}
                    courseCode={courseCode}
                    objectiveId={group.id}
                    loaders={practiceLoaders}
                  />
                )}
                {group.id && courseCode && (
                  <TopicReview key={courseCode + group.id} courseCode={courseCode} objectiveId={group.id} />
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function LearningPaths({ practiceLoaders } = {}) {
  const { user, userStats } = useContext(UserContext);
  const { search } = useLocation();
  const requestedId = new URLSearchParams(search).get('track');
  const trackId = requestedId === LABS.id ? LABS.id : (findCourse(requestedId) || getActiveCourse()).id;
  const track = TRACKS.find((t) => t.id === trackId);
  // The dashboard and a plain Paths link open this course next time. Extra labs are never saved.
  useEffect(() => saveActiveTrack(trackId), [trackId]);
  // Holds only the learner's own toggles. The module with the next lesson is open by default.
  const [toggled, setToggled] = useState({});

  const completedKeys = useMemo(
    () =>
      new Set([
        ...getCompletedLessonKeys(user?.id),
        ...(Array.isArray(userStats?.completedLessons) ? userStats.completedLessons : []),
      ]),
    [user?.id, userStats?.completedLessons]
  );

  const total = track.lessons.length;
  const completedCount = countDone(track.lessons, completedKeys);
  const percent = total ? Math.floor((completedCount / total) * 100) : 0;
  const nextLesson = track.lessons.find((l) => !completedKeys.has(l.key)) || null;
  const state = !nextLesson ? 'complete' : completedCount > 0 ? 'returning' : 'first';

  const hero = {
    first: {
      cta: 'Start first lesson',
      context: track.intro,
      pip: 'Start with the basics!',
    },
    returning: {
      cta: 'Continue lesson',
      context: `You have finished ${completedCount} of ${total} lessons. Continue with the first one you have not finished.`,
      pip: `${percent}% of the way there!`,
    },
    complete: {
      cta: 'Review first lesson',
      context: `You finished all ${total} lessons. Open any ${track.unit.toLowerCase()} to review.`,
      pip: 'Every lesson done. Nice work!',
    },
  }[state];

  const isOpen = (mod) => toggled[mod.id] ?? mod.id === nextLesson?.moduleId;

  return (
    <div className="nq-paths" data-state={state} data-track={trackId}>
      <DeviceDefs />
      <header className="nq-paths__mast">
        <div className="nq-paths__in">
          <nav className="nq-paths__tracks" aria-label="Learning tracks">
            {TRACKS.map((t) => (
              <Link key={t.id} to={t.path} aria-current={t.id === trackId ? 'page' : undefined} onClick={playClick}>
                {t.shortTitle}{' '}
                <span className="nq-paths__mono">
                  {countDone(t.lessons, completedKeys)}/{t.lessons.length}
                  {' '}<span className="nq-paths__sr">lessons done</span>
                </span>
              </Link>
            ))}
          </nav>
        </div>
        <div className="nq-paths__in nq-paths__hero">
          <div className="nq-paths__copy">
            <h1 className="nq-paths__title">{track.title}</h1>
            <p className="nq-paths__context">{hero.context}</p>

            <div className="nq-paths__overall">
              <Bar label={`${track.title} progress`} value={completedCount} max={total} />
              <p className="nq-paths__overall-label">
                <span className="nq-paths__mono">{completedCount}/{total}</span> lessons
                <span aria-hidden="true"> · </span>
                <span className="nq-paths__mono">{percent}%</span> complete
              </p>
            </div>

            <div className="nq-paths__actions">
              <Link to={(nextLesson || track.lessons[0]).path} className="nq-paths__cta" onClick={playClick}>
                {hero.cta}
                <Icon name="arrow" />
              </Link>
              {nextLesson && (
                <p className="nq-paths__up-next">
                  Up next:{' '}
                  {nextLesson.networkObjective && <><span className="nq-paths__mono">{nextLesson.networkObjective}</span>{' '}</>}
                  {nextLesson.title}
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
        {trackId !== 'labs' && <>
          <CourseCheck key={trackId} lessons={track.lessons} />
          <CourseCheck key={trackId + '-mock'} lessons={track.lessons} mock />
        </>}
        {track.modules.map((mod, i) => (
          <ModuleSection
            key={mod.id}
            mod={mod}
            number={mod.number ?? i + 1}
            unit={track.unit}
            courseCode={track.code}
            practiceLoaders={practiceLoaders}
            completedKeys={completedKeys}
            nextKey={nextLesson?.key}
            isOpen={isOpen(mod)}
            onToggle={() => setToggled((prev) => ({ ...prev, [mod.id]: !isOpen(mod) }))}
          />
        ))}
      </div>
    </div>
  );
}
