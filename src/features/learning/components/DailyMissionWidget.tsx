import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, RefreshCw, Brain, Zap, ExternalLink, Award } from 'lucide-react';
import type { DailyMissionStep } from '../../../services/learningPlannerService';

interface DailyMissionWidgetProps {
  durationMinutes: number;
  progressPercent: number;
  isCompleted: boolean;
  steps: DailyMissionStep[];
  onToggleStep: (stepId: string) => void;
}

export const DailyMissionWidget: React.FC<DailyMissionWidgetProps> = ({
  durationMinutes,
  progressPercent,
  isCompleted,
  steps,
  onToggleStep,
}) => {
  const navigate = useNavigate();

  const getStepIcon = (type: DailyMissionStep['type']) => {
    switch (type) {
      case 'VAULT_REVIEW':
        return <RefreshCw size={16} color="var(--color-accent)" />;
      case 'REMEMBERING_TEST':
        return <Brain size={16} color="var(--color-gold)" />;
      case 'LOGIC_CHALLENGE':
        return <Zap size={16} color="var(--status-success)" />;
    }
  };

  const getStepLabel = (type: DailyMissionStep['type']) => {
    switch (type) {
      case 'VAULT_REVIEW':
        return 'Review';
      case 'REMEMBERING_TEST':
        return 'Recall';
      case 'LOGIC_CHALLENGE':
        return 'Practice';
    }
  };

  const handleOpenStep = (step: DailyMissionStep, e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/vault/${step.problemSlug}#${step.sectionId}`);
  };

  return (
    <div
      className="card"
      style={{
        padding: '24px 28px',
        display: 'flex',
        flexDirection: 'column',
        gap: '18px',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
      }}
    >
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Zap size={18} color="var(--color-gold)" fill="var(--color-gold)" />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
            Today's DSA Mission
          </h3>
          <span
            style={{
              fontSize: '12px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--color-amber-tint)',
              color: 'var(--color-text-secondary)',
            }}
          >
            {durationMinutes} minutes
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: isCompleted ? 'var(--status-success)' : 'var(--color-text-primary)' }}>
            {progressPercent}% Complete
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div
        style={{
          width: '100%',
          height: '6px',
          background: 'var(--color-border)',
          borderRadius: 'var(--radius-full)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${progressPercent}%`,
            height: '100%',
            background: isCompleted ? 'var(--status-success)' : 'var(--color-accent)',
            borderRadius: 'var(--radius-full)',
            transition: 'width 0.4s ease-in-out',
          }}
        />
      </div>

      {/* Completion Banner */}
      {isCompleted && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '12px 16px',
            background: 'rgba(61, 122, 84, 0.12)',
            border: '1px solid var(--status-success)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          <Award size={20} color="var(--status-success)" />
          <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--status-success)' }}>
            🎉 Mission Complete! You've reinforced your active recall and practiced logic today.
          </span>
        </div>
      )}

      {/* 3 Step Cards Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '14px',
        }}
      >
        {steps.map((step) => {
          return (
            <div
              key={step.id}
              onClick={() => onToggleStep(step.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '16px 18px',
                borderRadius: 'var(--radius-md)',
                background: step.completed ? 'rgba(61, 122, 84, 0.06)' : 'var(--color-bg)',
                border: `1px solid ${step.completed ? 'var(--status-success)' : 'var(--color-border)'}`,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {getStepIcon(step.type)}
                    <span style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)' }}>
                      {getStepLabel(step.type)}
                    </span>
                  </div>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', background: 'var(--color-surface)', padding: '2px 6px', borderRadius: '4px' }}>
                    {step.durationMinutes}m
                  </span>
                </div>

                <h4
                  style={{
                    fontSize: '14.5px',
                    fontWeight: 600,
                    margin: '0 0 4px 0',
                    color: step.completed ? 'var(--color-text-secondary)' : 'var(--color-text-primary)',
                    textDecoration: step.completed ? 'line-through' : 'none',
                  }}
                >
                  {step.title}
                </h4>

                <p style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)', margin: 0 }}>
                  Problem: {step.problemTitle}
                </p>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: '14px',
                  paddingTop: '10px',
                  borderTop: '1px solid var(--color-border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {step.completed ? (
                    <CheckCircle2 size={16} color="var(--status-success)" />
                  ) : (
                    <Circle size={16} color="var(--color-text-secondary)" />
                  )}
                  <span style={{ fontSize: '12px', fontWeight: 500, color: step.completed ? 'var(--status-success)' : 'var(--color-text-secondary)' }}>
                    {step.completed ? 'Done' : 'Mark done'}
                  </span>
                </div>

                <button
                  onClick={(e) => handleOpenStep(step, e)}
                  className="button secondary sm"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '11px',
                    padding: '2px 8px',
                    height: '24px',
                  }}
                >
                  Open in Vault
                  <ExternalLink size={11} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
