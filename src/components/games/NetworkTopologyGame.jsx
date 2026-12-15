import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import { FiShare2, FiArrowRight, FiCheck, FiX } from 'react-icons/fi';
import '../../styles/games/NetworkTopologyGame.css';
import { UserContext } from '../../context/UserContext';
import GameEndScreen from '../ui/GameEndScreen';
import SoundManager from '../../utils/SoundManager';
import { useNavigate } from '../../router';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';
import {
  PracticePlay, PracticeStatus, PracticeChip, PracticeQuestion, PracticeChoices, PracticeFeedback,
} from '../ui/practice/PracticePlay';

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

  const difficultyLevels = Object.fromEntries(
    difficulties.map(level => [level.id.toUpperCase(), level])
  );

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
    setUserAnswer('');
    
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

  // Keys 1-4 pick an answer and Enter submits, matching the other practice games.
  const handleSubmitRef = useRef(null);
  handleSubmitRef.current = handleSubmit;
  useEffect(() => {
    if (gameState !== 'playing') return undefined;
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
      const options = questions[questionIndex]?.options || [];
      if (e.key >= '1' && e.key <= '4') {
        const option = options[Number(e.key) - 1];
        if (option) {
          e.preventDefault();
          setUserAnswer(option);
        }
      } else if (e.key === 'Enter' && userAnswer && tag !== 'button' && tag !== 'a') {
        e.preventDefault();
        handleSubmitRef.current?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, questions, questionIndex, userAnswer]);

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
  if (gameState === 'setup') {
    return selectedMode ? (
      <DifficultySelectScreen
        topic="Network topologies"
        gameStats={gameStats}
        difficultyLevels={difficultyLevels}
        onSelectDifficulty={(difficulty) => handleDifficultySelect(difficulty.toLowerCase())}
        onBackClick={() => setSelectedMode(null)}
      />
    ) : (
      <GameModeSelectScreen
        practiceDescription="Practice network design in a timed round."
        topic="Network topologies"
        gameStats={gameStats}
        onTimeAttackSelect={() => handleModeSelect('time-attack')}
        onPracticeModeSelect={() => handleModeSelect('practice')}
      />
    );
  }

  if (gameState === 'results') {
    return (
      <GameEndScreen
        gameTitle="Network Topology Game"
        score={score}
        bestScore={questions.length} // Using total questions as best score for now
        xpEarned={lastEarnedXP}
        correctAnswers={score}
        totalAttempts={questions.length}
        bestStreak={1} // This game doesn't track streaks, set to 1
        isNewHighScore={score === questions.length} // Perfect score is new high score
        onPlayAgain={() => handleDifficultySelect(selectedDifficulty)}
        onBackToMenu={resetGame}
      />
    );
  }

  const level = difficulties.find(d => d.id === selectedDifficulty) || difficulties[0];
  const question = questions[questionIndex];
  const lastResult = results[results.length - 1];
  const isLast = questionIndex >= questions.length - 1;

  return (
    <PracticePlay
      className="topo-play"
      label="Network topology challenge"
      status={(
        <PracticeStatus
          isTimeAttack
          modeLabel={`${selectedMode === 'design' ? 'Practice' : 'Time attack'} · ${level.label}`}
          timeRemaining={timeLeft}
          timeLimit={level.timeLimit}
          correct={score}
        >
          <PracticeChip tone="muted">Question {questionIndex + 1} of {questions.length}</PracticeChip>
        </PracticeStatus>
      )}
      footer={(
        <PracticeFeedback
          state={lastResult ? (lastResult.isCorrect ? 'correct' : 'incorrect') : 'idle'}
          idleText="Pick an answer, then submit. Keys 1 to 4 and Enter work too."
          icon={lastResult && (
            <span className="pp-feedback__badge">{lastResult.isCorrect ? <FiCheck /> : <FiX />}</span>
          )}
          meta={lastResult && `Question ${results.length} · ${lastResult.isCorrect ? '+1 correct' : 'No point'}`}
        >
          {lastResult && (lastResult.isCorrect
            ? <>Right. <strong>{lastResult.correctAnswer}</strong> was the answer.</>
            : <>Not quite. You chose <em>{lastResult.userAnswer}</em>. The answer was <strong>{lastResult.correctAnswer}</strong>.</>)}
        </PracticeFeedback>
      )}
    >
      {question && (
        <PracticeQuestion label="Pick the topology" prompt={question.question} size="md">
          {question.image && (
            <figure className="topo-play__diagram">
              <img src={question.image} alt="Network diagram for this question" />
            </figure>
          )}
          <PracticeChoices
            options={question.options}
            onSelect={setUserAnswer}
            selected={userAnswer || null}
            correct={null}
            compact
          />
          <button
            type="button"
            className="topo-play__submit"
            onClick={handleSubmit}
            disabled={!userAnswer}
          >
            {isLast ? 'Submit and finish' : 'Submit and next'}
            <FiArrowRight aria-hidden="true" />
          </button>
        </PracticeQuestion>
      )}
    </PracticePlay>
  );
}

export default NetworkTopologyGame; 
