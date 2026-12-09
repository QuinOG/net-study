import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import { FiShare2, FiSmile, FiFrown, FiArrowRight, FiClock, FiTarget, FiZap, FiShield, FiRefreshCw, FiSkipForward, FiAward, FiStar } from 'react-icons/fi';
import '../../styles/games/NetworkTopologyGame.css';
import '../../styles/games/SharedGameTemplate.css';
import { UserContext } from '../../context/UserContext';
import GameEndScreen from '../ui/GameEndScreen';
import SoundManager from '../../utils/SoundManager';
import { useNavigate } from '../../router';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';

function NetworkTopologyGame() {
  const { addXP, recordGameResult } = useContext(UserContext);
  const hasRecordedResultRef = useRef(false);
  const [startTime, setStartTime] = useState(null);
  const [lastEarnedXP, setLastEarnedXP] = useState(0);
  const navigate = useNavigate();
  const [gameState, setGameState] = useState('setup'); // 'setup', 'playing', 'results'
  const [selectedDifficulty, setSelectedDifficulty] = useState(null);
  const [selectedMode, setSelectedMode] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [score, setScore] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [results, setResults] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  
  // Game statistics
  const [gameStats, setGameStats] = useState({
    bestScore: 0,
    gamesPlayed: 0,
    questionsCompleted: 0,
    successRate: '0%'
  });

  // Game modes for network topology
  const gameModes = [
    {
      id: 'identify',
      title: 'Identify Topologies',
      description: 'Identify different network topologies from diagrams',
      icon: <FiShare2 />,
    },
    {
      id: 'design',
      title: 'Design Networks',
      description: 'Design network topologies to meet specific requirements',
      icon: <FiShare2 />,
    }
  ];

  // Difficulty levels
  const difficulties = [
    { id: 'easy', label: 'Easy', timeLimit: 60, questions: 5 },
    { id: 'medium', label: 'Medium', timeLimit: 45, questions: 8 },
    { id: 'hard', label: 'Hard', timeLimit: 30, questions: 10 }
  ];

  // Convert difficulties array to the format expected by DifficultySelectScreen
  const difficultyLevels = {
    EASY: {
      timeLimit: 60,
      timePenalty: 5,
      multiplier: 1,
      hints: true
    },
    MEDIUM: {
      timeLimit: 45,
      timePenalty: 10,
      multiplier: 1.5,
      hints: false
    },
    HARD: {
      timeLimit: 30,
      timePenalty: 15,
      multiplier: 2,
      hints: false
    }
  };

  // Select game mode
  const handleModeSelect = (modeId) => {
    SoundManager.play('click');
    if (modeId === 'time-attack') {
      // Time attack mode
      setSelectedMode('identify');
    } else if (modeId === 'practice') {
      // Practice mode
      setSelectedMode('design');
    } else {
      setSelectedMode(modeId);
    }
  };

  // Select difficulty
  const handleDifficultySelect = (difficulty) => {
    SoundManager.play('click');
    setSelectedDifficulty(difficulty);
    
    // Generate questions based on mode and difficulty
    const generatedQuestions = generateQuestions(selectedMode, difficulty);
    setQuestions(generatedQuestions);
    
    // Start the game
    hasRecordedResultRef.current = false;
    setLastEarnedXP(0);
    setStartTime(Date.now());
    setGameState('playing');
    setQuestionIndex(0);
    setScore(0);
    setResults([]);
    
    // Set timer based on difficulty
    const normalizedDiff = difficulty.toLowerCase();
    const difficultySettings = difficulties.find(d => d.id === normalizedDiff) || difficulties[0];
    setTimeLeft(difficultySettings.timeLimit);
    setTimerActive(true);
  };

  // Generate dummy questions (in a real app, these would come from a database)
  const generateQuestions = (mode, difficulty) => {
    // This is a placeholder for demo purposes
    // In a real app, you would have a database of questions or generate them dynamically
    return Array(difficulties.find(d => d.id === difficulty).questions).fill().map((_, i) => ({
      id: i,
      question: `Question ${i + 1} for ${mode} mode (${difficulty} difficulty)`,
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      correctAnswer: 'Option A',
      image: null // In a real app, this would be a network diagram
    }));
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
        gameSlug: 'network-topology',
        score: finalScore,
        correct: finalScore,
        total: questions.length,
        durationMs,
        difficulty: (selectedDifficulty || 'medium').toLowerCase(),
        xpEarned: earnedXP,
      });
    } else if (earnedXP > 0 && addXP) {
      addXP(earnedXP);
    }
  }, [selectedDifficulty, startTime, questions.length, recordGameResult, addXP]);

  // Handle answer submission
  const handleSubmit = () => {
    SoundManager.play('click');

    // Check if answer is correct
    const isCorrect = userAnswer === questions[questionIndex].correctAnswer;
    const nextScore = isCorrect ? score + 1 : score;

    // Add to results
    setResults(prev => [...prev, {
      question: questions[questionIndex].question,
      userAnswer,
      correctAnswer: questions[questionIndex].correctAnswer,
      isCorrect
    }]);

    // Update score
    if (isCorrect) {
      setScore(nextScore);
    }

    // Move to next question or show results
    if (questionIndex < questions.length - 1) {
      setQuestionIndex(prev => prev + 1);
      setUserAnswer('');
    } else {
      finishGame(nextScore);
    }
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
    setCurrentQuestion(null);
    setUserAnswer('');
    setScore(0);
    setQuestionIndex(0);
    setQuestions([]);
    setResults([]);
    setTimeLeft(0);
    setTimerActive(false);
  };

  // Render the game
  return (
    <div className={`network-topology-game nq-game nq-game--topology ${gameState === 'playing' ? 'nq-game--active' : ''}`}>
      <h2 className="game-title">Network Topology Challenge</h2>
      <p className="game-description">
        Test your knowledge of network topologies and their characteristics!
      </p>
      
      {gameState === 'setup' && !selectedMode && (
        <GameModeSelectScreen 
          gameStats={gameStats}
          onTimeAttackSelect={() => handleModeSelect('time-attack')}
          onPracticeModeSelect={() => handleModeSelect('practice')}
        />
      )}
      
      {gameState === 'setup' && selectedMode && (
        <div className="game-setup">
          <DifficultySelectScreen
            difficultyLevels={difficultyLevels}
            onSelectDifficulty={(difficulty) => handleDifficultySelect(difficulty.toLowerCase())}
            onBackClick={() => setSelectedMode(null)}
          />
        </div>
      )}
      
      {gameState === 'playing' && (
        <div className="game-play">
          <div className="game-header">
            <div className="progress">
              Question {questionIndex + 1}/{questions.length}
            </div>
            <div className="timer">Time: {timeLeft}s</div>
            <div className="score">Score: {score}</div>
          </div>
          
          <div className="question-container">
            <h3>{questions[questionIndex].question}</h3>
            
            {questions[questionIndex].image && (
              <div className="question-image">
                <img src={questions[questionIndex].image} alt="Network Diagram" />
              </div>
            )}
            
            <div className="answer-options">
              {questions[questionIndex].options.map(option => (
                <button 
                  key={option}
                  className={`answer-option ${userAnswer === option ? 'selected' : ''}`}
                  onClick={() => setUserAnswer(option)}
                >
                  {option}
                </button>
              ))}
            </div>
            
            <button 
              className="submit-btn"
              onClick={handleSubmit}
              disabled={!userAnswer}
            >
              {questionIndex < questions.length - 1 ? 'Submit & Next' : 'Submit & Finish'}
            </button>
          </div>
        </div>
      )}
      
      {gameState === 'results' && (
        <GameEndScreen
          gameTitle="Network Topology Game"
          score={score}
          bestScore={questions.length} // Using total questions as best score for now
          xpEarned={lastEarnedXP}
          correctAnswers={score}
          totalAttempts={questions.length}
          bestStreak={1} // This game doesn't track streaks, set to 1
          isNewHighScore={score === questions.length} // Perfect score is new high score
          onPlayAgain={() => resetGame()}
          onBackToMenu={() => {
            setGameState('setup');
            setSelectedMode(null);
          }}
        />
      )}
    </div>
  );
}

export default NetworkTopologyGame; 
