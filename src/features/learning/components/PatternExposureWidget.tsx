import React from 'react';
import { Layers } from 'lucide-react';
import type { PatternExposureItem } from '../../../services/learningPlannerService';

interface PatternExposureWidgetProps {
  patterns: PatternExposureItem[];
}

export const PatternExposureWidget: React.FC<PatternExposureWidgetProps> = ({ patterns }) => {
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
          <Layers size={18} color="var(--color-accent)" />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
            Pattern Exposure
          </h3>
        </div>
        <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
          Patterns you've actually practiced
        </span>
      </div>

      {patterns.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {patterns.map((item) => (
            <div key={item.pattern}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                  {item.pattern}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
                  {item.count} problem{item.count !== 1 ? 's' : ''} ({item.percentage}%)
                </span>
              </div>
              <div
                style={{
                  width: '100%',
                  height: '7px',
                  background: 'var(--color-border)',
                  borderRadius: 'var(--radius-full)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.max(item.percentage, 8)}%`,
                    height: '100%',
                    background: 'var(--color-accent)',
                    borderRadius: 'var(--radius-full)',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ padding: '16px 0', color: 'var(--color-text-secondary)', fontSize: '13.5px' }}>
          Not enough pattern data yet. As you solve and import problems, your pattern distribution will appear here.
        </div>
      )}

      <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--color-border)' }}>
        <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: 0, fontStyle: 'italic' }}>
          💡 This reflects your personal exposure distribution, not a rigid curriculum.
        </p>
      </div>
    </div>
  );
};
