import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import { FiArrowRight, FiCheck, FiX } from 'react-icons/fi';
import '../../styles/games/NetworkTopologyGame.css';
import { UserContext } from '../../context/UserContext';
import GameEndScreen from '../ui/GameEndScreen';
import SoundManager from '../../utils/SoundManager';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';
import {
  PracticePlay, PracticeStatus, PracticeChip, PracticeQuestion, PracticeChoices, PracticeFeedback,
} from '../ui/practice/PracticePlay';
import TopologyDiagram from './network/TopologyDiagram';
import { Scenario, Facts, Steps, focusPrompt } from './network/QuestionParts';
import { createTopologyDeck } from './network/topologyQuestions';

const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', timeLimit: 90, questions: 5 },
  { id: 'medium', label: 'Medium', timeLimit: 75, questions: 8 },
  { id: 'hard', label: 'Hard', timeLimit: 60, questions: 10 },
];

const DIFFICULTY_LEVELS = Object.fromEntries(
  DIFFICULTIES.map((level) => [level.id.toUpperCase(), level]),
);

function NetworkTopologyGame() {
  const { addXP, recordGameResult } = useContext(UserContext);
  const hasRecordedResultRef = useRef(false);
  const decksRef = useRef({});
  const promptRef = useRef(null);

  const [startTime, setStartTime] = useState(null);
  const [lastEarnedXP, setLastEarnedXP] = useState(0);
  const [gameState, setGameState] = useState('setup'); // 'setup', 'playing', 'results'
  const [selectedDifficulty, setSelectedDifficulty] = useState(null);
  const [selectedMode, setSelectedMode] = useState(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [revealedResult, setRevealedResult] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [results, setResults] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerActive, setTimerActive] = useState(false);

  const [gameStats, setGameStats] = useState({
    bestScore: 0,
    gamesPlayed: 0,
    questionsCompleted: 0,
    successRate: '0%',
  });

  const drawRoundQuestions = useCallback((mode, difficulty, count) => {
    const key = `${mode}:${difficulty}`;
    if (!decksRef.current[key]) {
      decksRef.current[key] = createTopologyDeck(mode, difficulty);
    }
    const deck = decksRef.current[key];
    const drawn = [];
    const seenIds = new Set();
    let guard = 0;
    while (drawn.length < count && guard < count * 5) {
      const next = deck.draw();
      guard += 1;
      if (!seenIds.has(next.id)) {
        seenIds.add(next.id);
        drawn.push(next);
      }
    }
    return drawn;
  }, []);

  const handleModeSelect = (modeId) => {
    SoundManager.play('click');
    if (modeId === 'time-attack') {
      setSelectedMode('identify');
    } else if (modeId === 'practice') {
      setSelectedMode('design');
    } else {
      setSelectedMode(modeId);
    }
  };

  const handleDifficultySelect = (difficulty) => {
    SoundManager.play('click');
    const normalizedDiff = difficulty.toLowerCase();
    const difficultySettings = DIFFICULTIES.find((d) => d.id === normalizedDiff) || DIFFICULTIES[0];
    const mode = selectedMode || 'identify';

    setSelectedDifficulty(normalizedDiff);
    const generatedQuestions = drawRoundQuestions(mode, normalizedDiff, difficultySettings.questions);
    setQuestions(generatedQuestions);
    setUserAnswer('');
    setRevealedResult(null);

    hasRecordedResultRef.current = false;
    setLastEarnedXP(0);
    setStartTime(Date.now());
    setGameState('playing');
    setQuestionIndex(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setResults([]);

    setTimeLeft(difficultySettings.timeLimit);
    setTimerActive(true);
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

    setGameStats((prev) => {
      const gamesPlayed = prev.gamesPlayed + 1;
      const questionsCompleted = prev.questionsCompleted + questions.length;
      const bestScore = Math.max(prev.bestScore, finalScore);
      const rate = questions.length > 0 ? `${Math.round((finalScore / questions.length) * 100)}%` : prev.successRate;
      return { bestScore, gamesPlayed, questionsCompleted, successRate: rate };
    });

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

  const handleSubmit = () => {
    if (!userAnswer || revealedResult) return;
    const current = questions[questionIndex];
    if (!current) return;

    const isCorrect = userAnswer === current.answer;
    SoundManager.play(isCorrect ? 'correct' : 'wrong');

    const nextScore = isCorrect ? score + 1 : score;
    const nextStreak = isCorrect ? streak + 1 : 0;
    const wrongEntry = !isCorrect
      ? current.wrong?.find(([optionText]) => optionText === userAnswer)
      : null;

    const entry = {
      question: current.prompt,
      userAnswer,
      correctAnswer: current.answer,
      isCorrect,
      wrongReason: wrongEntry?.[1] || null,
      steps: current.steps || [],
    };

    setResults((prev) => [...prev, entry]);
    setScore(nextScore);
    setStreak(nextStreak);
    setBestStreak((prev) => Math.max(prev, nextStreak));
    setRevealedResult(entry);
  };

  const handleNext = useCallback(() => {
    if (!revealedResult) return;
    SoundManager.play('click');

    if (questionIndex < questions.length - 1) {
      setQuestionIndex((prev) => prev + 1);
      setUserAnswer('');
      setRevealedResult(null);
      requestAnimationFrame(() => focusPrompt(promptRef.current));
    } else {
      finishGame(score);
    }
  }, [revealedResult, questionIndex, questions.length, finishGame, score]);

  // Timer effect (pauses while reviewing feedback in Practice mode, runs continuously in Time Attack)
  useEffect(() => {
    let timer;
    const pausedForReview = selectedMode === 'design' && Boolean(revealedResult);
    if (timerActive && !pausedForReview && timeLeft > 0) {
      timer = setTimeout(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timerActive && timeLeft === 0) {
      finishGame(score);
    }

    return () => clearTimeout(timer);
  }, [timerActive, timeLeft, score, finishGame, selectedMode, revealedResult]);

  // Keys 1-4 pick an answer and Enter submits or advances, matching the other practice games.
  const handleSubmitRef = useRef(null);
  const handleNextRef = useRef(null);
  handleSubmitRef.current = handleSubmit;
  handleNextRef.current = handleNext;

  useEffect(() => {
    if (gameState !== 'playing') return undefined;
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;

      if (revealedResult) {
        if (e.key === 'Enter' && tag !== 'button' && tag !== 'a') {
          e.preventDefault();
          handleNextRef.current?.();
        }
        return;
      }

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
  }, [gameState, questions, questionIndex, userAnswer, revealedResult]);

  const resetGame = () => {
    SoundManager.play('click');
    setGameState('setup');
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setUserAnswer('');
    setRevealedResult(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setQuestionIndex(0);
    setQuestions([]);
    setResults([]);
    setTimeLeft(0);
    setTimerActive(false);
  };

  if (gameState === 'setup') {
    return selectedMode ? (
      <DifficultySelectScreen
        topic="Network topologies"
        gameStats={gameStats}
        difficultyLevels={DIFFICULTY_LEVELS}
        onSelectDifficulty={(difficulty) => handleDifficultySelect(difficulty.toLowerCase())}
        onBackClick={() => setSelectedMode(null)}
      />
    ) : (
      <GameModeSelectScreen
        practiceDescription="Practice network design and fault resilience with diagrams."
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
        bestScore={Math.max(gameStats.bestScore, score)}
        xpEarned={lastEarnedXP}
        correctAnswers={score}
        totalAttempts={results.length || questions.length}
        bestStreak={bestStreak}
        isNewHighScore={score > 0 && score >= gameStats.bestScore}
        onPlayAgain={() => handleDifficultySelect(selectedDifficulty)}
        onBackToMenu={resetGame}
      />
    );
  }

  const level = DIFFICULTIES.find((d) => d.id === selectedDifficulty) || DIFFICULTIES[0];
  const question = questions[questionIndex];
  const isLast = questionIndex >= questions.length - 1;

  return (
    <PracticePlay
      className="topo-play net-practice"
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
          state={revealedResult ? (revealedResult.isCorrect ? 'correct' : 'incorrect') : 'idle'}
          idleText="Inspect the diagram, pick an answer, then submit. Keys 1 to 4 and Enter work too."
          icon={revealedResult && (
            <span className="pp-feedback__badge" aria-hidden="true">
              {revealedResult.isCorrect ? <FiCheck /> : <FiX />}
            </span>
          )}
          meta={revealedResult && `Question ${questionIndex + 1} of ${questions.length} · ${revealedResult.isCorrect ? '+1 correct' : 'No point'}`}
          onNext={revealedResult ? handleNext : undefined}
          nextLabel={isLast ? 'Finish round' : 'Next question'}
        >
          {revealedResult && (
            <>
              {revealedResult.isCorrect ? (
                <p><strong>{revealedResult.correctAnswer}</strong></p>
              ) : (
                <p>
                  {revealedResult.wrongReason ? `${revealedResult.wrongReason} ` : ''}
                  Answer: <strong>{revealedResult.correctAnswer}</strong>.
                </p>
              )}
              {revealedResult.steps.length > 0 && <Steps steps={revealedResult.steps} />}
            </>
          )}
        </PracticeFeedback>
      )}
    >
      {question && (
        <PracticeQuestion
          label={question.label || 'Interpret the topology'}
          prompt={question.prompt}
          promptRef={promptRef}
          size="md"
        >
          <Scenario text={question.scenario} />
          {question.diagram && <TopologyDiagram diagram={question.diagram} />}
          <Facts rows={question.facts} />
          <PracticeChoices
            options={question.options}
            onSelect={(option) => { if (!revealedResult) setUserAnswer(option); }}
            disabled={Boolean(revealedResult)}
            selected={userAnswer || null}
            correct={revealedResult ? question.answer : null}
            compact
          />
          {!revealedResult && (
            <button
              type="button"
              className="topo-play__submit"
              onClick={handleSubmit}
              disabled={!userAnswer}
            >
              Submit answer
              <FiArrowRight aria-hidden="true" />
            </button>
          )}
        </PracticeQuestion>
      )}
    </PracticePlay>
  );
}

export default NetworkTopologyGame;
