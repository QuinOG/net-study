import React, { useContext, useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from '../../router';
import { FiCheck, FiCopy, FiHome, FiLayers, FiRotateCw, FiShare2, FiX } from 'react-icons/fi';
import { FaTwitter, FaWhatsapp } from 'react-icons/fa';
import '../../styles/ui/AstraRewards.css';
import '../../styles/games/GameEndScreen.css';
import { UserContext } from '../../context/UserContext';
import { BoltIcon, TrophyIcon } from './RewardIcons';

// Based on accuracy, since many games report points rather than a count as `score`.
export const getAchievementTitle = (accuracy, isNewHighScore) => {
  const percentage = accuracy;
  if (isNewHighScore) return 'New personal best';
  if (percentage === 100) return 'Perfect score';
  if (percentage >= 90) return 'Excellent round';
  if (percentage >= 75) return 'Strong round';
  if (percentage >= 60) return 'Solid progress';
  return 'Round complete';
};

/**
 * Shared results screen for every practice game.
 * Presentation only: scoring, XP awards and persistence stay with the game.
 * The XP value is a static summary. The UserContext toast announces the award.
 */
const GameEndScreen = ({
  gameTitle,
  score,
  bestScore,
  xpEarned,
  correctAnswers,
  totalAttempts,
  bestStreak,
  isNewHighScore,
  onPlayAgain,
  onBackToMenu,
}) => {
  const navigate = useNavigate();
  const { userStats } = useContext(UserContext) || {};
  const [shareOpen, setShareOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState('');
  const shareDialogRef = useRef(null);
  const shareButtonRef = useRef(null);
  const shareStatusTimerRef = useRef(null);
  const headingId = useId();
  const shareTitleId = useId();

  const accuracy = totalAttempts > 0 ? Math.round((correctAnswers / totalAttempts) * 100) : 0;
  const title = getAchievementTitle(accuracy, isNewHighScore);
  const xp = Number(xpEarned) || 0;

  const showShareFeedback = (message) => {
    setShareStatus(message);
    if (shareStatusTimerRef.current) clearTimeout(shareStatusTimerRef.current);
    shareStatusTimerRef.current = setTimeout(() => setShareStatus(''), 3000);
  };

  useEffect(() => () => {
    if (shareStatusTimerRef.current) clearTimeout(shareStatusTimerRef.current);
  }, []);

  // Native modal dialog: renders in the top layer, so no portal is needed.
  useEffect(() => {
    const dialog = shareDialogRef.current;
    if (!dialog) return;
    if (shareOpen && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      dialog.querySelector('[data-autofocus]')?.focus();
    } else if (!shareOpen && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [shareOpen]);

  const closeShare = () => {
    setShareOpen(false);
    shareButtonRef.current?.focus();
  };

  const handleShare = (platform) => {
    const shareText = `I scored ${score} points with ${accuracy}% accuracy on ${gameTitle} in NetQuest! Can you beat my score? #NetQuest #NetworkingChallenge`;
    const shareUrl = window.location.origin;
    let shareLink;

    switch (platform) {
      case 'twitter': {
        const twitterUrl = `${shareUrl}?utm_source=twitter&utm_medium=social&utm_campaign=score_share`;
        shareLink = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(twitterUrl)}`;
        break;
      }
      case 'whatsapp': {
        const whatsappUrl = `${shareUrl}?utm_source=whatsapp&utm_medium=social&utm_campaign=score_share`;
        shareLink = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + ' ' + whatsappUrl)}`;
        break;
      }
      case 'challenge': {
        const gameType = gameTitle.toLowerCase().replace(/\s+/g, '-');
        const challengeUrl = `${shareUrl}?game=${gameType}&challenge=${score}&by=${encodeURIComponent(userStats?.username || 'friend')}&utm_source=direct&utm_medium=challenge&utm_campaign=friend_challenge`;
        const challengeText = `🏆 CHALLENGE ACCEPTED? I just scored ${score} points on ${gameTitle} in NetQuest! Think you can beat me? Accept my challenge and prove your networking skills! ${challengeUrl}`;
        if (navigator.share) {
          navigator.share({ title: '⚡ NetQuest Challenge', text: challengeText }).catch(() => {});
        } else {
          navigator.clipboard.writeText(challengeText)
            .then(() => showShareFeedback('Challenge copied to clipboard. Share it with your friends!'))
            .catch(() => showShareFeedback('Unable to copy challenge to clipboard.'));
        }
        return;
      }
      default:
        if (navigator.share) {
          navigator.share({ title: 'NetQuest Score', text: shareText, url: shareUrl }).catch(() => {});
        } else {
          navigator.clipboard.writeText(shareText + ' ' + shareUrl)
            .then(() => showShareFeedback('Share info copied to clipboard.'))
            .catch(() => showShareFeedback('Unable to copy share info to clipboard.'));
        }
        return;
    }

    window.open(shareLink, '_blank');
  };

  const copyCardContent = () => {
    const cardContent = `🏆 I achieved a score of ${score} with ${accuracy}% accuracy on ${gameTitle} in NetQuest! Can you beat my score? Try it at netquest.app #NetworkingChallenge`;
    const clipboard = navigator.clipboard;
    if (!clipboard?.writeText) {
      showShareFeedback('Unable to copy card content to clipboard.');
      return;
    }
    clipboard.writeText(cardContent)
      .then(() => showShareFeedback('Card content copied to clipboard.'))
      .catch(() => showShareFeedback('Unable to copy card content to clipboard.'));
  };

  const stats = [
    { key: 'accuracy', label: 'Accuracy', value: `${accuracy}%` },
    { key: 'correct', label: 'Correct', value: `${correctAnswers}/${totalAttempts}` },
    bestStreak > 1 ? { key: 'streak', label: 'Best streak', value: bestStreak } : null,
    { key: 'best', label: 'Best score', value: bestScore },
  ].filter(Boolean);

  return (
    <section className={`nq-results${isNewHighScore ? ' nq-results--record' : ''}`} aria-labelledby={headingId}>
      <div className="nq-results__card">
        <header className="nq-results__header">
          <TrophyIcon className="nq-results__trophy" />
          <p className="nq-results__game">{gameTitle}</p>
          <h2 id={headingId} className="nq-results__title">{title}</h2>
        </header>

        <div className="nq-results__score">
          <span className="nq-results__score-value" data-testid="results-score">{score}</span>
          <span className="nq-results__score-label">Score</span>
        </div>

        <p className="nq-results__xp" data-testid="results-xp">
          <BoltIcon className="nq-results__xp-icon" />
          <span>+{xp} XP</span>
          <span className="nq-results__xp-note">earned this round</span>
        </p>

        <dl className="nq-results__stats">
          {stats.map((stat) => (
            <div key={stat.key} className={`nq-results__stat nq-results__stat--${stat.key}`}>
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>

        <div className="nq-results__actions">
          <button type="button" className="nq-results__play" onClick={onPlayAgain}>
            <FiRotateCw aria-hidden="true" /> Play again
          </button>
          <div className="nq-results__secondary">
            {onBackToMenu && (
              <button type="button" className="nq-results__quiet" onClick={onBackToMenu}>
                <FiLayers aria-hidden="true" /> Change mode
              </button>
            )}
            <button type="button" className="nq-results__quiet" onClick={() => navigate('/dashboard')}>
              <FiHome aria-hidden="true" /> Home
            </button>
            <button
              type="button"
              className="nq-results__quiet"
              onClick={() => setShareOpen(true)}
              ref={shareButtonRef}
              aria-haspopup="dialog"
            >
              <FiShare2 aria-hidden="true" /> Challenge friends
            </button>
          </div>
        </div>
      </div>

      <dialog
        ref={shareDialogRef}
        className="nq-results-share"
        aria-labelledby={shareTitleId}
        onCancel={(event) => { event.preventDefault(); closeShare(); }}
        onClick={(event) => { if (event.target === event.currentTarget) closeShare(); }}
      >
        {shareOpen && (
          <div className="nq-results-share__panel">
            <div className="nq-results-share__head">
              <h2 id={shareTitleId}>Challenge friends</h2>
              <button type="button" className="nq-results-share__close" onClick={closeShare} aria-label="Close share options">
                <FiX aria-hidden="true" />
              </button>
            </div>

            <div className="nq-results-share__card">
              <TrophyIcon className="nq-results-share__trophy" />
              <div>
                <p className="nq-results-share__game">{gameTitle}</p>
                <p className="nq-results-share__score">Score of {score}</p>
                <p className="nq-results-share__meta">
                  {accuracy}% accuracy{bestStreak > 1 ? ` · ${bestStreak} streak` : ''} · +{xp} XP
                </p>
              </div>
            </div>

            <p className="nq-results-share__status" role="status" aria-live="polite">
              {shareStatus && <><FiCheck aria-hidden="true" /> {shareStatus}</>}
            </p>

            <button type="button" className="nq-results__play nq-results-share__copy" onClick={copyCardContent} data-autofocus>
              <FiCopy aria-hidden="true" /> Copy to clipboard
            </button>
            <div className="nq-results-share__direct">
              <button type="button" className="nq-results__quiet" onClick={() => handleShare('twitter')}>
                <FaTwitter aria-hidden="true" /> Twitter
              </button>
              <button type="button" className="nq-results__quiet" onClick={() => handleShare('whatsapp')}>
                <FaWhatsapp aria-hidden="true" /> WhatsApp
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
};

export default GameEndScreen;
