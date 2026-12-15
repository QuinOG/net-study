import React, { useId } from 'react';
import PracticeSetupFrame, { ArrowIcon, BackIcon } from './PracticeSetupFrame';
import '../../styles/ui/DifficultySelectScreen.css';

const LEVELS = [
  { key: 'EASY', title: 'Easy', bars: 1 },
  { key: 'MEDIUM', title: 'Medium', bars: 2 },
  { key: 'HARD', title: 'Hard', bars: 3 },
];

function formatSeconds(value) {
  const seconds = Number(value) || 0;
  if (seconds < 120 || seconds % 60) return `${seconds} sec`;
  return `${seconds / 60} min`;
}

/**
 * Difficulty selection screen shared by every timed game.
 *
 * @param {Object} props
 * @param {string} [props.topic] Game identity shown in the top bar
 * @param {Object} [props.gameStats] Game stats; bestScore is shown in the top bar
 * @param {Object} props.difficultyLevels Settings keyed by EASY, MEDIUM and HARD
 * @param {Function} props.onSelectDifficulty Called with 'EASY', 'MEDIUM' or 'HARD'
 * @param {Function} props.onBackClick Returns to the previous setup step
 * @param {string} [props.backLabel] Back button text
 * @param {React.ReactNode} [props.notice] Status message shown under the heading
 * @param {React.ReactNode} [props.children] Extra setup content shown under the cards
 */
function DifficultySelectScreen({ topic, gameStats, difficultyLevels = {}, timed = true, onSelectDifficulty, onBackClick, backLabel = 'Back to modes', notice, children }) {
  const headingId = useId();

  return (
    <PracticeSetupFrame topic={topic} gameStats={gameStats} screen="difficulty" labelledBy={headingId}>
      <div className="nq-diff__head">
        <button type="button" className="nq-setup__back nq-diff__back" onClick={onBackClick}>
          <BackIcon />
          {backLabel}
        </button>
        <h1 id={headingId} className="nq-setup__title">Choose difficulty</h1>
      </div>
      {notice && <div className="nq-setup__notice">{notice}</div>}
      <ul className="nq-diff__choices">
        {LEVELS.map((level) => {
          const settings = difficultyLevels[level.key] || {};
          return (
            <li key={level.key} className={`nq-diff__card nq-diff__card--${level.key.toLowerCase()}`}>
              <div className="nq-diff__band" aria-hidden="true">
                <span className="nq-diff__meter">
                  {[1, 2, 3].map((bar) => <i key={bar} className={bar <= level.bars ? 'is-on' : ''} />)}
                </span>
              </div>
              <div className="nq-diff__content">
                <h2 className="nq-diff__name">{level.title}</h2>
                <dl className="nq-diff__facts">
                  <div><dt>Time limit</dt><dd>{timed ? formatSeconds(settings.timeLimit) : 'None'}</dd></div>
                  {timed && settings.timePenalty != null && <div><dt>Wrong answer</dt><dd>-{settings.timePenalty} sec</dd></div>}
                  {settings.multiplier != null && <div><dt>Score multiplier</dt><dd>{settings.multiplier}x</dd></div>}
                  {settings.showHints != null && <div><dt>Hints</dt><dd>{settings.showHints ? 'Available' : 'None'}</dd></div>}
                  {settings.questions && <div><dt>Questions</dt><dd>{settings.questions}</dd></div>}
                  {settings.scenarios && <div><dt>Scenarios</dt><dd>{settings.scenarios}</dd></div>}
                </dl>
                <button
                  type="button"
                  className="nq-setup__go nq-diff__go"
                  onClick={() => onSelectDifficulty(level.key)}
                >
                  Start {level.title.toLowerCase()}
                  <ArrowIcon />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {children && <div className="nq-diff__extra">{children}</div>}
    </PracticeSetupFrame>
  );
}

export default DifficultySelectScreen;
