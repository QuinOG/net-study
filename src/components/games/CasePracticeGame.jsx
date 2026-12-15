import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { FiCheck, FiClock, FiSkipForward, FiTarget, FiX, FiZap } from 'react-icons/fi';
import { UserContext } from '../../context/UserContext';
import SoundManager from '../../utils/SoundManager';
import scrollToTop from '../../utils/ScrollHelper';
import { getAllGames } from '../../services/api';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';
import GameEndScreen from '../ui/GameEndScreen';
import {
  PracticePlay,
  PracticeStatus,
  PracticeChip,
  PracticeTools,
  PracticeQuestion,
  PracticeChoices,
  PracticeFeedback,
} from '../ui/practice/PracticePlay';
import { createCaseDeck, formatObjectiveLabel } from './caseDeck';
import './casePractice.css';

export const GAME_MODES = {
  TIME_ATTACK: 'TIME_ATTACK',
  PRACTICE: 'PRACTICE',
};

export const DIFFICULTY_LEVELS = {
  EASY: {
    name: 'Easy',
    timeLimit: 60,
    timePenalty: 3,
    multiplier: 1,
    showHints: true,
  },
  MEDIUM: {
    name: 'Medium',
    timeLimit: 45,
    timePenalty: 5,
    multiplier: 1.5,
    showHints: false,
  },
  HARD: {
    name: 'Hard',
    timeLimit: 30,
    timePenalty: 7,
    multiplier: 2,
    showHints: false,
  },
};

const DEFAULT_STATS = {
  bestScore: 0,
  bestStreak: 0,
  gamesPlayed: 0,
  totalAttempts: 0,
  correctAnswers: 0,
};

const INITIAL_POWER_UPS = {
  timeFreeze: 2,
  objectiveReveal: 2,
  skipQuestion: 1,
};

function renderInlineCode(text) {
  if (typeof text !== 'string' || !text.includes('`')) return text;
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={index} className="case-play__code">{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

function readStats(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_STATS;
    return { ...DEFAULT_STATS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STATS;
  }
}

function writeStats(storageKey, stats) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

export default function CasePracticeGame({
  cases,
  topic,
  gameTitle,
  gameSlug,
  gameType,
  soundContext,
  getStatsKey,
  regionLabel,
  questionLabel,
  className = '',
  monoChoices = false,
  counterNoun = 'cases',
  idleIcon: IdleIcon = FiZap,
}) {
  const { addXP, recordGameResult, user } = useContext(UserContext) || {};
  const statsKey = getStatsKey(user);

  const promptRef = useRef(null);
  const advanceTimeoutRef = useRef(null);
  const noticeTimeoutRef = useRef(null);
  const handleSelectRef = useRef(null);
  const advanceRef = useRef(null);
  const endGameRef = useRef(null);
  const hasEndedRef = useRef(false);

  // Deck outlives individual rounds so replays rotate through the entire bank.
  const deck = useMemo(() => createCaseDeck(cases), [cases]);

  const [gameStarted, setGameStarted] = useState(false);
  const [gameMode, setGameMode] = useState(null);
  const [difficulty, setDifficulty] = useState('EASY');
  const [showDifficultySelect, setShowDifficultySelect] = useState(false);
  const [showGameOver, setShowGameOver] = useState(false);
  const [endSummary, setEndSummary] = useState(null);

  const [gameStats, setGameStats] = useState(() => readStats(statsKey));
  const [gameId, setGameId] = useState(null);

  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [answeredIds, setAnsweredIds] = useState(() => new Set());
  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [incorrectAnswers, setIncorrectAnswers] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [bestRoundStreak, setBestRoundStreak] = useState(0);
  const [combo, setCombo] = useState(0);
  const [comboMultiplier, setComboMultiplier] = useState(1);
  const [timeRemaining, setTimeRemaining] = useState(DIFFICULTY_LEVELS.EASY.timeLimit);
  const [startTime, setStartTime] = useState(null);
  const [answerStartTime, setAnswerStartTime] = useState(null);
  const [powerUps, setPowerUps] = useState(INITIAL_POWER_UPS);

  const [result, setResult] = useState(null);
  const [notice, setNotice] = useState('');
  const [scoreBump, setScoreBump] = useState(false);
  const [streakBump, setStreakBump] = useState(false);

  useEffect(() => {
    setGameStats(readStats(statsKey));
  }, [statsKey]);

  useEffect(() => {
    if (soundContext) SoundManager.setGameContext?.(soundContext);
    return () => {
      clearTimeout(advanceTimeoutRef.current);
      clearTimeout(noticeTimeoutRef.current);
      if (soundContext) SoundManager.setGameContext?.('default');
    };
  }, [soundContext]);

  useEffect(() => {
    if (!gameType) return undefined;
    let active = true;
    const fetchGameData = async () => {
      try {
        const response = await getAllGames({ type: gameType });
        const games = response?.data?.data?.games || response?.data?.data || [];
        if (active && Array.isArray(games) && games.length > 0) {
          setGameId(games[0]._id || games[0].id || null);
        }
      } catch {
        // Offline or guest sessions still record results using gameSlug.
      }
    };
    fetchGameData();
    return () => { active = false; };
  }, [gameType]);

  const drawNextQuestion = () => {
    setAnswerStartTime(Date.now());
    return deck();
  };

  const showNotice = (message) => {
    clearTimeout(noticeTimeoutRef.current);
    setNotice(message);
    noticeTimeoutRef.current = setTimeout(() => setNotice(''), 2000);
  };

  const initializeGame = (mode, diff) => {
    hasEndedRef.current = false;
    clearTimeout(advanceTimeoutRef.current);
    clearTimeout(noticeTimeoutRef.current);
    advanceTimeoutRef.current = null;
    scrollToTop();

    setGameMode(mode);
    setDifficulty(diff);
    setShowDifficultySelect(false);
    setShowGameOver(false);
    setEndSummary(null);
    setResult(null);
    setNotice('');
    setScore(0);
    setCorrectAnswers(0);
    setIncorrectAnswers(0);
    setCurrentStreak(0);
    setBestRoundStreak(0);
    setCombo(0);
    setComboMultiplier(1);
    setScoreBump(false);
    setStreakBump(false);
    setTimeRemaining(DIFFICULTY_LEVELS[diff].timeLimit);
    setStartTime(Date.now());
    setPowerUps(INITIAL_POWER_UPS);
    setCurrentQuestion(drawNextQuestion());
    setGameStarted(true);
    SoundManager.play('gameStart');
  };

  const endGame = async () => {
    if (hasEndedRef.current) return;
    hasEndedRef.current = true;
    clearTimeout(advanceTimeoutRef.current);
    clearTimeout(noticeTimeoutRef.current);
    advanceTimeoutRef.current = null;

    const totalAttempts = correctAnswers + incorrectAnswers;
    const previousBest = gameStats.bestScore;
    const nextBestStreak = Math.max(gameStats.bestStreak, bestRoundStreak, currentStreak);
    const updatedStats = {
      ...gameStats,
      bestScore: Math.max(previousBest, score),
      bestStreak: nextBestStreak,
      gamesPlayed: gameStats.gamesPlayed + 1,
      totalAttempts: gameStats.totalAttempts + totalAttempts,
      correctAnswers: gameStats.correctAnswers + correctAnswers,
    };

    setGameStats(updatedStats);
    writeStats(statsKey, updatedStats);

    const xpEarned = score > 0 ? Math.max(10, Math.floor(score / 10)) : 0;
    const durationMs = startTime ? Date.now() - startTime : 0;

    try {
      let award;
      if (recordGameResult) {
        award = await recordGameResult({
          ...(gameId ? { gameId } : null),
          gameSlug,
          score,
          correct: correctAnswers,
          total: totalAttempts,
          durationMs,
          difficulty: (difficulty || 'easy').toLowerCase(),
          xpEarned,
        });
      } else if (score > 0 && addXP) {
        award = await addXP(xpEarned);
      }
      if (award?.levelUp) SoundManager.play('levelUp');
    } catch {
      // Still show the summary screen if the backend is unavailable.
    }

    setEndSummary({
      score,
      bestScore: updatedStats.bestScore,
      xpEarned,
      correctAnswers,
      totalAttempts,
      bestStreak: nextBestStreak,
      isNewHighScore: score > previousBest,
    });
    setShowGameOver(true);
    SoundManager.play('gameOver');
  };
  endGameRef.current = endGame;

  useEffect(() => {
    if (!gameStarted || showGameOver || gameMode !== GAME_MODES.TIME_ATTACK) return undefined;
    if (timeRemaining <= 0) {
      endGameRef.current?.();
      return undefined;
    }
    const timerId = setTimeout(() => {
      setTimeRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timerId);
  }, [gameStarted, showGameOver, gameMode, timeRemaining]);

  const advance = () => {
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = null;
    if (hasEndedRef.current) return;
    setResult(null);
    setNotice('');
    setScoreBump(false);
    setStreakBump(false);
    setCurrentQuestion(drawNextQuestion());
    requestAnimationFrame(() => {
      const node = promptRef.current;
      if (node) {
        node.tabIndex = -1;
        node.focus({ preventScroll: true });
      }
    });
  };
  advanceRef.current = advance;

  // Timed rounds advance automatically after showing feedback.
  // Practice holds the rationale until the learner clicks Next or presses Enter.
  const scheduleAdvance = (delay) => {
    if (gameMode === GAME_MODES.TIME_ATTACK) {
      clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = setTimeout(() => advanceRef.current?.(), delay);
    }
  };

  const handleSelect = (selectedOption) => {
    if (result || !currentQuestion || hasEndedRef.current) return;
    clearTimeout(advanceTimeoutRef.current);
    setNotice('');
    setAnsweredIds((prev) => {
      if (prev.has(currentQuestion.id)) return prev;
      const next = new Set(prev);
      next.add(currentQuestion.id);
      return next;
    });

    const isCorrect = selectedOption === currentQuestion.correctAnswer;
    const level = DIFFICULTY_LEVELS[difficulty];
    const isTimeAttack = gameMode === GAME_MODES.TIME_ATTACK;

    if (isCorrect) {
      SoundManager.play('correct');
      const timeTaken = Date.now() - (answerStartTime || Date.now());
      const speedBonus = timeTaken < 2000 ? Math.round((2000 - timeTaken) / 40) : 0;

      const nextStreak = currentStreak + 1;
      setCurrentStreak(nextStreak);
      setBestRoundStreak((prev) => Math.max(prev, nextStreak));
      setStreakBump(true);

      const nextCombo = combo + 1;
      setCombo(nextCombo);
      let nextMultiplier = 1;
      if (nextCombo >= 9) nextMultiplier = 2.5;
      else if (nextCombo >= 6) nextMultiplier = 2;
      else if (nextCombo >= 3) nextMultiplier = 1.5;
      setComboMultiplier(nextMultiplier);

      if (nextCombo === 3 || nextCombo === 6 || nextCombo === 9) {
        SoundManager.play('combo');
      }

      const totalMultiplier = level.multiplier * nextMultiplier;
      const points = Math.round(100 * totalMultiplier) + speedBonus;
      setScore((prev) => prev + points);
      setScoreBump(true);
      setCorrectAnswers((prev) => prev + 1);

      let timeDelta = 0;
      if (isTimeAttack) {
        timeDelta = 5 + Math.floor(nextCombo / 5);
        setTimeRemaining((prev) => prev + timeDelta);
      }

      setResult({
        isCorrect: true,
        selected: selectedOption,
        question: currentQuestion,
        points,
        multiplier: totalMultiplier,
        speedBonus,
        timeDelta,
      });
      scheduleAdvance(1400);
    } else {
      SoundManager.play('incorrect');
      setCurrentStreak(0);
      setCombo(0);
      setComboMultiplier(1);
      setIncorrectAnswers((prev) => prev + 1);

      const timePenalty = isTimeAttack ? level.timePenalty : 0;
      const nextTime = isTimeAttack ? Math.max(0, timeRemaining - timePenalty) : timeRemaining;
      if (isTimeAttack) {
        setTimeRemaining(nextTime);
      }

      setResult({
        isCorrect: false,
        selected: selectedOption,
        question: currentQuestion,
        points: 0,
        timeDelta: -timePenalty,
      });

      if (!isTimeAttack || nextTime > 0) {
        scheduleAdvance(2000);
      }
    }
  };
  handleSelectRef.current = handleSelect;

  const options = currentQuestion?.options || [];
  const answered = Boolean(result);

  useEffect(() => {
    if (!gameStarted || showGameOver) return undefined;
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;
      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        if (idx < options.length && !answered) {
          e.preventDefault();
          handleSelectRef.current?.(options[idx]);
        }
      } else if (e.key === 'Enter' && answered && tag !== 'button' && tag !== 'a') {
        e.preventDefault();
        advanceRef.current?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, showGameOver, options, answered]);

  const handlePowerUp = (type) => {
    if (gameMode !== GAME_MODES.TIME_ATTACK || powerUps[type] <= 0 || answered) return;
    setPowerUps((prev) => ({ ...prev, [type]: prev[type] - 1 }));
    SoundManager.play('powerup');

    if (type === 'timeFreeze') {
      setTimeRemaining((prev) => prev + 5);
      showNotice('Time Freeze: +5 seconds');
    } else if (type === 'objectiveReveal') {
      const label = formatObjectiveLabel(currentQuestion?.objective);
      setCurrentQuestion((prev) => (prev ? { ...prev, showObjective: true } : prev));
      showNotice(label ? `Objective: ${label}` : 'No objective listed for this case.');
    } else if (type === 'skipQuestion') {
      setCurrentQuestion(drawNextQuestion());
      showNotice('Question skipped');
    }
  };

  if (!gameStarted) {
    if (showDifficultySelect) {
      return (
        <DifficultySelectScreen
          topic={topic}
          gameStats={gameStats}
          difficultyLevels={DIFFICULTY_LEVELS}
          onSelectDifficulty={(levelKey) => initializeGame(GAME_MODES.TIME_ATTACK, levelKey)}
          onBackClick={() => {
            setShowDifficultySelect(false);
            scrollToTop();
          }}
        />
      );
    }

    return (
      <GameModeSelectScreen
        topic={topic}
        gameStats={gameStats}
        onTimeAttackSelect={() => {
          setShowDifficultySelect(true);
          scrollToTop();
        }}
        onPracticeModeSelect={() => initializeGame(GAME_MODES.PRACTICE, 'EASY')}
      />
    );
  }

  if (showGameOver && endSummary) {
    return (
      <GameEndScreen
        gameTitle={gameTitle}
        score={endSummary.score}
        bestScore={endSummary.bestScore}
        xpEarned={endSummary.xpEarned}
        correctAnswers={endSummary.correctAnswers}
        totalAttempts={endSummary.totalAttempts}
        bestStreak={endSummary.bestStreak}
        isNewHighScore={endSummary.isNewHighScore}
        onPlayAgain={() => initializeGame(gameMode, difficulty)}
        onBackToMenu={() => {
          setGameStarted(false);
          setShowDifficultySelect(false);
          setShowGameOver(false);
          setGameMode(null);
          scrollToTop();
        }}
      />
    );
  }

  const isTimeAttack = gameMode === GAME_MODES.TIME_ATTACK;
  const level = DIFFICULTY_LEVELS[difficulty];
  const potentialXp = score > 0 ? Math.max(10, Math.floor(score / 10)) : 0;
  const objectiveLabel = formatObjectiveLabel(currentQuestion?.objective);
  const showObjectiveHint = Boolean(objectiveLabel && (level.showHints || currentQuestion?.showObjective));
  const footerState = result ? (result.isCorrect ? 'correct' : 'incorrect') : notice ? 'info' : 'idle';

  const resultMeta = (r) => {
    const parts = [];
    if (r.isCorrect) {
      parts.push(`+${r.points} points`, `${r.multiplier.toFixed(1)}x`);
      if (r.speedBonus > 0) parts.push(`+${r.speedBonus} speed bonus`);
      if (r.timeDelta > 0) parts.push(`+${r.timeDelta}s`);
    } else {
      parts.push('Streak reset');
      if (r.timeDelta < 0) parts.push(`${-r.timeDelta}s time penalty`);
    }
    const obj = formatObjectiveLabel(r.question.objective);
    if (obj) parts.push(obj);
    return parts.join(' · ');
  };

  const powerUpItems = isTimeAttack ? [
    {
      id: 'timeFreeze',
      label: 'Freeze',
      icon: FiClock,
      count: powerUps.timeFreeze,
      title: 'Add 5 seconds',
      disabled: powerUps.timeFreeze <= 0 || answered,
      onClick: () => handlePowerUp('timeFreeze'),
    },
    {
      id: 'objectiveReveal',
      label: 'Objective',
      icon: FiTarget,
      count: powerUps.objectiveReveal,
      title: 'Reveal the exam objective',
      disabled: powerUps.objectiveReveal <= 0 || answered || showObjectiveHint || !objectiveLabel,
      onClick: () => handlePowerUp('objectiveReveal'),
    },
    {
      id: 'skipQuestion',
      label: 'Skip',
      icon: FiSkipForward,
      count: powerUps.skipQuestion,
      title: 'Skip this question without penalty',
      disabled: powerUps.skipQuestion <= 0 || answered,
      onClick: () => handlePowerUp('skipQuestion'),
    },
  ] : [];

  const rootClass = ['case-play', monoChoices ? 'case-play--mono' : '', className].filter(Boolean).join(' ');

  return (
    <PracticePlay
      className={rootClass}
      label={regionLabel}
      status={(
        <PracticeStatus
          isTimeAttack={isTimeAttack}
          levelName={level.name}
          correct={correctAnswers}
          timeRemaining={timeRemaining}
          timeLimit={level.timeLimit}
          score={score}
          scoreBump={scoreBump}
          streak={currentStreak}
          multiplier={comboMultiplier}
          streakBump={streakBump}
          streakReset={Boolean(result && !result.isCorrect)}
          onEnd={endGame}
          xp={potentialXp}
        >
          <PracticeChip title="Different cases answered since you opened this game. Skipped cases do not count.">
            {answeredIds.size} of {cases.length} {counterNoun} answered
          </PracticeChip>
        </PracticeStatus>
      )}
      tools={<PracticeTools items={powerUpItems} />}
      footer={(
        <PracticeFeedback
          state={footerState}
          idleText={`Pick an answer. Keys 1 to ${options.length || 4} work too.`}
          icon={result ? (
            <span className="pp-feedback__badge pp-feedback__badge--small" aria-hidden="true">
              {result.isCorrect ? <FiCheck /> : <FiX />}
            </span>
          ) : (
            <span className="pp-feedback__badge pp-feedback__badge--small" aria-hidden="true">
              <IdleIcon />
            </span>
          )}
          meta={result ? resultMeta(result) : null}
          announce={false}
          onNext={result ? () => advanceRef.current?.() : undefined}
        >
          {result ? (
            <>
              <p>
                {result.isCorrect ? (
                  <>
                    <b className="case-play__verdict is-right">Correct.</b>{' '}
                    <strong className={monoChoices ? 'case-play__code' : undefined}>
                      {result.question.correctAnswer}
                    </strong>
                  </>
                ) : (
                  <>
                    <b className="case-play__verdict is-wrong">Incorrect.</b>{' '}
                    <em className={monoChoices ? 'case-play__code' : undefined}>{result.selected}</em>{' '}
                    is not the best fit. Correct answer:{' '}
                    <strong className={monoChoices ? 'case-play__code' : undefined}>
                      {result.question.correctAnswer}
                    </strong>.
                  </>
                )}
              </p>
              <p className="case-play__why">{renderInlineCode(result.question.why)}</p>
            </>
          ) : (
            <p>{notice}</p>
          )}
        </PracticeFeedback>
      )}
    >
      {currentQuestion ? (
        <PracticeQuestion
          label={questionLabel}
          prompt={renderInlineCode(currentQuestion.question)}
          promptRef={promptRef}
          size="md"
          shake={Boolean(result && !result.isCorrect)}
          hint={showObjectiveHint ? <>Objective: <b>{objectiveLabel}</b></> : null}
        >
          <PracticeChoices
            options={options}
            onSelect={handleSelect}
            disabled={answered}
            selected={result ? result.selected : null}
            correct={result ? currentQuestion.correctAnswer : null}
            renderStatus={(option, state) => {
              if (state === 'right') return option === result?.selected ? 'Correct · Your answer' : 'Correct answer';
              if (state === 'wrong') return 'Wrong · Your answer';
              return null;
            }}
          />
        </PracticeQuestion>
      ) : (
        <p className="pp-label">Loading question...</p>
      )}
    </PracticePlay>
  );
}
