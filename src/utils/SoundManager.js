import { Howl } from 'howler';

const STORAGE_KEY = 'netQuestSoundEnabled';
const SETTINGS_KEY = 'net-study-settings-soundEnabled';

const defaultTones = {
  click: { frequency: 800, type: 'sine', duration: 0.12, volume: 0.25 },
  correct: { frequency: 1200, type: 'sine', duration: 0.2, volume: 0.2 },
  incorrect: { frequency: 300, type: 'triangle', duration: 0.25, volume: 0.2 },
  levelUp: { frequency: [500, 800, 1000], type: 'sine', duration: 0.6, volume: 0.2 },
  achievement: { frequency: [600, 800, 1000, 1200], type: 'sine', duration: 0.7, volume: 0.2 },
  countdown: { frequency: 400, type: 'sine', duration: 0.2, volume: 0.18 },
  streakMilestone: { frequency: [700, 900, 1100], type: 'sine', duration: 0.45, volume: 0.2 },
  gameOver: { frequency: [400, 350, 300], type: 'sawtooth', duration: 0.6, volume: 0.18 },
};

const gameVolumeMultipliers = {
  default: 1.0,
  TechAcronymQuiz: 0.6,
};

const customSounds = {};
const listeners = new Set();
let soundEnabled = localStorage.getItem(STORAGE_KEY) !== 'false';
let audioContext = null;
let currentGameContext = 'default';

function notifyListeners() {
  listeners.forEach((fn) => {
    try { fn(soundEnabled); } catch { /* ignore */ }
  });
}

function playBeep(frequency, type, duration, volume) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioContext) audioContext = new AudioCtx();
    const now = audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch { /* audio unavailable */ }
}

function playTone(soundName) {
  const tone = defaultTones[soundName];
  if (!tone) return;
  const multiplier = gameVolumeMultipliers[currentGameContext] || 1.0;
  const volume = (tone.volume || 0.2) * multiplier;
  if (Array.isArray(tone.frequency)) {
    const step = tone.duration / tone.frequency.length;
    tone.frequency.forEach((freq, i) => {
      setTimeout(() => playBeep(freq, tone.type, step, volume), i * step * 1000);
    });
  } else {
    playBeep(tone.frequency, tone.type, tone.duration, volume);
  }
}

const SoundManager = {
  play(soundName) {
    if (!soundEnabled) return;
    if (customSounds[soundName]) {
      const baseVolume = customSounds[soundName]._volume || 0.4;
      const multiplier = gameVolumeMultipliers[currentGameContext] || 1.0;
      customSounds[soundName].volume(baseVolume * multiplier);
      customSounds[soundName].play();
      return;
    }
    playTone(soundName);
  },

  loadSound(name, url) {
    customSounds[name] = new Howl({ src: [url], volume: 0.4 });
  },

  setGameContext(gameName) {
    currentGameContext = gameName || 'default';
  },

  setSoundEnabled(enabled) {
    soundEnabled = Boolean(enabled);
    localStorage.setItem(STORAGE_KEY, String(soundEnabled));
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(soundEnabled));
    notifyListeners();
    return soundEnabled;
  },

  toggleSound() {
    const next = SoundManager.setSoundEnabled(!soundEnabled);
    if (next) SoundManager.play('click');
    return next;
  },

  isSoundEnabled() {
    return soundEnabled;
  },

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

SoundManager.loadSound('click', '/sounds/click.mp3');
SoundManager.loadSound('correct', '/sounds/correct.mp3');
SoundManager.loadSound('incorrect', '/sounds/incorrect.mp3');
SoundManager.loadSound('gameOver', '/sounds/gameover.mp3');
SoundManager.loadSound('streakMilestone', '/sounds/streak.mp3');
SoundManager.loadSound('achievement', '/sounds/streak.mp3');
SoundManager.loadSound('countdown', '/sounds/streak.mp3');
SoundManager.loadSound('levelUp', '/sounds/streak.mp3');

export default SoundManager;
