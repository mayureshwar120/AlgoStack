import React from 'react';
import { PieChart } from 'lucide-react';
import type { LearningBalance } from '../../../services/learningPlannerService';

interface LearningBalanceWidgetProps {
  balance: LearningBalance;
}

export const LearningBalanceWidget: React.FC<LearningBalanceWidgetProps> = ({ balance }) => {
  const hasData =
    balance.hasActivityData ??
    balance.problemSolvingPercent +
      balance.revisionPercent +
      balance.recallTestsPercent +
      balance.logicPracticePercent >
      0;

  const items = [
    { label: 'Problem Solving', percent: balance.problemSolvingPercent, color: '#4A3F8C' },
    { label: 'Vault Revision', percent: balance.revisionPercent, color: '#3B82F6' },
    { label: 'Recall Tests', percent: balance.recallTestsPercent, color: '#B4832C' },
    { label: 'Logic Practice', percent: balance.logicPracticePercent, color: '#3D7A54' },
  ];

  return (
    <div
      className="card"
      style={{
        padding: '24px 28px',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <PieChart size={18} color="var(--color-accent)" />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
            Your Learning Balance
          </h3>
        </div>
      </div>

      {hasData ? (
        <>
          {/* Multi-segment stacked bar */}
          <div
            style={{
              display: 'flex',
              width: '100%',
              height: '10px',
              borderRadius: 'var(--radius-full)',
              overflow: 'hidden',
              marginBottom: '18px',
              background: 'var(--color-border)',
            }}
          >
            {items.map((it) => (
              <div
                key={it.label}
                style={{
                  width: `${it.percent}%`,
                  background: it.color,
                  transition: 'width 0.3s ease',
                }}
                title={`${it.label}: ${it.percent}%`}
              />
            ))}
          </div>

          {/* Breakdown list */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '12px',
            }}
          >
            {items.map((it) => (
              <div key={it.label} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: it.color, flexShrink: 0 }} />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>{it.label}</span>
                  <strong style={{ fontSize: '14px', color: 'var(--color-text-primary)' }}>{it.percent}%</strong>
                </div>
              </div>
            ))}
          </div>

          {/* Non-judgmental explanation */}
          <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--color-border)' }}>
            <p style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.5 }}>
              {balance.summaryExplanation}
            </p>
          </div>
        </>
      ) : (
        <div style={{ padding: '16px 0', color: 'var(--color-text-secondary)', fontSize: '13.5px' }}>
          No activity data yet. Start reviewing problems, taking active recall tests, or practicing logic to see your balance breakdown.
        </div>
      )}
    </div>
  );
};
