import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from '../../../router';
import { orderChoices } from '../../../data/orderChoices.mjs';
import { Icon } from '../../dashboard/DashboardArt';
import { ErrorState, LoadingState } from '../../foundations/Primitives';
import '../../../styles/ui/CourseCheck.css';

// One lazy loader per course code, such as N10-009.
const byCode = files => Object.fromEntries(
  Object.entries(files)
    .map(([path, load]) => [path.split('/').pop().replace('.json', ''), load])
);
const CHECKS = byCode(import.meta.glob('../../../../docs/curriculum/checks/*.json', { import: 'default' }));
const MOCKS = byCode(import.meta.glob('../../../../docs/curriculum/mocks/*.json', { import: 'default' }));
const LETTERS = 'ABCD';

// The results label each explanation, so drop a verdict from the start of the written feedback.
const explanation = (text) => text.replace(/^(Correct|Incorrect|Not quite)[.!,:]\s+/i, '');
const domainOf = (question) => question.id.split('.')[0];

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function Results({ questions, answers, lessons, headingRef, onRetake }) {
  const isRight = (question) => answers[question.key] === question.answer;
  const missed = questions.filter((question) => !isRight(question));
  const domains = [...new Set(questions.map(domainOf))].sort((a, b) => a - b);

  return (
    <div className="nq-coursecheck__results">
      <h3 ref={headingRef} tabIndex={-1}>
        You answered {questions.length - missed.length} of {questions.length} correctly
      </h3>
      <ul className="nq-coursecheck__domains" aria-label="Results by domain">
        {domains.map((domain) => {
          const inDomain = questions.filter((question) => domainOf(question) === domain);
          return (
            <li key={domain}>
              <span>Domain {domain}</span>{' '}
              <span className="nq-paths__mono">{inDomain.filter(isRight).length} of {inDomain.length}</span>
            </li>
          );
        })}
      </ul>

      {missed.length > 0 && <h3>Review your missed questions</h3>}
      <ol className="nq-coursecheck__missed">
        {missed.map((question) => {
          const lesson = lessons.find((l) => l.networkObjective === question.id);
          const chosen = answers[question.key];
          return (
            <li key={question.key}>
              <h4><span className="nq-paths__mono">{question.id}</span> {lesson?.objectiveTitle || question.title}</h4>
              <p className="nq-coursecheck__asked">{question.question}</p>
              <div className="nq-coursecheck__reason" data-tone="wrong">
                <p><strong>Your answer:</strong> {question.choices[chosen]}</p>
                <p>{explanation(question.feedback[chosen])}</p>
              </div>
              <div className="nq-coursecheck__reason">
                <p><strong>Correct answer:</strong> {question.choices[question.answer]}</p>
                <p>{explanation(question.feedback[question.answer])}</p>
              </div>
              {lesson && (
                <Link to={lesson.path} className="nq-coursecheck__lesson">
                  Review objective {question.id}: {lesson.title}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
      <button type="button" className="nq-coursecheck__button is-primary" onClick={onRetake}>Retake</button>
    </div>
  );
}

function Session({ questions, lessons, mock }) {
  const name = useId();
  const [order, setOrder] = useState(() => shuffle(questions));
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [graded, setGraded] = useState(false);
  const [showMissing, setShowMissing] = useState(false);
  const headingRef = useRef(null);
  const moveFocus = useRef(false);

  // Follow the learner's own moves between questions and results. Do not take focus on first load.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    headingRef.current?.focus();
  });

  const goTo = (next) => {
    moveFocus.current = true;
    setIndex(next);
  };

  const isAnswered = (question) => answers[question.key] !== undefined;
  const left = order.filter((question) => !isAnswered(question)).length;

  const grade = () => {
    if (left) {
      setShowMissing(true);
      goTo(order.findIndex((question) => !isAnswered(question)));
      return;
    }
    moveFocus.current = true;
    setGraded(true);
  };

  const retake = () => {
    setOrder(shuffle(questions));
    setAnswers({});
    setGraded(false);
    setShowMissing(false);
    goTo(0);
  };

  if (graded) {
    return <Results questions={questions} answers={answers} lessons={lessons} headingRef={headingRef} onRetake={retake} />;
  }

  const question = order[index];
  const isLast = index === order.length - 1;

  return (
    <div className="nq-coursecheck__session">
      <nav className="nq-coursecheck__jump" aria-label={mock ? "Mock exam questions" : "Practice questions"}>
        {order.map((q, i) => (
          <button
            key={q.key}
            type="button"
            className={isAnswered(q) ? 'is-answered' : undefined}
            aria-current={i === index ? 'step' : undefined}
            aria-label={`Question ${i + 1}, ${isAnswered(q) ? 'answered' : 'not answered'}`}
            onClick={() => goTo(i)}
          >
            {i + 1}
          </button>
        ))}
      </nav>

      <fieldset key={question.key}>
        <legend ref={headingRef} tabIndex={-1}>
          <span className="nq-coursecheck__count">Question {index + 1} of {order.length}</span>{' '}
          {question.question}
        </legend>
        {question.choices.map((choice, i) => (
          <label key={choice} className="nq-coursecheck__option">
            <input
              type="radio"
              name={`${name}-${question.key}`}
              checked={answers[question.key] === i}
              onChange={() => setAnswers((prev) => ({ ...prev, [question.key]: i }))}
            />
            <span className="nq-coursecheck__letter" aria-hidden="true">{LETTERS[i]}</span>
            <span>{choice}</span>
          </label>
        ))}
      </fieldset>

      <div role="status">
        {showMissing && left > 0 && (
          <p className="nq-coursecheck__missing">
            Answer every question before grading. {left} {left === 1 ? 'question' : 'questions'} left.
          </p>
        )}
      </div>

      <div className="nq-coursecheck__actions">
        {index > 0 && (
          <button type="button" className="nq-coursecheck__button" onClick={() => goTo(index - 1)}>Previous</button>
        )}
        {!isLast && (
          <button type="button" className={`nq-coursecheck__button${left ? ' is-primary' : ''}`} onClick={() => goTo(index + 1)}>Next</button>
        )}
        {(isLast || !left) && (
          <button type="button" className="nq-coursecheck__button is-primary" onClick={grade}>Grade answers</button>
        )}
      </div>
    </div>
  );
}

/**
 * Practice questions for one course, with optional mock exam mode. Awards no XP and stores nothing.
 * Render inside .nq-paths, which supplies the colors. Set key to the track so a new course starts over.
 * Renders nothing when the course has no question file.
 */
export default function CourseCheck({ lessons, mock = false, loaders = mock ? MOCKS : CHECKS }) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('idle');
  const [questions, setQuestions] = useState(null);
  const load = loaders[lessons[0]?.courseCode];
  if (!load) return null;

  const start = async () => {
    setStatus('loading');
    try {
      const entries = await load();
      if (!entries.length) throw new Error('The practice set is empty');
      setQuestions(entries.map((entry, key) => ({ ...orderChoices(entry), key })));
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  };

  const toggle = () => {
    if (!open && status === 'idle') start();
    setOpen(!open);
  };

  return (
    <section className="nq-coursecheck">
      <div className="nq-coursecheck__head">
        <div>
          <h2>
            <button type="button" className="nq-coursecheck__toggle" aria-expanded={open} aria-controls={panelId} onClick={toggle}>
              {mock ? 'Mock exam' : 'Test your knowledge'}
            </button>
          </h2>
          <p>{mock ? '50 new multiple-choice questions across all domains. Review your answers after you finish.' : 'Try one scenario for each exam objective.'}</p>
        </div>
        <span className="nq-coursecheck__chevron" aria-hidden="true"><Icon name="arrow" /></span>
      </div>

      {/* Stays mounted while closed, so closing the panel keeps the learner's answers. */}
      <div id={panelId} className="nq-coursecheck__panel" hidden={!open}>
        <p className="nq-coursecheck__note">
          {mock ? 'This untimed mock follows the domain weights for ' + lessons[0].courseCode + '.' : 'This is a small, fixed practice set.'} A retake uses the same questions in a new order.
          It has no performance-based questions (PBQs) and does not predict an exam score.
          It awards no XP, and your answers clear when you leave this page.
        </p>
        {status === 'loading' && <LoadingState label="Loading questions" />}
        {status === 'error' && (
          <ErrorState
            title="The questions did not load"
            action={<button type="button" className="nq-coursecheck__button" onClick={start}>Try again</button>}
          />
        )}
        {status === 'ready' && <Session mock={mock} questions={questions} lessons={lessons} />}
      </div>
    </section>
  );
}
