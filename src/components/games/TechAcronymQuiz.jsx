import React, { useState, useEffect, useContext, useRef } from 'react';
import { Link } from 'react-router-dom';
import { UserContext } from '../../context/UserContext';
import SoundManager from '../../utils/SoundManager';
import scrollToTop from '../../utils/ScrollHelper';
import { getAllGames } from '../../services/api';
import GameEndScreen from '../ui/GameEndScreen';
import { FiCheck, FiClock, FiLogOut, FiSkipForward, FiTarget, FiX } from 'react-icons/fi';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';
import PracticeSetupFrame, { BackIcon } from '../ui/PracticeSetupFrame';
import '../../styles/ui/DifficultySelectScreen.css';
import GameHUD from '../ui/GameHUD';
import {
  PracticePlay, PracticeStatus, PracticeChip, PracticeTools,
  PracticeQuestion, PracticeChoices, PracticeFeedback,
} from '../ui/practice/PracticePlay';
import acronymCases from './acronymCases.json';
import { createRoundDeck, shuffle } from './roundDeck';
import '../../styles/games/TechAcronymQuiz.css';

// Organize acronyms by category
const ACRONYM_CATEGORIES = {
  NETWORKING: 'Networking',
  HARDWARE: 'Hardware',
  SOFTWARE: 'Software',
  SECURITY: 'Security'
};

// Game modes
const GAME_MODES = {
  TIME_ATTACK: 'TIME_ATTACK',
  PRACTICE: 'PRACTICE'
};

// Difficulty levels with their settings
const DIFFICULTY_LEVELS = {
  EASY: {
    name: 'Easy',
    timeLimit: 20,
    timePenalty: 3,
    multiplier: 1,
    showHints: true
  },
  MEDIUM: {
    name: 'Medium',
    timeLimit: 15,
    timePenalty: 3,
    multiplier: 1.5,
    showHints: false
  },
  HARD: {
    name: 'Hard',
    timeLimit: 10,
    timePenalty: 3,
    multiplier: 2,
    showHints: false
  }
};

// Default statistics for new users
const DEFAULT_STATS = {
  bestScore: 0,
  bestStreak: 0,
  gamesPlayed: 0,
  totalAttempts: 0,
  correctAnswers: 0
};

const OPTION_COUNT = 4;

const ensureSentence = (text) => {
  if (!text) return '';
  return /[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`;
};

export function buildAcronymQuestion(item, cases = acronymCases, random = Math.random) {
  if (!item) return null;
  const sameCategory = cases.filter(
    (candidate) => candidate.category === item.category && candidate.id !== item.id,
  );
  const distractors = shuffle(sameCategory, random)
    .slice(0, OPTION_COUNT - 1)
    .map((candidate) => candidate.id);

  if (distractors.length < OPTION_COUNT - 1) {
    const used = new Set([item.id, ...distractors]);
    const fallback = shuffle(
      cases.filter((candidate) => !used.has(candidate.id)),
      random,
    ).slice(0, OPTION_COUNT - 1 - distractors.length);
    distractors.push(...fallback.map((candidate) => candidate.id));
  }

  return {
    ...item,
    options: shuffle([item.id, ...distractors], random),
  };
}

export function createAcronymQuestionSource(cases = acronymCases, random = Math.random) {
  const deck = createRoundDeck(random);

  return (category = null) => {
    const pool = category
      ? cases.filter((item) => item.category === category)
      : cases;
    if (!pool.length) return null;
    const [picked] = deck.draw(pool, 1);
    return buildAcronymQuestion(picked, cases, random);
  };
}

const CASES_BY_ID = new Map(acronymCases.map((item) => [item.id, item]));

function TechAcronymQuiz() {
  const { addXP, recordGameResult, user } = useContext(UserContext);
  const timerRef = useRef(null);
  const advanceTimeoutRef = useRef(null);
  const endTimeoutRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const advanceRef = useRef(null);
  const handleAnswerClickRef = useRef(null);
  const endGameRef = useRef(null);
  const handleTimeOutRef = useRef(null);
  const hasEndedRef = useRef(false);
  const [drawQuestion] = useState(() => createAcronymQuestionSource(acronymCases));
  const [confirmingQuit, setConfirmingQuit] = useState(false);

  // Get current user ID for localStorage key
  const getUserKey = () => {
    return user?.id || user?.guestId || 'guest';
  };

  // Game state
  const [gameStarted, setGameStarted] = useState(false);
  const [gameMode, setGameMode] = useState(null);
  const [difficulty, setDifficulty] = useState('EASY');
  const [gameId, setGameId] = useState(null);
  const [showModeSelect, setShowModeSelect] = useState(true);
  const [showCategorySelect, setShowCategorySelect] = useState(false);
  const [showDifficultySelect, setShowDifficultySelect] = useState(false);
  const [showGameOver, setShowGameOver] = useState(false);

  // Quiz state
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [categoryRevealed, setCategoryRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(15);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [combo, setCombo] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState(null);
  // Toast for power-ups. Answer feedback lives in `result` and the footer.
  const [feedback, setFeedback] = useState({ show: false, isCorrect: false, message: '' });
  const [result, setResult] = useState(null);
  const [powerUps, setPowerUps] = useState({
    timeFreeze: 2,
    categoryReveal: 2,
    skipQuestion: 1
  });
  const [answerCooldown, setAnswerCooldown] = useState(false);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [incorrectAnswers, setIncorrectAnswers] = useState(0);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [startTime, setStartTime] = useState(null);

  // Load saved game stats from localStorage with user-specific key
  const [gameStats, setGameStats] = useState(() => {
    const userKey = getUserKey();
    const savedStats = localStorage.getItem(`acronymQuizStats_${userKey}`);
    return savedStats ? JSON.parse(savedStats) : { ...DEFAULT_STATS };
  });

  // Update gameStats in localStorage when user changes
  useEffect(() => {
    if (user) {
      const userKey = getUserKey();
      const savedStats = localStorage.getItem(`acronymQuizStats_${userKey}`);
      if (savedStats) {
        setGameStats(JSON.parse(savedStats));
      } else {
        const initialStats = { ...DEFAULT_STATS };
        localStorage.setItem(`acronymQuizStats_${userKey}`, JSON.stringify(initialStats));
        setGameStats(initialStats);
      }
    }
  }, [user]);

  // Save gameStats to localStorage when they change
  useEffect(() => {
    if (user) {
      const userKey = getUserKey();
      localStorage.setItem(`acronymQuizStats_${userKey}`, JSON.stringify(gameStats));
    }
  }, [gameStats, user]);

  // Initial loading of game stats from localStorage or API
  useEffect(() => {
    const loadGameData = async () => {
      try {
        const userKey = getUserKey();
        const savedStats = localStorage.getItem(`acronymQuizStats_${userKey}`);

        if (savedStats) {
          setGameStats(JSON.parse(savedStats));
        } else {
          setGameStats(DEFAULT_STATS);
          localStorage.setItem(`acronymQuizStats_${userKey}`, JSON.stringify(DEFAULT_STATS));
        }

        const gamesResponse = await getAllGames();
        const gamesList = gamesResponse?.data?.data?.games || gamesResponse?.data?.data || [];
        const techAcronymGame = Array.isArray(gamesList)
          ? gamesList.find(game => game.slug === 'tech-acronym-quiz' || game.slug === 'acronym')
          : null;

        if (techAcronymGame) {
          setGameId(techAcronymGame.id || techAcronymGame._id);
        }
      } catch (error) {
        console.error('Error loading game data:', error);
      }
    };

    loadGameData();
  }, []);

  // Timer effect for time attack mode
  useEffect(() => {
    if (gameStarted && !showGameOver && gameMode === GAME_MODES.TIME_ATTACK && timeRemaining > 0) {
      timerRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleTimeOutRef.current?.();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [gameStarted, showGameOver, gameMode, timeRemaining]);

  // Generate a question based on selected category without replacement
  const generateQuestion = (category = selectedCategory) => {
    setCategoryRevealed(false);
    return drawQuestion(category);
  };

  // Add state for enhanced HUD notifications
  const [showComboMessage, setShowComboMessage] = useState(false);
  const [comboMessage, setComboMessage] = useState('');
  const [speedBonus, setSpeedBonus] = useState(0);
  const [showSpeedBonus, setShowSpeedBonus] = useState(false);
  const [answerStartTime, setAnswerStartTime] = useState(null);
  const [showStreakReward, setShowStreakReward] = useState(false);
  const [streakReward, setStreakReward] = useState('');
  const [showBonusMessage] = useState(false);
  const [bonusMessage] = useState('');
  const [scoreAnimation, setScoreAnimation] = useState(false);
  const [streakAnimation, setStreakAnimation] = useState(false);

  // Streak milestones with higher thresholds to reduce spam
  const streakMilestones = [10, 20, 30, 50, 100];
  const [achievedMilestones, setAchievedMilestones] = useState([]);

  // Initialize the game
  const initializeGame = (mode, diff, cat = null) => {
    hasEndedRef.current = false;
    setConfirmingQuit(false);
    setGameMode(mode);
    setDifficulty(diff);
    setSelectedCategory(cat);
    setGameStarted(true);
    setShowModeSelect(false);
    setShowCategorySelect(false);
    setShowDifficultySelect(false);
    setShowGameOver(false);
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = null;
    clearTimeout(endTimeoutRef.current);
    endTimeoutRef.current = null;
    setResult(null);
    setAnswerCooldown(false);

    // Reset game state
    setCurrentQuestion(generateQuestion(cat));
    setScore(0);
    setCorrectAnswers(0);
    setIncorrectAnswers(0);
    setQuestionsAnswered(0);
    setCurrentStreak(0);
    setCombo(1);
    setAchievedMilestones([]);

    // Set initial time based on difficulty
    setTimeRemaining(DIFFICULTY_LEVELS[diff].timeLimit);
    setStartTime(Date.now());

    // Reset power-ups
    setPowerUps({
      timeFreeze: 2,
      categoryReveal: 2,
      skipQuestion: 1
    });

    // Track answer start time for speed bonuses
    setAnswerStartTime(Date.now());

    // Play start sound
    SoundManager.play('gameStart');
  };

  // Handle power-up usage
  const handlePowerUp = (type) => {
    if (powerUps[type] <= 0 || answerCooldown || !currentQuestion) return;
    if (type === 'timeFreeze' && gameMode !== GAME_MODES.TIME_ATTACK) return;
    if (type === 'categoryReveal' && categoryRevealed) return;

    // Update power-up count
    setPowerUps(prev => ({
      ...prev,
      [type]: prev[type] - 1
    }));

    // Apply power-up effect
    switch (type) {
      case 'timeFreeze':
        setTimeRemaining(prev => prev + 5);
        SoundManager.play('powerup');
        break;
      case 'categoryReveal':
        setCategoryRevealed(true);
        setFeedback({
          show: true,
          isCorrect: true,
          message: `Category: ${currentQuestion.category}`
        });
        clearTimeout(toastTimeoutRef.current);
        toastTimeoutRef.current = setTimeout(() => {
          setFeedback({ show: false, isCorrect: false, message: '' });
        }, 2000);
        SoundManager.play('powerup');
        break;
      case 'skipQuestion':
        setAnswerStartTime(Date.now());
        setCurrentQuestion(generateQuestion());
        SoundManager.play('powerup');
        break;
      default:
        break;
    }
  };

  // End the game and update stats
  const endGame = async () => {
    if (hasEndedRef.current) return;
    hasEndedRef.current = true;
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = null;
    clearTimeout(endTimeoutRef.current);
    endTimeoutRef.current = null;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const totalAttempts = correctAnswers + incorrectAnswers;
    const updatedStats = {
      ...gameStats,
      gamesPlayed: gameStats.gamesPlayed + 1,
      totalAttempts: gameStats.totalAttempts + totalAttempts,
      correctAnswers: gameStats.correctAnswers + correctAnswers,
      bestScore: Math.max(gameStats.bestScore, score),
      bestStreak: Math.max(gameStats.bestStreak, currentStreak)
    };

    setGameStats(updatedStats);
    const userKey = getUserKey();
    localStorage.setItem(`acronymQuizStats_${userKey}`, JSON.stringify(updatedStats));

    const xpEarned = score > 0 ? Math.max(10, Math.floor(score / 10)) : 0;
    const durationMs = startTime ? Date.now() - startTime : 0;
    try {
      if (recordGameResult) {
        await recordGameResult({
          gameId,
          gameSlug: 'acronym',
          score,
          correct: correctAnswers,
          total: totalAttempts,
          durationMs,
          difficulty: (difficulty || 'easy').toLowerCase(),
          xpEarned,
        });
      } else if (score > 0 && addXP) {
        await addXP(xpEarned);
      }
    } catch (error) {
      console.error('Error in XP award process:', error);
    }

    setShowGameOver(true);
    SoundManager.play('gameOver');
  };
  endGameRef.current = endGame;

  // Handle time out
  const handleTimeOut = () => {
    setQuestionsAnswered(prev => prev + 1);

    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = null;
    setAnswerCooldown(true);
    setResult(currentQuestion ? {
      id: currentQuestion.id,
      expansion: currentQuestion.expansion,
      hint: currentQuestion.hint,
      selected: null,
      selectedExpansion: null,
      isCorrect: false,
      timedOut: true,
      points: 0,
    } : null);

    setIncorrectAnswers(prev => prev + 1);

    clearTimeout(endTimeoutRef.current);
    endTimeoutRef.current = setTimeout(() => {
      endGameRef.current?.();
    }, 2000);
  };
  handleTimeOutRef.current = handleTimeOut;

  // Handle answer selection with enhanced feedback
  const handleAnswerClick = (selectedAnswer) => {
    if (answerCooldown || !currentQuestion) return;

    setAnswerCooldown(true);

    const endTime = Date.now();
    const timeTaken = endTime - (answerStartTime || endTime);

    const calculatedSpeedBonus = timeTaken < 1500 ? Math.round((1500 - timeTaken) / 30) : 0;
    setSpeedBonus(calculatedSpeedBonus);

    if (calculatedSpeedBonus >= 20) {
      setShowSpeedBonus(true);
      setTimeout(() => setShowSpeedBonus(false), 2000);
    }

    setQuestionsAnswered(prev => prev + 1);

    const isCorrect = selectedAnswer === currentQuestion.id;
    let exhaustedClock = false;

    if (isCorrect) {
      const basePoints = 10;
      const difficultyMultiplier = DIFFICULTY_LEVELS[difficulty].multiplier;
      const timeBonusMultiplier = timeRemaining / DIFFICULTY_LEVELS[difficulty].timeLimit;
      const comboMultiplier = combo;

      const earnedPoints = Math.round((basePoints * difficultyMultiplier * timeBonusMultiplier * comboMultiplier) + calculatedSpeedBonus);

      setScore(prev => prev + earnedPoints);
      setScoreAnimation(true);
      setTimeout(() => setScoreAnimation(false), 1000);

      const newStreak = currentStreak + 1;
      setCurrentStreak(newStreak);
      setStreakAnimation(true);
      setTimeout(() => setStreakAnimation(false), 1000);

      setCorrectAnswers(prev => prev + 1);

      if (newStreak > gameStats.bestStreak) {
        const updatedStats = {
          ...gameStats,
          bestStreak: newStreak
        };
        setGameStats(updatedStats);
        localStorage.setItem(`acronymQuizStats_${getUserKey()}`, JSON.stringify(updatedStats));
      }

      const newCombo = Math.min(combo + 0.1, 2.0);
      setCombo(newCombo);

      if (newStreak === 5 || newStreak === 10 || newStreak % 10 === 0) {
        setComboMessage(`${newStreak}x Streak! ${newCombo.toFixed(1)}x Points`);
        setShowComboMessage(true);
        setTimeout(() => setShowComboMessage(false), 2000);
      }

      if (streakMilestones.includes(newStreak) && !achievedMilestones.includes(newStreak)) {
        setAchievedMilestones(prev => [...prev, newStreak]);

        let reward = '';
        if (newStreak >= 30) {
          reward = 'Extra Time for All Questions!';
          setPowerUps(prev => ({ ...prev, timeFreeze: prev.timeFreeze + 1 }));
        } else if (newStreak >= 20) {
          reward = 'Skip Question Power-up';
          setPowerUps(prev => ({ ...prev, skipQuestion: prev.skipQuestion + 1 }));
        } else {
          reward = 'Category Hint Power-up';
          setPowerUps(prev => ({ ...prev, categoryReveal: prev.categoryReveal + 1 }));
        }

        setStreakReward(reward);
        setShowStreakReward(true);
        setTimeout(() => setShowStreakReward(false), 3000);
      }

      if (gameMode === GAME_MODES.TIME_ATTACK) {
        setTimeRemaining(prev => prev + 2);
      }

      setResult({
        id: currentQuestion.id,
        expansion: currentQuestion.expansion,
        hint: currentQuestion.hint,
        selected: selectedAnswer,
        selectedExpansion: currentQuestion.expansion,
        isCorrect: true,
        points: earnedPoints,
        timeDelta: gameMode === GAME_MODES.TIME_ATTACK ? 2 : 0,
      });

      SoundManager.play('correct');
    } else {
      setCurrentStreak(0);
      setCombo(1);
      setIncorrectAnswers(prev => prev + 1);

      const timePenalty = gameMode === GAME_MODES.TIME_ATTACK ? DIFFICULTY_LEVELS[difficulty].timePenalty : 0;
      if (timePenalty > 0) {
        exhaustedClock = timeRemaining <= timePenalty;
        setTimeRemaining(prev => Math.max(prev - timePenalty, 0));
      }

      setResult({
        id: currentQuestion.id,
        expansion: currentQuestion.expansion,
        hint: currentQuestion.hint,
        selected: selectedAnswer,
        selectedExpansion: CASES_BY_ID.get(selectedAnswer)?.expansion || null,
        isCorrect: false,
        timedOut: exhaustedClock,
        points: 0,
        timeDelta: -timePenalty,
      });

      SoundManager.play('incorrect');
    }

    // Time attack auto-advances; practice waits for manual Next or Enter.
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = null;
    if (exhaustedClock) {
      clearTimeout(endTimeoutRef.current);
      endTimeoutRef.current = setTimeout(() => endGameRef.current?.(), 1500);
    } else if (gameMode === GAME_MODES.TIME_ATTACK) {
      advanceTimeoutRef.current = setTimeout(() => advanceRef.current?.(), 1500);
    }
  };
  handleAnswerClickRef.current = handleAnswerClick;

  // Moves to the next question. Runs from the auto-advance timer, the Next button, or Enter.
  const advance = () => {
    if (hasEndedRef.current) return;
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = null;
    setResult(null);
    setAnswerStartTime(Date.now());
    setCurrentQuestion(generateQuestion());
    setAnswerCooldown(false);
  };
  advanceRef.current = advance;

  useEffect(() => () => {
    clearTimeout(advanceTimeoutRef.current);
    clearTimeout(endTimeoutRef.current);
    clearTimeout(toastTimeoutRef.current);
  }, []);

  const options = currentQuestion?.options || [];

  useEffect(() => {
    if (!gameStarted || showGameOver) return undefined;
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;
      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        if (idx < options.length && !answerCooldown) {
          e.preventDefault();
          handleAnswerClickRef.current?.(options[idx]);
        }
      } else if (e.key === 'Enter' && answerCooldown && result && !result.timedOut && tag !== 'button' && tag !== 'a') {
        // A focused button already handles Enter itself.
        e.preventDefault();
        advanceRef.current?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, showGameOver, options, answerCooldown, result]);

  // Reset game and go back to menu
  const goBackToMenu = () => {
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = null;
    clearTimeout(endTimeoutRef.current);
    endTimeoutRef.current = null;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setResult(null);
    setAnswerCooldown(false);
    setConfirmingQuit(false);
    setGameStarted(false);
    setShowModeSelect(true);
    setShowGameOver(false);
    setCurrentQuestion(null);
    scrollToTop();
  };

  const [topicsProgress] = useState([]);

  const setupTopic = 'Tech acronyms';

  if (!gameStarted && !showGameOver && showModeSelect) {
    return (
      <GameModeSelectScreen
        topic={setupTopic}
        gameStats={gameStats}
        onTimeAttackSelect={() => {
          setGameMode(GAME_MODES.TIME_ATTACK);
          setShowModeSelect(false);
          setShowCategorySelect(true);
          scrollToTop();
        }}
        onPracticeModeSelect={() => {
          setGameMode(GAME_MODES.PRACTICE);
          setShowModeSelect(false);
          setShowCategorySelect(true);
          scrollToTop();
        }}
      />
    );
  }

  if (!gameStarted && !showGameOver && showCategorySelect) {
    const categories = [
      [null, 'All categories', 'Mix of networking, hardware, software, and security scenarios.'],
      [ACRONYM_CATEGORIES.NETWORKING, 'Networking', 'Focus on protocols, services, and networking terminology.'],
      [ACRONYM_CATEGORIES.HARDWARE, 'Hardware', 'Computer components, storage, and hardware interfaces.'],
      [ACRONYM_CATEGORIES.SOFTWARE, 'Software', 'Operating systems, interfaces, cloud models, and development tools.'],
      [ACRONYM_CATEGORIES.SECURITY, 'Security', 'Cybersecurity controls, encryption, and authentication terms.'],
    ];
    return (
      <PracticeSetupFrame topic={setupTopic} gameStats={gameStats} screen="category" labelledBy="acronym-category-title">
        <div className="nq-diff__head">
          <button
            type="button"
            className="nq-setup__back nq-diff__back"
            onClick={() => {
              setShowCategorySelect(false);
              setShowModeSelect(true);
              scrollToTop();
            }}
          >
            <BackIcon />
            Back to modes
          </button>
          <h1 id="acronym-category-title" className="nq-setup__title">Choose a category</h1>
        </div>
        <ul className="nq-setup__options">
          {categories.map(([value, label, description]) => (
            <li key={label}>
              <button
                type="button"
                className="nq-setup__option"
                onClick={() => {
                  setSelectedCategory(value);
                  setShowCategorySelect(false);
                  setShowDifficultySelect(true);
                  scrollToTop();
                }}
              >
                <strong>{label}</strong>{' '}
                <span>{description}</span>
              </button>
            </li>
          ))}
        </ul>
      </PracticeSetupFrame>
    );
  }

  if (!gameStarted && !showGameOver && showDifficultySelect) {
    return (
      <DifficultySelectScreen
        timed={gameMode === GAME_MODES.TIME_ATTACK}
        topic={setupTopic}
        gameStats={gameStats}
        difficultyLevels={DIFFICULTY_LEVELS}
        backLabel="Back to categories"
        onSelectDifficulty={(selectedDiff) => {
          initializeGame(gameMode || GAME_MODES.TIME_ATTACK, selectedDiff, selectedCategory);
          scrollToTop();
        }}
        onBackClick={() => {
          setShowDifficultySelect(false);
          setShowCategorySelect(true);
          scrollToTop();
        }}
      />
    );
  }

  if (showGameOver) {
    return (
      <GameEndScreen
        gameTitle="Tech Acronym Quiz"
        score={score}
        bestScore={gameStats.bestScore}
        xpEarned={score > 0 ? Math.max(10, Math.floor(score / 10)) : 0}
        correctAnswers={correctAnswers}
        totalAttempts={correctAnswers + incorrectAnswers}
        bestStreak={Math.max(currentStreak, gameStats.bestStreak)}
        isNewHighScore={score > gameStats.bestScore}
        topicsProgress={topicsProgress}
        onPlayAgain={() => {
          setShowGameOver(false);
          initializeGame(gameMode, difficulty, selectedCategory);
        }}
        onBackToMenu={goBackToMenu}
      />
    );
  }

  const isTimeAttack = gameMode === GAME_MODES.TIME_ATTACK;
  const level = DIFFICULTY_LEVELS[difficulty];
  const potentialXp = score > 0 ? Math.max(10, Math.floor(score / 10)) : 0;
  const shownResult = result && currentQuestion && result.id === currentQuestion.id ? result : null;
  const showCategoryHint = Boolean(currentQuestion && (level.showHints || categoryRevealed));

  const resultMeta = (r) => {
    if (r.timedOut) return 'Time is up. Ending the round.';
    if (r.isCorrect) return `+${r.points} points${r.timeDelta > 0 ? ` · +${r.timeDelta}s` : ''}`;
    return `Streak reset${r.timeDelta < 0 ? ` · ${-r.timeDelta}s time penalty` : ''}`;
  };

  const quitControls = confirmingQuit ? (
    <>
      <PracticeChip tone="warn" role="alert">Quit? Progress will be lost.</PracticeChip>
      <PracticeChip as="button" className="acro-play__quit" onClick={() => { setConfirmingQuit(false); goBackToMenu(); }}>
        Confirm quit
      </PracticeChip>
      <PracticeChip as="button" className="acro-play__quit" onClick={() => setConfirmingQuit(false)}>
        Keep playing
      </PracticeChip>
    </>
  ) : (
    <PracticeChip as="button" className="acro-play__quit" onClick={() => setConfirmingQuit(true)}>
      <FiLogOut aria-hidden="true" /> Back to menu
    </PracticeChip>
  );

  return (
    <PracticePlay
      className="acro-play"
      label="Tech Acronym Quiz"
      overlay={(
        <GameHUD
          feedbackShow={feedback.show}
          feedbackMessage={feedback.message}
          feedbackIsCorrect={feedback.isCorrect}
          onFeedbackHide={() => setFeedback({ show: false, isCorrect: false, message: '' })}
          showCombo={showComboMessage}
          comboMessage={comboMessage}
          showBonus={showBonusMessage}
          bonusMessage={bonusMessage}
          showStreak={showStreakReward}
          streakReward={streakReward}
          currentStreak={currentStreak}
          showSpeedBonus={showSpeedBonus}
          speedBonus={speedBonus}
          score={score}
          combo={combo}
        />
      )}
      status={(
        <PracticeStatus
          isTimeAttack={isTimeAttack}
          levelName={level.name}
          correct={correctAnswers}
          timeRemaining={timeRemaining}
          timeLimit={level.timeLimit}
          lowTimeAt={4}
          score={score}
          scoreBump={scoreAnimation}
          streak={currentStreak}
          multiplier={Number(combo.toFixed(1))}
          streakBump={streakAnimation}
          streakReset={Boolean(shownResult && !shownResult.isCorrect)}
          onEnd={isTimeAttack ? undefined : endGame}
          xp={potentialXp}
        >
          {quitControls}
          {!confirmingQuit && (
            <PracticeChip as={Link} to="/dashboard" className="acro-play__quit">
              Return to dashboard
            </PracticeChip>
          )}
        </PracticeStatus>
      )}
      tools={(
        <PracticeTools
          items={[
            { id: 'timeFreeze', label: '+5s', icon: FiClock, count: powerUps.timeFreeze, title: 'Add 5 seconds', disabled: !isTimeAttack || powerUps.timeFreeze <= 0 || answerCooldown, onClick: () => handlePowerUp('timeFreeze') },
            { id: 'categoryReveal', label: 'Category', icon: FiTarget, count: powerUps.categoryReveal, title: 'Show the acronym category', disabled: powerUps.categoryReveal <= 0 || answerCooldown || categoryRevealed, onClick: () => handlePowerUp('categoryReveal') },
            { id: 'skipQuestion', label: 'Skip', icon: FiSkipForward, count: powerUps.skipQuestion, title: 'Skip this scenario', disabled: powerUps.skipQuestion <= 0 || answerCooldown, onClick: () => handlePowerUp('skipQuestion') },
          ]}
        />
      )}
      footer={(
        <PracticeFeedback
          state={result ? (result.isCorrect ? 'correct' : 'incorrect') : 'idle'}
          idleText={`Pick the matching acronym. Keys 1 to ${options.length || 4} work too.`}
          announce={false}
          icon={result && (
            <span className="pp-feedback__badge pp-feedback__badge--small" aria-hidden="true">
              {result.isCorrect ? <FiCheck /> : <FiX />}
            </span>
          )}
          meta={result ? resultMeta(result) : null}
          onNext={result && !result.timedOut ? () => advanceRef.current?.() : undefined}
        >
          {result && (
            <p>
              {result.isCorrect ? (
                <b className="acro-play__verdict is-right">Correct.</b>
              ) : (
                <b className="acro-play__verdict is-wrong">{result.timedOut ? "Time's up." : 'Incorrect.'}</b>
              )}{' '}
              {!result.isCorrect && result.selected && (
                <>
                  <em>{result.selected}</em>
                  {result.selectedExpansion ? ` (${result.selectedExpansion})` : ''} is not it.{' '}
                </>
              )}
              <strong>{result.id}</strong> stands for <strong>{result.expansion}</strong>.{' '}
              {result.hint && <span className="acro-play__why">{ensureSentence(result.hint)}</span>}
            </p>
          )}
        </PracticeFeedback>
      )}
    >
      {currentQuestion ? (
        <PracticeQuestion
          label="Pick the matching acronym"
          prompt={currentQuestion.question}
          size="md"
          shake={Boolean(shownResult && !shownResult.isCorrect)}
          hint={showCategoryHint ? `Category: ${currentQuestion.category}` : null}
        >
          <PracticeChoices
            options={options}
            onSelect={handleAnswerClick}
            disabled={answerCooldown}
            selected={shownResult?.selected ?? null}
            correct={shownResult ? shownResult.id : null}
            renderStatus={(option, state) => {
              if (state === 'right') return option === shownResult.selected ? 'Correct · Your answer' : 'Correct answer';
              if (state === 'wrong') return 'Wrong · Your answer';
              return null;
            }}
            compact
          />
        </PracticeQuestion>
      ) : (
        <p className="pp-label">Loading question...</p>
      )}
    </PracticePlay>
  );
}

export default TechAcronymQuiz;
