import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { FaAward } from 'react-icons/fa';
import { TrophyIcon } from './RewardIcons';
import '../../styles/ui/AstraRewards.css';
import '../../styles/ui/MilestoneCelebration.css';

/**
 * Milestone celebration as a native modal dialog (top layer, no portal needed).
 * Focus moves to Continue on open and returns to the previous element on close.
 * Auto-closes after 4 seconds, as before.
 * @param {boolean} props.show Whether to show the celebration
 * @param {string} props.type 'level-up' or any other milestone type
 * @param {Object} props.data { level, rewards }
 * @param {Function} props.onComplete Called once when the celebration closes
 */
const AUTO_CLOSE_MS = 4000;

const MilestoneCelebration = ({ show, type = 'level-up', data = {}, onComplete }) => {
  const [visible, setVisible] = useState(false);
  const dialogRef = useRef(null);
  const continueRef = useRef(null);
  const returnFocusRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const titleId = useId();
  const messageId = useId();

  const close = useCallback(() => {
    setVisible(false);
    onCompleteRef.current?.();
  }, []);

  useEffect(() => {
    if (!show) return undefined;
    returnFocusRef.current = document.activeElement;
    setVisible(true);
    const timer = window.setTimeout(close, AUTO_CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [show, close]);

  useEffect(() => {
    if (show) return;
    setVisible(false);
  }, [show]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !visible) return undefined;
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    continueRef.current?.focus();
    return () => {
      if (dialog.open) {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      }
      const target = returnFocusRef.current;
      returnFocusRef.current = null;
      if (target && typeof target.focus === 'function' && target.isConnected) target.focus();
    };
  }, [visible]);

  if (!visible) return null;

  const isLevelUp = type === 'level-up';
  const title = isLevelUp ? 'Level up' : 'Achievement unlocked';

  return (
    <dialog
      ref={dialogRef}
      className="nq-milestone"
      aria-labelledby={titleId}
      aria-describedby={isLevelUp ? messageId : undefined}
      onCancel={(event) => { event.preventDefault(); close(); }}
    >
      <div className={`nq-milestone__panel nq-milestone--${isLevelUp ? 'level-up' : 'default'}`}>
        <div className="nq-milestone__badge" aria-hidden="true">
          {isLevelUp ? <TrophyIcon className="nq-milestone__trophy" /> : <FaAward className="nq-milestone__award" />}
        </div>
        <h2 id={titleId} className="nq-milestone__title">{title}</h2>
        {isLevelUp && (
          <>
            {data.level && <p className="nq-milestone__level">Level {data.level}</p>}
            <p id={messageId} className="nq-milestone__message">
              You reached a new level in your networking journey.
            </p>
            {data.rewards?.length > 0 && (
              <div className="nq-milestone__rewards">
                <h3>Rewards unlocked</h3>
                <ul>
                  {data.rewards.map((reward, index) => <li key={index}>{reward}</li>)}
                </ul>
              </div>
            )}
          </>
        )}
        <button ref={continueRef} type="button" className="nq-milestone__continue" onClick={close}>
          Continue
        </button>
      </div>
    </dialog>
  );
};

export default MilestoneCelebration;
