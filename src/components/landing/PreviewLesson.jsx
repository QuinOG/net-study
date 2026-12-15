import React from 'react';
import { Cta, Device, Icon, Label, PipArt } from './LandingArt';
import {
  NODE_NAMES,
  PACKET_STOPS,
  PREVIEW_QUESTIONS,
  PREVIEW_STAGES,
  STAGE_NODES,
} from '../../data/previewLesson';

export const QUESTION_COUNT = PREVIEW_QUESTIONS.length;
export const LAST_STAGE = PREVIEW_STAGES.length - 1;

// Laptop → Router → Server route. `packet` animates a packet between two stage positions;
// its `run` key remounts the packet so the CSS animation restarts on every hop or replay.
export function PacketPath({ step = -1, packet, onHop }) {
  return (
    <div className="path">
      {NODE_NAMES.map((name, index) => (
        <React.Fragment key={name}>
          {index > 0 && <div className="wire" />}
          <button
            className={`node${index === step ? ' active' : ''}`}
            type="button"
            onClick={(event) => onHop(index, event)}
          >
            <Device index={index} />
            {name}
          </button>
        </React.Fragment>
      ))}
      {packet && (
        <div
          key={packet.run}
          className="packet"
          style={{ '--start': `${PACKET_STOPS[packet.from]}%`, '--end': `${PACKET_STOPS[packet.to]}%` }}
        >
          <Icon name="mail" />
          <b />
        </div>
      )}
    </div>
  );
}

function World({ lesson, actions }) {
  const quiz = lesson.phase === 'quiz';
  return (
    <div className="world">
      <PacketPath
        step={quiz ? -1 : STAGE_NODES[lesson.stage]}
        packet={quiz ? null : { from: lesson.previous, to: lesson.stage, run: lesson.run }}
        onHop={actions.hop}
      />
      {quiz ? (
        <small>Choose a device to review its role.</small>
      ) : (
        <small>
          {lesson.stage ? (
            <button className="inline" type="button" onClick={actions.replay}>
              <Icon name="again" />
              Replay step
            </button>
          ) : (
            'Select a device to explore the route.'
          )}
        </small>
      )}
    </div>
  );
}

function QuizBody({ lesson, actions }) {
  const question = PREVIEW_QUESTIONS[lesson.q];
  const answered = lesson.answer >= 0;
  const hit = lesson.answer === question.answer;
  return (
    <>
      <Label icon="star">{`Quick check   ${lesson.q + 1} of ${QUESTION_COUNT}`}</Label>
      <h2>{question.prompt}</h2>
      {question.options.map((option, index) => {
        const state = !answered
          ? ''
          : index === question.answer
            ? ' right'
            : index === lesson.answer
              ? ' wrong'
              : '';
        return (
          <button
            key={option}
            className={`answer${state}`}
            type="button"
            disabled={answered}
            onClick={(event) => actions.choose(index, event)}
          >
            <span>{'ABC'[index]}</span>
            {option}
            {answered && index === question.answer && <Icon name="check" />}
          </button>
        );
      })}
      {answered && (
        <>
          <p role="status" className="feedback">
            <b>{hit ? 'Correct! ' : `The answer is ${question.options[question.answer].toLowerCase()}. `}</b>
            {question.explanation}
          </p>
          <div className="row">
            <Cta onClick={actions.next}>
              {lesson.q === QUESTION_COUNT - 1 ? 'See results' : 'Next question'}
            </Cta>
          </div>
        </>
      )}
    </>
  );
}

function StageBody({ lesson, actions }) {
  const stage = PREVIEW_STAGES[lesson.stage];
  return (
    <>
      <Label icon="mail">{stage.status}</Label>
      <h2>{stage.title}</h2>
      <p>{stage.body}</p>
      <div className="row">
        <Cta onClick={actions.advance}>{stage.action}</Cta>
        <button className="quiet" type="button" onClick={lesson.stage ? actions.back : actions.exit}>
          {lesson.stage ? 'Back' : 'Exit lesson'}
        </button>
      </div>
    </>
  );
}

export function LessonView({ lesson, actions }) {
  const quiz = lesson.phase === 'quiz';
  const steps = quiz ? QUESTION_COUNT : PREVIEW_STAGES.length;
  const reached = quiz ? lesson.q : lesson.stage;
  return (
    <div className={`lesson${quiz ? ' quiz' : ''}`}>
      <div className="between">
        <h2>How a webpage loads</h2>
        <div className="track" aria-label="Progress">
          {Array.from({ length: steps }, (_, index) => (
            <i key={index} className={index <= reached ? 'done' : undefined} />
          ))}
        </div>
      </div>
      <div className="learn">
        <World lesson={lesson} actions={actions} />
        {/* Keyed so the rise animation replays on every step, as in the prototype's full redraw. */}
        <div className="explain" key={`${lesson.phase}-${lesson.stage}-${lesson.q}-${lesson.answer}`}>
          {quiz ? (
            <QuizBody lesson={lesson} actions={actions} />
          ) : (
            <StageBody lesson={lesson} actions={actions} />
          )}
        </div>
      </div>
    </div>
  );
}

export function FinishView({ lesson, signedIn, guest, actions }) {
  const perfect = lesson.score === QUESTION_COUNT;
  return (
    <div className="inner finish">
      {perfect && (
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${(i * 47) % 100}%`,
                '--delay': `${(i % 8) * 0.078}s`,
                '--spin': `${(i % 2 ? -1 : 1) * (((i % 3) + 1) * 190)}deg`,
              }}
            />
          ))}
        </div>
      )}
      <div className="intro">
        <PipArt says={perfect ? 'Nice work!' : 'Keep going!'} />
      </div>
      <div className="paper">
        <Label icon="star">{lesson.practice ? 'Practice complete' : 'Lesson complete'}</Label>
        <h2>
          {lesson.score} of {QUESTION_COUNT} correct
        </h2>
        <p>
          {perfect
            ? 'You know how a router moves packets and what a web server sends back.'
            : 'Review the route with Pip, then try the questions again.'}
        </p>
        {signedIn ? (
          <Cta onClick={actions.dashboard}>Go to dashboard</Cta>
        ) : (
          <Cta onClick={actions.signup}>Create an account</Cta>
        )}
        {!signedIn && (
          <button type="button" className="quiet guest-link" onClick={actions.dashboard}>
            {guest ? 'Go to dashboard' : 'Continue as guest'}
          </button>
        )}
        <div className="row">
          <button className="quiet" type="button" onClick={actions.review}>
            Review lesson
          </button>
          <button className="quiet" type="button" onClick={actions.practice}>
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}
