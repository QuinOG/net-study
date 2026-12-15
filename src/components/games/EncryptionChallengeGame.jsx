import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import { FiCheck, FiKey, FiX } from 'react-icons/fi';
import '../../styles/games/EncryptionChallengeGame.css';
import { UserContext } from '../../context/UserContext';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';
import GameEndScreen from '../ui/GameEndScreen';
import SoundManager from '../../utils/SoundManager';
import {
  PracticePlay, PracticeStatus, PracticeChip, PracticeQuestion, PracticeChoices, PracticeFeedback,
} from '../ui/practice/PracticePlay';
import { createRoundDeck } from './roundDeck';
import { formatObjectives } from './objectives';
import { getEncryptionPool, prepareEncryptionCase } from './encryption/scenarios';

const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', timeLimit: 180, cases: 4 },
  { id: 'medium', label: 'Medium', timeLimit: 240, cases: 5 },
  { id: 'hard', label: 'Hard', timeLimit: 300, cases: 6 },
];

const DIFFICULTY_LEVELS = Object.fromEntries(
  DIFFICULTIES.map(level => [level.id.toUpperCase(), { ...level, scenarios: level.cases }]),
);

function EncryptionChallengeGame() {
  const { addXP, recordGameResult } = useContext(UserContext);
  const hasRecordedResultRef = useRef(false);
  const deckRef = useRef(createRoundDeck());
  const promptRef = useRef(null);

  const [startTime, setStartTime] = useState(null);
  const [lastEarnedXP, setLastEarnedXP] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [gameState, setGameState] = useState('setup'); // 'setup', 'playing', 'results'
  const [selectedDifficulty, setSelectedDifficulty] = useState(null);
  const [selectedMode, setSelectedMode] = useState(null); // 'practice' | 'time-attack'
  const [cases, setCases] = useState([]);
  const [caseIndex, setCaseIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [results, setResults] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerActive, setTimerActive] = useState(false);

  const [gameStats, setGameStats] = useState({
    bestScore: 0,
    gamesPlayed: 0,
    challengesCompleted: 0,
    decryptRate: '0%',
  });

  const currentCase = cases[caseIndex] || null;
  const isTimedMode = selectedMode === 'time-attack';

  const handleModeSelect = (modeId) => {
    SoundManager.play('click');
    setSelectedMode(modeId === 'time-attack' ? 'time-attack' : 'practice');
  };

  const startRound = (mode, difficulty) => {
    const level = DIFFICULTIES.find(d => d.id === difficulty) || DIFFICULTIES[0];
    const pool = getEncryptionPool(level.id);
    const drawn = deckRef.current.draw(pool, level.cases).map(item => prepareEncryptionCase(item));

    hasRecordedResultRef.current = false;
    setSelectedDifficulty(level.id);
    setCases(drawn);
    setCaseIndex(0);
    setSelectedAnswer(null);
    setHintRevealed(false);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setResults([]);
    setLastEarnedXP(0);
    setIsNewRecord(false);
    setStartTime(Date.now());
    setGameState('playing');
    setTimeLeft(level.timeLimit);
    setTimerActive(mode === 'time-attack');
  };

  const handleDifficultySelect = (difficulty) => {
    SoundManager.play('click');
    startRound(selectedMode || 'practice', difficulty);
  };

  const finishGame = useCallback((finalScore, finalResults) => {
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
    const totalCount = cases.length || 1;
    const accuracy = Math.round((finalScore / totalCount) * 100);

    setGameStats((prev) => {
      const nextBest = Math.max(prev.bestScore, finalScore);
      setIsNewRecord(finalScore > prev.bestScore && finalScore > 0);
      return {
        bestScore: nextBest,
        gamesPlayed: prev.gamesPlayed + 1,
        challengesCompleted: prev.challengesCompleted + finalResults.length,
        decryptRate: `${accuracy}%`,
      };
    });

    if (recordGameResult) {
      recordGameResult({
        gameSlug: 'encryption-challenge',
        score: finalScore,
        correct: finalScore,
        total: cases.length,
        durationMs,
        difficulty: (selectedDifficulty || 'easy').toLowerCase(),
        xpEarned: earnedXP,
      });
    } else if (earnedXP > 0 && addXP) {
      addXP(earnedXP);
    }
  }, [selectedDifficulty, startTime, cases.length, recordGameResult, addXP]);

  const handleSelectOption = useCallback((optionText) => {
    if (!currentCase || selectedAnswer !== null) return;
    const isCorrect = optionText === currentCase.answer;
    SoundManager.play(isCorrect ? 'correct' : 'incorrect');

    const nextScore = isCorrect ? score + 1 : score;
    const nextStreak = isCorrect ? streak + 1 : 0;

    setSelectedAnswer(optionText);
    setScore(nextScore);
    setStreak(nextStreak);
    setBestStreak(prev => Math.max(prev, nextStreak));
    setResults(prev => [...prev, {
      caseId: currentCase.id,
      title: currentCase.title,
      userAnswer: optionText,
      correctAnswer: currentCase.answer,
      isCorrect,
    }]);
  }, [currentCase, selectedAnswer, score, streak]);

  const handleNext = useCallback(() => {
    if (selectedAnswer === null) return;
    SoundManager.play('click');

    if (caseIndex < cases.length - 1) {
      setCaseIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setHintRevealed(false);
      requestAnimationFrame(() => {
        if (promptRef.current) {
          promptRef.current.tabIndex = -1;
          promptRef.current.focus({ preventScroll: true });
        }
      });
    } else {
      finishGame(score, results);
    }
  }, [selectedAnswer, caseIndex, cases.length, score, results, finishGame]);

  const handleRevealHint = () => {
    if (hintRevealed || selectedAnswer !== null) return;
    SoundManager.play('click');
    setHintRevealed(true);
    if (isTimedMode) {
      setTimeLeft(prev => Math.max(0, prev - 15));
    }
  };

  useEffect(() => {
    if (gameState !== 'playing' || !currentCase) return undefined;
    const onKeyDown = (event) => {
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target?.isContentEditable) return;

      if (selectedAnswer === null && event.key >= '1' && event.key <= '4') {
        const option = currentCase.optionTexts[Number(event.key) - 1];
        if (option) {
          event.preventDefault();
          handleSelectOption(option);
        }
      } else if (selectedAnswer !== null && event.key === 'Enter' && tag !== 'button' && tag !== 'a') {
        event.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, currentCase, selectedAnswer, handleSelectOption, handleNext]);

  useEffect(() => {
    let timer;
    if (timerActive && timeLeft > 0) {
      timer = setTimeout(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timerActive && timeLeft === 0) {
      finishGame(score, results);
    }

    return () => clearTimeout(timer);
  }, [timerActive, timeLeft, score, results, finishGame]);

  const resetGame = () => {
    SoundManager.play('click');
    setGameState('setup');
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setCases([]);
    setCaseIndex(0);
    setSelectedAnswer(null);
    setHintRevealed(false);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setResults([]);
    setTimeLeft(0);
    setTimerActive(false);
  };

  if (gameState === 'setup') {
    return selectedMode ? (
      <DifficultySelectScreen
        topic="Applied cryptography"
        gameStats={gameStats}
        difficultyLevels={DIFFICULTY_LEVELS}
        onSelectDifficulty={(difficulty) => handleDifficultySelect(difficulty.toLowerCase())}
        onBackClick={() => setSelectedMode(null)}
      />
    ) : (
      <GameModeSelectScreen
        practiceDescription="Make applied cryptography decisions with full rationales and no timer."
        topic="Applied cryptography"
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
        bestScore={Math.max(gameStats.bestScore, score)}
        xpEarned={lastEarnedXP}
        correctAnswers={score}
        totalAttempts={cases.length}
        bestStreak={Math.max(1, bestStreak)}
        isNewHighScore={isNewRecord}
        onPlayAgain={() => startRound(selectedMode, selectedDifficulty)}
        onBackToMenu={resetGame}
      />
    );
  }

  const level = DIFFICULTIES.find(d => d.id === selectedDifficulty) || DIFFICULTIES[0];
  const isLast = caseIndex >= cases.length - 1;
  const isAnswered = selectedAnswer !== null;
  const isCorrect = isAnswered && selectedAnswer === currentCase?.answer;
  const selectedRationale = isAnswered ? currentCase?.rationalesByText?.[selectedAnswer] : '';
  const correctRationale = isAnswered ? currentCase?.rationalesByText?.[currentCase.answer] : '';

  return (
    <PracticePlay
      className="crypt-play"
      label="Applied cryptography challenge"
      status={(
        <PracticeStatus
          isTimeAttack={isTimedMode}
          modeLabel={`${isTimedMode ? 'Time attack' : 'Practice'} · ${level.label}`}
          timeRemaining={isTimedMode ? timeLeft : undefined}
          timeLimit={level.timeLimit}
          correct={score}
          streak={streak}
        >
          <PracticeChip tone="muted">Case {caseIndex + 1} of {cases.length}</PracticeChip>
        </PracticeStatus>
      )}
      footer={(
        <PracticeFeedback
          state={isAnswered ? (isCorrect ? 'correct' : 'incorrect') : 'idle'}
          idleText="Choose the defensive cryptography option that fits the case (keys 1-4)."
          icon={isAnswered && (
            <span className="pp-feedback__badge">{isCorrect ? <FiCheck /> : <FiX />}</span>
          )}
          meta={isAnswered && `${currentCase?.category} · ${formatObjectives(currentCase?.objectives || [])}`}
          onNext={isAnswered ? handleNext : undefined}
          nextLabel={isLast ? 'See results' : 'Next case'}
        >
          {isAnswered && (isCorrect ? (
            <>
              <strong>Correct.</strong> {selectedRationale} <span>{currentCase.takeaway}</span>
            </>
          ) : (
            <>
              <strong>Not quite.</strong> {selectedRationale}
              {' '}<strong>Best choice:</strong> {currentCase.answer}. {correctRationale}
            </>
          ))}
        </PracticeFeedback>
      )}
    >
      {currentCase && (
        <PracticeQuestion
          label={`${currentCase.category} · ${currentCase.title}`}
          prompt={currentCase.prompt}
          promptRef={promptRef}
          size="md"
          hint={hintRevealed ? (
            <span role="status">
              <b>{isTimedMode ? 'Hint (-15s):' : 'Hint:'}</b> {currentCase.hint}
            </span>
          ) : null}
        >
          <section className="crypt-play__case" aria-label="Scenario details">
            <p className="crypt-play__situation">{currentCase.situation}</p>
            <dl className="crypt-play__facts">
              {currentCase.facts.map(([label, value]) => (
                <div key={label} className="crypt-play__fact">
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <PracticeChoices
            options={currentCase.optionTexts}
            onSelect={handleSelectOption}
            disabled={isAnswered}
            selected={selectedAnswer}
            correct={isAnswered ? currentCase.answer : null}
            label="Answers"
          />

          {!isAnswered && (
            <div className="crypt-play__actions">
              <button
                type="button"
                className="crypt-play__hint"
                onClick={handleRevealHint}
                disabled={hintRevealed}
                title={isTimedMode ? 'Show a hint (costs 15 seconds)' : 'Show a hint'}
              >
                <FiKey aria-hidden="true" />
                {hintRevealed ? 'Hint shown' : 'Show hint'}
                {isTimedMode && !hintRevealed && <span className="crypt-play__cost">-15s</span>}
              </button>
            </div>
          )}
        </PracticeQuestion>
      )}
    </PracticePlay>
  );
}

export default EncryptionChallengeGame;
