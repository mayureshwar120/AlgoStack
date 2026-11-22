import React from 'react';
import { Compass, HelpCircle } from 'lucide-react';
import type { TopicKnowledgeState, TopicState } from '../../../services/learningPlannerService';

interface KnowledgeRadarWidgetProps {
  topicStates: TopicKnowledgeState[];
  onSelectTopicForStruggling?: (topic: string) => void;
}

const STATE_CONFIG: Record<
  TopicState,
  { label: string; subLabel: string; badgeBg: string; textColor: string; dotColor: string }
> = {
  Stable: {
    label: 'Stable',
    subLabel: 'Demonstrated strength',
    badgeBg: 'rgba(61, 122, 84, 0.1)',
    textColor: 'var(--status-success)',
    dotColor: 'var(--status-success)',
  },
  Improving: {
    label: 'Improving',
    subLabel: 'Recent score gains',
    badgeBg: 'rgba(59, 130, 246, 0.1)',
    textColor: 'var(--color-accent)',
    dotColor: 'var(--color-accent)',
  },
  'Refresh Soon': {
    label: 'Refresh Soon',
    subLabel: 'Needs revision',
    badgeBg: 'rgba(217, 119, 6, 0.1)',
    textColor: 'var(--status-warning)',
    dotColor: 'var(--status-warning)',
  },
  'Needs Practice': {
    label: 'Needs Practice',
    subLabel: 'Moderate recall',
    badgeBg: 'rgba(234, 88, 12, 0.1)',
    textColor: '#ea580c',
    dotColor: '#ea580c',
  },
  'Recall Weak': {
    label: 'Recall Weak',
    subLabel: 'Possible knowledge gap',
    badgeBg: 'rgba(220, 38, 38, 0.1)',
    textColor: 'var(--status-error)',
    dotColor: 'var(--status-error)',
  },
  'Not Enough Data': {
    label: 'Not Enough Data',
    subLabel: 'Insufficient evidence',
    badgeBg: 'rgba(107, 114, 128, 0.1)',
    textColor: 'var(--color-text-secondary)',
    dotColor: 'var(--color-text-secondary)',
  },
};

const ORDERED_STATES: TopicState[] = [
  'Stable',
  'Improving',
  'Refresh Soon',
  'Needs Practice',
  'Recall Weak',
  'Not Enough Data',
];

export const KnowledgeRadarWidget: React.FC<KnowledgeRadarWidgetProps> = ({
  topicStates,
  onSelectTopicForStruggling,
}) => {
  return (
    <div
      className="card"
      style={{
        padding: '24px 28px',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Compass size={18} color="var(--color-accent)" />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
            DSA Knowledge Radar
          </h3>
        </div>
        <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
          Real-time recall & retention states
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
        }}
      >
        {ORDERED_STATES.map((stateKey) => {
          const cfg = STATE_CONFIG[stateKey];
          const matchedTopics = topicStates.filter((ts) => ts.state === stateKey);

          return (
            <div
              key={stateKey}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                padding: '14px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
              }}
            >
              {/* Group Title */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: cfg.dotColor,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: '12.5px', fontWeight: 700, color: cfg.textColor }}>
                    {cfg.label}
                  </span>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginLeft: 'auto' }}>
                    ({matchedTopics.length})
                  </span>
                </div>
                <span style={{ fontSize: '10.5px', color: 'var(--color-text-secondary)', paddingLeft: '14px' }}>
                  {cfg.subLabel}
                </span>
              </div>

              {/* Topics List in this bucket */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {matchedTopics.length > 0 ? (
                  matchedTopics.map((topicItem) => (
                    <div
                      key={topicItem.topic}
                      onClick={() => onSelectTopicForStruggling?.(topicItem.topic)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 10px',
                        background: 'var(--color-surface)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '12.5px',
                        cursor: onSelectTopicForStruggling ? 'pointer' : 'default',
                        transition: 'border-color 0.15s ease',
                      }}
                      title={onSelectTopicForStruggling ? `Click to see diagnostic for ${topicItem.topic}` : undefined}
                    >
                      <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                        {topicItem.topic}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {topicItem.avgTestScore !== null ? (
                          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                            {topicItem.avgTestScore}%
                          </span>
                        ) : null}
                        {topicItem.lastRevisionDaysAgo !== null && topicItem.lastRevisionDaysAgo > 0 ? (
                          <span style={{ fontSize: '10.5px', color: 'var(--color-text-secondary)' }}>
                            {topicItem.lastRevisionDaysAgo}d ago
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))
                ) : (
                  <span style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)', fontStyle: 'italic', padding: '4px 0' }}>
                    None right now
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
