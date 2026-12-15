import LessonHero from './LessonHero';
import TopicReview from './TopicReview';
import React, { useEffect, useId, useState } from 'react';
import { FiArrowLeft, FiArrowRight, FiCheck, FiCheckCircle, FiClock, FiRefreshCw, FiXCircle } from 'react-icons/fi';
import { Link } from '../../../router';
import useLessonCompletion from '../../../hooks/useLessonCompletion';
import { ErrorState, LoadingState } from '../../foundations/Primitives';

const PATHS = '/dashboard/learning-paths';
const LETTERS = 'ABCDEFGH';
// The verdict is shown separately, so drop it from the start of the written feedback.
const explanation = (text = '') => text.replace(/^(Correct|Incorrect|Not quite|Try again)[.!,:]?\s+/i, '');

function LessonQuiz({ content, onCorrect }) {
  const name = useId();
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('idle');
  const correct = status === 'correct';

  const choose = (index) => {
    setSelected(index);
    setStatus('idle');
  };

  const check = (event) => {
    event.preventDefault();
    if (selected === null) {
      setStatus('empty');
    } else if (selected === content.answer) {
      setStatus('correct');
      onCorrect();
    } else {
      setStatus('wrong');
    }
  };

  const result = { correct: 'correct', wrong: 'incorrect' }[status];

  return (
    <form className="nq-reader__quiz nq-micro__quiz" onSubmit={check}>
      <fieldset className="nq-reader__question" data-result={result}>
        <legend>{content.question}</legend>
        <div className="nq-reader__options">
          {content.choices.map((choice, index) => (
            <label
              key={choice}
              className="nq-reader__option"
              data-result={result && selected === index ? (correct ? 'answer' : 'wrong') : undefined}
            >
              <input type="radio" name={name} value={index} checked={selected === index} onChange={() => choose(index)} />
              <span className="nq-reader__option-letter" aria-hidden="true">{LETTERS[index]}</span>
              <span className="nq-reader__option-text">{choice}</span>
            </label>
          ))}
        </div>
        <div role="status">
          {result && (
            <p className="nq-reader__feedback" data-tone={result}>
              {correct ? <FiCheckCircle aria-hidden="true" /> : <FiXCircle aria-hidden="true" />}
              <span>
                <strong>{correct ? 'Correct.' : 'Not quite.'}</strong> {explanation(content.feedback[selected])}
                {!correct && ' Choose another answer and check again.'}
              </span>
            </p>
          )}
          {status === 'empty' && <p className="nq-micro__prompt">Choose an answer first.</p>}
        </div>
        <button type="submit" className={`nq-reader__button nq-micro__check${correct ? '' : ' nq-reader__button--primary'}`}>
          Check answer
        </button>
      </fieldset>
    </form>
  );
}

/** A short Network+ lesson: reading, a worked example and one question. Mount with key={lesson.key}. */
export default function NetworkLessonReader({ lesson, nextLesson, loadLesson }) {
  const exampleId = useId();
  const [content, setContent] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [completed, complete] = useLessonCompletion(lesson.key, lesson.xpReward);

  useEffect(() => {
    let cancelled = false;
    loadLesson(lesson).then(
      (data) => { if (!cancelled) setContent(data); },
      () => { if (!cancelled) setFailed(true); },
    );
    return () => { cancelled = true; };
  }, [lesson, loadLesson, attempt]);

  if (failed) {
    return (
      <div className="nq-reader nq-reader--state">
        <ErrorState
          title="This lesson did not load"
          action={(
            <div className="nq-reader__finish-actions">
              <button
                type="button"
                className="nq-reader__button nq-reader__button--primary"
                onClick={() => { setFailed(false); setAttempt((count) => count + 1); }}
              >
                <FiRefreshCw aria-hidden="true" /> Try again
              </button>
              <Link to={PATHS} className="nq-reader__button"><FiArrowLeft aria-hidden="true" /> Back to learning paths</Link>
            </div>
          )}
        >
          Check your connection and try again. Your progress is saved.
        </ErrorState>
      </div>
    );
  }

  if (!content) {
    return <div className="nq-reader nq-reader--state"><LoadingState label="Loading lesson" /></div>;
  }

  return (
    <div className="nq-reader nq-micro">
      <header className="nq-reader__top">
        <Link to={PATHS} className="nq-reader__back"><FiArrowLeft aria-hidden="true" /> <span>Learning paths</span></Link>
        <div className="nq-reader__meta">
          <span className="nq-reader__duration"><FiClock aria-hidden="true" /> {lesson.duration}</span>
          <span className="nq-reader__xp" data-technical>+{lesson.xpReward} XP</span>
          {completed && <span className="nq-reader__done"><FiCheckCircle aria-hidden="true" /> Completed</span>}
        </div>
      </header>

      <div className="nq-reader__layout nq-reader__layout--single">
        <div className="nq-reader__main">
          <article>
            <div className="nq-reader__heading nq-micro__heading">
              <div>
                <p className="nq-reader__eyebrow" data-technical>
                  {lesson.courseTitle || "Network+"} · Objective {lesson.networkObjective} · Lesson {lesson.networkIndex + 1}
                </p>
                <h1>{content.title}</h1>
              </div>
              <img src="/pip/pip-reading.webp" width="96" height="96" alt="" />
            </div>

            <div className="nq-reader__prose">
              <LessonHero visual={content.visual} />
              <p className="nq-micro__lead">{content.opening}</p>
              <details className="lesson-depth">
                <summary>In-depth explanation</summary>
                {content.paragraphs.map((text) => <p key={text}>{text}</p>)}
              </details>
              <TopicReview key={lesson.key} courseCode={lesson.courseCode} objectiveId={lesson.networkObjective} />
            </div>

            <section className="nq-micro__example" aria-labelledby={exampleId}>
              <h2 id={exampleId}>Worked example</h2>
              <p>{content.example}</p>
            </section>
          </article>

          <h2 className="nq-micro__quiz-title">Check your understanding</h2>
          <LessonQuiz content={content} onCorrect={complete} />

          <footer className="nq-reader__finish" data-complete={completed || undefined}>
            <div className="nq-reader__complete">
              {completed && <span className="nq-reader__complete-icon" aria-hidden="true"><FiCheck /></span>}
              <div>
                <h2>{completed ? 'Lesson complete' : 'Finish this lesson'}</h2>
                {completed
                  ? <p>You earned <span className="nq-reader__xp" data-technical>{lesson.xpReward} XP</span> for this lesson.{!nextLesson && ' This is the last lesson in the path.'}</p>
                  : <p>Answer the question correctly to earn <span className="nq-reader__xp" data-technical>+{lesson.xpReward} XP</span>.</p>}
              </div>
            </div>
            <div className="nq-reader__finish-actions">
              {nextLesson ? (
                <Link to={nextLesson.path} className={`nq-reader__button${completed ? ' nq-reader__button--primary' : ''}`}>
                  Next: {nextLesson.title} <FiArrowRight aria-hidden="true" />
                </Link>
              ) : (
                <Link to={PATHS} className={`nq-reader__button${completed ? ' nq-reader__button--primary' : ''}`}>
                  <FiArrowLeft aria-hidden="true" /> Back to learning paths
                </Link>
              )}
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
