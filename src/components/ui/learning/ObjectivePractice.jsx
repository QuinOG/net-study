import React, { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '../../dashboard/DashboardArt';
import { ErrorState, LoadingState } from '../../foundations/Primitives';
import '../../../styles/ui/ObjectivePractice.css';

const graded = import.meta.glob('../../../../docs/curriculum/graded/*.json', { import: 'default' });
const PRACTICE = Object.fromEntries(
  Object.entries(import.meta.glob('../../../../docs/curriculum/practice/*.json', { import: 'default' }))
    .map(([path, load]) => [path.split('/').pop().replace('.json', ''), async () => {
      const [cases, topics] = await Promise.all([load(), graded[path.replace('/practice/', '/graded/')]()]);
      return cases.concat(topics);
    }])
);

const LETTERS = 'ABCDEFGH';

// Cache resolved course practice files per loader so sibling objectives reuse one fetch.
const loadCache = new WeakMap();

function loadCoursePractice(load) {
  if (!loadCache.has(load)) {
    const promise = Promise.resolve()
      .then(() => load())
      .catch((err) => {
        loadCache.delete(load);
        throw err;
      });
    loadCache.set(load, promise);
  }
  return loadCache.get(load);
}

// The verdict is shown separately, so drop a verdict from the start of the written feedback.
const explanation = (text = '') => text.replace(/^(Correct|Incorrect|Not quite|Try again)[.!,:]?\s+/i, '');

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function shuffleChoices(item) {
  const order = shuffle(item.choices.map((_, index) => index));
  return {
    ...item,
    choices: order.map((index) => item.choices[index]),
    feedback: order.map((index) => item.feedback?.[index] ?? (index === item.answer ? item.rationale : '')),
    answer: order.indexOf(item.answer),
  };
}

function buildRound(items) {
  return items.map(shuffleChoices);
}

const ROUND_SIZE = 8;

function PracticeSummary({ round, results, reviewOnly, headingRef, onReviewMisses, onRestart, remaining }) {
  const missed = round.filter((item) => !results[item.itemKey]?.correct);
  const correctCount = round.length - missed.length;

  return (
    <div className="nq-objpractice__summary">
      <h4 ref={headingRef} tabIndex={-1}>
        {reviewOnly
          ? `You answered ${correctCount} of ${round.length} missed ${round.length === 1 ? 'question' : 'questions'} correctly`
          : `You answered ${correctCount} of ${round.length} correctly`}
      </h4>

      {missed.length > 0 && (
        <>
          <p className="nq-objpractice__missed-lead">Review your missed questions</p>
          <ol className="nq-objpractice__missed">
            {missed.map((item) => {
              const chosen = results[item.itemKey].chosen;
              return (
                <li key={item.itemKey}>
                  <h5>{item.title}</h5>
                  <p className="nq-objpractice__asked">{item.question}</p>
                  <div className="nq-objpractice__reason" data-tone="wrong">
                    <p><strong>Your answer:</strong> {item.choices[chosen]}</p>
                    {item.feedback[chosen] && <p>{explanation(item.feedback[chosen])}</p>}
                  </div>
                  <div className="nq-objpractice__reason">
                    <p><strong>Correct answer:</strong> {item.choices[item.answer]}</p>
                    <p>{explanation(item.feedback[item.answer])}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}

      <div className="nq-objpractice__actions">
        {missed.length > 0 && (
          <button type="button" className="nq-objpractice__button is-primary" onClick={() => onReviewMisses(missed)}>
            Review misses ({missed.length})
          </button>
        )}
        <button
          type="button"
          className={`nq-objpractice__button${missed.length === 0 ? ' is-primary' : ''}`}
          onClick={onRestart}
        >
          {remaining ? `Next ${Math.min(ROUND_SIZE, remaining)} (${remaining} left)` :
            missed.length > 0 || reviewOnly ? 'Practice all again' : 'Practice again'}
        </button>
      </div>
    </div>
  );
}

function PracticeSession({ items }) {
  const groupPrefix = useId();
  const [deck, setDeck] = useState(() => shuffle(items));
  const [round, setRound] = useState(() => buildRound(deck.slice(0, ROUND_SIZE)));
  const [offset, setOffset] = useState(ROUND_SIZE);
  const [reviewOnly, setReviewOnly] = useState(false);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [results, setResults] = useState({});
  const [emptyPrompt, setEmptyPrompt] = useState(false);
  const [finished, setFinished] = useState(false);
  const headingRef = useRef(null);
  const moveFocus = useRef(false);

  // Follow the learner's own moves between questions and summary. Do not take focus on first load.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    headingRef.current?.focus();
  });

  const startRound = (sourceItems, isReview) => {
    moveFocus.current = true;
    setRound(buildRound(sourceItems));
    setReviewOnly(isReview);
    setIndex(0);
    setSelected(null);
    setResults({});
    setEmptyPrompt(false);
    setFinished(false);
  };

  const handleReviewMisses = (missedItems) => {
    const missedKeys = new Set(missedItems.map((item) => item.itemKey));
    startRound(shuffle(items.filter((item) => missedKeys.has(item.itemKey))), true);
  };

  if (finished) {
    return (
      <PracticeSummary
        round={round}
        results={results}
        reviewOnly={reviewOnly}
        headingRef={headingRef}
        onReviewMisses={handleReviewMisses}
        remaining={Math.max(0, deck.length - offset)}
        onRestart={() => {
          const restart = offset >= deck.length;
          const source = restart ? shuffle(items) : deck;
          const start = restart ? 0 : offset;
          setDeck(source);
          setOffset(start + ROUND_SIZE);
          startRound(source.slice(start, start + ROUND_SIZE), false);
        }}
      />
    );
  }

  const question = round[index];
  const checked = results[question.itemKey];
  const isLast = index === round.length - 1;

  const checkAnswer = (event) => {
    event.preventDefault();
    if (checked) return;
    if (selected === null) {
      setEmptyPrompt(true);
      return;
    }
    setEmptyPrompt(false);
    setResults((prev) => ({
      ...prev,
      [question.itemKey]: { chosen: selected, correct: selected === question.answer },
    }));
  };

  const advance = () => {
    moveFocus.current = true;
    if (isLast) {
      setFinished(true);
      return;
    }
    setIndex(index + 1);
    setSelected(null);
    setEmptyPrompt(false);
  };

  return (
    <form className="nq-objpractice__session" onSubmit={checkAnswer}>
      <fieldset key={question.itemKey}>
        <legend ref={headingRef} tabIndex={-1}>
          <span className="nq-objpractice__count">
            {reviewOnly ? 'Review miss' : 'Question'} {index + 1} of {round.length}
          </span>{' '}
          {question.question}
        </legend>

        {question.choices.map((choice, choiceIndex) => {
          let state;
          if (checked) {
            if (choiceIndex === question.answer) state = 'answer';
            else if (choiceIndex === checked.chosen) state = 'wrong';
          }
          return (
            <label
              key={`${question.itemKey}-${choiceIndex}`}
              className="nq-objpractice__option"
              data-state={state}
            >
              <input
                type="radio"
                name={`${groupPrefix}-${question.itemKey}`}
                checked={(checked ? checked.chosen : selected) === choiceIndex}
                disabled={Boolean(checked)}
                onChange={() => {
                  setSelected(choiceIndex);
                  setEmptyPrompt(false);
                }}
              />
              <span className="nq-objpractice__letter" aria-hidden="true">
                {LETTERS[choiceIndex] || choiceIndex + 1}
              </span>
              <span>{choice}</span>
            </label>
          );
        })}
      </fieldset>

      <div role="status" className="nq-objpractice__status">
        {emptyPrompt && !checked && (
          <p className="nq-objpractice__missing">Choose an answer first.</p>
        )}
        {checked && (
          <div className="nq-objpractice__feedback" data-tone={checked.correct ? 'correct' : 'wrong'}>
            <p>
              <strong>{checked.correct ? 'Correct.' : 'Not quite.'}</strong>{' '}
              {explanation(question.feedback[checked.chosen])}
            </p>
            {!checked.correct && (
              <p className="nq-objpractice__correct-note">
                <strong>Correct answer:</strong> {question.choices[question.answer]}.{' '}
                {explanation(question.feedback[question.answer])}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="nq-objpractice__actions">
        {!checked ? (
          <button type="submit" className="nq-objpractice__button is-primary">Check answer</button>
        ) : (
          <button type="button" className="nq-objpractice__button is-primary" onClick={advance}>
            {isLast ? 'See summary' : 'Next question'}
          </button>
        )}
      </div>
    </form>
  );
}

/**
 * Optional targeted practice for one exam objective. Awards no XP and stores nothing.
 * Render inside .nq-paths, which supplies the colors.
 * Renders nothing when the course has no practice file.
 */
export default function ObjectivePractice({ courseCode, objectiveId, loaders = PRACTICE }) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('idle');
  const [items, setItems] = useState(null);
  const load = loaders[courseCode];
  if (!load || !objectiveId) return null;

  const start = async () => {
    setStatus('loading');
    try {
      const entries = await loadCoursePractice(load);
      const matching = (Array.isArray(entries) ? entries : [])
        .filter((entry) => entry.id === objectiveId)
        .map((entry, idx) => ({ ...entry, itemKey: `${objectiveId}-${idx}` }));
      if (!matching.length) throw new Error('No practice questions for this objective');
      setItems(matching);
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
    <div className="nq-objpractice">
      <button
        type="button"
        className="nq-objpractice__toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
      >
        <span>Practice <span className="nq-paths__mono">{objectiveId}</span></span>
        <span className="nq-objpractice__chevron" aria-hidden="true"><Icon name="arrow" /></span>
      </button>

      {/* Stays mounted while closed, so closing keeps the learner's current round. */}
      <div id={panelId} className="nq-objpractice__panel" hidden={!open}>
        <p className="nq-objpractice__note">
          Optional practice for objective <span className="nq-paths__mono">{objectiveId}</span>.
          Awards no XP and does not affect lesson completion.
        </p>
        {status === 'loading' && <LoadingState label="Loading practice questions" />}
        {status === 'error' && (
          <ErrorState
            title="Practice questions did not load"
            action={<button type="button" className="nq-objpractice__button" onClick={start}>Try again</button>}
          />
        )}
        {status === 'ready' && <PracticeSession items={items} />}
      </div>
    </div>
  );
}
