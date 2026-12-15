import React from 'react';
import { FiArrowRight, FiAward, FiCheck, FiX, FiZap } from 'react-icons/fi';
import '../../../styles/ui/PracticePlay.css';

// Shared active-practice layout, extracted from Port (approved B1 direction).

const cx = (...names) => names.filter(Boolean).join(' ');

export function PracticePlay({ className, label, overlay, status, tools, footer, children }) {
  return (
    <div className={cx('pp', className)} role={label ? 'region' : undefined} aria-label={label}>
      {overlay}
      <div className="pp-stage">
        {status}
        {tools}
        {children}
      </div>
      {footer}
    </div>
  );
}

export function PracticeChip({ as: Tag = 'span', tone, bump, className, children, ...rest }) {
  return (
    <Tag
      className={cx('pp-chip', tone && `pp-chip--${tone}`, bump && 'is-bump', className)}
      {...(Tag === 'button' ? { type: 'button' } : null)}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function PracticeStatus({
  isTimeAttack = false,
  levelName,
  modeLabel,
  correct,
  timeRemaining,
  timeLimit,
  lowTimeAt = 10,
  score,
  scoreBump = false,
  streak,
  multiplier = 1,
  streakBump = false,
  streakReset = false,
  onEnd,
  xp = 0,
  endLabel,
  children,
}) {
  const showTimer = isTimeAttack && typeof timeRemaining === 'number';
  const share = showTimer
    ? Math.min(100, Math.round((timeRemaining / Math.max(timeLimit || 0, timeRemaining, 1)) * 100))
    : 0;

  return (
    <div className="pp-status">
      <PracticeChip tone="muted">
        {modeLabel || (isTimeAttack
          ? <><FiZap aria-hidden="true" /> Time attack{levelName ? ` · ${levelName}` : ''}</>
          : 'Practice')}
      </PracticeChip>
      {typeof correct === 'number' && (
        <PracticeChip>
          <span className="pp-chip__check" aria-hidden="true"><FiCheck /></span>
          {correct} correct
        </PracticeChip>
      )}
      {showTimer && (
        <span
          className={cx('pp-chip', 'pp-chip--timer', timeRemaining <= lowTimeAt && 'is-low')}
          role="timer"
          aria-label={`${timeRemaining} seconds left`}
        >
          <span className="pp-bar" aria-hidden="true"><i style={{ width: `${share}%` }} /></span>
          <span aria-hidden="true">{timeRemaining}s</span>
        </span>
      )}
      {typeof score === 'number' && (
        <PracticeChip bump={scoreBump}><b>{score}</b> points</PracticeChip>
      )}
      {typeof streak === 'number' && (streakReset ? (
        <PracticeChip>Streak reset</PracticeChip>
      ) : (
        <PracticeChip bump={streakBump}>
          <b>{streak}</b> streak{multiplier > 1 ? ` · ${multiplier}x` : ''}
        </PracticeChip>
      ))}
      {children}
      {onEnd && (
        <PracticeChip as="button" className="pp-chip--end" onClick={onEnd}>
          <FiAward aria-hidden="true" /> {endLabel || `End and collect ${xp} XP`}
        </PracticeChip>
      )}
    </div>
  );
}

export function PracticeTools({ items = [], label = 'Power-ups' }) {
  if (!items.length) return null;
  return (
    <div className="pp-tools" role="group" aria-label={label}>
      {items.map(({ id, label: itemLabel, icon: Icon, count, title, disabled, onClick }) => (
        <button key={id} type="button" className="pp-tool" onClick={onClick} disabled={disabled} title={title}>
          {Icon && <Icon aria-hidden="true" />} {itemLabel}
          {typeof count === 'number' && <span className="pp-tool__count">{count}</span>}
        </button>
      ))}
    </div>
  );
}

export function PracticeQuestion({ label, prompt, promptRef, shake = false, size = 'xl', mono = false, hint, children }) {
  return (
    <>
      {label && <p className="pp-label">{label}</p>}
      {prompt && (
        <h1
          ref={promptRef}
          className={cx('pp-prompt', `pp-prompt--${size}`, mono && 'pp-prompt--mono', shake && 'is-shake')}
        >
          {prompt}
        </h1>
      )}
      {hint && <p className="pp-hint">{hint}</p>}
      {children}
    </>
  );
}

const choiceState = (option, selected, correct) => {
  if (correct === null || correct === undefined) return '';
  if (option === correct) return 'right';
  if (option === selected) return 'wrong';
  return 'dim';
};

export function PracticeChoices({
  options = [],
  onSelect,
  disabled = false,
  selected,
  correct = null,
  renderStatus,
  compact = false,
  label = 'Answers',
}) {
  return (
    <div className={cx('pp-tiles', compact && 'is-compact')} role="group" aria-label={label}>
      {options.map((option, index) => {
        const state = choiceState(option, selected, correct);
        const status = state && renderStatus ? renderStatus(option, state) : null;
        return (
          <button
            key={option}
            type="button"
            className={cx('pp-tile', state && `is-${state}`)}
            onClick={() => onSelect?.(option)}
            disabled={disabled}
            aria-pressed={selected === option}
          >
            {index < 9 && <kbd className="pp-tile__key" aria-hidden="true">{index + 1}</kbd>}
            <b className="pp-tile__value">{option}</b>
            {status && <span className="pp-tile__status">{status}</span>}
            {state === 'right' && <span className="pp-tile__mark" aria-hidden="true"><FiCheck /></span>}
            {state === 'wrong' && <span className="pp-tile__mark" aria-hidden="true"><FiX /></span>}
          </button>
        );
      })}
    </div>
  );
}

const SR_PREFIX = { correct: 'Correct. ', incorrect: 'Incorrect. ' };

export function PracticeFeedback({
  state = 'idle',
  idleText,
  icon,
  children,
  meta,
  announce = true,
  onNext,
  nextLabel = 'Next',
  nextKey = 'Enter',
  actions,
}) {
  const idle = state === 'idle';
  return (
    <section className={cx('pp-feedback', `is-${state}`)} aria-live="polite">
      <div className="pp-feedback__inner">
        {idle ? (
          idleText && <p className="pp-feedback__idle">{idleText}</p>
        ) : (
          <>
            {icon}
            <div className="pp-feedback__body">
              <div className="pp-feedback__text">
                {announce && SR_PREFIX[state] && <span className="pp-sr">{SR_PREFIX[state]}</span>}
                {children}
              </div>
              {meta && <p className="pp-feedback__meta">{meta}</p>}
            </div>
            {(onNext || actions) && (
              <div className="pp-feedback__actions">
                {onNext && (
                  <button type="button" className="pp-feedback__next" onClick={onNext}>
                    {nextLabel}
                    {nextKey && <kbd aria-hidden="true">{nextKey}</kbd>}
                    <FiArrowRight className="pp-feedback__arrow" aria-hidden="true" />
                  </button>
                )}
                {actions}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
