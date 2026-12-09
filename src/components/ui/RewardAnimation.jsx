import React, { useEffect } from 'react';
import { FiArrowUp, FiX } from 'react-icons/fi';
import { Badge, IconButton, Surface } from '../foundations/Primitives';

export default function RewardAnimation({ xpGained = 0, show = false, onComplete }) {
  useEffect(() => {
    if (!show) return undefined;
    const timer = window.setTimeout(() => onComplete?.(), 2500);
    return () => window.clearTimeout(timer);
  }, [show, onComplete]);

  if (!show) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        right: 'var(--space-6)',
        bottom: 'var(--space-6)',
        zIndex: 'var(--z-toast)',
        maxWidth: 'min(22rem, calc(100vw - 2rem))',
        pointerEvents: 'none',
      }}
    >
      <Surface
        tone="raised"
        padding="sm"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-3)',
          borderColor: 'var(--color-xp-border)',
          boxShadow: 'var(--shadow-lg)',
          pointerEvents: 'auto',
        }}
      >
        <Badge tone="xp">
          <FiArrowUp aria-hidden="true" /> +{xpGained} XP
        </Badge>
        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
          Progress added
        </span>
        {onComplete && (
          <IconButton label="Dismiss XP notice" size="sm" onClick={onComplete}>
            <FiX aria-hidden="true" />
          </IconButton>
        )}
      </Surface>
    </div>
  );
}
