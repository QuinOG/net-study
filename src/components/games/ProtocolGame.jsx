import React, { useState, useEffect, useContext, useRef } from 'react';
import { UserContext } from '../../context/UserContext';
import SoundManager from '../../utils/SoundManager';
import '../../styles/games/ProtocolGame.css';
import { getAllGames } from '../../services/api';
import scrollToTop from '../../utils/ScrollHelper';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';
import GameEndScreen from '../ui/GameEndScreen';
import {
  PracticePlay, PracticeStatus, PracticeTools, PracticeQuestion, PracticeFeedback,
} from '../ui/practice/PracticePlay';
import { FiCheck, FiClock, FiTarget, FiSkipForward, FiX, FiZap } from 'react-icons/fi';

// Use the exact same port dictionary as in PortGame.js
const PORT_DATA = {
  20: { protocol: "FTP", category: "File Transfer" },
};

// Game modes exactly like PortGame.js
const GAME_MODES = {
  TIME_ATTACK: 'TIME_ATTACK',
  PRACTICE: 'PRACTICE'
};

// Difficulty levels with identical settings
const DIFFICULTY_LEVELS = {
  EASY: {
    name: 'Easy',
    timeLimit: 60,
    timePenalty: 3,
    multiplier: 1,
    showHints: true
  },
  MEDIUM: {
    name: 'Medium',
    timeLimit: 45,
    timePenalty: 5,
    multiplier: 1.5,
    showHints: false
  },
  HARD: {
    name: 'Hard',
    timeLimit: 30,
    timePenalty: 7,
    multiplier: 2,
    showHints: false
  }
};

function ProtocolGame() {
  const { addXP, recordGameResult, user } = useContext(UserContext);
  const inputRef = useRef(null);
  const timerIdRef = useRef(null); // Add ref for timer ID
  const hasEndedRef = useRef(false);
  
  // Get current user ID for localStorage key
  const getUserKey = () => {
    return user?.id || user?.guestId || 'guest';
  };

  // Game state (note: "gameStarted" is used to match the port game)
  const [gameStarted, setGameStarted] = useState(false);
  const [gameMode, setGameMode] = useState(null);
  const [difficulty, setDifficulty] = useState('EASY');
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [incorrectAnswers, setIncorrectAnswers] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [startTime, setStartTime] = useState(null);
  const [showGameOver, setShowGameOver] = useState(false);
  
  // Initialize game stats with user-specific key
  const [gameStats, setGameStats] = useState(() => {
    const userKey = getUserKey();
    const savedStats = localStorage.getItem(`protocolGameStats_${userKey}`);
    return savedStats ? JSON.parse(savedStats) : {
      bestScore: 0,
      bestStreak: 0,
      gamesPlayed: 0,
      totalAttempts: 0,
      correctAnswers: 0
    };
  });
  
  const [showDifficultySelect, setShowDifficultySelect] = useState(false);
  const [powerUps, setPowerUps] = useState({
    timeFreeze: 2,
    categoryReveal: 2,
    skipQuestion: 1
  });
  
  // Power-up notices show in the footer while no answer result is on screen.
  const [feedback, setFeedback] = useState({
    show: false,
    message: '',
    isCorrect: false
  });
  // Last checked answer, shown in the feedback footer until its timer clears it.
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!result) return;
    const timeout = setTimeout(() => setResult(null), 1500);
    return () => clearTimeout(timeout);
  }, [result]);
  
  const [gameId, setGameId] = useState(null);

  // Add visual feedback state to match PortGame
  const [scoreAnimation, setScoreAnimation] = useState(false);
  const [streakAnimation, setStreakAnimation] = useState(false);
  const [xpEarnedPreview, setXpEarnedPreview] = useState(0);
  const [showXpPreview, setShowXpPreview] = useState(false);
  const [speedBonus, setSpeedBonus] = useState(0);
  const [showSpeedBonus, setShowSpeedBonus] = useState(false);
  
  // Add combo system to match PortGame
  const [combo, setCombo] = useState(0);
  const [comboMultiplier, setComboMultiplier] = useState(1);
  const [answerStartTime, setAnswerStartTime] = useState(null);
  
  // Update gameStats in localStorage when user changes
  useEffect(() => {
    if (user) {
      const userKey = getUserKey();
      const savedStats = localStorage.getItem(`protocolGameStats_${userKey}`);
      if (savedStats) {
        setGameStats(JSON.parse(savedStats));
      } else {
        // Initialize stats for this user if they don't exist
        const initialStats = {
          bestScore: 0,
          bestStreak: 0,
          gamesPlayed: 0,
          totalAttempts: 0,
          correctAnswers: 0
        };
        localStorage.setItem(`protocolGameStats_${userKey}`, JSON.stringify(initialStats));
        setGameStats(initialStats);
      }
    }
  }, [user]);

  // Save game stats when they change
  useEffect(() => {
    if (gameStats) {
      const userKey = getUserKey();
      localStorage.setItem(`protocolGameStats_${userKey}`, JSON.stringify(gameStats));
    }
  }, [gameStats]);

  // Timer effect for time attack mode (matching PortGame.js)
  useEffect(() => {
    if (gameStarted && gameMode === GAME_MODES.TIME_ATTACK && timeRemaining > 0) {
      timerIdRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timerIdRef.current);
            endGame();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerIdRef.current) {
        clearInterval(timerIdRef.current);
      }
    };
  }, [gameStarted, gameMode, timeRemaining]);

  // Fetch game data from backend
  useEffect(() => {
    const fetchGameData = async () => {
      try {
        // Get the protocol game from the database
        const response = await getAllGames({ type: 'protocols' });
        const games = response?.data?.data?.games || response?.data?.data || [];
        if (Array.isArray(games) && games.length > 0) {
          setGameId(games[0]._id || games[0].id);
        }
      } catch (error) {
        console.error("Error fetching game data:", error);
      }
    };

    fetchGameData();
  }, []);

  // Get a random port from our dictionary
  const getRandomPort = () => {
    const portList = Object.keys(PORT_DATA);
    const randomIndex = Math.floor(Math.random() * portList.length);
    return portList[randomIndex];
  };

  // Generate a new question and set answer start time
  const generateQuestion = () => {
    // Set the start time for this question
    setAnswerStartTime(Date.now());
    
    const port = getRandomPort();
    const protocol = PORT_DATA[port].protocol;
    const description = PORT_DATA[port].description || '';
    const category = PORT_DATA[port].category;
    return {
      port,
      protocol,
      description,
      category,
      showCategory: false
    };
  };

  // Initialize game with selected mode and difficulty
  const initializeGame = (mode, diff) => {
    hasEndedRef.current = false;
    scrollToTop();
    setGameMode(mode);
    setDifficulty(diff);
    setGameStarted(true);
    setShowGameOver(false);
    setResult(null);
    setFeedback({ show: false, message: '', isCorrect: false });
    
    // Reset game state
    setCurrentQuestion(generateQuestion());
    setScore(0);
    setCorrectAnswers(0);
    setIncorrectAnswers(0);
    setCurrentStreak(0);
    
    // Reset combo system
    setCombo(0);
    setComboMultiplier(1);
    
    // Set initial time based on difficulty
    setTimeRemaining(DIFFICULTY_LEVELS[diff].timeLimit);
    setStartTime(Date.now());
    
    // Reset power-ups
    setPowerUps({
      timeFreeze: 2,
      categoryReveal: 2,
      skipQuestion: 1
    });
    
    // Play start game sound
    SoundManager.play('gameStart');
  };

  // End the game and update stats
  const endGame = async () => {
    if (hasEndedRef.current) return;
    hasEndedRef.current = true;

    // Clear any existing timer if in time attack mode
    if (gameMode === GAME_MODES.TIME_ATTACK && timerIdRef.current) {
      clearInterval(timerIdRef.current);
    }

    const totalAttempts = correctAnswers + incorrectAnswers;
    const updatedStats = {
      ...gameStats,
      bestScore: Math.max(gameStats.bestScore, score),
      bestStreak: Math.max(gameStats.bestStreak, currentStreak),
      gamesPlayed: gameStats.gamesPlayed + 1,
      totalAttempts: gameStats.totalAttempts + totalAttempts,
      correctAnswers: gameStats.correctAnswers + correctAnswers
    };

    // Store updated game stats
    setGameStats(updatedStats);
    localStorage.setItem(`protocolGameStats_${getUserKey()}`, JSON.stringify(updatedStats));

    const xpEarned = score > 0 ? Math.max(10, Math.floor(score / 10)) : 0;
    const durationMs = startTime ? Date.now() - startTime : 0;
    try {
      let result;
      if (recordGameResult) {
        result = await recordGameResult({
          gameId,
          gameSlug: 'protocol',
          score,
          correct: correctAnswers,
          total: totalAttempts,
          durationMs,
          difficulty: (difficulty || 'easy').toLowerCase(),
          xpEarned,
        });
      } else if (score > 0 && addXP) {
        result = await addXP(xpEarned);
      }
      if (result?.levelUp) {
        SoundManager.play('levelUp');
      }
    } catch (error) {
      console.error("Exception when awarding XP:", error);
    }

    // Set game over state and play game over sound
    setShowGameOver(true);
    SoundManager.play('gameOver');
  };

  // Handle correct answer with enhanced feedback
  const handleCorrectAnswer = (typed) => {
    SoundManager.play('correct');
    
    // Calculate time taken to answer
    const endTime = Date.now();
    const timeTaken = endTime - (answerStartTime || endTime);
    
    // Calculate speed bonus (max 50 points for answering in less than 2 seconds)
    const calculatedSpeedBonus = timeTaken < 2000 ? Math.round((2000 - timeTaken) / 40) : 0;
    setSpeedBonus(calculatedSpeedBonus);
    
    if (calculatedSpeedBonus > 0) {
      setShowSpeedBonus(true);
      setTimeout(() => setShowSpeedBonus(false), 1500);
    }
    
    // Update streak and set animation
    const newStreak = currentStreak + 1;
    setCurrentStreak(newStreak);
    setStreakAnimation(true);
    setTimeout(() => setStreakAnimation(false), 1000);
    
    // Update combo and combo multiplier
    const newCombo = combo + 1;
    setCombo(newCombo);
    
    // Update combo multiplier (increases every 3 combos)
    let newMultiplier = 1;
    if (newCombo >= 9) newMultiplier = 2.5;
    else if (newCombo >= 6) newMultiplier = 2;
    else if (newCombo >= 3) newMultiplier = 1.5;
    
    setComboMultiplier(newMultiplier);
    
    // Check if we should play combo sound
    if (newCombo === 3 || newCombo === 6 || newCombo === 9) {
      SoundManager.play('combo');
    }
    
    // Calculate score increase with multiplier
    const basePoints = 100;
    const difficultyMultiplier = DIFFICULTY_LEVELS[difficulty].multiplier;
    const totalMultiplier = difficultyMultiplier * newMultiplier;
    
    const scoreIncrease = Math.round(basePoints * totalMultiplier) + calculatedSpeedBonus;
    const newScore = score + scoreIncrease;
    
    // Show score animation
    setScore(newScore);
    setScoreAnimation(true);
    setTimeout(() => setScoreAnimation(false), 1000);
    
    // Show potential XP preview
    const potentialXp = Math.max(10, Math.floor(newScore / 10));
    setXpEarnedPreview(potentialXp);
    setShowXpPreview(true);
    setTimeout(() => setShowXpPreview(false), 2000);
    
    // Add time for time attack mode
    let bonusTime = 0;
    if (gameMode === GAME_MODES.TIME_ATTACK) {
      bonusTime = 5 + Math.floor((newCombo / 5)); // Extra time for combos
      setTimeRemaining(prevTime => prevTime + bonusTime);
    }
    setResult({
      isCorrect: true,
      typed,
      port: currentQuestion.port,
      protocol: currentQuestion.protocol,
      category: currentQuestion.category,
      points: scoreIncrease,
      multiplier: totalMultiplier,
      speedBonus: calculatedSpeedBonus,
      timeDelta: bonusTime,
    });
    
    // Update stats
    setCorrectAnswers(prev => prev + 1);
  };

  // Handle incorrect answer
  const handleIncorrectAnswer = (typed) => {
    SoundManager.play('incorrect');
    
    // Reset streak and combo
    setCurrentStreak(0);
    setCombo(0);
    setComboMultiplier(1);
    
    setIncorrectAnswers(prev => prev + 1);
    
    const timePenalty = gameMode === GAME_MODES.TIME_ATTACK ? DIFFICULTY_LEVELS[difficulty].timePenalty : 0;
    setResult({
      isCorrect: false,
      typed,
      port: currentQuestion.port,
      protocol: currentQuestion.protocol,
      category: currentQuestion.category,
      points: 0,
      timeDelta: -timePenalty,
    });

    // Apply time penalty in time attack mode
    if (gameMode === GAME_MODES.TIME_ATTACK) {
      // Calculate new time after penalty
      const newTime = Math.max(0, timeRemaining - timePenalty);
      setTimeRemaining(newTime);
      
      // If time is now zero, show feedback briefly, then end the game
      if (newTime <= 0) {
        setTimeout(() => {
          endGame();
        }, 1000);
        return;
      }
    }
    
  };

  // Handle power-up usage
  const handlePowerUp = (type) => {
    if (gameMode === GAME_MODES.PRACTICE || powerUps[type] <= 0) return;
    setPowerUps(prev => ({
      ...prev,
      [type]: prev[type] - 1
    }));
    SoundManager.play('powerup');
    switch (type) {
      case 'timeFreeze':
        setFeedback({
          show: true,
          message: 'Time Freeze: +5 seconds',
          isCorrect: true
        });
        setTimeRemaining(prev => prev + 5);
        break;
      case 'categoryReveal':
        setCurrentQuestion(prev => ({
          ...prev,
          showCategory: true
        }));
        setFeedback({
          show: true,
          message: `Category: ${currentQuestion.category}`,
          isCorrect: true
        });
        break;
      case 'skipQuestion':
        setCurrentQuestion(generateQuestion());
        setFeedback({
          show: true,
          message: 'Question skipped!',
          isCorrect: true
        });
        break;
      default:
        break;
    }
    setTimeout(() => {
      setFeedback({ show: false, message: '', isCorrect: false });
    }, 2000);
  };

  // Handle answer submission
  const handleSubmit = (e) => {
    e.preventDefault();
    // Compare the entered protocol acronym (case-insensitive) with the correct one
    const answer = userAnswer.trim().toUpperCase();
    const correctProtocol = currentQuestion.protocol.toUpperCase();
    const isCorrect = answer === correctProtocol;
    const typed = userAnswer.trim();
    if (isCorrect) {
      handleCorrectAnswer(typed);
    } else {
      handleIncorrectAnswer(typed);
    }
    setUserAnswer('');
    setCurrentQuestion(generateQuestion());
    inputRef.current?.focus();
  };

  // Game mode selection and rendering
  if (!gameStarted) {
    if (showDifficultySelect) {
      return (
          <DifficultySelectScreen 
            topic="Network protocols"
            gameStats={gameStats}
            difficultyLevels={DIFFICULTY_LEVELS}
            onSelectDifficulty={(difficulty) => {
              initializeGame(GAME_MODES.TIME_ATTACK, difficulty);
              scrollToTop();
            }}
            onBackClick={() => {
              setShowDifficultySelect(false);
              scrollToTop();
            }}
          />
      );
    }
    
    return (
        <GameModeSelectScreen 
          topic="Network protocols"
          gameStats={gameStats}
          onTimeAttackSelect={() => {
            setShowDifficultySelect(true);
            scrollToTop();
          }}
          onPracticeModeSelect={() => {
            initializeGame(GAME_MODES.PRACTICE, 'EASY');
            scrollToTop();
          }}
        />
    );
  }

  // Game over screen
  if (showGameOver) {
    const isNewHighScore = score > gameStats.bestScore;
    return (
      <GameEndScreen
        gameTitle="Protocol Master Challenge"
        score={score}
        bestScore={gameStats.bestScore}
        xpEarned={Math.round(score / 10)}
        correctAnswers={correctAnswers}
        totalAttempts={correctAnswers + incorrectAnswers}
        bestStreak={Math.max(currentStreak, gameStats.bestStreak)}
        isNewHighScore={isNewHighScore}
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

  // Main game interface
  const isTimeAttack = gameMode === GAME_MODES.TIME_ATTACK;
  const level = DIFFICULTY_LEVELS[difficulty];
  const potentialXp = score > 0 ? Math.max(10, Math.floor(score / 10)) : 0;
  const notice = !result && feedback.show ? feedback.message : '';

  const resultMeta = (r) => {
    if (r.isCorrect) {
      const parts = [`+${r.points} points`, `${r.multiplier.toFixed(1)}x`];
      if (r.speedBonus > 0) parts.push(`+${r.speedBonus} speed bonus`);
      if (r.timeDelta > 0) parts.push(`+${r.timeDelta}s`);
      return parts.join(' · ');
    }
    return `Streak reset${r.timeDelta < 0 ? ` · ${-r.timeDelta}s time penalty` : ''}`;
  };

  return (
    <PracticePlay
      className="proto-play"
      label="Protocol game"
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
          multiplier={comboMultiplier}
          streakBump={streakAnimation}
          streakReset={Boolean(result && !result.isCorrect)}
          onEnd={endGame}
          xp={potentialXp}
        />
      )}
      tools={isTimeAttack && (
        <PracticeTools
          items={[
            { id: 'timeFreeze', label: 'Freeze', icon: FiClock, count: powerUps.timeFreeze, title: 'Add 5 seconds', disabled: powerUps.timeFreeze <= 0, onClick: () => handlePowerUp('timeFreeze') },
            { id: 'categoryReveal', label: 'Category', icon: FiTarget, count: powerUps.categoryReveal, title: 'Reveal the protocol category', disabled: powerUps.categoryReveal <= 0 || currentQuestion?.showCategory, onClick: () => handlePowerUp('categoryReveal') },
            { id: 'skipQuestion', label: 'Skip', icon: FiSkipForward, count: powerUps.skipQuestion, title: 'Skip this question without penalty', disabled: powerUps.skipQuestion <= 0, onClick: () => handlePowerUp('skipQuestion') },
          ]}
        />
      )}
      footer={(
        <PracticeFeedback
          state={result ? (result.isCorrect ? 'correct' : 'incorrect') : notice ? 'info' : 'idle'}
          idleText="Type the protocol name and press Enter."
          icon={result ? (
            <span className="pp-feedback__badge pp-feedback__badge--small" aria-hidden="true">
              {result.isCorrect ? <FiCheck /> : <FiX />}
            </span>
          ) : (
            <span className="pp-feedback__badge pp-feedback__badge--small" aria-hidden="true"><FiZap /></span>
          )}
          meta={result ? resultMeta(result) : null}
          announce={false}
        >
          {result ? (
            result.isCorrect ? (
              <p><b className="proto-play__verdict is-right">Correct.</b> Port {result.port} carries <strong>{result.protocol}</strong>, a {result.category.toLowerCase()} protocol.</p>
            ) : (
              <p>
                <b className="proto-play__verdict is-wrong">Incorrect.</b>{' '}
                {result.typed ? <><em>{result.typed}</em> does not use port {result.port}. </> : null}
                Port {result.port} carries <strong>{result.protocol}</strong>, a {result.category.toLowerCase()} protocol.
              </p>
            )
          ) : (
            <p>{notice}</p>
          )}
        </PracticeFeedback>
      )}
    >
      {currentQuestion ? (
        <PracticeQuestion
          label="Name the protocol"
          prompt={<>Which protocol uses port <span className="proto-play__port">{currentQuestion.port}</span>?</>}
          shake={Boolean(result && !result.isCorrect)}
          hint={(level.showHints || currentQuestion.showCategory)
            ? <>Category: <b>{currentQuestion.category}</b></>
            : null}
        >
          {currentQuestion.description && (
            <p className="proto-play__desc">{currentQuestion.description}</p>
          )}
          <form className="proto-play__form" onSubmit={handleSubmit}>
            <label className="proto-play__label" htmlFor="answer-input">Protocol name</label>
            <div className="proto-play__row">
              <input
                id="answer-input"
                ref={inputRef}
                className="proto-play__input"
                type="text"
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="e.g. HTTP"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck="false"
                autoFocus
                required
              />
              <button type="submit" className="proto-play__check">Check</button>
            </div>
          </form>
        </PracticeQuestion>
      ) : (
        <p className="pp-label">Loading question...</p>
      )}
    </PracticePlay>
  );
}

export default ProtocolGame;
