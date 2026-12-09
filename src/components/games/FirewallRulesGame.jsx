import React, { useState, useEffect, useContext, useRef, useCallback } from 'react';
import { FiShield, FiCheck, FiX, FiArrowRight, FiClock, FiTarget, FiZap, FiRefreshCw, FiSkipForward, FiAward, FiStar } from 'react-icons/fi';
import '../../styles/games/FirewallRulesGame.css';
import '../../styles/games/SharedGameTemplate.css';
import { UserContext } from '../../context/UserContext';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';
import GameEndScreen from '../ui/GameEndScreen';
import SoundManager from '../../utils/SoundManager';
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

  // Convert difficulties array to the format expected by DifficultySelectScreen
  const difficultyLevels = {
    EASY: {
      timeLimit: difficulties[0].timeLimit,
      timePenalty: 10,
      multiplier: 1,
      hints: true
    },
    MEDIUM: {
      timeLimit: difficulties[1].timeLimit,
      timePenalty: 15,
      multiplier: 1.5,
      hints: false
    },
    HARD: {
      timeLimit: difficulties[2].timeLimit,
      timePenalty: 20,
      multiplier: 2,
      hints: false
    }
  };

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

  return (
    <div className={`firewall-rules-game nq-game nq-game--firewall ${gameState === 'playing' ? 'nq-game--active' : ''}`}>
      <h2 className="game-title">Firewall Rules Challenge</h2>
      <p className="game-description">
        Test your knowledge of firewall rules and network security concepts!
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
      
      {gameState === 'playing' && currentScenario && (
        <div className="game-play">
          <div className="game-header">
            <div className="progress">
              Scenario {scenarioIndex + 1}/{scenarios.length}
            </div>
            <div className="timer">
              Time: {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
            </div>
          </div>
          
          <div className="scenario-container">
            <h3>{currentScenario.title}</h3>
            <p>{currentScenario.description}</p>
            
            {currentScenario.networkDiagram && (
              <div className="network-diagram">
                <img src={currentScenario.networkDiagram} alt="Network Diagram" />
              </div>
            )}
            
            <div className="requirements">
              <h4>Requirements:</h4>
              <ul>
                {currentScenario.requirements.map((req, index) => (
                  <li key={index}>{req}</li>
                ))}
              </ul>
            </div>
            
            <div className="firewall-rules">
              <h4>Your Firewall Rules:</h4>
              
              {userRules.length === 0 ? (
                <p className="no-rules">No rules defined yet.</p>
              ) : (
                <table className="rules-table">
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th>Protocol</th>
                      <th>Port</th>
                      <th>Source</th>
                      <th>Destination</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userRules.map((rule, index) => (
                      <tr key={index}>
                        <td>{rule.action}</td>
                        <td>{rule.protocol}</td>
                        <td>{rule.port}</td>
                        <td>{rule.source}</td>
                        <td>{rule.destination}</td>
                        <td>
                          <button 
                            className="remove-rule-btn"
                            onClick={() => removeRule(index)}
                          >
                            <FiX />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              
              <div className="add-rule-form">
                <h4>Add New Rule:</h4>
                <div className="rule-form-controls">
                  <select id="action" defaultValue="">
                    <option value="" disabled>Action</option>
                    <option value="allow">Allow</option>
                    <option value="deny">Deny</option>
                  </select>
                  
                  <select id="protocol" defaultValue="">
                    <option value="" disabled>Protocol</option>
                    <option value="tcp">TCP</option>
                    <option value="udp">UDP</option>
                    <option value="icmp">ICMP</option>
                    <option value="any">Any</option>
                  </select>
                  
                  <input 
                    type="text" 
                    id="port" 
                    placeholder="Port (e.g. 80, 443, any)" 
                  />
                  
                  <input 
                    type="text" 
                    id="source" 
                    placeholder="Source (e.g. 192.168.1.0/24, any)" 
                  />
                  
                  <input 
                    type="text" 
                    id="destination" 
                    placeholder="Destination" 
                  />
                  
                  <button 
                    className="add-rule-btn"
                    onClick={() => addRule({
                      action: document.getElementById('action').value,
                      protocol: document.getElementById('protocol').value,
                      port: document.getElementById('port').value || 'any',
                      source: document.getElementById('source').value || 'any',
                      destination: document.getElementById('destination').value || 'any'
                    })}
                  >
                    Add Rule
                  </button>
                </div>
              </div>
            </div>
            
            <button 
              className="submit-btn"
              onClick={handleSubmit}
              disabled={userRules.length === 0}
            >
              {scenarioIndex < scenarios.length - 1 ? 'Submit & Next Scenario' : 'Submit & Finish'}
            </button>
          </div>
        </div>
      )}
      
      {gameState === 'results' && (
        <GameEndScreen
          gameTitle="Firewall Rules Game"
          score={Math.round(score / scenarios.length)}
          bestScore={100} // Using 100 as best score (perfect percentage)
          xpEarned={lastEarnedXP}
          correctAnswers={Math.round(score / scenarios.length)}
          totalAttempts={100} // Using 100 as total attempts (percentage)
          bestStreak={1} // This game doesn't track streaks, set to 1
          isNewHighScore={score / scenarios.length === 100} // Perfect score is new high score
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

export default FirewallRulesGame; 
