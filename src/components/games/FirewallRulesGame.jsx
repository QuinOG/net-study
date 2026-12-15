import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import { FiShield, FiCheck, FiX, FiArrowRight, FiPlus } from 'react-icons/fi';
import '../../styles/games/FirewallRulesGame.css';
import { UserContext } from '../../context/UserContext';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';
import GameEndScreen from '../ui/GameEndScreen';
import SoundManager from '../../utils/SoundManager';
import {
  PracticePlay, PracticeStatus, PracticeChip, PracticeQuestion, PracticeFeedback,
} from '../ui/practice/PracticePlay';
import { useNavigate } from '../../router';

function FirewallRulesGame() {
  const { addXP, recordGameResult } = useContext(UserContext);
  const hasRecordedResultRef = useRef(false);
  const [startTime, setStartTime] = useState(null);
  const [lastEarnedXP, setLastEarnedXP] = useState(0);
  const navigate = useNavigate();
  const [gameState, setGameState] = useState('setup'); // 'setup', 'playing', 'results'
  const [selectedDifficulty, setSelectedDifficulty] = useState(null);
  const [selectedMode, setSelectedMode] = useState(null);
  const [currentScenario, setCurrentScenario] = useState(null);
  const [userRules, setUserRules] = useState([]);
  const [score, setScore] = useState(0);
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [scenarios, setScenarios] = useState([]);
  const [results, setResults] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  
  // Game statistics
  const [gameStats, setGameStats] = useState({
    bestScore: 0,
    gamesPlayed: 0,
    scenariosCompleted: 0,
    successRate: '0%'
  });

  // Game modes for firewall rules
  const gameModes = [
    {
      id: 'configure',
      title: 'Configure Firewall',
      description: 'Create firewall rules to secure networks based on requirements',
      icon: <FiShield />,
    },
    {
      id: 'analyze',
      title: 'Analyze Traffic',
      description: 'Analyze which traffic would be allowed or blocked by firewall rules',
      icon: <FiShield />,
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
      setSelectedMode('configure');
    } else if (modeId === 'practice') {
      // Practice mode
      setSelectedMode('analyze');
    } else {
      setSelectedMode(modeId);
    }
  };

  // Select difficulty
  const handleDifficultySelect = (difficulty) => {
    SoundManager.play('click');
    setSelectedDifficulty(difficulty);
    
    // Generate scenarios based on mode and difficulty
    const generatedScenarios = generateScenarios(selectedMode, difficulty);
    setScenarios(generatedScenarios);
    
    // Start the game
    hasRecordedResultRef.current = false;
    setLastEarnedXP(0);
    setStartTime(Date.now());
    setGameState('playing');
    setScenarioIndex(0);
    setScore(0);
    setResults([]);
    setCurrentScenario(generatedScenarios[0]);
    setUserRules([]);
    
    // Set timer based on difficulty
    const difficultySettings = difficulties.find(d => d.id === difficulty);
    setTimeLeft(difficultySettings.timeLimit);
    setTimerActive(true);
  };

  // Generate dummy scenarios (in a real app, these would come from a database)
  const generateScenarios = (mode, difficulty) => {
    // This is a placeholder for demo purposes
    // In a real app, you would have a database of scenarios or generate them dynamically
    return Array(difficulties.find(d => d.id === difficulty).scenarios).fill().map((_, i) => ({
      id: i,
      title: `Scenario ${i + 1}`,
      description: `This is a ${difficulty} level scenario for the ${mode} mode.`,
      networkDiagram: null, // In a real app, this would be a network diagram
      requirements: [
        'Allow HTTP traffic on port 80',
        'Block all incoming traffic on port 22 except from network 192.168.1.0/24',
        'Allow all outgoing traffic'
      ],
      expectedRules: [
        { action: 'allow', protocol: 'tcp', port: '80', source: 'any', destination: 'any' },
        { action: 'deny', protocol: 'tcp', port: '22', source: '!192.168.1.0/24', destination: 'any' },
        { action: 'allow', protocol: 'any', port: 'any', source: 'any', destination: 'any', direction: 'outbound' }
      ]
    }));
  };

  // Add a new rule
  const addRule = (rule) => {
    setUserRules(prev => [...prev, rule]);
  };

  // Remove a rule
  const removeRule = (index) => {
    setUserRules(prev => prev.filter((_, i) => i !== index));
  };

  const finishGame = useCallback((finalScore, finalResults) => {
    if (hasRecordedResultRef.current) return;
    hasRecordedResultRef.current = true;
    setGameState('results');
    setTimerActive(false);

    const difficultyMultiplier =
      selectedDifficulty === 'easy' ? 10 :
      selectedDifficulty === 'medium' ? 20 : 30;
    const scenarioCount = scenarios.length || 1;
    const averageScore = finalScore / scenarioCount;
    const earnedXP = Math.round((averageScore * difficultyMultiplier) / 10);
    setLastEarnedXP(earnedXP);
    const durationMs = startTime ? Date.now() - startTime : 0;
    const completedPerfect = finalResults.filter(r => r.scenarioScore >= 100).length;

    if (recordGameResult) {
      recordGameResult({
        gameSlug: 'firewall-rules',
        score: Math.round(averageScore),
        correct: completedPerfect,
        total: scenarios.length,
        durationMs,
        difficulty: (selectedDifficulty || 'medium').toLowerCase(),
        xpEarned: earnedXP,
      });
    } else if (earnedXP > 0 && addXP) {
      addXP(earnedXP);
    }
  }, [selectedDifficulty, scenarios.length, startTime, recordGameResult, addXP]);

  // Submit solutions
  const handleSubmit = () => {
    SoundManager.play('click');

    // Evaluate solution (simplified scoring for demo)
    // In a real app, this would do a more sophisticated comparison
    const correctRuleCount = Math.min(userRules.length, currentScenario.expectedRules.length);
    const scenarioScore = Math.round((correctRuleCount / currentScenario.expectedRules.length) * 100);
    const nextScore = score + scenarioScore;
    const nextResults = [...results, {
      scenarioTitle: currentScenario.title,
      scenarioScore,
      userRules,
      expectedRules: currentScenario.expectedRules
    }];

    setResults(nextResults);
    setScore(nextScore);

    // Move to next scenario or show results
    if (scenarioIndex < scenarios.length - 1) {
      setScenarioIndex(prev => prev + 1);
      setCurrentScenario(scenarios[scenarioIndex + 1]);
      setUserRules([]);
    } else {
      finishGame(nextScore, nextResults);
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
      const totalFromResults = results.reduce((acc, result) => acc + result.scenarioScore, 0);
      finishGame(totalFromResults, results);
    }

    return () => clearTimeout(timer);
  }, [timerActive, timeLeft, results, finishGame]);

  // Reset game
  const resetGame = () => {
    SoundManager.play('click');
    setGameState('setup');
    setSelectedMode(null);
    setSelectedDifficulty(null);
    setCurrentScenario(null);
    setUserRules([]);
    setScore(0);
    setScenarioIndex(0);
    setScenarios([]);
    setResults([]);
    setTimeLeft(0);
    setTimerActive(false);
  };

  if (gameState === 'setup') {
    return selectedMode ? (
      <DifficultySelectScreen
        topic="Firewall rules"
        gameStats={gameStats}
        difficultyLevels={difficultyLevels}
        onSelectDifficulty={(difficulty) => handleDifficultySelect(difficulty.toLowerCase())}
        onBackClick={() => setSelectedMode(null)}
      />
    ) : (
      <GameModeSelectScreen
        practiceDescription="Analyze firewall rules in a timed round."
        topic="Firewall rules"
        gameStats={gameStats}
        onTimeAttackSelect={() => handleModeSelect('time-attack')}
        onPracticeModeSelect={() => handleModeSelect('practice')}
      />
    );
  }

  if (gameState === 'results') {
    return (
      <GameEndScreen
        gameTitle="Firewall Rules Game"
        score={Math.round(score / scenarios.length)}
        bestScore={100} // Using 100 as best score (perfect percentage)
        xpEarned={lastEarnedXP}
        correctAnswers={Math.round(score / scenarios.length)}
        totalAttempts={100} // Using 100 as total attempts (percentage)
        bestStreak={1} // This game doesn't track streaks, set to 1
        isNewHighScore={score / scenarios.length === 100} // Perfect score is new high score
        onPlayAgain={() => handleDifficultySelect(selectedDifficulty)}
        onBackToMenu={resetGame}
      />
    );
  }

  const level = difficulties.find(d => d.id === selectedDifficulty) || difficulties[0];
  const lastResult = results[results.length - 1];
  const lastMatched = lastResult
    ? Math.min(lastResult.userRules.length, lastResult.expectedRules.length)
    : 0;
  const isLast = scenarioIndex >= scenarios.length - 1;
  const ruleColumns = ['Action', 'Protocol', 'Port', 'Source', 'Destination'];

  return (
    <PracticePlay
      className="fw-play"
      label="Firewall rules challenge"
      status={(
        <PracticeStatus
          isTimeAttack
          modeLabel={`${selectedMode === 'analyze' ? 'Practice' : 'Time attack'} · ${level.label}`}
          timeRemaining={timeLeft}
          timeLimit={level.timeLimit}
        >
          <PracticeChip tone="muted">Scenario {scenarioIndex + 1} of {scenarios.length}</PracticeChip>
          <PracticeChip>
            {score} points
          </PracticeChip>
        </PracticeStatus>
      )}
      footer={(
        <PracticeFeedback
          state={lastResult ? (lastResult.scenarioScore >= 100 ? 'correct' : 'incorrect') : 'idle'}
          idleText="Add a rule for each requirement, then submit."
          icon={lastResult && (
            <span className="pp-feedback__badge">{lastResult.scenarioScore >= 100 ? <FiCheck /> : <FiX />}</span>
          )}
          announce={false}
          meta={lastResult && `${lastResult.scenarioTitle} · ${lastResult.scenarioScore}% · Scored by rule count only`}
        >
          {lastResult && (lastResult.scenarioScore >= 100
            ? <>Complete. You added <strong>{lastResult.userRules.length} rules</strong> for {lastResult.expectedRules.length} requirements.</>
            : <>You added <em>{lastMatched} of {lastResult.expectedRules.length} rules</em>. Each requirement needs <strong>its own rule</strong>.</>)}
        </PracticeFeedback>
      )}
    >
      {currentScenario && (
        <PracticeQuestion
          label={currentScenario.title}
          prompt="Write rules that meet every requirement"
          size="md"
        >
          <p className="fw-play__brief">{currentScenario.description}</p>

          {currentScenario.networkDiagram && (
            <figure className="fw-play__diagram">
              <img src={currentScenario.networkDiagram} alt="Network diagram for this scenario" />
            </figure>
          )}

          <section className="fw-play__panel" aria-labelledby="fw-requirements">
            <h2 id="fw-requirements" className="fw-play__heading">Requirements</h2>
            <ol className="fw-play__reqs">
              {currentScenario.requirements.map((req, index) => (
                <li key={index}><span className="fw-play__num" aria-hidden="true">{index + 1}</span>{req}</li>
              ))}
            </ol>
          </section>

          <section className="fw-play__panel" aria-labelledby="fw-rules">
            <h2 id="fw-rules" className="fw-play__heading">
              Your rules <span className="fw-play__count">{userRules.length}</span>
            </h2>
            {userRules.length === 0 ? (
              <p className="fw-play__empty">No rules yet. Add one below.</p>
            ) : (
              <table className="fw-play__table">
                <thead>
                  <tr>
                    {ruleColumns.map(col => <th key={col} scope="col">{col}</th>)}
                    <th scope="col"><span className="pp-sr">Remove</span></th>
                  </tr>
                </thead>
                <tbody>
                  {userRules.map((rule, index) => (
                    <tr key={index}>
                      <td data-label="Action">
                        <span className={`fw-play__action ${rule.action === 'deny' ? 'is-deny' : 'is-allow'}`}>
                          {rule.action || 'none'}
                        </span>
                      </td>
                      <td data-label="Protocol">{rule.protocol || 'none'}</td>
                      <td data-label="Port">{rule.port}</td>
                      <td data-label="Source">{rule.source}</td>
                      <td data-label="Destination">{rule.destination}</td>
                      <td className="fw-play__remove-cell">
                        <button
                          type="button"
                          className="fw-play__remove"
                          onClick={() => removeRule(index)}
                          aria-label={`Remove rule ${index + 1}`}
                        >
                          <FiX aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="fw-play__panel fw-play__panel--form" aria-labelledby="fw-add">
            <h2 id="fw-add" className="fw-play__heading">Add a rule</h2>
            <div className="fw-play__fields">
              <label className="fw-play__field">
                <span>Action</span>
                <select id="action" defaultValue="">
                  <option value="" disabled>Choose</option>
                  <option value="allow">Allow</option>
                  <option value="deny">Deny</option>
                </select>
              </label>
              <label className="fw-play__field">
                <span>Protocol</span>
                <select id="protocol" defaultValue="">
                  <option value="" disabled>Choose</option>
                  <option value="tcp">TCP</option>
                  <option value="udp">UDP</option>
                  <option value="icmp">ICMP</option>
                  <option value="any">Any</option>
                </select>
              </label>
              <label className="fw-play__field">
                <span>Port</span>
                <input type="text" id="port" placeholder="80, 443, any" autoComplete="off" />
              </label>
              <label className="fw-play__field">
                <span>Source</span>
                <input type="text" id="source" placeholder="192.168.1.0/24, any" autoComplete="off" />
              </label>
              <label className="fw-play__field">
                <span>Destination</span>
                <input type="text" id="destination" placeholder="any" autoComplete="off" />
              </label>
            </div>
            <button
              type="button"
              className="fw-play__add"
              onClick={() => addRule({
                action: document.getElementById('action').value,
                protocol: document.getElementById('protocol').value,
                port: document.getElementById('port').value || 'any',
                source: document.getElementById('source').value || 'any',
                destination: document.getElementById('destination').value || 'any'
              })}
            >
              <FiPlus aria-hidden="true" /> Add rule
            </button>
          </section>

          <button
            type="button"
            className="fw-play__submit"
            onClick={handleSubmit}
            disabled={userRules.length === 0}
          >
            {isLast ? 'Submit and finish' : 'Submit and next scenario'}
            <FiArrowRight aria-hidden="true" />
          </button>
        </PracticeQuestion>
      )}
    </PracticePlay>
  );
}

export default FirewallRulesGame; 
