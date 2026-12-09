import React, { useContext, useState } from 'react';
import { FiArrowRight, FiBookOpen, FiCheck, FiGitBranch, FiLogOut, FiPlay, FiShield, FiZap } from 'react-icons/fi';
import '../../styles/ui/LandingPage.css';
import logo from '../../assets/images/netquest.png';
import LoginSignup from './LoginSignup';
import { UserContext } from '../../context/UserContext';
import { Badge, Button, Notice } from '../foundations/Primitives';

const missions = [
  { icon: <FiShield />, name: 'Port Number Game', detail: 'Match services to the ports that carry them.', meta: '5–8 min' },
  { icon: <FiGitBranch />, name: 'Subnetting Challenge', detail: 'Practice CIDR, hosts, and network ranges.', meta: '8–12 min' },
  { icon: <FiZap />, name: 'Protocol Matcher', detail: 'Connect protocols with their real-world roles.', meta: '5–8 min' },
];

const PREVIEW_QUESTIONS = [
  {
    eyebrow: 'Port → service',
    prompt: '443 / TCP',
    question: 'Which service usually receives this traffic?',
    options: ['HTTP', 'HTTPS', 'SSH'],
    answer: 'HTTPS',
    correctNote: 'Correct: HTTPS runs over TCP 443 for encrypted web traffic.',
    wrongNote: '443/TCP is HTTPS. HTTP uses 80/TCP and SSH uses 22/TCP.',
  },
  {
    eyebrow: 'Subnetting · CIDR',
    prompt: '192.168.10.0/24',
    question: 'How many usable host addresses are in a /24 subnet?',
    options: ['254', '256', '126'],
    answer: '254',
    correctNote: 'Correct: 2^8 - 2 = 254 usable hosts (excluding network and broadcast).',
    wrongNote: 'A /24 has 256 total addresses, minus 2 reserved = 254 usable hosts.',
  },
  {
    eyebrow: 'Protocols · DNS',
    prompt: '53 / UDP',
    question: 'Which protocol resolves hostnames to IP addresses here?',
    options: ['DHCP', 'DNS', 'SNMP'],
    answer: 'DNS',
    correctNote: 'Correct: DNS uses UDP 53 for standard lookups and TCP 53 for zone transfers.',
    wrongNote: 'DNS uses port 53. DHCP uses 67/68 and SNMP uses 161/162.',
  },
];

export default function LandingPage() {
  const [authOpen, setAuthOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const { user, logout, isLoggedIn } = useContext(UserContext);
  const isGuest = Boolean(user?.isGuest);

  const startGuest = () => { window.location.href = '/dashboard?mode=guest'; };
  const continueJourney = () => { window.location.href = '/dashboard'; };
  const currentQ = PREVIEW_QUESTIONS[stepIndex];
  const isCorrect = selectedAnswer === currentQ.answer;

  const handleSelectOption = (option) => {
    if (selectedAnswer) return;
    setSelectedAnswer(option);
    if (option === currentQ.answer) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextStep = () => {
    if (stepIndex + 1 < PREVIEW_QUESTIONS.length) {
      setStepIndex((prev) => prev + 1);
      setSelectedAnswer(null);
    } else {
      setFinished(true);
    }
  };

  const handleRestartPreview = () => {
    setStepIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setFinished(false);
  };

  return (
    <div className="nq-landing">
      <header className="nq-public-header">
        <a className="nq-public-brand" href="#top" aria-label="NetQuest home">
          <img src={logo} alt="" />
          <span>NetQuest</span>
        </a>
        <nav aria-label="Public navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#missions">Missions</a>
        </nav>
        <div className="nq-public-header__actions">
          {isLoggedIn ? (
            <>
              <Button variant="ghost" size="sm" onClick={continueJourney}>Dashboard</Button>
              <Button variant="secondary" size="sm" onClick={logout}><FiLogOut /> Log out</Button>
            </>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => setAuthOpen(true)}>Sign in</Button>
          )}
        </div>
      </header>

      <main id="top">
        <section className="nq-landing-hero" aria-labelledby="landing-title">
          <div className="nq-landing-hero__copy">
            <Badge tone="info">Network operations academy</Badge>
            <h1 id="landing-title">
              {isLoggedIn ? <>Welcome back, {user?.displayName || 'operator'}.</> : 'Learn networking by running the mission.'}
            </h1>
            <p>
              {isLoggedIn
                ? 'Your next networking mission is ready.'
                : 'Build practical networking instincts with short lessons, focused challenges, and feedback that shows you what to improve.'}
            </p>
            <div className="nq-landing-hero__actions">
              <Button size="lg" onClick={isLoggedIn ? continueJourney : startGuest}>
                {isLoggedIn ? 'Continue to Dashboard' : 'Start as guest'} <FiArrowRight />
              </Button>
              {!isLoggedIn && <Button variant="secondary" size="lg" onClick={() => setAuthOpen(true)}>Sign in</Button>}
              {isGuest && <Button variant="secondary" size="lg" onClick={() => setAuthOpen(true)}>Save guest progress</Button>}
            </div>
            <p className="nq-landing-hero__note"><FiCheck aria-hidden="true" /> No account required to start</p>
          </div>

          <div className="nq-mission-preview" aria-label="Interactive mission preview">
            <div className="nq-mission-preview__top">
              <span><i /> {finished ? 'DIAGNOSTIC COMPLETE' : 'TRY A 3-STEP SPRINT'}</span>
              <span data-technical>{finished ? `${score} / ${PREVIEW_QUESTIONS.length}` : `0${stepIndex + 1} / 0${PREVIEW_QUESTIONS.length}`}</span>
            </div>
            <div className="nq-mission-preview__route" aria-hidden="true">
              {PREVIEW_QUESTIONS.map((_, idx) => {
                const isComplete = finished || idx < stepIndex || (idx === stepIndex && Boolean(selectedAnswer));
                const isActive = !finished && idx === stepIndex && !selectedAnswer;
                return (
                  <React.Fragment key={idx}>
                    <span className={isComplete ? 'is-complete' : isActive ? 'is-active' : ''}>{idx + 1}</span>
                    {idx < PREVIEW_QUESTIONS.length - 1 && <i />}
                  </React.Fragment>
                );
              })}
            </div>

            {finished ? (
              <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
                <p className="nq-eyebrow">Readiness check</p>
                <h2 data-technical>{score} / {PREVIEW_QUESTIONS.length} correct</h2>
                <p>
                  {score === PREVIEW_QUESTIONS.length
                    ? 'Strong networking instincts. Jump into the dashboard to start your streak and claim your first daily quests.'
                    : 'Good baseline. Short lessons and 5-minute drills in the dashboard turn these concepts into reflex.'}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
                  <Button size="sm" onClick={isLoggedIn ? continueJourney : startGuest}>
                    {isLoggedIn ? 'Open Dashboard' : 'Start as guest'} <FiArrowRight aria-hidden="true" />
                  </Button>
                  <Button variant="secondary" size="sm" onClick={handleRestartPreview}>
                    Replay sprint
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <p className="nq-eyebrow">{currentQ.eyebrow}</p>
                <h2 data-technical>{currentQ.prompt}</h2>
                <p>{currentQ.question}</p>

                <div className="nq-mission-preview__answers" role="group" aria-label={`Choices for ${currentQ.prompt}`}>
                  {currentQ.options.map((option) => {
                    const isSelected = selectedAnswer === option;
                    const isRightOption = Boolean(selectedAnswer) && option === currentQ.answer;
                    const stateClass = !selectedAnswer
                      ? 'nq-answer'
                      : isRightOption
                        ? 'nq-answer nq-answer--correct'
                        : isSelected
                          ? 'nq-answer nq-answer--incorrect'
                          : 'nq-answer';
                    return (
                      <button
                        key={option}
                        type="button"
                        className={stateClass}
                        aria-pressed={isSelected}
                        disabled={Boolean(selectedAnswer)}
                        style={{ minHeight: 'var(--target-size-min)', justifyContent: 'center' }}
                        onClick={() => handleSelectOption(option)}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>

                <div role="status" aria-live="polite" style={{ display: 'grid', gap: 'var(--space-3)' }}>
                  {selectedAnswer ? (
                    <>
                      <Notice
                        tone={isCorrect ? 'success' : 'danger'}
                        title={isCorrect ? currentQ.correctNote : currentQ.wrongNote}
                      />
                      <div>
                        <Button size="sm" onClick={handleNextStep}>
                          {stepIndex + 1 < PREVIEW_QUESTIONS.length ? 'Next question' : 'See result'} <FiArrowRight aria-hidden="true" />
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>
                      Pick an option for instant diagnostic feedback.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </section>

        <section className="nq-public-section" id="how-it-works" aria-labelledby="loop-title">
          <div className="nq-public-section__heading">
            <span className="nq-eyebrow">A clear learning loop</span>
            <h2 id="loop-title">Know what to do next—and why.</h2>
          </div>
          <div className="nq-learning-loop">
            <article><span>01</span><FiBookOpen /><h3>Learn the signal</h3><p>Read concise lessons grounded in real network tasks.</p></article>
            <article><span>02</span><FiPlay /><h3>Run a mission</h3><p>Practice with an interactive challenge at your level.</p></article>
            <article><span>03</span><FiZap /><h3>Review and advance</h3><p>See feedback, earn XP, and continue along your path.</p></article>
          </div>
        </section>

        <section className="nq-public-section" id="missions" aria-labelledby="missions-title">
          <div className="nq-public-section__heading">
            <span className="nq-eyebrow">Mission library</span>
            <h2 id="missions-title">Practice the skills behind the diagram.</h2>
            <p>Eight focused games turn abstract concepts into repeatable decisions.</p>
          </div>
          <div className="nq-public-missions">
            {missions.map((mission) => (
              <article key={mission.name}>
                <span className="nq-public-missions__icon">{mission.icon}</span>
                <Badge>{mission.meta}</Badge>
                <h3>{mission.name}</h3>
                <p>{mission.detail}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="nq-public-footer">
        <a className="nq-public-brand" href="#top"><img src={logo} alt="" /><span>NetQuest</span></a>
        <p>Practical networking, one mission at a time.</p>
        <small>© {new Date().getFullYear()} NetQuest</small>
      </footer>
      <LoginSignup open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
