import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import { FiLock, FiUnlock, FiKey, FiCheck, FiX, FiArrowRight } from 'react-icons/fi';
import '../../styles/games/EncryptionChallengeGame.css';
import { UserContext } from '../../context/UserContext';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';
import GameEndScreen from '../ui/GameEndScreen';
import SoundManager from '../../utils/SoundManager';
import {
  PracticePlay, PracticeStatus, PracticeChip, PracticeQuestion, PracticeFeedback,
} from '../ui/practice/PracticePlay';
import { useNavigate } from '../../router';

function EncryptionChallengeGame() {
  const { addXP, recordGameResult } = useContext(UserContext);
  const hasRecordedResultRef = useRef(false);
  const [startTime, setStartTime] = useState(null);
  const [lastEarnedXP, setLastEarnedXP] = useState(0);
  const [hintText, setHintText] = useState('');
  const navigate = useNavigate();
  const [gameState, setGameState] = useState('setup'); // 'setup', 'playing', 'results'
  const [selectedDifficulty, setSelectedDifficulty] = useState(null);
  const [selectedMode, setSelectedMode] = useState(null);
  const [currentChallenge, setCurrentChallenge] = useState(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [score, setScore] = useState(0);
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [challenges, setChallenges] = useState([]);
  const [results, setResults] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  
  // Game statistics
  const [gameStats, setGameStats] = useState({
    bestScore: 0,
    gamesPlayed: 0,
    challengesCompleted: 0,
    decryptRate: '0%'
  });

  // Game modes for encryption challenge
  const gameModes = [
    {
      id: 'decrypt',
      title: 'Decrypt Messages',
      description: 'Decrypt messages using various cryptographic methods',
      icon: <FiUnlock />,
    },
    {
      id: 'identify',
      title: 'Identify Algorithms',
      description: 'Identify which encryption algorithm was used',
      icon: <FiKey />,
    }
  ];

  // Difficulty levels
  const difficulties = [
    { id: 'easy', label: 'Easy', timeLimit: 180, scenarios: 3 },
    { id: 'medium', label: 'Medium', timeLimit: 240, scenarios: 4 },
    { id: 'hard', label: 'Hard', timeLimit: 300, scenarios: 5 }
  ];

  const difficultyLevels = Object.fromEntries(
    difficulties.map(level => [level.id.toUpperCase(), level])
  );

  // Select game mode
  const handleModeSelect = (modeId) => {
    SoundManager.play('click');
    if (modeId === 'time-attack') {
      // Time attack mode
      setSelectedMode('decrypt');
    } else if (modeId === 'practice') {
      // Practice mode
      setSelectedMode('identify');
    } else {
      setSelectedMode(modeId);
    }
  };

  // Select difficulty
  const handleDifficultySelect = (difficulty) => {
    SoundManager.play('click');
    setSelectedDifficulty(difficulty);
    
    // Generate challenges based on mode and difficulty
    const generatedChallenges = generateChallenges(selectedMode, difficulty);
    setChallenges(generatedChallenges);
    
    // Start the game
    hasRecordedResultRef.current = false;
    setLastEarnedXP(0);
    setHintText('');
    setStartTime(Date.now());
    setGameState('playing');
    setChallengeIndex(0);
    setCurrentChallenge(generatedChallenges[0]);
    setScore(0);
    setResults([]);
    setUserAnswer('');
    
    // Set timer based on difficulty
    const difficultySettings = difficulties.find(d => d.id === difficulty);
    setTimeLeft(difficultySettings.timeLimit);
    setTimerActive(true);
  };

  // Generate dummy challenges (in a real app, these would come from a database)
  const generateChallenges = (mode, difficulty) => {
    // This is a placeholder for demo purposes
    const basicChallenges = [
      {
        id: 1,
        type: 'caesar',
        difficulty: 'easy',
        encryptedText: 'Xlmw mw e wmqtpi Geiwev gmtliv.',
        key: '4',
        originalText: 'This is a simple Caesar cipher.',
        algorithm: 'Caesar Cipher',
        hint: 'Each letter is shifted by a fixed number in the alphabet.'
      },
      {
        id: 2,
        type: 'substitution',
        difficulty: 'medium',
        encryptedText: 'Xqku ku z ukwors ulduxkxlxkgf ykorqj.',
        key: 'A=Z,B=Y,C=X,...',
        originalText: 'This is a simple substitution cipher.',
        algorithm: 'Substitution Cipher',
        hint: 'Each letter is replaced by a different letter consistently.'
      },
      {
        id: 3,
        type: 'vigenere',
        difficulty: 'hard',
        encryptedText: 'Xaos mj e jmsgnv Zmxvrvrv tmtyvv.',
        key: 'KEY',
        originalText: 'This is a simple Vigenere cipher.',
        algorithm: 'Vigenère Cipher',
        hint: 'Uses a keyword to determine shift values that vary by position.'
      }
    ];
    
    // Filter and multiply challenges based on difficulty
    const filteredChallenges = basicChallenges.filter(c => {
      if (difficulty === 'easy') return c.difficulty === 'easy';
      if (difficulty === 'medium') return c.difficulty === 'easy' || c.difficulty === 'medium';
      return true; // Hard includes all
    });
    
    const diffConfig = difficulties.find(d => d.id === difficulty);
    const count = diffConfig?.challenges ?? diffConfig?.scenarios ?? 3;
    let result = [];
    
    // Create enough challenges to match the count
    while (result.length < count) {
      result = [...result, ...filteredChallenges];
    }
    
    // Trim to exact count and randomize
    return result.slice(0, count).sort(() => Math.random() - 0.5);
  };

  const finishGame = useCallback((finalScore) => {
    if (hasRecordedResultRef.current) return;
    hasRecordedResultRef.current = true;
    setGameState('results');
    setTimerActive(false);

    const difficultyMultiplier =
      selectedDifficulty === 'easy' ? 10 :
      selectedDifficulty === 'medium' ? 20 : 30;
    const earnedXP = finalScore * difficultyMultiplier;
    setLastEarnedXP(earnedXP);
    const durationMs = startTime ? Date.now() - startTime : 0;

    if (recordGameResult) {
      recordGameResult({
        gameSlug: 'encryption-challenge',
        score: finalScore,
        correct: finalScore,
        total: challenges.length,
        durationMs,
        difficulty: (selectedDifficulty || 'easy').toLowerCase(),
        xpEarned: earnedXP,
      });
    } else if (earnedXP > 0 && addXP) {
      addXP(earnedXP);
    }
  }, [selectedDifficulty, startTime, challenges.length, recordGameResult, addXP]);

  // Handle answer submission
  const handleSubmit = () => {
    SoundManager.play('click');

    const isCorrect = userAnswer.toLowerCase().trim() ===
      (selectedMode === 'decrypt'
        ? currentChallenge.originalText.toLowerCase().trim()
        : currentChallenge.algorithm.toLowerCase().trim());
    const nextScore = isCorrect ? score + 1 : score;

    // Add to results
    setResults(prev => [...prev, {
      challenge: currentChallenge,
      userAnswer,
      correctAnswer: selectedMode === 'decrypt'
        ? currentChallenge.originalText
        : currentChallenge.algorithm,
      isCorrect
    }]);

    // Update score
    if (isCorrect) {
      setScore(nextScore);
    }

    // Move to next challenge or show results
    if (challengeIndex < challenges.length - 1) {
      setChallengeIndex(prev => prev + 1);
      setCurrentChallenge(challenges[challengeIndex + 1]);
      setUserAnswer('');
      setHintText('');
    } else {
      finishGame(nextScore);
    }
  };

  // Get hint (costs time without revealing exact key/answer)
  const getHint = () => {
    SoundManager.play('click');
    setTimeLeft(prev => Math.max(0, prev - 15));
    const extraClue = selectedMode === 'decrypt'
      ? ` The decrypted text is ${currentChallenge.originalText.length} characters long.`
      : ' Pay attention to letter frequency and repeating patterns.';
    setHintText(`${currentChallenge.hint}${extraClue}`);
  };

  // Timer effect
  useEffect(() => {
    let timer;
    if (timerActive && timeLeft > 0) {
      timer = setTimeout(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timerActive && timeLeft === 0) {
      finishGame(score);
    }

    return () => clearTimeout(timer);
  }, [timerActive, timeLeft, score, finishGame]);

  // Reset game
  const resetGame = () => {
    SoundManager.play('click');
    setGameState('setup');
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setCurrentChallenge(null);
    setUserAnswer('');
    setScore(0);
    setChallengeIndex(0);
    setChallenges([]);
    setResults([]);
    setTimeLeft(0);
    setTimerActive(false);
  };

  if (gameState === 'setup') {
    return selectedMode ? (
      <DifficultySelectScreen
        topic="Encryption"
        gameStats={gameStats}
        difficultyLevels={difficultyLevels}
        onSelectDifficulty={(difficulty) => handleDifficultySelect(difficulty.toLowerCase())}
        onBackClick={() => setSelectedMode(null)}
      />
    ) : (
      <GameModeSelectScreen
        practiceDescription="Identify encryption methods against the clock."
        topic="Encryption"
        gameStats={gameStats}
        onTimeAttackSelect={() => handleModeSelect('time-attack')}
        onPracticeModeSelect={() => handleModeSelect('practice')}
      />
    );
  }

  if (gameState === 'results') {
    return (
      <GameEndScreen
        gameTitle="Encryption Challenge"
        score={score}
        bestScore={challenges.length} // Using challenge length as the best score for now
        xpEarned={lastEarnedXP}
        correctAnswers={score}
        totalAttempts={challenges.length}
        bestStreak={1} // This game doesn't track streaks, set to 1
        isNewHighScore={score === challenges.length} // Perfect score is new high score
        onPlayAgain={() => handleDifficultySelect(selectedDifficulty)}
        onBackToMenu={resetGame}
      />
    );
  }

  const level = difficulties.find(d => d.id === selectedDifficulty) || difficulties[0];
  const isDecrypt = selectedMode === 'decrypt';
  const lastResult = results[results.length - 1];
  const isLast = challengeIndex >= challenges.length - 1;
  const inputId = 'encryption-answer';

  return (
    <PracticePlay
      className="crypt-play"
      label="Encryption challenge"
      status={(
        <PracticeStatus
          isTimeAttack
          modeLabel={`${isDecrypt ? 'Time attack' : 'Practice'} · ${level.label}`}
          timeRemaining={timeLeft}
          timeLimit={level.timeLimit}
          correct={score}
        >
          <PracticeChip tone="muted">Challenge {challengeIndex + 1} of {challenges.length}</PracticeChip>
        </PracticeStatus>
      )}
      footer={(
        <PracticeFeedback
          state={lastResult ? (lastResult.isCorrect ? 'correct' : 'incorrect') : 'idle'}
          idleText={isDecrypt ? 'Type the decrypted message, then press Enter.' : 'Type the algorithm name, then press Enter.'}
          icon={lastResult && (
            <span className="pp-feedback__badge">{lastResult.isCorrect ? <FiCheck /> : <FiX />}</span>
          )}
          meta={lastResult && `Challenge ${results.length} · ${lastResult.challenge.algorithm}`}
        >
          {lastResult && (lastResult.isCorrect
            ? <>Right. The answer was <strong>{lastResult.correctAnswer}</strong></>
            : <>Not quite. You wrote <em>{lastResult.userAnswer}</em>. The answer was <strong>{lastResult.correctAnswer}</strong></>)}
        </PracticeFeedback>
      )}
    >
      {currentChallenge && (
        <PracticeQuestion
          label={isDecrypt ? 'Decrypt the message' : 'Name the algorithm'}
          prompt={isDecrypt ? 'What does this message say?' : 'Which cipher made this text?'}
          size="lg"
          hint={hintText ? <span role="status"><b>Hint, minus 15 seconds:</b> {hintText}</span> : null}
        >
          <div className="crypt-play__sample">
            {!isDecrypt && (
              <div className="crypt-play__line">
                <span className="crypt-play__tag">Original</span>
                <code>This is a test message.</code>
              </div>
            )}
            <div className="crypt-play__line">
              <span className="crypt-play__tag crypt-play__tag--lock">
                <FiLock aria-hidden="true" /> Encrypted
              </span>
              <code>{currentChallenge.encryptedText}</code>
            </div>
          </div>

          <form
            className="crypt-play__form"
            onSubmit={(e) => {
              e.preventDefault();
              if (userAnswer.trim()) handleSubmit();
            }}
          >
            <label className="crypt-play__label" htmlFor={inputId}>
              {isDecrypt ? 'Decrypted message' : 'Algorithm name'}
            </label>
            <input
              id={inputId}
              className="crypt-play__input"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder={isDecrypt ? 'Enter decrypted message...' : 'Enter encryption algorithm name...'}
            />
            <div className="crypt-play__actions">
              <button
                type="button"
                className="crypt-play__hint"
                onClick={getHint}
                title="Get a hint (costs 15 seconds)"
              >
                <FiKey aria-hidden="true" /> Get hint <span className="crypt-play__cost">-15s</span>
              </button>
              <button type="submit" className="crypt-play__submit" disabled={!userAnswer.trim()}>
                {isLast ? 'Submit and finish' : 'Submit and next'}
                <FiArrowRight aria-hidden="true" />
              </button>
            </div>
          </form>
        </PracticeQuestion>
      )}
    </PracticePlay>
  );
}

export default EncryptionChallengeGame; 
