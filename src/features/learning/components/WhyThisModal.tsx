import React from 'react';
import { X, Check, HelpCircle, Sparkles } from 'lucide-react';
import type { RecommendationCard } from '../../../services/learningPlannerService';

interface WhyThisModalProps {
  isOpen: boolean;
  onClose: () => void;
  recommendation: RecommendationCard;
}

export const WhyThisModal: React.FC<WhyThisModalProps> = ({
  isOpen,
  onClose,
  recommendation,
}) => {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(4px)',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: '520px',
          padding: '28px',
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border-strong)',
          boxShadow: 'var(--shadow-lg)',
          borderRadius: 'var(--radius-lg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'rgba(var(--color-accent-rgb, 74, 63, 140), 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-accent)',
              }}
            >
              <HelpCircle size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
                Why This Recommendation?
              </h3>
              <span style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)' }}>
                Evidence-based rationale behind AlgoStack's suggestion
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--color-text-secondary)',
              padding: '4px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Problem Target context */}
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-bg)',
            border: '1px solid var(--color-border)',
            marginBottom: '20px',
          }}
        >
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-text-secondary)', fontWeight: 700 }}>
            Target Problem
          </div>
          <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: '2px' }}>
            {recommendation.problemTitle} ({recommendation.topic})
          </div>
        </div>

        {/* Fact Bullets */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-text-secondary)' }}>
            Observed AlgoStack Signals:
          </span>
          {recommendation.reasons.map((reason, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(61, 122, 84, 0.05)',
                border: '1px solid rgba(61, 122, 84, 0.15)',
              }}
            >
              <Check size={16} color="var(--status-success)" style={{ marginTop: '2px', flexShrink: 0 }} />
              <span style={{ fontSize: '13.5px', color: 'var(--color-text-primary)', lineHeight: 1.45 }}>
                {reason}
              </span>
            </div>
          ))}
        </div>

        {/* Bottom Close Action */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button onClick={onClose} className="button primary sm" style={{ padding: '8px 20px', fontSize: '13.5px' }}>
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
