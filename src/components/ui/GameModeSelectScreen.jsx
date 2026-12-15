import React, { useId } from 'react';
import { Link, useLocation } from '../../router';
import PracticeSetupFrame, { ArrowIcon } from './PracticeSetupFrame';
import '../../styles/ui/GameModeSelectScreen.css';

const MODES = [
  {
    key: 'practice',
    title: 'Practice',
    description: 'Get hints and take as long as you need.',
    action: 'Start practice',
  },
  {
    key: 'time-attack',
    title: 'Time attack',
    description: 'Race the clock to beat your best score.',
    action: 'Choose difficulty',
  },
];

/**
 * Mode selection screen shared by every practice game.
 *
 * @param {Object} props
 * @param {string} [props.topic] Game identity shown in the top bar
 * @param {Object} [props.gameStats] Game stats; bestScore is shown in the top bar
 * @param {Function} props.onTimeAttackSelect Called when Time attack is chosen
 * @param {Function} props.onPracticeModeSelect Called when Practice is chosen
 * @param {React.ReactNode} [props.notice] Status message shown under the heading
 */
function GameModeSelectScreen({ topic, gameStats, practiceDescription, onTimeAttackSelect, onPracticeModeSelect, notice }) {
  const headingId = useId();
  const { pathname } = useLocation();
  const drill = pathname.match(/^\/dashboard\/(port|protocol)\/?$/)?.[1];
  const handlers = { practice: onPracticeModeSelect, 'time-attack': onTimeAttackSelect };

  return (
    <PracticeSetupFrame topic={drill ? 'Ports & Protocols' : topic} gameStats={gameStats} screen="mode" labelledBy={headingId}>
      <h1 id={headingId} className="nq-setup__title">Choose your pace</h1>
      {drill && (
        <div className="nq-services">
          <nav aria-label="Ports and protocols practice">
            <Link to="/dashboard/port" aria-current={drill === 'port' ? 'page' : undefined}>Port numbers</Link>
            <Link to="/dashboard/protocol" aria-current={drill === 'protocol' ? 'page' : undefined}>Protocol decisions</Link>
          </nav>
          <p>{drill === 'port' ? 'Match a service to its port and transport.' : 'Choose the protocol that fits the situation.'}</p>
        </div>
      )}
      {notice && <div className="nq-setup__notice">{notice}</div>}
      <ul className="nq-mode__choices">
        {MODES.map((mode) => (
          <li key={mode.key} className={`nq-mode__card nq-mode__card--${mode.key}`}>
            <div className="nq-mode__art" aria-hidden="true" />
            <div className="nq-mode__content">
              <h2 className="nq-mode__name">{mode.title}</h2>
              <p className="nq-mode__copy">{mode.key === 'practice' && practiceDescription ? practiceDescription : mode.description}</p>
              <button
                type="button"
                className="nq-setup__go nq-mode__go"
                onClick={handlers[mode.key]}
              >
                {mode.action}
                <ArrowIcon />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </PracticeSetupFrame>
  );
}

export default GameModeSelectScreen;
