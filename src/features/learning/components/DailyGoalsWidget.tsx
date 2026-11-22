import React from 'react';
import { Target, CheckCircle2, Circle, SlidersHorizontal, Award } from 'lucide-react';
import type { DailyMissionStep } from '../../../services/learningPlannerService';

interface DailyGoalsWidgetProps {
  goal: {
    target: number;
    current: number;
    percent: number;
  };
  steps: DailyMissionStep[];
  onAdjustTarget: () => void;
  onToggleStep?: (stepId: string) => void;
}

export const DailyGoalsWidget: React.FC<DailyGoalsWidgetProps> = ({
  goal,
  steps,
  onAdjustTarget,
  onToggleStep,
}) => {
  const isGoalMet = goal.current >= goal.target;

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
            <Target size={17} color="var(--color-accent)" />
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
              Daily Goals
            </h3>
          </div>
          <button
            type="button"
            onClick={onAdjustTarget}
            className="button ghost sm"
            style={{
              fontSize: '11px',
              padding: '2px 8px',
              height: '24px',
              color: 'var(--color-text-secondary)',
              border: '1px solid var(--color-border)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <SlidersHorizontal size={11} />
            Adjust Goal
          </button>
        </div>

        {/* Circular Progress & Count */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px', padding: '10px 0' }}>
          <div style={{ position: 'relative', width: '84px', height: '84px', flexShrink: 0 }}>
            <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--color-border)" strokeWidth="3.2" />
              <circle
                cx="18"
                cy="18"
                r="15.9"
                fill="none"
                stroke={isGoalMet ? 'var(--status-success)' : 'var(--color-accent)'}
                strokeWidth="3.2"
                strokeDasharray={`${goal.percent}, 100`}
                strokeLinecap="round"
                style={{ transition: 'stroke-dasharray 0.4s ease' }}
              />
            </svg>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <strong style={{ fontSize: '19px', fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, color: 'var(--color-text-primary)' }}>
                {goal.current}
              </strong>
              <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontFamily: "'JetBrains Mono', monospace" }}>
                / {goal.target}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
              {isGoalMet ? 'Daily Goal Reached! 🎉' : `${goal.target - goal.current} activities remaining`}
            </span>
            <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.45 }}>
              {isGoalMet
                ? "You've met your daily target. Keep going or rest to let your memory consolidate."
                : 'Complete active recall quizzes, reviews, and logic challenges to hit your target.'}
            </p>
          </div>
        </div>

        {/* Goal Checklist from today's plan */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
          {steps.slice(0, 3).map((s) => (
            <div
              key={s.id}
              onClick={() => onToggleStep?.(s.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                background: s.completed ? 'rgba(61, 122, 84, 0.06)' : 'var(--color-bg)',
                border: `1px solid ${s.completed ? 'var(--status-success)' : 'var(--color-border)'}`,
                cursor: onToggleStep ? 'pointer' : 'default',
                fontSize: '12.5px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                {s.completed ? (
                  <CheckCircle2 size={15} color="var(--status-success)" style={{ flexShrink: 0 }} />
                ) : (
                  <Circle size={15} color="var(--color-text-secondary)" style={{ flexShrink: 0 }} />
                )}
                <span
                  style={{
                    color: s.completed ? 'var(--color-text-secondary)' : 'var(--color-text-primary)',
                    textDecoration: s.completed ? 'line-through' : 'none',
                    fontWeight: 500,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {s.title}
                </span>
              </div>
              <span style={{ fontSize: '10.5px', color: 'var(--color-text-secondary)', fontFamily: "'JetBrains Mono', monospace", flexShrink: 0, marginLeft: '6px' }}>
                {s.durationMinutes}m
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
