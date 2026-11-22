import React, { useState, useEffect } from 'react';
import { X, Search, HelpCircle, CheckCircle, AlertCircle, ArrowRight } from 'lucide-react';
import type { StrugglingDiagnostic } from '../../../services/learningPlannerService';

interface WhyStrugglingModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableTopics: string[];
  diagnostic: StrugglingDiagnostic | null;
  loading: boolean;
  onSelectTopic: (topic: string) => void;
}

export const WhyStrugglingModal: React.FC<WhyStrugglingModalProps> = ({
  isOpen,
  onClose,
  availableTopics,
  diagnostic,
  loading,
  onSelectTopic,
}) => {
  const [selectedTopic, setSelectedTopic] = useState(availableTopics[0] || 'Arrays');

  useEffect(() => {
    if (isOpen && selectedTopic) {
      onSelectTopic(selectedTopic);
    }
  }, [isOpen, selectedTopic]);

  if (!isOpen) return null;

  const getStatusBadge = (status: 'Good' | 'Fair' | 'Weak' | 'Insufficient Evidence') => {
    switch (status) {
      case 'Good':
        return { label: '🟢 Good', bg: 'rgba(61, 122, 84, 0.12)', color: 'var(--status-success)' };
      case 'Fair':
        return { label: '🟡 Fair', bg: 'rgba(217, 119, 6, 0.12)', color: 'var(--status-warning)' };
      case 'Weak':
        return { label: '🔴 Weak', bg: 'rgba(220, 38, 38, 0.12)', color: 'var(--status-error)' };
      case 'Insufficient Evidence':
      default:
        return { label: '⚪ No Data', bg: 'rgba(107, 114, 128, 0.12)', color: 'var(--color-text-secondary)' };
    }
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
          maxWidth: '580px',
          maxHeight: '90vh',
          overflowY: 'auto',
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
              Diagnostic: Why Am I Struggling?
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', margin: '4px 0 0 0' }}>
              Fact-based analysis across your implementation, recall, and retention history.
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

        {/* Topic Selector */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)', marginBottom: '6px' }}>
            Select Topic or Pattern
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {availableTopics.slice(0, 10).map((t) => (
              <button
                key={t}
                onClick={() => setSelectedTopic(t)}
                style={{
                  padding: '5px 12px',
                  fontSize: '12.5px',
                  borderRadius: 'var(--radius-sm)',
                  background: selectedTopic === t ? 'var(--color-accent)' : 'var(--color-bg)',
                  color: selectedTopic === t ? '#ffffff' : 'var(--color-text-primary)',
                  border: `1px solid ${selectedTopic === t ? 'var(--color-accent)' : 'var(--color-border)'}`,
                  cursor: 'pointer',
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {loading || !diagnostic ? (
          <div style={{ padding: '36px', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
            <p style={{ fontSize: '14px', margin: 0 }}>Analyzing your test history and submission patterns...</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Summary Banner */}
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
              }}
            >
              <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)', lineHeight: 1.5 }}>
                {diagnostic.summary}
              </div>
            </div>

            {/* 5 Dimensions Grid */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {Object.values(diagnostic.dimensions).map((dim) => {
                const badge = getStatusBadge(dim.status);
                return (
                  <div
                    key={dim.name}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--color-bg)',
                      border: '1px solid var(--color-border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                        {dim.name}
                      </span>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-sm)',
                          background: badge.bg,
                          color: badge.color,
                        }}
                      >
                        {badge.label} {dim.score !== null ? `(${dim.score}%)` : ''}
                      </span>
                    </div>
                    <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                      {dim.evidence}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Recommended Action */}
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(var(--color-accent-rgb, 74, 63, 140), 0.08)',
                border: '1px solid var(--color-accent)',
              }}
            >
              <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-accent)', fontWeight: 700 }}>
                Recommended Fix
              </div>
              <div style={{ fontSize: '13.5px', color: 'var(--color-text-primary)', marginTop: '2px', fontWeight: 500 }}>
                {diagnostic.recommendedAction}
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
          <button onClick={onClose} className="button secondary sm">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
