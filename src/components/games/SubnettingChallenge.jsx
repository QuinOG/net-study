import React, { useState, useEffect, useContext, useRef } from 'react';
import { useNavigate } from '../../router';
import { UserContext } from '../../context/UserContext';
import SoundManager from '../../utils/SoundManager';
import scrollToTop from '../../utils/ScrollHelper';
import { getAllGames, submitGameResults } from '../../services/api';
import GameEndScreen from '../ui/GameEndScreen';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';
import {
  PracticePlay, PracticeStatus, PracticeTools, PracticeQuestion, PracticeFeedback,
} from '../ui/practice/PracticePlay';
import { FiClock, FiGrid, FiSearch, FiSkipForward } from 'react-icons/fi';
import { Scenario, Steps } from './network/QuestionParts';
import {
  createSubnetDeck,
  getSubnetDetails,
  buildSubnetHint,
  buildSubnetSteps,
} from './network/subnetLogic';
import '../../styles/games/SubnettingChallenge.css';

// Game modes
const GAME_MODES = {
  TIME_ATTACK: 'TIME_ATTACK',
  PRACTICE: 'PRACTICE'
};

// Difficulty levels with settings
const DIFFICULTY_LEVELS = {
  EASY: {
    name: 'Easy',
    timeLimit: 120,
    timePenalty: 10,
    multiplier: 1,
    prefixRange: [20, 24], // Easier CIDR prefixes
    showHints: true
  },
  MEDIUM: {
    name: 'Medium',
    timeLimit: 90,
    timePenalty: 15,
    multiplier: 1.5,
    prefixRange: [16, 28], // More varied CIDR prefixes
    showHints: false
  },
  HARD: {
    name: 'Hard',
    timeLimit: 60,
    timePenalty: 20,
    multiplier: 2,
    prefixRange: [8, 30], // Full range of CIDR prefixes
    showHints: false
  }
};

const SUBNET_FIELDS = [
  { key: 'network', id: 'network-input', label: 'Network address', short: 'Network', placeholder: 'e.g. 192.168.1.0' },
  { key: 'broadcast', id: 'broadcast-input', label: 'Broadcast address', short: 'Broadcast', placeholder: 'e.g. 192.168.1.255' },
  { key: 'firstUsable', id: 'first-usable-input', label: 'First usable IP', short: 'First usable', placeholder: 'e.g. 192.168.1.1' },
  { key: 'lastUsable', id: 'last-usable-input', label: 'Last usable IP', short: 'Last usable', placeholder: 'e.g. 192.168.1.254' },
];

function SubnettingChallenge() {
  const navigate = useNavigate();
  const { userStats, addXP, recordGameResult, updateStats, user } = useContext(UserContext);
  const timerIdRef = useRef(null); // Add ref for timer ID
  const hasEndedRef = useRef(false);
  const fieldRefs = useRef({});
  const subnetDecksRef = useRef({});
  // Display-only record of the last check, for field marks and the feedback footer.
  const [lastCheck, setLastCheck] = useState(null);
  
  // Game state
  const [gameStarted, setGameStarted] = useState(false);
  const [gameMode, setGameMode] = useState(null);
  const [difficulty, setDifficulty] = useState('EASY');
  const [showDifficultySelect, setShowDifficultySelect] = useState(false);
  const [showGameOver, setShowGameOver] = useState(false);
  const [gameId, setGameId] = useState(null);
  
  // Challenge state
  const [ip, setIp] = useState('');
  const [prefix, setPrefix] = useState(24);
  const [scenario, setScenario] = useState('');
  const [networkAnswer, setNetworkAnswer] = useState('');
  const [broadcastAnswer, setBroadcastAnswer] = useState('');
  const [firstUsableAnswer, setFirstUsableAnswer] = useState('');
  const [lastUsableAnswer, setLastUsableAnswer] = useState('');
  const [submitCooldown, setSubmitCooldown] = useState(false); // Cooldown state to prevent answer spamming
  
  // Performance tracking
  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [incorrectAnswers, setIncorrectAnswers] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [feedback, setFeedback] = useState({ show: false, isCorrect: false, message: '' });
  const [startTime, setStartTime] = useState(null);
  
  // Power-ups
  const [powerUps, setPowerUps] = useState({
    timeFreeze: 2,
    showFirst: 2, // Show the first answer (network address)
    skipQuestion: 1
  });
  
  // Game stats
  const [gameStats, setGameStats] = useState(() => {
    const savedStats = localStorage.getItem('subnettingGameStats');
    return savedStats ? JSON.parse(savedStats) : {
      bestScore: 0,
      bestStreak: 0,
      gamesPlayed: 0,
      totalAttempts: 0,
      correctAnswers: 0
    };
  });

  // Generate a new challenge based on difficulty without back-to-back prefix repeats
  const generateChallenge = (diffOverride) => {
    const activeDifficulty = diffOverride || difficulty;

    // Clear previous answers
    setNetworkAnswer('');
    setBroadcastAnswer('');
    setFirstUsableAnswer('');
    setLastUsableAnswer('');
    
    // Clear feedback
    setFeedback({ show: false, isCorrect: false, message: '' });
    setLastCheck(null);
    
    if (!subnetDecksRef.current[activeDifficulty]) {
      subnetDecksRef.current[activeDifficulty] = createSubnetDeck(activeDifficulty);
    }
    const next = subnetDecksRef.current[activeDifficulty].draw();
    setIp(next.ip);
    setPrefix(next.prefix);
    setScenario(next.scenario);
    
    // Make sure cooldown is disabled after generating a new challenge
    setSubmitCooldown(false);
    
    // Play sound
    SoundManager.play('click');
  };

  // Initialize game with selected mode and difficulty
  const initializeGame = (mode, diff) => {
    hasEndedRef.current = false;
    scrollToTop();
    setGameMode(mode);
    setDifficulty(diff);
    setGameStarted(true);
    setShowGameOver(false);
    
    // Reset game state
    setScore(0);
    setCorrectAnswers(0);
    setIncorrectAnswers(0);
    setCurrentStreak(0);
    setTimeRemaining(DIFFICULTY_LEVELS[diff].timeLimit);
    
    // Reset power-ups
    setPowerUps({
      timeFreeze: 2,
      showFirst: 2,
      skipQuestion: 1
    });
    
    // Generate first challenge using the chosen difficulty
    generateChallenge(diff);
    
    // Play start sound
    SoundManager.play('gameStart');
    
    setStartTime(Date.now());
  };

  // Handle power-up usage
  const handlePowerUp = (type) => {
    // No power-ups in practice mode or if all used
    if (gameMode === GAME_MODES.PRACTICE || powerUps[type] <= 0) return;
    
    // Update power-up count
    setPowerUps(prev => ({
      ...prev,
      [type]: prev[type] - 1
    }));
    
    SoundManager.play('powerup');
    
    // Apply power-up effect
    switch (type) {
      case 'timeFreeze':
        // Add time in time attack mode
        setTimeRemaining(prev => prev + 15);
        setFeedback({
          show: true,
          isCorrect: true,
          kind: 'info',
          message: "Time freeze activated! +15 seconds"
        });
        break;
      case 'showFirst':
        // Show the network address
        setNetworkAnswer(getSubnetDetails(ip, prefix).network);
        setFeedback({
          show: true,
          isCorrect: true,
          kind: 'info',
          message: "Network address revealed!"
        });
        break;
      case 'skipQuestion':
        // Generate a new question
        generateChallenge();
        setFeedback({
          show: true,
          isCorrect: true,
          kind: 'info',
          message: "Question skipped!"
        });
        break;
      default:
        break;
    }
    
    // Hide feedback after 1.5 seconds
    setTimeout(() => {
      setFeedback({ show: false, isCorrect: false, message: '' });
    }, 1500);
  };

  // Fetch game data from backend
  useEffect(() => {
    const fetchGameData = async () => {
      try {
        // Get the subnetting game from the database
        const response = await getAllGames({ type: 'subnetting' });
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

  // End the game and update stats
  const xpEarned = score > 0 ? Math.max(10, Math.floor(score / 10)) : 0;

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
    localStorage.setItem('subnettingGameStats', JSON.stringify(updatedStats));

    const durationMs = startTime ? Date.now() - startTime : 0;
    try {
      if (recordGameResult) {
        await recordGameResult({
          gameId,
          gameSlug: 'subnet',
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
      console.error("Exception when awarding XP:", error);
    }

    // Set game over state and play game over sound
    setShowGameOver(true);
    SoundManager.play('gameOver');
  };

  // Timer effect for time attack mode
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

  // Save game stats when they change
  useEffect(() => {
    localStorage.setItem('subnettingGameStats', JSON.stringify(gameStats));
  }, [gameStats]);

  // Set game context for proper volume adjustment
  useEffect(() => {
    // Set game context for volume balancing
    SoundManager.setGameContext('SubnettingChallenge');
    
    // Cleanup when component unmounts
    return () => {
      // Reset game context when unmounting
      SoundManager.setGameContext('default');
    };
  }, []);

  // Keyboard flow: focus the first field for each new challenge, and the first
  // wrong field once the retry cooldown ends.
  useEffect(() => {
    if (!gameStarted || showGameOver) return;
    if (submitCooldown) return;
    const firstWrong = lastCheck && !lastCheck.ok
      ? SUBNET_FIELDS.find(({ key }) => !lastCheck.fields[key].ok)?.key
      : null;
    fieldRefs.current[firstWrong || 'network']?.focus();
  }, [ip, prefix, submitCooldown, gameStarted, showGameOver]);

  // Only whole octets guaranteed by the prefix can be supplied in advance.
  const fixedOctets = Math.floor(prefix / 8);
  const fixedPart = ip.split('.').slice(0, fixedOctets).join('.') + '.';
  const expandAddress = (value) => {
    const raw = value.trim();
    return raw.split('.').length === 4 - fixedOctets ? fixedPart + raw : raw;
  };

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    
    // If in cooldown, do nothing
    if (submitCooldown) return;
    
    // Set cooldown to prevent answer spamming
    setSubmitCooldown(true);
    
    // Calculate correct answers
    const details = getSubnetDetails(ip, prefix);
    const correctNetwork = details.network;
    const correctBroadcast = details.broadcast;
    const correctFirstUsable = details.firstUsable;
    const correctLastUsable = details.lastUsable;
    
    // Check user answers
    const networkCorrect = expandAddress(networkAnswer) === correctNetwork;
    const broadcastCorrect = expandAddress(broadcastAnswer) === correctBroadcast;
    const firstUsableCorrect = expandAddress(firstUsableAnswer) === correctFirstUsable;
    const lastUsableCorrect = expandAddress(lastUsableAnswer) === correctLastUsable;
    const allCorrect = networkCorrect && broadcastCorrect && firstUsableCorrect && lastUsableCorrect;
    setLastCheck({
      ok: allCorrect,
      ip,
      prefix,
      details,
      points: allCorrect ? Math.round(100 * DIFFICULTY_LEVELS[difficulty].multiplier) : 0,
      timeDelta: gameMode === GAME_MODES.TIME_ATTACK
        ? (allCorrect ? 10 : -DIFFICULTY_LEVELS[difficulty].timePenalty)
        : 0,
      fields: {
        network: { ok: networkCorrect, expected: correctNetwork, given: networkAnswer },
        broadcast: { ok: broadcastCorrect, expected: correctBroadcast, given: broadcastAnswer },
        firstUsable: { ok: firstUsableCorrect, expected: correctFirstUsable, given: firstUsableAnswer },
        lastUsable: { ok: lastUsableCorrect, expected: correctLastUsable, given: lastUsableAnswer },
      },
    });
    
    if (allCorrect) {
      // All answers correct
      
      // Update streak and score
      const newStreak = currentStreak + 1;
      setCurrentStreak(newStreak);
      
      // Calculate points based on difficulty
      const difficultyMultiplier = DIFFICULTY_LEVELS[difficulty].multiplier;
      const pointsEarned = Math.round(100 * difficultyMultiplier);
      
      setScore(prev => prev + pointsEarned);
      setCorrectAnswers(prev => prev + 1);
      
      // Add time for time attack mode
      if (gameMode === GAME_MODES.TIME_ATTACK) {
        setTimeRemaining(prev => prev + 10); // Add 10 seconds for correct answer
      }
      
      // Show feedback
      setFeedback({
        show: true,
        isCorrect: true,
        message: `Correct! +${pointsEarned} points`
      });
      
      // Play correct sound
      SoundManager.play('correct');
      
      // Generate new challenge after a delay to show feedback
      setTimeout(() => {
        generateChallenge(); // This will also reset the cooldown
      }, 1500);
    } else {
      // Some answers incorrect
      setCurrentStreak(0);
      setIncorrectAnswers(prev => prev + 1);
      
      // Apply time penalty in time attack mode
      if (gameMode === GAME_MODES.TIME_ATTACK) {
        // Calculate new time after penalty
        const newTime = Math.max(0, timeRemaining - DIFFICULTY_LEVELS[difficulty].timePenalty);
        setTimeRemaining(newTime);
        
        // If time is now zero, end the game immediately
        if (newTime <= 0) {
          // Show feedback briefly before ending game
          let feedback = "Incorrect answers:\n";
          if (!networkCorrect) feedback += `Network address should be ${correctNetwork}\n`;
          if (!broadcastCorrect) feedback += `Broadcast address should be ${correctBroadcast}\n`;
          if (!firstUsableCorrect) feedback += `First usable address should be ${correctFirstUsable}\n`;
          if (!lastUsableCorrect) feedback += `Last usable address should be ${correctLastUsable}\n`;
          
          setFeedback({
            show: true,
            isCorrect: false,
            message: feedback
          });
          SoundManager.play('wrong');
          
          // Short delay before ending game
          setTimeout(() => {
            endGame();
          }, 2000); // Reduced from 3000ms to 2000ms for shorter feedback time
          return;
        }
      }
      
      // Show detailed feedback
      let feedbackMsg = "Incorrect answers:\n";
      if (!networkCorrect) feedbackMsg += `Network address should be ${correctNetwork}\n`;
      if (!broadcastCorrect) feedbackMsg += `Broadcast address should be ${correctBroadcast}\n`;
      if (!firstUsableCorrect) feedbackMsg += `First usable address should be ${correctFirstUsable}\n`;
      if (!lastUsableCorrect) feedbackMsg += `Last usable address should be ${correctLastUsable}\n`;
      
      setFeedback({
        show: true,
        isCorrect: false,
        message: feedbackMsg
      });
      
      // Play wrong sound
      SoundManager.play('wrong');
      
      // Reset cooldown after feedback
      setTimeout(() => {
        setSubmitCooldown(false);
      }, 2000); // Reduced from 3000ms to 2000ms for shorter feedback time
    }
  };

  // Game mode selection and rendering
  if (!gameStarted) {
    if (showDifficultySelect) {
      return (
          <DifficultySelectScreen 
            topic="Subnetting"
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
          topic="Subnetting"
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
        gameTitle="Subnetting Challenge"
        score={score}
        bestScore={gameStats.bestScore}
        xpEarned={xpEarned}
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
  const values = {
    network: [networkAnswer, setNetworkAnswer],
    broadcast: [broadcastAnswer, setBroadcastAnswer],
    firstUsable: [firstUsableAnswer, setFirstUsableAnswer],
    lastUsable: [lastUsableAnswer, setLastUsableAnswer],
  };
  // A mark holds only while the field still shows the checked value.
  const fieldState = (key) => {
    const field = lastCheck?.fields[key];
    if (!field || values[key][0] !== field.given) return '';
    return field.ok ? 'right' : 'wrong';
  };

  const powerUpItems = isTimeAttack ? [
    { id: 'timeFreeze', label: 'Freeze', icon: FiClock, title: 'Add 15 seconds' },
    { id: 'showFirst', label: 'Show network', icon: FiSearch, title: 'Fill in the network address' },
    { id: 'skipQuestion', label: 'Skip', icon: FiSkipForward, title: 'Skip this question without penalty' },
  ].map((item) => ({
    ...item,
    count: powerUps[item.id],
    disabled: powerUps[item.id] <= 0,
    onClick: () => handlePowerUp(item.id),
  })) : [];

  let footerState = 'idle';
  if (feedback.show && feedback.kind === 'info') footerState = 'info';
  else if (lastCheck) footerState = lastCheck.ok ? 'correct' : 'incorrect';

  const currentDetails = ip ? getSubnetDetails(ip, prefix) : null;
  const blockSize = lastCheck ? 2 ** (32 - lastCheck.prefix) : 0;
  let footerText = null;
  let footerMeta = null;
  if (footerState === 'info') {
    footerText = <p>{feedback.message}</p>;
  } else if (footerState === 'correct') {
    const { network, broadcast } = lastCheck.fields;
    const maskText = lastCheck.details ? ` (mask ${lastCheck.details.mask})` : '';
    footerText = (
      <p>
        <strong>{network.expected} to {broadcast.expected}</strong> is the /{lastCheck.prefix} block{maskText}.
        {' '}It holds {blockSize.toLocaleString()} addresses, {Math.max(0, blockSize - 2).toLocaleString()} usable.
      </p>
    );
    footerMeta = `+${lastCheck.points} points${lastCheck.timeDelta > 0 ? ` · +${lastCheck.timeDelta}s` : ''}`;
  } else if (footerState === 'incorrect') {
    const wrong = SUBNET_FIELDS.filter(({ key }) => !lastCheck.fields[key].ok);
    const steps = lastCheck.details
      ? buildSubnetSteps(lastCheck.details, wrong.map(({ key }) => key))
      : [];
    footerText = (
      <>
        <p>A /{lastCheck.prefix} block holds {blockSize.toLocaleString()} addresses.</p>
        <ul className="subnet-play__fixes">
          {wrong.map(({ key, short }) => {
            const { given, expected } = lastCheck.fields[key];
            return (
              <li key={key}>
                {short}: {given.trim() ? <><em>{given.trim()}</em> should be </> : <>should be </>}
                <strong>{expected}</strong>
              </li>
            );
          })}
        </ul>
        {steps.length > 0 && <Steps steps={steps} />}
      </>
    );
    footerMeta = `Streak reset${lastCheck.timeDelta < 0 ? ` · ${-lastCheck.timeDelta}s time penalty` : ''} · Fix the marked fields and check again`;
  }

  return (
    <PracticePlay
      className="subnet-play"
      label="Subnetting Challenge"
      status={(
        <PracticeStatus
          isTimeAttack={isTimeAttack}
          levelName={level.name}
          correct={correctAnswers}
          timeRemaining={timeRemaining}
          timeLimit={level.timeLimit}
          lowTimeAt={14}
          score={score}
          streak={currentStreak}
          streakReset={Boolean(lastCheck && !lastCheck.ok)}
          xp={xpEarned}
          onEnd={isTimeAttack ? undefined : endGame}
        />
      )}
      tools={<PracticeTools items={powerUpItems} />}
      footer={(
        <PracticeFeedback
          state={footerState}
          announce={footerState !== 'info'}
          idleText="Enter only the missing suffix, or paste a full IP. Press Enter to check."
          icon={footerState !== 'idle' && (
            <span className="pp-feedback__badge pp-feedback__badge--small" aria-hidden="true"><FiGrid /></span>
          )}
          meta={footerMeta}
        >
          {footerText}
        </PracticeFeedback>
      )}
    >
      <PracticeQuestion
        label="Find the subnet boundaries"
        prompt={<>{ip}/{prefix}</>}
        size="lg"
        mono
        hint={level.showHints && currentDetails && buildSubnetHint(currentDetails)}
      >
        <Scenario text={scenario} />
        <form className="subnet-play__form" onSubmit={handleSubmit}>
          <div className="subnet-play__fields">
            {SUBNET_FIELDS.map(({ key, id, label }) => {
              const [value, setValue] = values[key];
              const state = fieldState(key);
              return (
                <div key={key} className={`subnet-play__field ${state ? `is-${state}` : ''}`}>
                  <label htmlFor={id}>{label}</label>
                  <div className="subnet-play__address">
                  <span id={id + '-fixed'}>{value.split('.').length === 4 ? '' : fixedPart}</span>
                  <input
                    id={id}
                    aria-describedby={id + '-fixed'}
                    ref={(node) => { fieldRefs.current[key] = node; }}
                    type="text"
                    inputMode={fixedOctets === 3 ? 'numeric' : 'decimal'}
                    autoComplete="off"
                    spellCheck={false}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder={Array(4 - fixedOctets).fill('?').join('.')}
                    autoFocus={key === 'network'}
                    required
                    disabled={submitCooldown}
                    aria-invalid={state === 'wrong' ? true : undefined}
                  />
                  </div>
                </div>
              );
            })}
          </div>
          <button type="submit" className="subnet-play__submit" disabled={submitCooldown}>
            Check answers
          </button>
        </form>
      </PracticeQuestion>
    </PracticePlay>
  );
}

export default SubnettingChallenge;

