import React from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, CheckCircle2, ChevronRight, AlertTriangle, Clock, BookOpen } from 'lucide-react';
import type { RevisionDueProblem } from '../../../services/learningPlannerService';

interface RevisionDueWidgetProps {
  revisions: RevisionDueProblem[];
  hasProblems?: boolean;
}

export const RevisionDueWidget: React.FC<RevisionDueWidgetProps> = ({
  revisions,
  hasProblems = true,
}) => {
  const navigate = useNavigate();

  const getReasonBadge = (reason: RevisionDueProblem['reason']) => {
    switch (reason) {
      case 'Recall Decay':
        return (
          <span
            style={{
              fontSize: '10px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              background: 'rgba(220, 38, 38, 0.12)',
              color: 'var(--status-error)',
              padding: '2px 7px',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            Recall Decay
          </span>
        );
      case 'Unrevised':
        return (
          <span
            style={{
              fontSize: '10px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              background: 'var(--color-amber-tint)',
              color: 'var(--color-gold)',
              padding: '2px 7px',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            Unrevised
          </span>
        );
      case 'Scheduled Refresh':
      default:
        return (
          <span
            style={{
              fontSize: '10px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              background: 'rgba(var(--color-accent-rgb, 74, 63, 140), 0.12)',
              color: 'var(--color-accent)',
              padding: '2px 7px',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            Due
          </span>
        );
    }
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff.toLowerCase()) {
      case 'easy':
        return 'var(--status-success)';
      case 'medium':
        return 'var(--status-warning)';
      case 'hard':
        return 'var(--status-error)';
      default:
        return 'var(--color-text-secondary)';
    }
  };

  return (
    <div
      className="card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100%',
        padding: '22px 24px',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
      }}
    >
      <div>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <RefreshCw size={17} color="var(--color-gold)" />
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
              Revision Due Today
            </h3>
          </div>
          {revisions.length > 0 && (
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                fontFamily: "'JetBrains Mono', monospace",
                background: 'var(--color-amber-tint)',
                color: 'var(--color-gold)',
                padding: '2px 8px',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              {revisions.length} DUE
            </span>
          )}
        </div>

        {/* Content */}
        {revisions.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {revisions.slice(0, 4).map((rev) => (
              <div
                key={rev.problemId}
                onClick={() => navigate(`/vault/${rev.slug}`)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0, flex: 1, paddingRight: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                      {rev.title}
                    </span>
                    <span
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 600,
                        color: getDifficultyColor(rev.difficulty),
                      }}
                    >
                      {rev.difficulty}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', color: 'var(--color-text-secondary)' }}>
                    {rev.daysSinceRevision !== null ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={11} />
                        {rev.daysSinceRevision === 0 ? 'Today' : `${rev.daysSinceRevision}d ago`}
                      </span>
                    ) : (
                      <span>Never revised</span>
                    )}

                    {rev.avgScore !== null && (
                      <span>• Score: {rev.avgScore}%</span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  {getReasonBadge(rev.reason)}
                  <ChevronRight size={14} color="var(--color-text-secondary)" />
                </div>
              </div>
            ))}

            {revisions.length > 4 && (
              <span
                style={{
                  fontSize: '11px',
                  color: 'var(--color-text-secondary)',
                  fontFamily: "'JetBrains Mono', monospace",
                  textAlign: 'center',
                  marginTop: '4px',
                }}
              >
                + {revisions.length - 4} MORE REVISIONS DUE
              </span>
            )}
          </div>
        ) : (
          <div
            style={{
              padding: '24px 16px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              background: 'var(--color-bg)',
              borderRadius: 'var(--radius-md)',
              border: '1px dashed var(--color-border)',
            }}
          >
            {hasProblems ? (
              <>
                <CheckCircle2 size={24} color="var(--status-success)" />
                <strong style={{ fontSize: '13.5px', color: 'var(--color-text-primary)' }}>
                  You're all caught up!
                </strong>
                <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: 0, maxWidth: '280px', lineHeight: 1.45 }}>
                  No revisions due today. All active recall intervals are up to date.
                </p>
              </>
            ) : (
              <>
                <BookOpen size={24} color="var(--color-text-secondary)" style={{ opacity: 0.7 }} />
                <strong style={{ fontSize: '13.5px', color: 'var(--color-text-primary)' }}>
                  No problems in vault yet
                </strong>
                <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: 0, maxWidth: '280px', lineHeight: 1.45 }}>
                  Import problems into your Knowledge Vault to track spaced revision schedules.
                </p>
              </>
            )}
          </div>
        )}
      </div>

      {revisions.length > 0 && (
        <button
          className="button primary sm"
          style={{ width: '100%', marginTop: '16px' }}
          onClick={() => navigate(`/vault/${revisions[0].slug}`)}
        >
          Start Revision ({revisions[0].title.slice(0, 24)}...)
        </button>
      )}
    </div>
  );
};
