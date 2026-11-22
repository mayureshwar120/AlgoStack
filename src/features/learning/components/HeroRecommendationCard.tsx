import React from 'react';
import { Play, HelpCircle, XCircle, Clock, Sparkles, PlusCircle } from 'lucide-react';
import type { RecommendationCard } from '../../../services/learningPlannerService';

interface HeroRecommendationCardProps {
  recommendation: RecommendationCard;
  hasData?: boolean;
  onStartSession: () => void;
  onOpenWhyThis: () => void;
  onOpenNotNow: () => void;
  onImport?: () => void;
}

export const HeroRecommendationCard: React.FC<HeroRecommendationCardProps> = ({
  recommendation,
  hasData = true,
  onStartSession,
  onOpenWhyThis,
  onOpenNotNow,
  onImport,
}) => {
  if (!hasData || !recommendation?.problemTitle) {
    return (
      <div
        className="card"
        style={{
          position: 'relative',
          overflow: 'hidden',
          padding: '28px 32px',
          background: 'linear-gradient(135deg, rgba(var(--color-accent-rgb, 74, 63, 140), 0.08) 0%, rgba(var(--color-surface), 0.95) 100%)',
          border: '1px solid var(--color-border-strong)',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              padding: '4px 10px',
              borderRadius: 'var(--radius-full)',
              background: 'var(--color-accent)',
              color: '#ffffff',
              width: 'fit-content',
            }}
          >
            <Sparkles size={12} />
            TODAY'S FOCUS
          </span>
          <h2
            style={{
              fontSize: '1.5rem',
              fontWeight: 700,
              margin: '0',
              color: 'var(--color-text-primary)',
            }}
          >
            Not enough data to determine today's focus yet.
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', margin: '0', maxWidth: '600px', lineHeight: 1.5 }}>
            Import your first algorithmic problem into the Knowledge Vault or complete your daily check-in to activate your personalized DSA study plan.
          </p>
          {onImport && (
            <div style={{ marginTop: '8px' }}>
              <button onClick={onImport} className="button primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <PlusCircle size={16} />
                Import Problems
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="card"
      style={{
        position: 'relative',
        overflow: 'hidden',
        padding: '32px 36px',
        background: 'linear-gradient(135deg, rgba(var(--color-accent-rgb, 74, 63, 140), 0.12) 0%, rgba(var(--color-surface), 0.95) 100%)',
        border: '1px solid var(--color-border-strong)',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      {/* Background ambient glow */}
      <div
        style={{
          position: 'absolute',
          top: '-40px',
          right: '-40px',
          width: '200px',
          height: '200px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, var(--color-accent) 0%, transparent 70%)',
          opacity: 0.15,
          pointerEvents: 'none',
        }}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Header Eyebrow */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                padding: '4px 10px',
                borderRadius: 'var(--radius-full)',
                background: 'var(--color-accent)',
                color: '#ffffff',
              }}
            >
              <Sparkles size={12} />
              TODAY'S FOCUS • WHAT SHOULD I DO NOW?
            </span>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--color-text-secondary)',
                padding: '3px 8px',
                background: 'var(--color-amber-tint)',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              {recommendation.topic}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-text-secondary)', fontSize: '13px', fontWeight: 500 }}>
            <Clock size={14} />
            <span>Recommended session: <strong>{recommendation.recommendedDurationMinutes} min</strong></span>
          </div>
        </div>

        {/* Headline & Target Problem */}
        <div>
          <h2
            style={{
              fontSize: '1.85rem',
              fontWeight: 800,
              margin: '0 0 6px 0',
              color: 'var(--color-text-primary)',
              letterSpacing: '-0.02em',
            }}
          >
            {recommendation.headline}
          </h2>
          <p
            style={{
              fontSize: '15px',
              color: 'var(--color-text-secondary)',
              margin: 0,
              maxWidth: '720px',
              lineHeight: 1.55,
            }}
          >
            {recommendation.synopsis}
          </p>
        </div>

        {/* Target problem badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
          <span style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)' }}>Focus Problem:</span>
          <span
            style={{
              fontSize: '13.5px',
              fontWeight: 600,
              color: 'var(--color-text-primary)',
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              padding: '4px 12px',
              borderRadius: 'var(--radius-md)',
            }}
          >
            🎯 {recommendation.problemTitle}
          </span>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px', flexWrap: 'wrap' }}>
          <button
            onClick={onStartSession}
            className="button primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 24px',
              fontSize: '14px',
              fontWeight: 700,
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
            }}
          >
            <Play size={16} fill="currentColor" />
            Start Session
          </button>

          <button
            onClick={onOpenWhyThis}
            className="button secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 18px',
              fontSize: '13.5px',
              fontWeight: 600,
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
            }}
          >
            <HelpCircle size={15} />
            Why this?
          </button>

          <button
            onClick={onOpenNotNow}
            className="button secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 18px',
              fontSize: '13.5px',
              fontWeight: 500,
              borderRadius: 'var(--radius-md)',
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
            }}
          >
            <XCircle size={15} />
            Not now
          </button>
        </div>
      </div>
    </div>
  );
};
