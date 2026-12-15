import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';
import '../../styles/ui/AstraRewards.css';
import '../../styles/ui/RewardAnimation.css';

/**
 * Nonblocking XP toast. It announces politely, never takes focus,
 * and only the dismiss button accepts pointer input.
 * `text` is a legacy prop some games pass instead of `xpGained`.
 */
export default function RewardAnimation({ xpGained = 0, text, show = false, onComplete }) {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!show) return undefined;
    const timer = window.setTimeout(() => onCompleteRef.current?.(), 2500);
    return () => window.clearTimeout(timer);
  }, [show]);

  if (!show) return null;

  const label = text || `+${Number(xpGained) || 0} XP`;
  const toast = (
    <div className="nq-xp-toast" role="status" aria-live="polite" data-testid="xp-toast">
      <div className="nq-xp-toast__body">
        <svg className="nq-xp-toast__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M13.5 2 4.5 13.5h6l-1 8.5 9-11.5h-6z" fill="currentColor" />
        </svg>
        <span className="nq-xp-toast__amount">{label}</span>
        {!text && <span className="nq-xp-toast__note">Progress added</span>}
        {onComplete && (
          <button type="button" className="nq-xp-toast__dismiss" aria-label="Dismiss XP notice" onClick={() => onCompleteRef.current?.()}>
            <FiX aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );

  return typeof document === 'undefined' ? toast : createPortal(toast, document.body);
}
