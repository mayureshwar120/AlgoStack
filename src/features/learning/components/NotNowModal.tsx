import React, { useState } from 'react';
import { X, Send } from 'lucide-react';
import type { RecommendationCard, RecommendationFeedbackPayload } from '../../../services/learningPlannerService';

interface NotNowModalProps {
  isOpen: boolean;
  onClose: () => void;
  recommendation: RecommendationCard;
  onSubmitFeedback: (payload: RecommendationFeedbackPayload) => void;
}

const FEEDBACK_OPTIONS: Array<RecommendationFeedbackPayload['reason']> = [
  "I'm currently studying something else",
  'I already know this',
  "I don't have enough time",
  'I want something harder',
  'I want something easier',
  'Other',
];

export const NotNowModal: React.FC<NotNowModalProps> = ({
  isOpen,
  onClose,
  recommendation,
  onSubmitFeedback,
}) => {
  const [selectedReason, setSelectedReason] = useState<RecommendationFeedbackPayload['reason']>(FEEDBACK_OPTIONS[0]);
  const [customNotes, setCustomNotes] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitFeedback({
      recommendationTopic: recommendation.topic,
      problemId: recommendation.problemId,
      reason: selectedReason,
      customNotes: customNotes.trim() || undefined,
    });
  };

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
          maxWidth: '500px',
          padding: '28px',
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border-strong)',
          boxShadow: 'var(--shadow-lg)',
          borderRadius: 'var(--radius-lg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
              Skip Recommendation
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', margin: '4px 0 0 0' }}>
              Why isn't this recommendation suitable right now?
            </p>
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

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {FEEDBACK_OPTIONS.map((option) => (
              <label
                key={option}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: selectedReason === option ? 'rgba(var(--color-accent-rgb, 74, 63, 140), 0.08)' : 'var(--color-bg)',
                  border: `1px solid ${selectedReason === option ? 'var(--color-accent)' : 'var(--color-border)'}`,
                  cursor: 'pointer',
                  fontSize: '13.5px',
                  color: 'var(--color-text-primary)',
                  fontWeight: selectedReason === option ? 600 : 400,
                }}
              >
                <input
                  type="radio"
                  name="notNowReason"
                  checked={selectedReason === option}
                  onChange={() => setSelectedReason(option)}
                  style={{ accentColor: 'var(--color-accent)' }}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>

          {selectedReason === 'Other' && (
            <textarea
              placeholder="Tell AlgoStack more about what you'd prefer..."
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              rows={2}
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text-primary)',
                fontSize: '13px',
                resize: 'none',
                boxSizing: 'border-box',
              }}
            />
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button type="button" onClick={onClose} className="button secondary sm">
              Cancel
            </button>
            <button type="submit" className="button primary sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Send size={13} />
              Submit & Adapt Suggestions
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
