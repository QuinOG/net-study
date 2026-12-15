import React, { useContext, useEffect, useRef, useState } from 'react';
import '../../styles/ui/LandingPage.css';
import { UserContext } from '../../context/UserContext';
import { useLocation, useNavigate } from '../../router';
import { Cta, DeviceDefs, Icon, Label, Logo, PipArt, Rings, Underline } from '../landing/LandingArt';
import { FinishView, LAST_STAGE, LessonView, PacketPath, QUESTION_COUNT } from '../landing/PreviewLesson';
import AccountView from '../landing/AccountView';
import { PREVIEW_QUESTIONS } from '../../data/previewLesson';

// Public site from docs/redesign/round-5/index.html.
// Routes: / (home), /login, /signup, /learn (lesson, quiz and results).
// AppRoutes keeps this component mounted across those paths, so lesson state survives
// moving between the results screen and signup.

const START = { phase: 'lesson', stage: 0, previous: 0, answer: -1, q: 0, score: 0, practice: false, run: 0 };
const FOCUS_AFTER_KEYBOARD =
  '.explain .answer:not(:disabled),.explain .cta,.paper input,.paper .cta,.hero .cta';
const VIEWS = { '/': 'home', '/login': 'login', '/signup': 'signup', '/learn': 'learn' };

function Header({ user, isGuest, go, onLesson, onPractice, onLogout }) {
  return (
    <header>
      <button className="brand" type="button" onClick={() => go('/')}>
        <Logo />
        NetQuest
      </button>
      <nav>
        <button type="button" onClick={onLesson}>
          Lessons
        </button>
        <button type="button" onClick={onPractice}>
          Practice
        </button>
      </nav>
      <div className="group">
        {!user && (
          <>
            <button type="button" onClick={() => go('/login')}>
              Log in
            </button>
            <button className="join" type="button" onClick={() => go('/signup')}>
              Sign up
            </button>
          </>
        )}
        {user && isGuest && (
          <>
            <button type="button" onClick={() => go('/dashboard')}>
              Dashboard
            </button>
            <button className="join" type="button" onClick={() => go('/signup')}>
              Sign up
            </button>
          </>
        )}
        {user && !isGuest && (
          <>
            <button type="button" onClick={onLogout}>
              Log out
            </button>
            <button className="join" type="button" onClick={() => go('/dashboard')}>
              Dashboard
            </button>
          </>
        )}
      </div>
    </header>
  );
}

function Home({ user, isGuest, completed, onLesson, onHop }) {
  const status = !user
    ? 'No account needed'
    : isGuest
      ? 'Guest session active'
      : `Signed in as ${user.displayName || user.username || 'learner'}`;
  return (
    <>
      <div className="hero">
        <Rings />
        <div className="copy">
          <h1>
            Networking
            <br />
            that{' '}
            <span>
              clicks.
              <Underline />
            </span>
          </h1>
          <p>
            Learn how the internet works with Pip, your pocket router. Try short lessons and get feedback as
            you go.
          </p>
          <div className="row">
            <Cta onClick={onLesson}>{completed ? 'Review lesson' : 'Start learning'}</Cta>
            <small>{status}</small>
          </div>
        </div>
        <PipArt says="Hi, I’m Pip!" />
      </div>
      <div className="preview">
        <div>
          <Label icon={completed ? 'check' : 'book'}>
            {completed ? 'Lesson complete' : 'Your first lesson'}
          </Label>
          <h3>How a webpage loads</h3>
        </div>
        <PacketPath onHop={onHop} />
        <button className="round" type="button" aria-label="Open the first lesson" onClick={onLesson}>
          <Icon name="arrow" />
        </button>
      </div>
    </>
  );
}

export default function LandingPage() {
  const { user, isGuest, logout, startGuestSession } = useContext(UserContext);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const view = VIEWS[pathname.toLowerCase().replace(/\/+$/, '')] || 'home';
  const [lesson, setLesson] = useState(START);
  const [completed, setCompleted] = useState(false);
  const root = useRef(null);
  const focusNext = useRef(false);

  // Mirrors the prototype: after a keyboard-triggered action, move focus to the next useful control.
  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    root.current?.querySelector(FOCUS_AFTER_KEYBOARD)?.focus({ preventScroll: true });
  });
  // Wraps a handler so keyboard activation (click with detail 0) triggers the focus move.
  const act =
    (fn) =>
    (...args) => {
      const event = args.find((arg) => arg?.nativeEvent);
      if (event?.detail === 0) focusNext.current = true;
      fn(...args);
    };

  const go = (path) => {
    if (path !== pathname) navigate(path);
  };
  const hop = (next, fromLesson) =>
    setLesson((current) => {
      const previous = fromLesson ? current.stage : 0;
      return { ...current, phase: 'lesson', previous, stage: next, practice: false, run: current.run + 1 };
    });
  const startQuiz = (practice) => {
    setLesson((current) => ({ ...current, phase: 'quiz', practice, answer: -1, q: 0, score: 0 }));
    setCompleted(false);
  };

  const openLesson = act(() => {
    hop(0, false);
    go('/learn');
  });
  const practice = act(() => {
    startQuiz(true);
    go('/learn');
  });

  const actions = {
    hop: act((index) => {
      hop(index, view === 'learn' && lesson.phase === 'lesson');
      go('/learn');
    }),
    replay: () => setLesson((current) => ({ ...current, run: current.run + 1 })),
    advance: act(() => {
      if (lesson.stage === LAST_STAGE) startQuiz(false);
      else hop(lesson.stage + 1, true);
    }),
    back: act(() => hop(lesson.stage - 1, true)),
    exit: act(() => go('/')),
    choose: act((index) =>
      setLesson((current) => {
        if (current.answer !== -1) return current;
        const right = index === PREVIEW_QUESTIONS[current.q].answer;
        return { ...current, answer: index, score: current.score + (right ? 1 : 0) };
      }),
    ),
    next: act(() => {
      if (lesson.q === QUESTION_COUNT - 1) {
        setLesson((current) => ({ ...current, phase: 'finish' }));
        setCompleted(true);
      } else setLesson((current) => ({ ...current, q: current.q + 1, answer: -1 }));
    }),
    review: openLesson,
    practice,
    signup: act(() => go('/signup')),
    dashboard: () => {
      if (!user) startGuestSession();
      go('/dashboard');
    },
  };
  const backToResults = act(() => {
    setLesson((current) => ({ ...current, phase: 'finish' }));
    go('/learn');
  });
  const onLogout = () => {
    logout();
    setCompleted(false);
    go('/');
  };

  if (import.meta.env.VITE_GUEST_DEMO === 'true') {
    const practiceSubnet = () => {
      if (!user) startGuestSession();
      go('/dashboard/subnet');
    };
    return (
      <main ref={root} data-route-focus tabIndex="-1">
        <DeviceDefs />
        <div className="shell">
          <header><div className="brand"><Logo />NetQuest</div></header>
          <div className="hero">
            <Rings />
            <div className="copy">
              <h1>Practice<br /><span>subnetting<Underline /></span></h1>
              <p>Work out network ranges and check each answer. Try all eight games as a guest. Progress stays in this browser.</p>
              <div className="row"><Cta onClick={practiceSubnet}>Start subnetting</Cta></div>
              <div className="row"><button type="button" className="join" onClick={actions.dashboard}>Browse all games</button></div>
            </div>
            <PipArt says="Ready to practice?" />
          </div>
        </div>
      </main>
    );
  }

  let body;
  if (view === 'login' || view === 'signup')
    body = <AccountView key={view} mode={view} completed={completed} onBackToResults={backToResults} />;
  else if (view === 'learn')
    body =
      lesson.phase === 'finish' ? (
        <FinishView lesson={lesson} signedIn={Boolean(user && !isGuest)} guest={isGuest} actions={actions} />
      ) : (
        <LessonView lesson={lesson} actions={actions} />
      );
  else
    body = (
      <Home user={user} isGuest={isGuest} completed={completed} onLesson={openLesson} onHop={actions.hop} />
    );

  return (
    <main ref={root} data-route-focus tabIndex="-1">
      <DeviceDefs />
      <div className="shell">
        <Header
          user={user}
          isGuest={isGuest}
          go={go}
          onLesson={openLesson}
          onPractice={practice}
          onLogout={onLogout}
        />
        {body}
      </div>
    </main>
  );
}
