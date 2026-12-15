import React, { useState, useEffect, useContext, useRef } from 'react';
import { UserContext } from '../../context/UserContext';
import SoundManager from '../../utils/SoundManager';
import scrollToTop from '../../utils/ScrollHelper';
import RewardAnimation from '../ui/RewardAnimation';
import GameEndScreen from '../ui/GameEndScreen';
import GameModeSelectScreen from '../ui/GameModeSelectScreen';
import DifficultySelectScreen from '../ui/DifficultySelectScreen';
import {
  PracticePlay, PracticeStatus, PracticeChip, PracticeTools,
  PracticeQuestion, PracticeChoices, PracticeFeedback,
} from '../ui/practice/PracticePlay';
import { FiCheck, FiClock, FiLogOut, FiMonitor, FiSkipForward, FiTerminal, FiX } from 'react-icons/fi';
import '../../styles/games/CommandLineChallenge.css';

// Command line commands and their descriptions for different operating systems
const COMMAND_DATA = {
  // Linux/Unix commands
  "ls": { 
    description: "List directory contents", 
    os: "Linux/Unix", 
    category: "File Management",
    examples: ["ls -la", "ls /etc"] 
  },
  "cd": { 
    description: "Change directory", 
    os: "Linux/Unix", 
    category: "Navigation",
    examples: ["cd /home", "cd .."] 
  },
  "pwd": { 
    description: "Print working directory", 
    os: "Linux/Unix", 
    category: "Navigation",
    examples: ["pwd"] 
  },
  "mkdir": { 
    description: "Create a new directory", 
    os: "Linux/Unix", 
    category: "File Management",
    examples: ["mkdir newfolder", "mkdir -p path/to/dir"] 
  },
  "rm": { 
    description: "Remove files or directories", 
    os: "Linux/Unix", 
    category: "File Management",
    examples: ["rm file.txt", "rm -rf directory"] 
  },
  "cp": { 
    description: "Copy files and directories", 
    os: "Linux/Unix", 
    category: "File Management",
    examples: ["cp file.txt newfile.txt", "cp -r dir1 dir2"] 
  },
  "mv": { 
    description: "Move/rename files and directories", 
    os: "Linux/Unix", 
    category: "File Management",
    examples: ["mv file.txt newname.txt", "mv file.txt /path/to/dir"] 
  },
  "cat": { 
    description: "Concatenate and display file content", 
    os: "Linux/Unix", 
    category: "File Viewing",
    examples: ["cat file.txt", "cat file1.txt file2.txt"] 
  },
  "grep": { 
    description: "Search text patterns in files", 
    os: "Linux/Unix", 
    category: "Text Processing",
    examples: ["grep 'pattern' file.txt", "grep -r 'text' /dir"] 
  },
  "chmod": { 
    description: "Change file permissions", 
    os: "Linux/Unix", 
    category: "File Permissions",
    examples: ["chmod 755 file.sh", "chmod +x script.sh"] 
  },
  "chown": { 
    description: "Change file owner and group", 
    os: "Linux/Unix", 
    category: "File Permissions",
    examples: ["chown user:group file.txt", "chown -R user dir"] 
  },
  "ps": { 
    description: "Show process status", 
    os: "Linux/Unix", 
    category: "Process Management",
    examples: ["ps aux", "ps -ef"] 
  },
  "kill": { 
    description: "Terminate processes", 
    os: "Linux/Unix", 
    category: "Process Management",
    examples: ["kill 1234", "kill -9 5678"] 
  },
  "ifconfig": { 
    description: "Configure network interfaces", 
    os: "Linux/Unix", 
    category: "Networking",
    examples: ["ifconfig", "ifconfig eth0"] 
  },
  "ip": { 
    description: "Show/manipulate routing, devices, and tunnels", 
    os: "Linux/Unix", 
    category: "Networking",
    examples: ["ip addr", "ip route"] 
  },
  "ssh": { 
    description: "Secure shell remote login", 
    os: "Linux/Unix", 
    category: "Remote Access",
    examples: ["ssh user@host", "ssh -p 2222 user@host"] 
  },
  "scp": { 
    description: "Secure copy files between hosts", 
    os: "Linux/Unix", 
    category: "File Transfer",
    examples: ["scp file.txt user@host:/path", "scp -r dir user@host:/path"] 
  },
  "tar": { 
    description: "Tape archive utility", 
    os: "Linux/Unix", 
    category: "File Compression",
    examples: ["tar -cvf archive.tar dir/", "tar -xvf archive.tar"] 
  },
  "find": { 
    description: "Search for files in a directory hierarchy", 
    os: "Linux/Unix", 
    category: "File Management",
    examples: ["find . -name '*.txt'", "find /path -type f -mtime +30"] 
  },
  "df": { 
    description: "Display disk space usage", 
    os: "Linux/Unix", 
    category: "System Info",
    examples: ["df -h", "df -i"] 
  },
  
  // Windows commands
  "dir": { 
    description: "List directory contents", 
    os: "Windows", 
    category: "File Management",
    examples: ["dir", "dir /a"] 
  },
  "cd (Windows)": { 
    description: "Change directory", 
    os: "Windows", 
    category: "Navigation",
    examples: ["cd C:\\Users", "cd .."] 
  },
  "mkdir (Windows)": { 
    description: "Create a new directory", 
    os: "Windows", 
    category: "File Management",
    examples: ["mkdir newfolder", "md newfolder"] 
  },
  "rmdir": { 
    description: "Remove directory", 
    os: "Windows", 
    category: "File Management",
    examples: ["rmdir folder", "rd /s /q folder"] 
  },
  "del": { 
    description: "Delete files", 
    os: "Windows", 
    category: "File Management",
    examples: ["del file.txt", "del /f /q file.txt"] 
  },
  "copy": { 
    description: "Copy files", 
    os: "Windows", 
    category: "File Management",
    examples: ["copy file.txt newfile.txt", "copy *.txt C:\\destination"] 
  },
  "move": { 
    description: "Move files", 
    os: "Windows", 
    category: "File Management",
    examples: ["move file.txt newname.txt", "move file.txt C:\\destination"] 
  },
  "type": { 
    description: "Display file contents", 
    os: "Windows", 
    category: "File Viewing",
    examples: ["type file.txt"] 
  },
  "findstr": { 
    description: "Search for strings in files", 
    os: "Windows", 
    category: "Text Processing",
    examples: ["findstr \"text\" file.txt", "findstr /s /i \"pattern\" *.txt"] 
  },
  "tasklist": { 
    description: "Display all running tasks/processes", 
    os: "Windows", 
    category: "Process Management",
    examples: ["tasklist", "tasklist /fi \"imagename eq chrome.exe\""] 
  },
  "taskkill": { 
    description: "Terminate processes/tasks", 
    os: "Windows", 
    category: "Process Management",
    examples: ["taskkill /pid 1234", "taskkill /im chrome.exe /f"] 
  },
  "ipconfig": { 
    description: "Display IP configuration", 
    os: "Windows", 
    category: "Networking",
    examples: ["ipconfig", "ipconfig /all"] 
  },
  "netstat": { 
    description: "Display network statistics", 
    os: "Windows", 
    category: "Networking",
    examples: ["netstat -an", "netstat -b"] 
  },
  "ping": { 
    description: "Test network connectivity", 
    os: "Windows", 
    category: "Networking",
    examples: ["ping google.com", "ping 192.168.1.1 -t"] 
  },
  
  // macOS specific commands
  "open": { 
    description: "Open files or URLs", 
    os: "macOS", 
    category: "File Management",
    examples: ["open file.txt", "open https://apple.com"] 
  },
  "pbcopy": { 
    description: "Copy data to clipboard", 
    os: "macOS", 
    category: "Text Processing",
    examples: ["cat file.txt | pbcopy", "echo 'text' | pbcopy"] 
  },
  "pbpaste": { 
    description: "Paste data from clipboard", 
    os: "macOS", 
    category: "Text Processing",
    examples: ["pbpaste > file.txt", "pbpaste | grep 'text'"] 
  },
  "softwareupdate": { 
    description: "System software update tool", 
    os: "macOS", 
    category: "System Management",
    examples: ["softwareupdate -l", "softwareupdate -ia"] 
  },
  "defaults": { 
    description: "Access macOS user defaults system", 
    os: "macOS", 
    category: "System Management",
    examples: ["defaults read", "defaults write com.apple.finder AppleShowAllFiles YES"] 
  }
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
    timeLimit: 60,
    timePenalty: 3,
    multiplier: 1,
    showHints: true,
    osFilter: null // All OS commands
  },
  MEDIUM: {
    name: 'Medium',
    timeLimit: 45,
    timePenalty: 5,
    multiplier: 1.5,
    showHints: false,
    osFilter: null // All OS commands
  },
  HARD: {
    name: 'Hard',
    timeLimit: 30,
    timePenalty: 7,
    multiplier: 2,
    showHints: false,
    osFilter: null // All OS commands
  }
};

function CommandLineChallenge() {
  const { addXP, recordGameResult } = useContext(UserContext);
  const timerRef = useRef(null);
  const advanceTimeoutRef = useRef(null);
  const advanceRef = useRef(null);
  const handleAnswerRef = useRef(null);
  const hasEndedRef = useRef(false);
  const [statusError, setStatusError] = useState('');
  
  // Game state
  const [gameStarted, setGameStarted] = useState(false);
  const [gameMode, setGameMode] = useState(null);
  const [difficulty, setDifficulty] = useState('EASY');
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [startTime, setStartTime] = useState(null);
  const [showGameOver, setShowGameOver] = useState(false);
  const [gameStats, setGameStats] = useState(() => {
    const savedStats = localStorage.getItem('commandLineStats');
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
    osReveal: 2,
    skipQuestion: 1
  });
  const [options, setOptions] = useState([]);
  const [feedback, setFeedback] = useState({ show: false, message: '', isCorrect: null });
  const [isCorrect, setIsCorrect] = useState(null);
  const [osFilter, setOsFilter] = useState(null);
  const [showExamples, setShowExamples] = useState(false);
  const [showReward, setShowReward] = useState(false);
  const [rewardText, setRewardText] = useState('');

  // Load game stats from context
  useEffect(() => {
    scrollToTop();
    
    // Set game context for volume balancing
    SoundManager.setGameContext('CommandLineChallenge');
    
    // Cleanup when component unmounts
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      clearTimeout(advanceTimeoutRef.current);
      
      // Reset game context when unmounting
      SoundManager.setGameContext('default');
    };
  }, []);

  // Timer effect
  useEffect(() => {
    if (gameStarted && gameMode === GAME_MODES.TIME_ATTACK && !showGameOver) {
      timerRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            timerRef.current = null;
            endGame();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [gameStarted, gameMode, showGameOver]);

  // Effect to load game stats from localStorage when component mounts
  useEffect(() => {
    const savedStats = localStorage.getItem('commandLineStats');
    if (savedStats) {
      try {
        setGameStats(JSON.parse(savedStats));
      } catch (error) {
        console.error("Error parsing saved game stats:", error);
      }
    }
  }, []);

  // Function to get a random command
  const getRandomCommand = () => {
    try {
      const commandEntries = Object.entries(COMMAND_DATA);
      
      // Filter commands by OS if a filter is set
      const filteredCommands = osFilter 
        ? commandEntries.filter(([_, data]) => data.os === osFilter)
        : commandEntries;
      
      // If no commands match the filter, return a command without filtering
      if (filteredCommands.length === 0) {
        console.warn(`No commands found matching OS filter: ${osFilter}. Using all commands.`);
        
        // Clear the filter and try again
        setOsFilter(null);
        
        // Get a random command from all commands
        const randomIndex = Math.floor(Math.random() * commandEntries.length);
        const [command, data] = commandEntries[randomIndex];
        return { command, ...data };
      }
      
      // Get a random command from filtered list
      const randomIndex = Math.floor(Math.random() * filteredCommands.length);
      const [command, data] = filteredCommands[randomIndex];
      return { command, ...data };
    } catch (error) {
      console.error("Error in getRandomCommand:", error);
      // Return a fallback command if there's an error
      return {
        command: "ls",
        description: "List directory contents",
        os: "Linux/Unix",
        category: "File Management",
        examples: ["ls", "ls -la"]
      };
    }
  };

  // Generate a new question
  const generateQuestion = () => {
    const randomCommand = getRandomCommand();
    const questionType = Math.random() > 0.5 ? 'command' : 'description';
    
    let newQuestion;
    if (questionType === 'command') {
      newQuestion = {
        type: 'command',
        question: `What does the command "${randomCommand.command}" do?`,
        answer: randomCommand.description,
        command: randomCommand.command,
        os: randomCommand.os,
        category: randomCommand.category,
        examples: randomCommand.examples
      };
    } else {
      newQuestion = {
        type: 'description',
        question: `Which command ${randomCommand.os ? `in ${randomCommand.os}` : ''} would you use to "${randomCommand.description}"?`,
        answer: randomCommand.command,
        command: randomCommand.command,
        os: randomCommand.os,
        category: randomCommand.category,
        examples: randomCommand.examples
      };
    }
    
    setCurrentQuestion(newQuestion);
    
    // Generate options after setting the current question
    setOptions(generateOptions(questionType === 'command' ? randomCommand.description : randomCommand.command, questionType));
    
    setUserAnswer('');
    setIsCorrect(null);
    setFeedback({ show: false, message: '', isCorrect: null });
    setShowExamples(false);
  };

  // Generate multiple choice options
  const generateOptions = (correctAnswer, questionType) => {
    const options = [correctAnswer];
    
    const allPossibleAnswers = questionType === 'command' 
      ? Object.values(COMMAND_DATA).map(data => data.description)
      : Object.keys(COMMAND_DATA);
    
    // Filter out the correct answer
    const filteredAnswers = allPossibleAnswers.filter(ans => ans !== correctAnswer);
    
    // Shuffle and take 3 wrong answers
    for (let i = 0; i < 3; i++) {
      if (filteredAnswers.length > 0) {
        const randomIndex = Math.floor(Math.random() * filteredAnswers.length);
        options.push(filteredAnswers[randomIndex]);
        filteredAnswers.splice(randomIndex, 1);
      }
    }
    
    // Shuffle all options
    return options.sort(() => Math.random() - 0.5);
  };

  // Handle answer selection
  const handleAnswer = (selectedAnswer) => {
    if (isCorrect !== null) return; // Prevent multiple submissions
    
    setUserAnswer(selectedAnswer);
    setTotalAttempts(prev => prev + 1);
    
    if (selectedAnswer === currentQuestion.answer) {
      handleCorrectAnswer();
    } else {
      handleIncorrectAnswer();
    }
  };

  // Handle correct answer
  const handleCorrectAnswer = () => {
    SoundManager.play('correct');
    setIsCorrect(true);
    setFeedback({
      show: true,
      message: "Correct!",
      isCorrect: true
    });
    
    // Calculate score based on difficulty and remaining time
    const basePoints = 10;
    const timeBonus = gameMode === GAME_MODES.TIME_ATTACK ? Math.floor(timeRemaining / 5) : 0;
    const difficultyMultiplier = DIFFICULTY_LEVELS[difficulty].multiplier;
    const pointsEarned = Math.floor((basePoints + timeBonus) * difficultyMultiplier);
    
    setScore(prev => prev + pointsEarned);
    setCorrectAnswers(prev => prev + 1);
    setCurrentStreak(prev => prev + 1);
    
    // Show the examples for this command
    setShowExamples(true);
    
    // Move to next question after delay. Next skips the wait.
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = setTimeout(() => advanceRef.current?.(), 2500);
  };

  // Handle incorrect answer
  const handleIncorrectAnswer = () => {
    SoundManager.play('wrong');
    setIsCorrect(false);
    setFeedback({
      show: true,
      message: `Incorrect. The correct answer is: ${currentQuestion.answer}`,
      isCorrect: false
    });
    setCurrentStreak(0);
    
    // Apply time penalty in time attack mode
    if (gameMode === GAME_MODES.TIME_ATTACK) {
      setTimeRemaining(prev => Math.max(1, prev - DIFFICULTY_LEVELS[difficulty].timePenalty));
    }
    
    // Show the examples for this command
    setShowExamples(true);
    
    // Move to next question after delay. Next skips the wait.
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = setTimeout(() => advanceRef.current?.(), 3000);
  };

  // Moves to the next question. Runs from the auto-advance timer, the Next button or Enter.
  const advance = () => {
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = null;
    if (hasEndedRef.current) return;
    setFeedback({ show: false, message: '', isCorrect: null });
    generateQuestion();
  };
  advanceRef.current = advance;
  handleAnswerRef.current = handleAnswer;

  useEffect(() => {
    if (!gameStarted || showGameOver) return undefined;
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;
      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        if (idx < options.length && isCorrect === null) {
          e.preventDefault();
          handleAnswerRef.current?.(options[idx]);
        }
      } else if (e.key === 'Enter' && isCorrect !== null && tag !== 'button' && tag !== 'a') {
        // A focused button already handles Enter itself.
        e.preventDefault();
        advanceRef.current?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, showGameOver, options, isCorrect]);

  // Handle power-up usage
  const handlePowerUp = (type) => {
    if (powerUps[type] > 0) {
      SoundManager.play('powerup');
      
      setPowerUps(prev => ({
        ...prev,
        [type]: prev[type] - 1
      }));
      
      switch (type) {
        case 'timeFreeze':
          // Pause the timer for 5 seconds
          setTimeRemaining(prev => prev + 5);
          setFeedback({
            show: true,
            message: "Time Freeze: +5 seconds!",
            isCorrect: null
          });
          setTimeout(() => setFeedback({ show: false, message: '', isCorrect: null }), 1500);
          break;
          
        case 'osReveal':
          // Reveal the OS for the current command
          setFeedback({
            show: true,
            message: `OS Hint: This is a ${currentQuestion.os} command!`,
            isCorrect: null
          });
          setTimeout(() => setFeedback({ show: false, message: '', isCorrect: null }), 2000);
          break;
          
        case 'skipQuestion':
          // Skip to the next question without penalty
          setFeedback({
            show: true,
            message: "Question skipped!",
            isCorrect: null
          });
          setTimeout(() => {
            setFeedback({ show: false, message: '', isCorrect: null });
            generateQuestion();
          }, 1000);
          break;
          
        default:
          break;
      }
    }
  };

  // Initialize game
  const initializeGame = (mode, diff) => {
    try {
      hasEndedRef.current = false;
      clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
      setFeedback({ show: false, message: '', isCorrect: null });
      setStatusError('');
      // Reset game state
      setScore(0);
      setCorrectAnswers(0);
      setTotalAttempts(0);
      setCurrentStreak(0);
      setShowGameOver(false);
      setUserAnswer('');
      setIsCorrect(null);
      setShowExamples(false);
      
      // Set game parameters
      setGameMode(mode);
      setDifficulty(diff);
      
      // Load game settings based on difficulty
      const settings = DIFFICULTY_LEVELS[diff];
      setTimeRemaining(settings.timeLimit);
      setPowerUps({
        timeFreeze: settings.powerUps?.timeFreeze || 2,
        osReveal: settings.powerUps?.osReveal || 2,
        skipQuestion: settings.powerUps?.skipQuestion || 1
      });
      
      // Apply OS filter if applicable
      if (settings.osFilter !== undefined) {
        setOsFilter(settings.osFilter);
      }
      
      // Clear current question first to avoid render issues
      setCurrentQuestion(null);
      setOptions([]);
      
      // Generate first question (using a timeout to ensure state is updated)
      setTimeout(() => {
        try {
          // Generate first question
          const randomCommand = getRandomCommand();
          if (!randomCommand) {
            console.error("Failed to get a random command");
            return;
          }
          
          const questionType = Math.random() > 0.5 ? 'command' : 'description';
          
          const newQuestion = questionType === 'command'
            ? {
                type: 'command',
                question: `What does the command "${randomCommand.command}" do?`,
                answer: randomCommand.description,
                command: randomCommand.command,
                os: randomCommand.os,
                category: randomCommand.category,
                examples: randomCommand.examples
              }
            : {
                type: 'description',
                question: `Which command ${randomCommand.os ? `in ${randomCommand.os}` : ''} would you use to "${randomCommand.description}"?`,
                answer: randomCommand.command,
                command: randomCommand.command,
                os: randomCommand.os,
                category: randomCommand.category,
                examples: randomCommand.examples
              };
          
          setCurrentQuestion(newQuestion);
          
          // Generate options for the new question
          const newOptions = generateOptions(
            questionType === 'command' ? randomCommand.description : randomCommand.command, 
            questionType
          );
          setOptions(newOptions);
          
          // Now that we have a valid question, start the game
          setShowDifficultySelect(false);
          setGameStarted(true);
          
          // Set start time
          setStartTime(Date.now());
          
          // Play sound
          SoundManager.play('gameStart');
        } catch (innerError) {
          console.error("Error generating initial question:", innerError);
          setStatusError("Error starting the game. Please try again.");
        }
      }, 0);
      
      scrollToTop();
    } catch (error) {
      console.error("Error starting game:", error);
      // If there's an error, don't start the game
      setStatusError("There was an error starting the game. Please try again.");
    }
  };

  // End the game and update stats
  const endGame = async () => {
    if (hasEndedRef.current) return;
    hasEndedRef.current = true;
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = null;

    // Clear interval
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const updatedStats = {
      ...gameStats,
      bestScore: Math.max(gameStats.bestScore, score),
      bestStreak: Math.max(gameStats.bestStreak, currentStreak),
      gamesPlayed: gameStats.gamesPlayed + 1,
      totalAttempts: gameStats.totalAttempts + totalAttempts,
      correctAnswers: gameStats.correctAnswers + correctAnswers
    };

    setGameStats(updatedStats);
    localStorage.setItem('commandLineStats', JSON.stringify(updatedStats));

    const xpEarned = score > 0 ? Math.max(10, Math.floor(score / 10)) : 0;
    const durationMs = startTime ? Date.now() - startTime : 0;
    try {
      if (recordGameResult) {
        await recordGameResult({
          gameSlug: 'command',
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

    // Set game over state
    setShowGameOver(true);

    // Play game over sound
    SoundManager.play('gameOver');
  };

  // Select game mode
  const handleModeSelect = (mode) => {
    SoundManager.play('click');
    setGameMode(mode);
    setShowDifficultySelect(true);
  };

  // Select difficulty level
  const handleDifficultySelect = (diff) => {
    SoundManager.play('click');
    initializeGame(gameMode, diff);
  };

  // Filter commands by OS
  const handleOsFilter = (os) => {
    setOsFilter(os);
    SoundManager.play('click');
  };

  // Restart the game
  const handleRestart = () => {
    SoundManager.play('click');
    initializeGame(gameMode, difficulty);
  };

  const setupNotice = statusError ? <p role="alert">{statusError}</p> : null;

  // Render the game menu
  if (!gameStarted && !showGameOver && !showDifficultySelect) {
    return (
      <GameModeSelectScreen
        topic="Command line"
        gameStats={gameStats}
        notice={setupNotice}
        onTimeAttackSelect={() => handleModeSelect(GAME_MODES.TIME_ATTACK)}
        onPracticeModeSelect={() => handleModeSelect(GAME_MODES.PRACTICE)}
      />
    );
  }
  
  // Rendering difficulty selection
  if (showDifficultySelect) {
    return (
      <DifficultySelectScreen
        timed={gameMode === GAME_MODES.TIME_ATTACK}
        topic="Command line"
        gameStats={gameStats}
        notice={setupNotice}
        difficultyLevels={DIFFICULTY_LEVELS}
        onSelectDifficulty={handleDifficultySelect}
        onBackClick={() => {
          setShowDifficultySelect(false);
          scrollToTop();
        }}
      >
        <fieldset className="nq-setup__filter">
          <legend>Filter by OS (optional)</legend>
          <div className="nq-setup__chips">
            {[
              [null, 'All OS'],
              ['Linux/Unix', 'Linux/Unix'],
              ['Windows', 'Windows'],
              ['macOS', 'macOS'],
            ].map(([value, label]) => (
              <button
                key={label}
                type="button"
                className="nq-setup__chip"
                aria-pressed={osFilter === value}
                onClick={() => handleOsFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
      </DifficultySelectScreen>
    );
  }
  
  // Rendering game over screen
  if (showGameOver) {
    const isNewHighScore = score > gameStats.bestScore;
    return (
      <GameEndScreen
        gameTitle="Command Line Challenge"
        score={score}
        bestScore={gameStats.bestScore}
        xpEarned={Math.round(score / 10)}
        correctAnswers={correctAnswers}
        totalAttempts={correctAnswers + totalAttempts - correctAnswers}
        bestStreak={Math.max(currentStreak, gameStats.bestStreak)}
        isNewHighScore={isNewHighScore}
        onPlayAgain={() => initializeGame(gameMode, difficulty)}
        onBackToMenu={() => {
          setGameStarted(false);
          setShowGameOver(false);
          setGameMode(null);
          setShowDifficultySelect(false);
          scrollToTop();
        }}
      />
    );
  }
  
  // Rendering main game interface
  const isTimeAttack = gameMode === GAME_MODES.TIME_ATTACK;
  const level = DIFFICULTY_LEVELS[difficulty];
  const potentialXp = score > 0 ? Math.max(10, Math.floor(score / 10)) : 0;
  const answered = isCorrect !== null;
  const isCommandPrompt = currentQuestion?.type === 'command';
  const commandDescription = currentQuestion ? COMMAND_DATA[currentQuestion.command]?.description : '';
  const footerState = answered ? (isCorrect ? 'correct' : 'incorrect') : feedback.show ? 'info' : 'idle';

  const leaveRound = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    clearTimeout(advanceTimeoutRef.current);
    advanceTimeoutRef.current = null;
    setGameStarted(false);
    scrollToTop();
  };

  return (
    <PracticePlay
      className="cmd-play"
      label="Command Line Challenge"
      overlay={showReward && <RewardAnimation text={rewardText} onComplete={() => setShowReward(false)} />}
      status={(
        <PracticeStatus
          isTimeAttack={isTimeAttack}
          levelName={level.name}
          correct={correctAnswers}
          timeRemaining={timeRemaining}
          timeLimit={level.timeLimit}
          lowTimeAt={9}
          score={score}
          streak={currentStreak}
          streakReset={answered && !isCorrect}
          onEnd={isTimeAttack ? undefined : endGame}
          xp={potentialXp}
        >
          {isTimeAttack && (
            <PracticeChip as="button" className="cmd-play__leave" onClick={leaveRound}>
              <FiLogOut aria-hidden="true" /> Back to menu
            </PracticeChip>
          )}
        </PracticeStatus>
      )}
      tools={(
        <PracticeTools
          items={[
            { id: 'timeFreeze', label: 'Freeze', icon: FiClock, count: powerUps.timeFreeze, title: 'Add 5 seconds', disabled: !isTimeAttack || powerUps.timeFreeze <= 0 || answered, onClick: () => handlePowerUp('timeFreeze') },
            { id: 'osReveal', label: 'OS hint', icon: FiMonitor, count: powerUps.osReveal, title: 'Show which operating system the command belongs to', disabled: powerUps.osReveal <= 0 || answered || !currentQuestion, onClick: () => handlePowerUp('osReveal') },
            { id: 'skipQuestion', label: 'Skip', icon: FiSkipForward, count: powerUps.skipQuestion, title: 'Skip this question without penalty', disabled: !isTimeAttack || powerUps.skipQuestion <= 0 || answered, onClick: () => handlePowerUp('skipQuestion') },
          ]}
        />
      )}
      footer={(
        <PracticeFeedback
          state={footerState}
          idleText={`Pick an answer. Keys 1 to ${options.length || 4} work too.`}
          announce={false}
          icon={(
            <span className="pp-feedback__badge pp-feedback__badge--small" aria-hidden="true">
              {answered ? (isCorrect ? <FiCheck /> : <FiX />) : <FiTerminal />}
            </span>
          )}
          meta={answered && !isCorrect && isTimeAttack ? `Streak reset · ${level.timePenalty}s time penalty` : answered && !isCorrect ? 'Streak reset' : null}
          onNext={answered ? () => advanceRef.current?.() : undefined}
        >
          {answered && currentQuestion ? (
            <>
              <p>
                {isCorrect ? (
                  <b className="cmd-play__verdict is-right">Correct.</b>
                ) : (
                  <b className="cmd-play__verdict is-wrong">Incorrect.</b>
                )}{' '}
                {!isCorrect && userAnswer && (
                  isCommandPrompt
                    ? <><em>{userAnswer}</em> is not what it does. </>
                    : <><em className="cmd-play__code">{userAnswer}</em> is not it. </>
                )}
                <strong className="cmd-play__code">{currentQuestion.command}</strong>
                {' '}({currentQuestion.os}): <strong>{commandDescription}</strong>.
              </p>
              {showExamples && currentQuestion.examples?.length > 0 && (
                <ul className="cmd-play__examples" aria-label={`Examples of ${currentQuestion.command}`}>
                  {currentQuestion.examples.map((example) => (
                    <li key={example}><code>{example}</code></li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p>{feedback.message}</p>
          )}
        </PracticeFeedback>
      )}
    >
      {currentQuestion ? (
        <PracticeQuestion
          label={isCommandPrompt ? 'What does this command do?' : `Pick the ${currentQuestion.os} command`}
          prompt={isCommandPrompt
            ? <code className="cmd-play__prompt-code">{currentQuestion.command}</code>
            : <>{commandDescription}</>}
          size={isCommandPrompt ? 'lg' : 'md'}
          mono={isCommandPrompt}
          shake={answered && !isCorrect}
          hint={level.showHints ? <>Category: <b>{currentQuestion.category}</b></> : null}
        >
          <div className={`cmd-play__choices ${isCommandPrompt ? 'is-descriptions' : 'is-commands'}`}>
            <PracticeChoices
              options={options}
              onSelect={handleAnswer}
              disabled={answered}
              selected={answered ? userAnswer : null}
              correct={answered ? currentQuestion.answer : null}
              renderStatus={(option, state) => {
                if (state === 'right') return option === userAnswer ? 'Correct · Your answer' : 'Correct answer';
                if (state === 'wrong') return 'Wrong · Your answer';
                return null;
              }}
              compact
            />
          </div>
        </PracticeQuestion>
      ) : (
        <p className="pp-label">Loading question...</p>
      )}
    </PracticePlay>
  );
}

export default CommandLineChallenge; 
