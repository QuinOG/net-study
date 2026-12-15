import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import {
  FiArrowDown, FiArrowRight, FiArrowUp, FiCheck, FiPlus, FiRotateCcw, FiX,
} from 'react-icons/fi';
import '../../styles/games/FirewallRulesGame.css';
import { UserContext } from '../../context/UserContext';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';
import GameEndScreen from '../ui/GameEndScreen';
import SoundManager from '../../utils/SoundManager';
import {
  PracticePlay, PracticeStatus, PracticeChip, PracticeQuestion, PracticeFeedback,
} from '../ui/practice/PracticePlay';
import { MAX_RULES, scorePolicy, validateRule } from './firewall/policy';
import { getScenarioPool } from './firewall/scenarios';
import { createRoundDeck } from './roundDeck';
import { formatObjectives } from './objectives';

const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', timeLimit: 180, scenarios: 3 },
  { id: 'medium', label: 'Medium', timeLimit: 240, scenarios: 4 },
  { id: 'hard', label: 'Hard', timeLimit: 300, scenarios: 5 },
];

const DIFFICULTY_LEVELS = Object.fromEntries(
  DIFFICULTIES.map(level => [level.id.toUpperCase(), level]),
);

const EMPTY_DRAFT = {
  action: '',
  protocol: '',
  port: '',
  source: '',
  destination: '',
};

const formatService = (protocol, port) => {
  const proto = String(protocol || 'any').toUpperCase();
  return port ? `${proto} ${port}` : proto;
};

const formatMatch = (ruleIndex) => (ruleIndex < 0 ? 'Default deny' : `Rule #${ruleIndex + 1}`);

function FirewallRulesGame() {
  const { addXP, recordGameResult } = useContext(UserContext);
  const hasRecordedResultRef = useRef(false);
  const decksRef = useRef({
    configure: createRoundDeck(),
    analyze: createRoundDeck(),
  });
  const promptRef = useRef(null);

  const [startTime, setStartTime] = useState(null);
  const [lastEarnedXP, setLastEarnedXP] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [gameState, setGameState] = useState('setup'); // 'setup', 'playing', 'results'
  const [selectedDifficulty, setSelectedDifficulty] = useState(null);
  const [selectedMode, setSelectedMode] = useState(null); // 'configure' (timed) | 'analyze' (practice)
  const [scenarios, setScenarios] = useState([]);
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [userRules, setUserRules] = useState([]);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [formError, setFormError] = useState('');
  const [currentEvaluation, setCurrentEvaluation] = useState(null);
  const [score, setScore] = useState(0);
  const [results, setResults] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerActive, setTimerActive] = useState(false);

  const [gameStats, setGameStats] = useState({
    bestScore: 0,
    gamesPlayed: 0,
    scenariosCompleted: 0,
    successRate: '0%',
  });

  const currentScenario = scenarios[scenarioIndex] || null;
  const isTimedMode = selectedMode === 'configure';

  const handleModeSelect = (modeId) => {
    SoundManager.play('click');
    if (modeId === 'time-attack') {
      setSelectedMode('configure');
    } else if (modeId === 'practice') {
      setSelectedMode('analyze');
    } else {
      setSelectedMode(modeId);
    }
  };

  const startRound = (mode, difficulty) => {
    const level = DIFFICULTIES.find(d => d.id === difficulty) || DIFFICULTIES[0];
    const pool = getScenarioPool(mode, level.id);
    const drawn = decksRef.current[mode].draw(pool, level.scenarios);

    hasRecordedResultRef.current = false;
    setSelectedDifficulty(level.id);
    setScenarios(drawn);
    setScenarioIndex(0);
    setUserRules((drawn[0]?.startingRules || []).map(rule => ({ ...rule })));
    setDraft(EMPTY_DRAFT);
    setFormError('');
    setCurrentEvaluation(null);
    setScore(0);
    setResults([]);
    setLastEarnedXP(0);
    setIsNewRecord(false);
    setStartTime(Date.now());
    setGameState('playing');
    setTimeLeft(level.timeLimit);
    setTimerActive(mode === 'configure');
  };

  const handleDifficultySelect = (difficulty) => {
    SoundManager.play('click');
    startRound(selectedMode || 'configure', difficulty);
  };

  const handleDraftChange = (field, value) => {
    setFormError('');
    setDraft((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'protocol' && (value === 'icmp' || value === 'any')) {
        next.port = 'any';
      } else if (field === 'protocol' && prev.port === 'any') {
        next.port = '';
      }
      return next;
    });
  };

  const handleAddRule = (event) => {
    event?.preventDefault();
    if (currentEvaluation) return;

    if (userRules.length >= MAX_RULES) {
      setFormError(`Use at most ${MAX_RULES} rules in one policy.`);
      return;
    }

    const usesPorts = draft.protocol === 'tcp' || draft.protocol === 'udp';
    const candidate = {
      action: draft.action,
      protocol: draft.protocol,
      port: usesPorts ? (draft.port.trim() || 'any') : 'any',
      source: draft.source.trim() || 'any',
      destination: draft.destination.trim() || 'any',
    };

    const error = validateRule(candidate);
    if (error) {
      setFormError(error);
      return;
    }

    SoundManager.play('click');
    setUserRules(prev => [...prev, candidate]);
    setDraft(EMPTY_DRAFT);
    setFormError('');
  };

  const moveRule = (index, delta) => {
    if (currentEvaluation) return;
    const target = index + delta;
    if (target < 0 || target >= userRules.length) return;
    SoundManager.play('click');
    setUserRules((prev) => {
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const removeRule = (index) => {
    if (currentEvaluation) return;
    SoundManager.play('click');
    setUserRules(prev => prev.filter((_, i) => i !== index));
    setFormError('');
  };

  const resetScenarioRules = () => {
    if (currentEvaluation || !currentScenario) return;
    SoundManager.play('click');
    setUserRules((currentScenario.startingRules || []).map(rule => ({ ...rule })));
    setFormError('');
  };

  const finishGame = useCallback((finalScore, finalResults) => {
    if (hasRecordedResultRef.current) return;
    hasRecordedResultRef.current = true;
    setGameState('results');
    setTimerActive(false);

    const difficultyMultiplier =
      selectedDifficulty === 'easy' ? 10 :
      selectedDifficulty === 'medium' ? 20 : 30;
    const scenarioCount = scenarios.length || 1;
    const averageScore = Math.round(finalScore / scenarioCount);
    const earnedXP = Math.round((averageScore * difficultyMultiplier) / 10);
    setLastEarnedXP(earnedXP);
    const durationMs = startTime ? Date.now() - startTime : 0;
    const completedPerfect = finalResults.filter(r => r.scenarioScore === 100).length;

    setGameStats((prev) => {
      const nextBest = Math.max(prev.bestScore, averageScore);
      const nextCompleted = prev.scenariosCompleted + finalResults.length;
      setIsNewRecord(averageScore > prev.bestScore && averageScore > 0);
      return {
        bestScore: nextBest,
        gamesPlayed: prev.gamesPlayed + 1,
        scenariosCompleted: nextCompleted,
        successRate: `${averageScore}%`,
      };
    });

    if (recordGameResult) {
      recordGameResult({
        gameSlug: 'firewall-rules',
        score: averageScore,
        correct: completedPerfect,
        total: scenarios.length,
        durationMs,
        difficulty: (selectedDifficulty || 'medium').toLowerCase(),
        xpEarned: earnedXP,
      });
    } else if (earnedXP > 0 && addXP) {
      addXP(earnedXP);
    }
  }, [selectedDifficulty, scenarios.length, startTime, recordGameResult, addXP]);

  const handleSubmit = () => {
    if (!currentScenario || currentEvaluation) return;
    const evaluation = scorePolicy(userRules, currentScenario);
    SoundManager.play(evaluation.score === 100 ? 'correct' : 'incorrect');

    const entry = {
      scenarioId: currentScenario.id,
      scenarioTitle: currentScenario.title,
      scenarioScore: evaluation.score,
      evaluation,
      userRules,
    };

    setCurrentEvaluation(evaluation);
    setResults(prev => [...prev, entry]);
    setScore(prev => prev + evaluation.score);
  };

  const handleNextScenario = useCallback(() => {
    if (!currentEvaluation) return;
    SoundManager.play('click');

    if (scenarioIndex < scenarios.length - 1) {
      const nextIndex = scenarioIndex + 1;
      setScenarioIndex(nextIndex);
      setUserRules((scenarios[nextIndex]?.startingRules || []).map(rule => ({ ...rule })));
      setDraft(EMPTY_DRAFT);
      setFormError('');
      setCurrentEvaluation(null);
      requestAnimationFrame(() => {
        if (promptRef.current) {
          promptRef.current.tabIndex = -1;
          promptRef.current.focus({ preventScroll: true });
        }
      });
    } else {
      finishGame(score, results);
    }
  }, [currentEvaluation, scenarioIndex, scenarios, score, results, finishGame]);

  useEffect(() => {
    if (gameState !== 'playing' || !currentEvaluation) return undefined;
    const onKeyDown = (event) => {
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button' || tag === 'summary') return;
      if (event.key === 'Enter') {
        event.preventDefault();
        handleNextScenario();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, currentEvaluation, handleNextScenario]);

  useEffect(() => {
    let timer;
    if (timerActive && timeLeft > 0) {
      timer = setTimeout(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timerActive && timeLeft === 0) {
      finishGame(score, results);
    }

    return () => clearTimeout(timer);
  }, [timerActive, timeLeft, score, results, finishGame]);

  const resetGame = () => {
    SoundManager.play('click');
    setGameState('setup');
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setScenarios([]);
    setScenarioIndex(0);
    setUserRules([]);
    setDraft(EMPTY_DRAFT);
    setFormError('');
    setCurrentEvaluation(null);
    setScore(0);
    setResults([]);
    setTimeLeft(0);
    setTimerActive(false);
  };

  if (gameState === 'setup') {
    return selectedMode ? (
      <DifficultySelectScreen
        topic="Firewall rules"
        gameStats={gameStats}
        difficultyLevels={DIFFICULTY_LEVELS}
        onSelectDifficulty={(difficulty) => handleDifficultySelect(difficulty.toLowerCase())}
        onBackClick={() => setSelectedMode(null)}
      />
    ) : (
      <GameModeSelectScreen
        practiceDescription="Audit and repair existing firewall policies at your own pace."
        topic="Firewall rules"
        gameStats={gameStats}
        onTimeAttackSelect={() => handleModeSelect('time-attack')}
        onPracticeModeSelect={() => handleModeSelect('practice')}
      />
    );
  }

  if (gameState === 'results') {
    const scenarioCount = scenarios.length || 1;
    const averageScore = Math.round(score / scenarioCount);
    const perfectCount = results.filter(r => r.scenarioScore === 100).length;
    return (
      <GameEndScreen
        gameTitle="Firewall Rules Game"
        score={averageScore}
        bestScore={Math.max(gameStats.bestScore, averageScore)}
        xpEarned={lastEarnedXP}
        correctAnswers={perfectCount}
        totalAttempts={scenarios.length}
        bestStreak={1}
        isNewHighScore={isNewRecord}
        onPlayAgain={() => startRound(selectedMode, selectedDifficulty)}
        onBackToMenu={resetGame}
      />
    );
  }

  const level = DIFFICULTIES.find(d => d.id === selectedDifficulty) || DIFFICULTIES[0];
  const isLast = scenarioIndex >= scenarios.length - 1;
  const usesPorts = draft.protocol === '' || draft.protocol === 'tcp' || draft.protocol === 'udp';
  const passedFlows = currentEvaluation ? currentEvaluation.flows.filter(f => f.ok).length : 0;

  return (
    <PracticePlay
      className="fw-play"
      label="Firewall rules challenge"
      status={(
        <PracticeStatus
          isTimeAttack={isTimedMode}
          modeLabel={`${selectedMode === 'analyze' ? 'Audit practice' : 'Configure timed'} · ${level.label}`}
          timeRemaining={isTimedMode ? timeLeft : undefined}
          timeLimit={level.timeLimit}
        >
          <PracticeChip tone="muted">Scenario {scenarioIndex + 1} of {scenarios.length}</PracticeChip>
          <PracticeChip>
            {Math.round(score / Math.max(results.length, 1))}% avg
          </PracticeChip>
        </PracticeStatus>
      )}
      footer={(
        <PracticeFeedback
          state={currentEvaluation ? (currentEvaluation.score === 100 ? 'correct' : 'incorrect') : 'idle'}
          idleText={selectedMode === 'analyze'
            ? 'Review the starting rules, fix order or scope, then submit to test traffic.'
            : 'Rules match top to bottom with an implicit default deny. Add rules, then submit.'}
          icon={currentEvaluation && (
            <span className="pp-feedback__badge">
              {currentEvaluation.score === 100 ? <FiCheck /> : <FiX />}
            </span>
          )}
          meta={currentEvaluation && `${currentScenario?.title} · ${formatObjectives(currentScenario?.objectives || [])}`}
          onNext={currentEvaluation ? handleNextScenario : undefined}
          nextLabel={isLast ? 'See results' : 'Next scenario'}
        >
          {currentEvaluation && (currentEvaluation.score === 100 ? (
            <>
              <strong>Score: 100%.</strong> Every required flow passed and all unwanted traffic stayed blocked.
              {' '}{currentScenario?.lesson}
            </>
          ) : (
            <>
              <strong>Score: {currentEvaluation.score}%</strong> ({passedFlows} of {currentEvaluation.flows.length} checks passed).
              {currentEvaluation.blockedRequired > 0 && ` ${currentEvaluation.blockedRequired} required blocked.`}
              {currentEvaluation.allowedUnwanted > 0 && ` ${currentEvaluation.allowedUnwanted} unwanted allowed.`}
              {' '}{currentScenario?.lesson}
            </>
          ))}
        </PracticeFeedback>
      )}
    >
      {currentScenario && (
        <PracticeQuestion
          label={`${currentScenario.title} · ${formatObjectives(currentScenario.objectives)}`}
          prompt={selectedMode === 'analyze'
            ? 'Audit and fix the firewall policy'
            : 'Build a least-privilege firewall policy'}
          promptRef={promptRef}
          size="md"
        >
          <p className="fw-play__brief">{currentScenario.brief}</p>

          <section className="fw-play__panel" aria-labelledby="fw-hosts">
            <h2 id="fw-hosts" className="fw-play__heading">Network addresses</h2>
            <dl className="fw-play__hosts">
              {currentScenario.hosts.map(([name, address]) => (
                <div key={name} className="fw-play__host">
                  <dt>{name}</dt>
                  <dd><code>{address}</code></dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="fw-play__panel" aria-labelledby="fw-requirements">
            <h2 id="fw-requirements" className="fw-play__heading">Policy requirements</h2>
            <ol className="fw-play__reqs">
              {currentScenario.requirements.map((req, index) => (
                <li key={req}>
                  <span className="fw-play__num" aria-hidden="true">{index + 1}</span>
                  <span>{req}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="fw-play__panel" aria-labelledby="fw-rules">
            <div className="fw-play__panel-head">
              <h2 id="fw-rules" className="fw-play__heading">
                Active policy <span className="fw-play__count">{userRules.length}/{MAX_RULES}</span>
              </h2>
              {!currentEvaluation && (userRules.length > 0 || (currentScenario.startingRules?.length > 0)) && (
                <button
                  type="button"
                  className="fw-play__reset"
                  onClick={resetScenarioRules}
                >
                  <FiRotateCcw aria-hidden="true" />
                  {selectedMode === 'analyze' ? 'Reset starting rules' : 'Clear rules'}
                </button>
              )}
            </div>
            <p className="fw-play__order-note">
              Evaluated top to bottom. The first matching rule decides; unmatched traffic hits default deny.
            </p>
            <table className="fw-play__table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Action</th>
                  <th scope="col">Protocol</th>
                  <th scope="col">Port</th>
                  <th scope="col">Source</th>
                  <th scope="col">Destination</th>
                  <th scope="col"><span className="pp-sr">Rule controls</span></th>
                </tr>
              </thead>
              <tbody>
                {userRules.map((rule, index) => {
                  const isUnused = currentEvaluation?.unusedRules?.includes(index);
                  return (
                    <tr key={`${index}-${rule.action}-${rule.protocol}-${rule.source}-${rule.destination}-${rule.port}`} className={isUnused ? 'is-unused' : undefined}>
                      <td data-label="Order">{index + 1}</td>
                      <td data-label="Action">
                        <span className={`fw-play__action ${rule.action === 'deny' ? 'is-deny' : 'is-allow'}`}>
                          {rule.action}
                        </span>
                        {isUnused && <span className="fw-play__unused-tag">Unused</span>}
                      </td>
                      <td data-label="Protocol">{rule.protocol.toUpperCase()}</td>
                      <td data-label="Port">{rule.port}</td>
                      <td data-label="Source">{rule.source}</td>
                      <td data-label="Destination">{rule.destination}</td>
                      <td className="fw-play__controls-cell">
                        <div className="fw-play__controls">
                          <button
                            type="button"
                            className="fw-play__icon-btn"
                            onClick={() => moveRule(index, -1)}
                            disabled={Boolean(currentEvaluation) || index === 0}
                            aria-label={`Move rule ${index + 1} up`}
                          >
                            <FiArrowUp aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="fw-play__icon-btn"
                            onClick={() => moveRule(index, 1)}
                            disabled={Boolean(currentEvaluation) || index === userRules.length - 1}
                            aria-label={`Move rule ${index + 1} down`}
                          >
                            <FiArrowDown aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="fw-play__remove"
                            onClick={() => removeRule(index)}
                            disabled={Boolean(currentEvaluation)}
                            aria-label={`Remove rule ${index + 1}`}
                          >
                            <FiX aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                <tr className="fw-play__default-row">
                  <td data-label="Order">Default</td>
                  <td data-label="Action">
                    <span className="fw-play__action is-deny">Deny</span>
                  </td>
                  <td data-label="Protocol">ANY</td>
                  <td data-label="Port">any</td>
                  <td data-label="Source">any</td>
                  <td data-label="Destination">any</td>
                  <td className="fw-play__controls-cell">
                    <span className="fw-play__implicit">Implicit</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          {!currentEvaluation && (
            <section className="fw-play__panel fw-play__panel--form" aria-labelledby="fw-add">
              <h2 id="fw-add" className="fw-play__heading">Add a rule</h2>
              <form onSubmit={handleAddRule} noValidate>
                <div className="fw-play__fields">
                  <label className="fw-play__field">
                    <span>Action</span>
                    <select
                      id="action"
                      value={draft.action}
                      onChange={e => handleDraftChange('action', e.target.value)}
                    >
                      <option value="" disabled>Choose</option>
                      <option value="allow">Allow</option>
                      <option value="deny">Deny</option>
                    </select>
                  </label>
                  <label className="fw-play__field">
                    <span>Protocol</span>
                    <select
                      id="protocol"
                      value={draft.protocol}
                      onChange={e => handleDraftChange('protocol', e.target.value)}
                    >
                      <option value="" disabled>Choose</option>
                      <option value="tcp">TCP</option>
                      <option value="udp">UDP</option>
                      <option value="icmp">ICMP</option>
                      <option value="any">Any</option>
                    </select>
                  </label>
                  <label className="fw-play__field">
                    <span>Port</span>
                    <input
                      type="text"
                      id="port"
                      value={usesPorts ? draft.port : 'any'}
                      disabled={!usesPorts}
                      onChange={e => handleDraftChange('port', e.target.value)}
                      placeholder="443, 80,443, any"
                      autoComplete="off"
                    />
                  </label>
                  <label className="fw-play__field">
                    <span>Source</span>
                    <input
                      type="text"
                      id="source"
                      value={draft.source}
                      onChange={e => handleDraftChange('source', e.target.value)}
                      placeholder="10.10.1.0/24, any"
                      autoComplete="off"
                    />
                  </label>
                  <label className="fw-play__field">
                    <span>Destination</span>
                    <input
                      type="text"
                      id="destination"
                      value={draft.destination}
                      onChange={e => handleDraftChange('destination', e.target.value)}
                      placeholder="10.10.50.10, any"
                      autoComplete="off"
                    />
                  </label>
                </div>
                {formError && (
                  <p className="fw-play__error" role="alert">{formError}</p>
                )}
                <button type="submit" className="fw-play__add">
                  <FiPlus aria-hidden="true" /> Add rule
                </button>
              </form>
            </section>
          )}

          {currentEvaluation && (
            <section className="fw-play__panel fw-play__panel--eval" aria-labelledby="fw-eval">
              <h2 id="fw-eval" className="fw-play__heading">
                Traffic test results
                <span className="fw-play__count">{passedFlows}/{currentEvaluation.flows.length}</span>
              </h2>
              {currentEvaluation.unusedRules.length > 0 && (
                <p className="fw-play__warn">
                  Shadowed or unused {currentEvaluation.unusedRules.length === 1 ? 'rule' : 'rules'}:
                  {' '}
                  {currentEvaluation.unusedRules.map(i => `#${i + 1}`).join(', ')}.
                  {' '}Check whether an earlier rule already matches the same traffic.
                </p>
              )}
              <ul className="fw-play__flows">
                {currentEvaluation.flows.map((flow, index) => (
                  <li key={`${flow.name}-${index}`} className={`fw-play__flow ${flow.ok ? 'is-pass' : 'is-fail'}`}>
                    <div className="fw-play__flow-head">
                      <span className="fw-play__flow-status" aria-label={flow.ok ? 'Passed' : 'Failed'}>
                        {flow.ok ? <FiCheck aria-hidden="true" /> : <FiX aria-hidden="true" />}
                      </span>
                      <strong className="fw-play__flow-name">{flow.name}</strong>
                      <code className="fw-play__flow-tuple">
                        {flow.source} -&gt; {flow.destination} ({formatService(flow.protocol, flow.port)})
                      </code>
                    </div>
                    <div className="fw-play__flow-meta">
                      <span>Expected: <b>{flow.expect}</b></span>
                      <span>Actual: <b>{flow.action}</b> ({formatMatch(flow.ruleIndex)})</span>
                    </div>
                    <p className="fw-play__flow-why">{flow.why}</p>
                  </li>
                ))}
              </ul>

              {currentEvaluation.score < 100 && (
                <details className="fw-play__ref">
                  <summary>View reference policy</summary>
                  <ol className="fw-play__ref-list">
                    {currentScenario.reference.map((rule, index) => (
                      <li key={index}>
                        <code>
                          {rule.action.toUpperCase()} {rule.protocol.toUpperCase()} {rule.source} -&gt; {rule.destination} port {rule.port}
                        </code>
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </section>
          )}

          {!currentEvaluation && (
            <button
              type="button"
              className="fw-play__submit"
              onClick={handleSubmit}
              disabled={userRules.length === 0}
            >
              Submit policy
              <FiArrowRight aria-hidden="true" />
            </button>
          )}
        </PracticeQuestion>
      )}
    </PracticePlay>
  );
}

export default FirewallRulesGame;
