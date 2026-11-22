import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { MistakeMemoryItem } from '../../../services/learningPlannerService';

interface MistakeMemoryWidgetProps {
  mistakes: MistakeMemoryItem[];
}

export const MistakeMemoryWidget: React.FC<MistakeMemoryWidgetProps> = ({ mistakes }) => {
  const totalMistakes = mistakes.reduce((sum, m) => sum + m.count, 0);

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
          <AlertTriangle size={18} color={totalMistakes > 0 ? 'var(--status-warning)' : 'var(--color-text-secondary)'} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
            Your Repeated Mistakes
          </h3>
        </div>
        <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
          Captured from Vault Intelligence
        </span>
      </div>

      {totalMistakes > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {mistakes.map((item) => (
            <div
              key={item.category}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                  {item.category}
                </span>
                {item.examples.length > 0 && (
                  <span style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)', maxWidth: '420px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.examples[0]}
                  </span>
                )}
              </div>

              <span
                style={{
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: item.count > 3 ? 'var(--status-error)' : item.count > 0 ? 'var(--status-warning)' : 'var(--color-text-secondary)',
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                {item.count} recorded
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ padding: '16px 0', color: 'var(--color-text-secondary)', fontSize: '13.5px' }}>
          No repeated mistakes recorded yet. Continue practicing problems to track recurring pitfalls.
        </div>
      )}

      <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--color-border)' }}>
        <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: 0 }}>
          💡 <strong>Tip:</strong> Before your next challenge, take 60 seconds to double-check loop boundaries and empty inputs.
        </p>
      </div>
    </div>
  );
};
