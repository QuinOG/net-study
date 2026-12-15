import React, { useState, useEffect, useContext, useRef } from 'react';
import { UserContext } from '../../context/UserContext';
import SoundManager from '../../utils/SoundManager';
import scrollToTop from '../../utils/ScrollHelper';
import { getAllGames } from '../../services/api';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';
import GameEndScreen from '../ui/GameEndScreen';
import GameHUD from '../ui/GameHUD';
import {
  PracticePlay, PracticeStatus, PracticeTools, PracticeQuestion, PracticeChoices, PracticeFeedback,
} from '../ui/practice/PracticePlay';
import { FiClock, FiSkipForward, FiTarget } from 'react-icons/fi';
import {
  PORT_DATA, QUESTION_TYPES, GAME_MODES, DEFAULT_STATS,
  DIFFICULTY_LEVELS, BONUS_TYPES, PORT_GAME_SETTINGS
} from '../../constants/gameConstants';
import {
  ServiceIcon, getOptionPair, getQuestionProtocol, getTeachingCopy,
} from './port/portTeaching';

const TOPIC = 'Ports and protocols';

function PortGame() {
  const { addXP, recordGameResult, user } = useContext(UserContext);
  const questionRef = useRef(null);
  const answerTimeoutRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const handleAnswerClickRef = useRef(null);
  const advanceRef = useRef(null);
  const hasEndedRef = useRef(false);

  // --- State Setup ---
  const getUserKey = () => user?.id || user?.guestId || 'guest';

  const [gameStarted, setGameStarted] = useState(false);
  const [gameMode, setGameMode] = useState(null);
  const [difficulty, setDifficulty] = useState('EASY');
  const [showDifficultySelect, setShowDifficultySelect] = useState(false);
  const [showGameOver, setShowGameOver] = useState(false);
  const [gameStats, setGameStats] = useState(() => {
    const userKey = getUserKey();
    const savedStats = localStorage.getItem(`portGameStats_${userKey}`);
    return savedStats ? JSON.parse(savedStats) : DEFAULT_STATS;
  });
  const [gameId, setGameId] = useState(null);

  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [incorrectAnswers, setCumulativeIncorrectAnswers] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [multiplier, setMultiplier] = useState(1);
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [startTime, setStartTime] = useState(null);
  const [powerUps, setPowerUps] = useState(PORT_GAME_SETTINGS.INITIAL_POWER_UPS);
  // Toast feedback (power-ups). Answer feedback lives in `result` and the teaching band.
  const [feedback, setFeedback] = useState({ show: false, message: '', isCorrect: false });
  const [result, setResult] = useState(null);
  const [answerCooldown, setAnswerCooldown] = useState(false);
  const [options, setOptions] = useState([]);

  const [answerAnimation, setAnswerAnimation] = useState('');
  const [scoreAnimation, setScoreAnimation] = useState(false);
  const [streakAnimation, setStreakAnimation] = useState(false);
  const [speedBonus, setSpeedBonus] = useState(0);
  const [showSpeedBonus, setShowSpeedBonus] = useState(false);
  const [answerStartTime, setAnswerStartTime] = useState(null);
  const streakMilestones = PORT_GAME_SETTINGS.STREAK_MILESTONES;
  const [achievedMilestones, setAchievedMilestones] = useState([]);
  const [showStreakReward, setShowStreakReward] = useState(false);
  const [streakReward, setStreakReward] = useState('');
  const [activeBonus, setActiveBonus] = useState(null);
  const [showBonusMessage, setShowBonusMessage] = useState(false);
  const [bonusMessage, setBonusMessage] = useState('');
  const [bonusTimeRemaining, setBonusTimeRemaining] = useState(0);

  // --- Initial Data Loading ---
  useEffect(() => {
    const loadGameData = async () => {
      try {
        const userKey = getUserKey();
        const savedStats = localStorage.getItem(`portGameStats_${userKey}`);
        setGameStats(savedStats ? JSON.parse(savedStats) : DEFAULT_STATS);
        const gamesResponse = await getAllGames();
        const gamesList = gamesResponse?.data?.data?.games || gamesResponse?.data?.data || [];
        const portGame = Array.isArray(gamesList) ? gamesList.find(game => game.slug === 'port-master' || game.slug === 'port') : null;
        if (portGame) setGameId(portGame.id || portGame._id);
      } catch (error) {
        console.error('Error loading game data:', error);
      }
    };
    loadGameData();
  }, []);

  useEffect(() => {
    if (user) {
      const userKey = getUserKey();
      const savedStats = localStorage.getItem(`portGameStats_${userKey}`);
      setGameStats(savedStats ? JSON.parse(savedStats) : DEFAULT_STATS);
    }
  }, [user]);

  useEffect(() => {
    if (gameStats) localStorage.setItem(`portGameStats_${getUserKey()}`, JSON.stringify(gameStats));
  }, [gameStats]);

  useEffect(() => () => {
    clearTimeout(answerTimeoutRef.current);
    clearTimeout(toastTimeoutRef.current);
  }, []);

  // --- Game Mode Selection Logic ---
  const initializeGame = (mode, diff) => {
    hasEndedRef.current = false;
    clearTimeout(answerTimeoutRef.current);
    scrollToTop();
    setGameMode(mode);
    setDifficulty(diff);
    setGameStarted(true);
    setCurrentQuestion(generateQuestion());
    setShowGameOver(false);
    setResult(null);
    setUserAnswer('');
    setAnswerCooldown(false);
    setAnswerAnimation('');
    setScore(0);
    setCorrectAnswers(0);
    setCumulativeIncorrectAnswers(0);
    setCurrentStreak(0);
    setMultiplier(1);
    setTimeRemaining(DIFFICULTY_LEVELS[diff].timeLimit);
    setStartTime(Date.now());
    setPowerUps(PORT_GAME_SETTINGS.INITIAL_POWER_UPS);
    setActiveBonus(null);
    setBonusTimeRemaining(0);
    setAchievedMilestones([]);
    SoundManager.play('gameStart');
  };

  // --- Gameplay Logic ---
  useEffect(() => {
    if (!gameStarted || showGameOver || gameMode !== GAME_MODES.TIME_ATTACK) return;
    // A wrong-answer penalty can exhaust the clock between ticks.
    if (timeRemaining <= 0) {
      endGame();
      return;
    }
    const timerId = setTimeout(() => setTimeRemaining(prev => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timerId);
  }, [gameStarted, showGameOver, gameMode, timeRemaining]);

  useEffect(() => {
    if (bonusTimeRemaining > 0 && gameStarted) {
      const timer = setTimeout(() => setBonusTimeRemaining(prev => prev - 1), 1000);
      return () => clearTimeout(timer);
    } else if (bonusTimeRemaining === 0 && activeBonus) {
      setActiveBonus(null);
      setShowBonusMessage(false);
      SoundManager.play('click');
    }
  }, [bonusTimeRemaining, gameStarted]);

  const getRandomPort = () => {
    const portList = Object.keys(PORT_DATA);
    return portList[Math.floor(Math.random() * portList.length)];
  };

  const getRandomProtocol = () => {
    const protocols = [...new Set(Object.values(PORT_DATA).map(data => data.protocol))];
    return protocols[Math.floor(Math.random() * protocols.length)];
  };

  const generatePortOptions = (correctPort) => {
    const portOptions = [correctPort];
    const portList = Object.keys(PORT_DATA).filter(port => port !== correctPort).sort(() => 0.5 - Math.random());
    portOptions.push(...portList.slice(0, 3));
    return portOptions.sort(() => 0.5 - Math.random());
  };

  const generateProtocolOptions = (correctProtocol) => {
    const uniqueProtocols = [...new Set(Object.values(PORT_DATA).map(data => data.protocol))]
      .filter(protocol => protocol !== correctProtocol)
      .sort(() => 0.5 - Math.random());
    const protocolOptions = [correctProtocol, ...uniqueProtocols.slice(0, 3)];
    return protocolOptions.sort(() => 0.5 - Math.random());
  };

  const generateQuestion = () => {
    setAnswerStartTime(Date.now());
    const questionType = Math.random() > 0.5 ? QUESTION_TYPES.PORT : QUESTION_TYPES.PROTOCOL;

    if (questionType === QUESTION_TYPES.PORT) {
      const protocol = getRandomProtocol();
      const matchingPorts = Object.entries(PORT_DATA)
        .filter(([, data]) => data.protocol === protocol)
        .map(([port]) => port);
      const correctPort = matchingPorts[Math.floor(Math.random() * matchingPorts.length)];
      setOptions(generatePortOptions(correctPort));
      return {
        type: QUESTION_TYPES.PORT,
        protocol,
        correctAnswer: correctPort,
        category: PORT_DATA[correctPort].category,
        hint: `${PORT_DATA[correctPort].category.toLowerCase()}`,
        showCategory: false
      };
    }
    const port = getRandomPort();
    const protocol = PORT_DATA[port].protocol;
    setOptions(generateProtocolOptions(protocol));
    return {
      type: QUESTION_TYPES.PROTOCOL,
      port,
      correctAnswer: protocol,
      category: PORT_DATA[port].category,
      hint: `${PORT_DATA[port].category.toLowerCase()}`,
      showCategory: false
    };
  };

  const resetPopups = () => {
    setShowSpeedBonus(false);
    setShowStreakReward(false);
    setShowBonusMessage(false);
    setScoreAnimation(false);
    setStreakAnimation(false);
  };

  // Moves to the next question. Runs from the auto-advance timer or the Next button.
  const advance = () => {
    clearTimeout(answerTimeoutRef.current);
    answerTimeoutRef.current = null;
    setResult(null);
    setUserAnswer('');
    setAnswerCooldown(false);
    setAnswerAnimation('');
    resetPopups();
    setCurrentQuestion(generateQuestion());
  };
  advanceRef.current = advance;

  const handleAnswerClick = (selectedAnswer) => {
    if (answerCooldown || !currentQuestion) return;
    if (answerTimeoutRef.current) clearTimeout(answerTimeoutRef.current);
    resetPopups();
    setUserAnswer(selectedAnswer);
    setAnswerCooldown(true);
    currentQuestion.correctAnswer === selectedAnswer
      ? handleCorrectAnswer(selectedAnswer)
      : handleIncorrectAnswer(selectedAnswer);
  };
  handleAnswerClickRef.current = handleAnswerClick;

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
      } else if (e.key === 'Enter' && answerCooldown && tag !== 'button' && tag !== 'a') {
        // A focused button already handles Enter itself.
        e.preventDefault();
        advanceRef.current?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, showGameOver, options, answerCooldown]);

  const handleCorrectAnswer = (selectedAnswer) => {
    SoundManager.play('correct');

    const endTime = Date.now();
    const timeTaken = endTime - (answerStartTime || endTime);

    const calculatedSpeedBonus = timeTaken < 2000 ? Math.round((1000 - timeTaken) / 20) : 0;
    setSpeedBonus(calculatedSpeedBonus);
    if (calculatedSpeedBonus >= 20) {
      setShowSpeedBonus(true);
    }

    const newStreak = currentStreak + 1;
    setCurrentStreak(newStreak);
    setStreakAnimation(true);

    let newMultiplier = 1;
    if (newStreak >= 9) newMultiplier = 2.5;
    else if (newStreak >= 6) newMultiplier = 2;
    else if (newStreak >= 3) newMultiplier = 1.5;
    setMultiplier(newMultiplier);

    if (streakMilestones.includes(newStreak) && !achievedMilestones.includes(newStreak)) {
      setAchievedMilestones(prev => [...prev, newStreak]);
      let reward = '';
      if (newStreak >= 15) {
        reward = 'Extra Time Freeze Power-up';
        setPowerUps(prev => ({ ...prev, timeFreeze: prev.timeFreeze + 1 }));
      } else if (newStreak >= 10) {
        reward = 'Extra Skip Power-up';
        setPowerUps(prev => ({ ...prev, skipQuestion: prev.skipQuestion + 1 }));
      } else {
        reward = 'Extra Category Power-up';
        setPowerUps(prev => ({ ...prev, categoryReveal: prev.categoryReveal + 1 }));
      }
      setStreakReward(reward);
      setShowStreakReward(true);
      SoundManager.play('achievement');
    }

    if (Math.random() < 0.1) triggerRandomBonus();

    const basePoints = PORT_GAME_SETTINGS.BASE_POINTS;
    const difficultyMultiplier = DIFFICULTY_LEVELS[difficulty].multiplier;
    let totalMultiplier = difficultyMultiplier * newMultiplier;
    if (activeBonus === BONUS_TYPES.DOUBLE_POINTS) totalMultiplier *= 2;

    const scoreIncrease = Math.round(basePoints * totalMultiplier) + calculatedSpeedBonus;
    setScore(prev => prev + scoreIncrease);
    setScoreAnimation(true);

    const timePenalty = gameMode === GAME_MODES.TIME_ATTACK ? DIFFICULTY_LEVELS[difficulty].timePenalty : 0;
    if (timePenalty > 0) setTimeRemaining(prevTime => Math.max(0, prevTime + timePenalty));

    setResult({ question: currentQuestion, selected: selectedAnswer, isCorrect: true, points: scoreIncrease, timeDelta: timePenalty });
    answerTimeoutRef.current = setTimeout(() => advanceRef.current?.(), 1000);

    setCorrectAnswers(prev => prev + 1);
  };

  const handleIncorrectAnswer = (selectedAnswer) => {
    SoundManager.play('incorrect');
    setCurrentStreak(0);
    setMultiplier(1);
    setAnswerAnimation('incorrect-animation');

    const timePenalty = gameMode === GAME_MODES.TIME_ATTACK ? DIFFICULTY_LEVELS[difficulty].timePenalty : 0;
    if (timePenalty > 0) setTimeRemaining(prevTime => Math.max(0, prevTime - timePenalty));

    setResult({ question: currentQuestion, selected: selectedAnswer, isCorrect: false, points: 0, timeDelta: -timePenalty });
    answerTimeoutRef.current = setTimeout(() => advanceRef.current?.(), 1500);

    setCumulativeIncorrectAnswers(prev => prev + 1);
  };

  const showToast = (message) => {
    clearTimeout(toastTimeoutRef.current);
    setFeedback({ show: true, message, isCorrect: true });
    toastTimeoutRef.current = setTimeout(() => setFeedback({ show: false, message: '', isCorrect: false }), 1500);
  };

  const handlePowerUp = (type) => {
    if (gameMode === GAME_MODES.PRACTICE || powerUps[type] <= 0 || answerCooldown) return;
    setPowerUps(prev => ({ ...prev, [type]: prev[type] - 1 }));
    SoundManager.play('powerup');
    const effect = PORT_GAME_SETTINGS.POWER_UP_EFFECTS[type];

    switch (type) {
      case 'timeFreeze':
        setTimeRemaining(prev => prev + effect.duration);
        showToast(`Time Freeze: +${effect.duration} seconds`);
        break;
      case 'categoryReveal':
        setCurrentQuestion(prev => ({ ...prev, showCategory: true }));
        showToast(`Category: ${currentQuestion.category}`);
        break;
      case 'skipQuestion':
        setCurrentQuestion(generateQuestion());
        showToast('Question skipped!');
        break;
      default:
        break;
    }
  };

  const triggerRandomBonus = () => {
    const bonusTypes = Object.values(BONUS_TYPES);
    const randomBonus = bonusTypes[Math.floor(Math.random() * bonusTypes.length)];
    setActiveBonus(randomBonus);

    switch (randomBonus) {
      case BONUS_TYPES.DOUBLE_POINTS:
        setBonusMessage('Double points');
        setBonusTimeRemaining(15);
        break;
      case BONUS_TYPES.EXTRA_TIME:
        if (gameMode === GAME_MODES.TIME_ATTACK) {
          const extraTime = 30;
          setTimeRemaining(prev => prev + extraTime);
          setBonusMessage(`+${extraTime} seconds`);
        } else {
          setPowerUps(prev => ({ ...prev, skipQuestion: prev.skipQuestion + 1 }));
          setBonusMessage('Free skip power-up');
        }
        setBonusTimeRemaining(3);
        break;
      case BONUS_TYPES.POWER_UP:
        setPowerUps(prev => ({
          timeFreeze: prev.timeFreeze + 1,
          categoryReveal: prev.categoryReveal + 1,
          skipQuestion: prev.skipQuestion + 1
        }));
        setBonusMessage('All power-ups +1');
        setBonusTimeRemaining(3);
        break;
      case BONUS_TYPES.INSTANT_POINTS: {
        const bonusPoints = 250;
        setScore(prev => prev + bonusPoints);
        setBonusMessage(`+${bonusPoints} bonus points`);
        setBonusTimeRemaining(3);
        break;
      }
      default:
        break;
    }

    setShowBonusMessage(true);
    SoundManager.play('achievement');
  };

  // --- Game Over Logic ---
  const endGame = async () => {
    if (hasEndedRef.current) return;
    hasEndedRef.current = true;
    clearTimeout(answerTimeoutRef.current);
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
    localStorage.setItem(`portGameStats_${getUserKey()}`, JSON.stringify(updatedStats));

    const xpEarned = score > 0 ? Math.max(10, Math.floor(score / 10)) : 0;
    const durationMs = startTime ? Date.now() - startTime : 0;
    if (recordGameResult) {
      await recordGameResult({
        gameId,
        gameSlug: 'port',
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

    setShowGameOver(true);
    SoundManager.play('gameOver');
  };

  // --- Render Logic ---
  if (!gameStarted) {
    if (showDifficultySelect) {
      return (
        <DifficultySelectScreen
          topic={TOPIC}
          gameStats={gameStats}
          difficultyLevels={DIFFICULTY_LEVELS}
          onSelectDifficulty={(level) => initializeGame(GAME_MODES.TIME_ATTACK, level)}
          onBackClick={() => setShowDifficultySelect(false)}
        />
      );
    }
    return (
      <GameModeSelectScreen
        topic={TOPIC}
        gameStats={gameStats}
        onTimeAttackSelect={() => setShowDifficultySelect(true)}
        onPracticeModeSelect={() => initializeGame(GAME_MODES.PRACTICE, 'EASY')}
      />
    );
  }

  if (showGameOver) {
    return (
      <GameEndScreen
        gameTitle={TOPIC}
        score={score}
        bestScore={gameStats.bestScore}
        xpEarned={score > 0 ? Math.max(10, Math.floor(score / 10)) : 0}
        correctAnswers={correctAnswers}
        totalAttempts={correctAnswers + incorrectAnswers}
        bestStreak={Math.max(currentStreak, gameStats.bestStreak)}
        isNewHighScore={score > gameStats.bestScore}
        onPlayAgain={() => initializeGame(gameMode, difficulty)}
        onBackToMenu={() => { setGameStarted(false); setGameMode(null); setShowDifficultySelect(false); }}
      />
    );
  }

  const isTimeAttack = gameMode === GAME_MODES.TIME_ATTACK;
  const level = DIFFICULTY_LEVELS[difficulty];
  const isPortQuestion = currentQuestion?.type === QUESTION_TYPES.PORT;
  const potentialXp = score > 0 ? Math.max(10, Math.floor(score / 10)) : 0;
  const keyRange = options.length > 1 ? `1 to ${options.length}` : '1';

  const renderTileStatus = (option, state) => {
    const pair = getOptionPair(currentQuestion, option);
    if (!pair) return null;
    return (
      <>
        {isPortQuestion ? pair : `Port ${pair}`}
        {state === 'right' && (option === result.selected ? ' · Your answer' : ' · Correct')}
        {state === 'wrong' && ' · Your answer'}
      </>
    );
  };

  const powerUpItems = isTimeAttack ? [
    { type: 'timeFreeze', label: 'Freeze', icon: FiClock, title: `Add ${PORT_GAME_SETTINGS.POWER_UP_EFFECTS.timeFreeze.duration} seconds` },
    { type: 'categoryReveal', label: 'Category', icon: FiTarget, title: 'Reveal the service category', disabled: currentQuestion?.showCategory },
    { type: 'skipQuestion', label: 'Skip', icon: FiSkipForward, title: 'Skip this question without penalty' },
  ].map(({ type, disabled, ...item }) => ({
    ...item,
    id: type,
    count: powerUps[type],
    disabled: powerUps[type] <= 0 || disabled || answerCooldown,
    onClick: () => handlePowerUp(type),
  })) : [];

  return (
    <PracticePlay
      className="port-game"
      label="Port Number Game"
      overlay={(
        <GameHUD
          activeBonus={activeBonus}
          bonusTimeRemaining={bonusTimeRemaining}
          feedbackShow={feedback.show}
          feedbackMessage={feedback.message}
          feedbackIsCorrect={feedback.isCorrect}
          onFeedbackHide={() => setFeedback({ show: false, isCorrect: false, message: '' })}
          showBonus={showBonusMessage}
          bonusMessage={bonusMessage}
          showStreak={showStreakReward}
          streakReward={streakReward}
          currentStreak={currentStreak}
          showSpeedBonus={showSpeedBonus}
          speedBonus={speedBonus}
          score={score}
        />
      )}
      status={(
        <PracticeStatus
          isTimeAttack={isTimeAttack}
          levelName={level.name}
          correct={correctAnswers}
          timeRemaining={timeRemaining}
          timeLimit={level.timeLimit}
          score={score}
          scoreBump={scoreAnimation}
          streak={currentStreak}
          multiplier={multiplier}
          streakBump={streakAnimation}
          streakReset={Boolean(result && !result.isCorrect)}
          xp={potentialXp}
          onEnd={endGame}
        />
      )}
      tools={<PracticeTools items={powerUpItems} />}
      footer={(
        <PracticeFeedback
          state={result ? (result.isCorrect ? 'correct' : 'incorrect') : 'idle'}
          idleText={`Pick an answer. Keys ${keyRange} work too.`}
          icon={result && <ServiceIcon protocol={getQuestionProtocol(result.question)} />}
          meta={result && (result.isCorrect
            ? `+${result.points} points${result.timeDelta > 0 ? ` · +${result.timeDelta}s` : ''}`
            : `Streak reset${result.timeDelta < 0 ? ` · ${-result.timeDelta}s time penalty` : ''}`)}
          onNext={() => advanceRef.current?.()}
        >
          {result && <p>{getTeachingCopy(result.question, result.selected, result.isCorrect)}</p>}
        </PracticeFeedback>
      )}
    >
      {currentQuestion ? (
        <PracticeQuestion
          label={isPortQuestion ? 'Pick the port number' : 'Pick the protocol'}
          promptRef={questionRef}
          shake={answerAnimation === 'incorrect-animation'}
          prompt={isPortQuestion
            ? <>Which port does {currentQuestion.protocol} use?</>
            : <>Which protocol uses port {currentQuestion.port}?</>}
          hint={(level.showHints || currentQuestion.showCategory) && (currentQuestion.showCategory
            ? <>Category: <b>{currentQuestion.category}</b></>
            : <>Hint: {currentQuestion.hint}</>)}
        >
          <PracticeChoices
            options={options}
            onSelect={handleAnswerClick}
            disabled={answerCooldown}
            selected={userAnswer}
            correct={result ? currentQuestion.correctAnswer : null}
            renderStatus={renderTileStatus}
            compact={!isPortQuestion}
          />
        </PracticeQuestion>
      ) : (
        <p className="pp-label">Loading question...</p>
      )}
    </PracticePlay>
  );
}

export default PortGame;
