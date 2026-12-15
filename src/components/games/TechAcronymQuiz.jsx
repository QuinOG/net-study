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

// Dictionary of tech acronyms with variants and categories
const ACRONYM_DATA = {
  // Networking category
  "HTTP": {
    correct: "Hypertext Transfer Protocol",
    category: ACRONYM_CATEGORIES.NETWORKING,
    variants: ["Hypertext Transfer Protocol", "Hypertext Terminal Protocol", "High Transfer Text Protocol", "Hypertext Transmission Protocol"],
    hint: "Used for transmitting web pages"
  },
  "TCP": {
    correct: "Transmission Control Protocol",
    category: ACRONYM_CATEGORIES.NETWORKING,
    variants: ["Transmission Control Protocol", "Transport Control Protocol", "Transfer Control Protocol", "Timeout Control Protocol"],
    hint: "Connection-oriented protocol that guarantees delivery"
  },
  "IP": {
    correct: "Internet Protocol",
    category: ACRONYM_CATEGORIES.NETWORKING,
    variants: ["Internet Protocol", "Interface Protocol", "Information Protocol", "Internet Packet"],
    hint: "Fundamental protocol for routing packets on the internet"
  },
  "DNS": {
    correct: "Domain Name System",
    category: ACRONYM_CATEGORIES.NETWORKING,
    variants: ["Domain Name System", "Domain Name Server", "Digital Name Service", "Directory Naming System"],
    hint: "Translates domain names to IP addresses"
  },
  "DHCP": {
    correct: "Dynamic Host Configuration Protocol",
    category: ACRONYM_CATEGORIES.NETWORKING,
    variants: ["Dynamic Host Configuration Protocol", "Direct Host Control Protocol", "Dynamic Hub Configuration Protocol", "Device Host Configuration Process"],
    hint: "Automatically assigns IP addresses to devices"
  },
  
  // Hardware category
  "CPU": {
    correct: "Central Processing Unit",
    category: ACRONYM_CATEGORIES.HARDWARE,
    variants: ["Central Processing Unit", "Core Processing Unit", "Central Processor Unit", "Computer Processing Unit"],
    hint: "The 'brain' of a computer"
  },
  "RAM": {
    correct: "Random Access Memory",
    category: ACRONYM_CATEGORIES.HARDWARE,
    variants: ["Random Access Memory", "Rapid Access Memory", "Read Access Memory", "Runtime Addressable Memory"],
    hint: "Temporary memory that loses data when powered off"
  },
  "GPU": {
    correct: "Graphics Processing Unit",
    category: ACRONYM_CATEGORIES.HARDWARE,
    variants: ["Graphics Processing Unit", "Graphical Processing Unit", "Graphics Processor Unit", "General Processing Unit"],
    hint: "Specialized for displaying images and video"
  },
  
  // Security category
  "VPN": {
    correct: "Virtual Private Network",
    category: ACRONYM_CATEGORIES.SECURITY,
    variants: ["Virtual Private Network", "Virtual Public Network", "Virtual Protected Network", "Variable Private Network"],
    hint: "Creates a secure tunnel for your internet traffic"
  },
  "SSL": {
    correct: "Secure Sockets Layer",
    category: ACRONYM_CATEGORIES.SECURITY,
    variants: ["Secure Sockets Layer", "Secure Socket Link", "System Socket Layer", "Safe Sockets Layer"],
    hint: "Encryption protocol for secure web browsing"
  },
  "2FA": {
    correct: "Two-Factor Authentication",
    category: ACRONYM_CATEGORIES.SECURITY,
    variants: ["Two-Factor Authentication", "Two-Form Authentication", "Two-Field Authentication", "Dual Factor Authorization"],
    hint: "Requires two different types of verification"
  }
};

function TechAcronymQuiz() {
  const { addXP, recordGameResult, user } = useContext(UserContext);
  const timerRef = useRef(null);
  const advanceTimeoutRef = useRef(null);
  const advanceRef = useRef(null);
  const handleAnswerClickRef = useRef(null);
  const hasEndedRef = useRef(false);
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
  const [currentAcronym, setCurrentAcronym] = useState(null);
  const [options, setOptions] = useState([]);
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
    return savedStats ? JSON.parse(savedStats) : {
      bestScore: 0,
      bestStreak: 0,
      gamesPlayed: 0,
      totalAttempts: 0,
      correctAnswers: 0
    };
  });
  
  // Update gameStats in localStorage when user changes
  useEffect(() => {
    if (user) {
      const userKey = getUserKey();
      const savedStats = localStorage.getItem(`acronymQuizStats_${userKey}`);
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
        // Get user-specific key for localStorage
        const userKey = getUserKey();
        
        // Load game stats from localStorage
        const savedStats = localStorage.getItem(`acronymQuizStats_${userKey}`);
        
        if (savedStats) {
          setGameStats(JSON.parse(savedStats));
        } else {
          // If no saved stats found, initialize with defaults
          setGameStats(DEFAULT_STATS);
          localStorage.setItem(`acronymQuizStats_${userKey}`, JSON.stringify(DEFAULT_STATS));
        }
        
        // Get game ID from API if needed for future features
        const gamesResponse = await getAllGames();
        const gamesList = gamesResponse?.data?.data?.games || gamesResponse?.data?.data || [];
        const techAcronymGame = Array.isArray(gamesList)
          ? gamesList.find(game => game.slug === 'tech-acronym-quiz' || game.slug === 'acronym')
          : null;

        if (techAcronymGame) {
          setGameId(techAcronymGame.id || techAcronymGame._id);
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Error loading game data:', error);
        setLoading(false);
      }
    };
    
    loadGameData();
  }, []);

  // Timer effect for time attack mode
  useEffect(() => {
    if (gameStarted && gameMode === GAME_MODES.TIME_ATTACK && timeRemaining > 0) {
      timerRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleTimeOut();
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
  }, [gameStarted, gameMode, timeRemaining]);

  // Generate a question based on selected category
  const generateQuestion = () => {
    // Filter acronyms by category if one is selected
    const acronyms = Object.keys(ACRONYM_DATA).filter(acronym => 
      !selectedCategory || ACRONYM_DATA[acronym].category === selectedCategory
    );
    
    if (acronyms.length === 0) return null;
    
    // Select a random acronym
    const randomAcronym = acronyms[Math.floor(Math.random() * acronyms.length)];
    
    // Generate options
    const correctAnswer = ACRONYM_DATA[randomAcronym].correct;
    let allOptions = [...ACRONYM_DATA[randomAcronym].variants];
    
    // Shuffle options
    allOptions.sort(() => Math.random() - 0.5);
    
    setCurrentAcronym(randomAcronym);
    setOptions(allOptions);
    
    return randomAcronym;
  };

  // Add state for enhanced HUD notifications
  const [showComboMessage, setShowComboMessage] = useState(false);
  const [comboMessage, setComboMessage] = useState('');
  const [speedBonus, setSpeedBonus] = useState(0);
  const [showSpeedBonus, setShowSpeedBonus] = useState(false);
  const [answerStartTime, setAnswerStartTime] = useState(null);
  const [showStreakReward, setShowStreakReward] = useState(false);
  const [streakReward, setStreakReward] = useState('');
  const [showBonusMessage, setShowBonusMessage] = useState(false);
  const [bonusMessage, setBonusMessage] = useState('');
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
    setResult(null);
    setAnswerCooldown(false);
    
    // Reset game state
    setCurrentAcronym(generateQuestion());
    setScore(0);
    setCorrectAnswers(0);
    setIncorrectAnswers(0);
    setQuestionsAnswered(0);
    setCurrentStreak(0);
    setCombo(1);
    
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
    if (powerUps[type] <= 0) return;
    
    // Update power-up count
    setPowerUps(prev => ({
      ...prev,
      [type]: prev[type] - 1
    }));
    
    // Apply power-up effect
    switch (type) {
      case 'timeFreeze':
        // Add 5 seconds to the timer
        setTimeRemaining(prev => prev + 5);
        SoundManager.play('powerup');
        break;
      case 'categoryReveal':
        // Show the category
        setFeedback({
          show: true,
          isCorrect: true,
          message: `Category: ${ACRONYM_DATA[currentAcronym].category}`
        });
        setTimeout(() => {
          setFeedback({ show: false, isCorrect: false, message: '' });
        }, 2000);
        SoundManager.play('powerup');
        break;
      case 'skipQuestion':
        // Skip the current question
        setCurrentAcronym(generateQuestion());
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

    // Clear any existing timer using the correct reference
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

    // Store updated game stats with user-specific key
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
      console.error("Error in XP award process:", error);
    }

    // Set game over
    setShowGameOver(true);

    // Play game over sound
    SoundManager.play('gameOver');
  };

  // Handle time out
  const handleTimeOut = () => {
    // Increment questions answered counter
    setQuestionsAnswered(prev => prev + 1);
    
    // Reveal the answer in the footer while the round ends
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = null;
    setAnswerCooldown(true);
    setResult({
      acronym: currentAcronym,
      selected: null,
      correct: currentAcronym && ACRONYM_DATA[currentAcronym] ? ACRONYM_DATA[currentAcronym].correct : null,
      isCorrect: false,
      timedOut: true,
      points: 0,
    });
    
    // Increment incorrect answers
    setIncorrectAnswers(prev => prev + 1);
    
    // End the game after showing feedback briefly
    setTimeout(async () => {
      await endGame();
    }, 2000);
  };

  // Handle answer selection with enhanced feedback
  const handleAnswerClick = (selectedAnswer) => {
    if (answerCooldown || !currentAcronym) return;
    
    // Set cooldown to prevent double-clicking
    setAnswerCooldown(true);
    
    // Calculate time taken to answer
    const endTime = Date.now();
    const timeTaken = endTime - (answerStartTime || endTime);
    
    // Calculate speed bonus (only for very fast answers under 1.5 seconds)
    const calculatedSpeedBonus = timeTaken < 1500 ? Math.round((1500 - timeTaken) / 30) : 0;
    setSpeedBonus(calculatedSpeedBonus);
    
    // Only show speed bonus notification for significant bonuses (>=20)
    if (calculatedSpeedBonus >= 20) {
      setShowSpeedBonus(true);
      setTimeout(() => setShowSpeedBonus(false), 2000);
    }
    
    // Increment questions answered counter
    setQuestionsAnswered(prev => prev + 1);
    
    // Check if correct
    const isCorrect = selectedAnswer === ACRONYM_DATA[currentAcronym].correct;
    
    if (isCorrect) {
      // Correct answer
      const basePoints = 10;
      const difficultyMultiplier = DIFFICULTY_LEVELS[difficulty].multiplier;
      const timeBonusMultiplier = timeRemaining / DIFFICULTY_LEVELS[difficulty].timeLimit;
      const comboMultiplier = combo;
      
      // Calculate points with speed bonus
      const earnedPoints = Math.round((basePoints * difficultyMultiplier * timeBonusMultiplier * comboMultiplier) + calculatedSpeedBonus);
      
      // Update score and streak
      setScore(prev => prev + earnedPoints);
      setScoreAnimation(true);
      setTimeout(() => setScoreAnimation(false), 1000);
      
      const newStreak = currentStreak + 1;
      setCurrentStreak(newStreak);
      setStreakAnimation(true);
      setTimeout(() => setStreakAnimation(false), 1000);
      
      setCorrectAnswers(prev => prev + 1);
      
      // Update best streak immediately if needed
      if (newStreak > gameStats.bestStreak) {
        const updatedStats = {
          ...gameStats,
          bestStreak: newStreak
        };
        setGameStats(updatedStats);
        
        // Save to localStorage
        localStorage.setItem(`acronymQuizStats_${getUserKey()}`, JSON.stringify(updatedStats));
      }
      
      // Update combo (max 2.0)
      const newCombo = Math.min(combo + 0.1, 2.0);
      setCombo(newCombo);
      
      // Show combo message only at significant milestones
      if (newStreak === 5 || newStreak === 10 || newStreak % 10 === 0) {
        setComboMessage(`${newStreak}x Streak! ${newCombo.toFixed(1)}x Points`);
        setShowComboMessage(true);
        setTimeout(() => setShowComboMessage(false), 2000);
      }
      
      // Check for streak milestones
      if (streakMilestones.includes(newStreak) && !achievedMilestones.includes(newStreak)) {
        // Add to achieved milestones
        setAchievedMilestones(prev => [...prev, newStreak]);
        
        // Generate reward based on streak milestone
        let reward = '';
        if (newStreak >= 30) {
          reward = 'Extra Time for All Questions!';
          setPowerUps(prev => ({...prev, timeFreeze: prev.timeFreeze + 1}));
        } else if (newStreak >= 20) {
          reward = 'Skip Question Power-up';
          setPowerUps(prev => ({...prev, skipQuestion: prev.skipQuestion + 1}));
        } else {
          reward = 'Category Hint Power-up';
          setPowerUps(prev => ({...prev, categoryReveal: prev.categoryReveal + 1}));
        }
        
        // Show streak reward message
        setStreakReward(reward);
        setShowStreakReward(true);
        setTimeout(() => setShowStreakReward(false), 3000);
      }
      
      // Add time for correct answer in time attack mode
      if (gameMode === GAME_MODES.TIME_ATTACK) {
        setTimeRemaining(prev => prev + 2);
      }
      
      // Show feedback
      setResult({
        acronym: currentAcronym,
        selected: selectedAnswer,
        correct: ACRONYM_DATA[currentAcronym].correct,
        isCorrect: true,
        points: earnedPoints,
        timeDelta: gameMode === GAME_MODES.TIME_ATTACK ? 2 : 0,
      });
      
      // Play sound
      SoundManager.play('correct');
    } else {
      // Incorrect answer
      setCurrentStreak(0);
      setCombo(1);
      setIncorrectAnswers(prev => prev + 1);
      
      // Subtract time for incorrect answer in time attack mode
      const timePenalty = gameMode === GAME_MODES.TIME_ATTACK ? DIFFICULTY_LEVELS[difficulty].timePenalty : 0;
      if (timePenalty > 0) {
        setTimeRemaining(prev => Math.max(prev - timePenalty, 0));
      }
      
      // Show feedback
      setResult({
        acronym: currentAcronym,
        selected: selectedAnswer,
        correct: ACRONYM_DATA[currentAcronym].correct,
        isCorrect: false,
        points: 0,
        timeDelta: -timePenalty,
      });
      
      // Play sound
      SoundManager.play('incorrect');
    }
    
    // Generate new question after delay. Next skips the wait.
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = setTimeout(() => advanceRef.current?.(), 1500);
  };
  handleAnswerClickRef.current = handleAnswerClick;

  // Moves to the next question. Runs from the auto-advance timer, the Next button or Enter.
  const advance = () => {
    if (hasEndedRef.current) return;
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = null;
    setResult(null);
    // Speed bonus timing starts when the next question appears.
    setAnswerStartTime(Date.now());
    setCurrentAcronym(generateQuestion());
    setAnswerCooldown(false);
  };
  advanceRef.current = advance;

  useEffect(() => () => clearTimeout(advanceTimeoutRef.current), []);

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
      } else if (e.key === 'Enter' && answerCooldown && advanceTimeoutRef.current && tag !== 'button' && tag !== 'a') {
        // A focused button already handles Enter itself.
        e.preventDefault();
        advanceRef.current?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, showGameOver, options, answerCooldown]);
  
  // Reset game and go back to menu
  const goBackToMenu = () => {
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = null;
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
    setCurrentAcronym(null);
    scrollToTop();
  };

  // Update the timeUp function
  const timeUp = async () => {
    setTimeRemaining(0);
    await endGame();
  };

  const [loading, setLoading] = useState(true);
  const [showStats, setShowStats] = useState(false);
  const [topicsProgress, setTopicsProgress] = useState([]);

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
      [null, 'All categories', 'Mix of networking, hardware, and security acronyms.'],
      [ACRONYM_CATEGORIES.NETWORKING, 'Networking', 'Focus on protocols, services, and networking terminology.'],
      [ACRONYM_CATEGORIES.HARDWARE, 'Hardware', 'Computer components and hardware-related terminology.'],
      [ACRONYM_CATEGORIES.SECURITY, 'Security', 'Cybersecurity terms and technologies.'],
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
                <strong>{label}</strong>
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
  const entry = currentAcronym ? ACRONYM_DATA[currentAcronym] : null;
  const shownResult = result && result.acronym === currentAcronym ? result : null;
  const resultEntry = result ? ACRONYM_DATA[result.acronym] : null;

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
            { id: 'timeFreeze', label: '+5s', icon: FiClock, count: powerUps.timeFreeze, title: 'Add 5 seconds', disabled: powerUps.timeFreeze <= 0 || answerCooldown, onClick: () => handlePowerUp('timeFreeze') },
            { id: 'categoryReveal', label: 'Category', icon: FiTarget, count: powerUps.categoryReveal, title: 'Show the acronym category', disabled: powerUps.categoryReveal <= 0 || answerCooldown, onClick: () => handlePowerUp('categoryReveal') },
            { id: 'skipQuestion', label: 'Skip', icon: FiSkipForward, count: powerUps.skipQuestion, title: 'Skip this acronym', disabled: powerUps.skipQuestion <= 0 || answerCooldown, onClick: () => handlePowerUp('skipQuestion') },
          ]}
        />
      )}
      footer={(
        <PracticeFeedback
          state={result ? (result.isCorrect ? 'correct' : 'incorrect') : 'idle'}
          idleText={`Pick what ${currentAcronym || 'it'} stands for. Keys 1 to ${options.length || 4} work too.`}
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
              {!result.isCorrect && result.selected && <><em>{result.selected}</em> is not it. </>}
              {result.correct && <>{result.acronym} stands for <strong>{result.correct}</strong>. </>}
              {resultEntry?.hint && <span className="acro-play__why">{resultEntry.hint}.</span>}
            </p>
          )}
        </PracticeFeedback>
      )}
    >
      {entry ? (
        <PracticeQuestion
          label="What does it stand for?"
          prompt={currentAcronym}
          shake={Boolean(shownResult && !shownResult.isCorrect)}
          hint={level.showHints ? entry.hint : null}
        >
          <PracticeChoices
            options={options}
            onSelect={handleAnswerClick}
            disabled={answerCooldown}
            selected={shownResult?.selected ?? null}
            correct={shownResult ? shownResult.correct : null}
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
