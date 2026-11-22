import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Compass,
  Layers,
  CheckCircle2,
  Clock,
  Brain,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  Filter,
} from 'lucide-react';
import type { TopicKnowledgeState, TopicState } from '../../../services/learningPlannerService';

interface DsaTopicKnowledgeMapProps {
  topicStates: TopicKnowledgeState[];
  onSelectTopicForDiagnostic?: (topic: string) => void;
}

const CANONICAL_TOPICS = [
  'Arrays',
  'Strings',
  'Hash Maps',
  'Linked Lists',
  'Trees',
  'Graphs',
  'Dynamic Programming',
  'Greedy',
  'Backtracking',
];

const STATE_CONFIG: Record<
  TopicState,
  { label: string; badgeBg: string; textColor: string; dotColor: string }
> = {
  Stable: {
    label: 'Stable',
    badgeBg: 'rgba(61, 122, 84, 0.12)',
    textColor: 'var(--status-success)',
    dotColor: 'var(--status-success)',
  },
  Improving: {
    label: 'Improving',
    badgeBg: 'rgba(59, 130, 246, 0.12)',
    textColor: 'var(--color-accent)',
    dotColor: 'var(--color-accent)',
  },
  'Refresh Soon': {
    label: 'Refresh Soon',
    badgeBg: 'rgba(217, 119, 6, 0.12)',
    textColor: 'var(--status-warning)',
    dotColor: 'var(--status-warning)',
  },
  'Needs Practice': {
    label: 'Needs Practice',
    badgeBg: 'rgba(234, 88, 12, 0.12)',
    textColor: '#ea580c',
    dotColor: '#ea580c',
  },
  'Recall Weak': {
    label: 'Recall Weak',
    badgeBg: 'rgba(220, 38, 38, 0.12)',
    textColor: 'var(--status-error)',
    dotColor: 'var(--status-error)',
  },
  'Not Enough Data': {
    label: 'Not Enough Data',
    badgeBg: 'rgba(107, 114, 128, 0.1)',
    textColor: 'var(--color-text-secondary)',
    dotColor: 'var(--color-text-secondary)',
  },
};

export const DsaTopicKnowledgeMap: React.FC<DsaTopicKnowledgeMapProps> = ({
  topicStates,
  onSelectTopicForDiagnostic,
}) => {
  const navigate = useNavigate();
  const [filterMode, setFilterMode] = useState<'core' | 'all' | 'needs_attention'>('core');

  // Build unified topic map ensuring canonical topics are always present
  const stateMap = new Map<string, TopicKnowledgeState>();
  for (const ts of topicStates) {
    stateMap.set(ts.topic.toLowerCase(), ts);
    if (ts.topic.toLowerCase() === 'hash table') stateMap.set('hash maps', ts);
    if (ts.topic.toLowerCase() === 'linked list') stateMap.set('linked lists', ts);
  }

  const allTopicsList: TopicKnowledgeState[] = [];

  // 1. Canonical 9 topics first
  for (const name of CANONICAL_TOPICS) {
    const existing = stateMap.get(name.toLowerCase());
    if (existing) {
      allTopicsList.push({ ...existing, topic: name });
    } else {
      allTopicsList.push({
        topic: name,
        state: 'Not Enough Data',
        problemCount: 0,
        solvedCount: 0,
        reviewedCount: 0,
        activeRevisionCount: 0,
        lastRevisionDaysAgo: null,
        avgTestScore: null,
        avgChallengeScore: null,
        riskLevel: 'Low',
      });
    }
  }

  // 2. Add any additional topics from problem tags not in canonical 9
  for (const ts of topicStates) {
    const isCanonical = CANONICAL_TOPICS.some(
      (c) =>
        c.toLowerCase() === ts.topic.toLowerCase() ||
        (c === 'Hash Maps' && ts.topic.toLowerCase() === 'hash table') ||
        (c === 'Linked Lists' && ts.topic.toLowerCase() === 'linked list')
    );
    if (!isCanonical) {
      allTopicsList.push(ts);
    }
  }

  const displayedTopics = allTopicsList.filter((ts) => {
    if (filterMode === 'core') {
      return CANONICAL_TOPICS.includes(ts.topic);
    }
    if (filterMode === 'needs_attention') {
      return (
        ts.state === 'Recall Weak' ||
        ts.state === 'Needs Practice' ||
        ts.state === 'Refresh Soon'
      );
    }
    return true;
  });

  return (
    <div
      className="card"
      style={{
        padding: '24px 28px',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Compass size={18} color="var(--color-accent)" />
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
              DSA Topic Knowledge Map
            </h3>
          </div>
          <span style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)' }}>
            Real-time recall, revision cadence, and problem mastery across algorithmic domains
          </span>
        </div>

        {/* Filter Toggle Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--color-bg)', padding: '3px', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
          <button
            onClick={() => setFilterMode('core')}
            className="button ghost sm"
            style={{
              fontSize: '11.5px',
              padding: '3px 10px',
              height: '24px',
              borderRadius: 'var(--radius-sm)',
              background: filterMode === 'core' ? 'var(--color-surface)' : 'transparent',
              color: filterMode === 'core' ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
              fontWeight: filterMode === 'core' ? 700 : 500,
              border: filterMode === 'core' ? '1px solid var(--color-border)' : 'none',
            }}
          >
            Core 9 Topics
          </button>
          <button
            onClick={() => setFilterMode('needs_attention')}
            className="button ghost sm"
            style={{
              fontSize: '11.5px',
              padding: '3px 10px',
              height: '24px',
              borderRadius: 'var(--radius-sm)',
              background: filterMode === 'needs_attention' ? 'var(--color-surface)' : 'transparent',
              color: filterMode === 'needs_attention' ? 'var(--status-warning)' : 'var(--color-text-secondary)',
              fontWeight: filterMode === 'needs_attention' ? 700 : 500,
              border: filterMode === 'needs_attention' ? '1px solid var(--color-border)' : 'none',
            }}
          >
            Needs Attention
          </button>
          <button
            onClick={() => setFilterMode('all')}
            className="button ghost sm"
            style={{
              fontSize: '11.5px',
              padding: '3px 10px',
              height: '24px',
              borderRadius: 'var(--radius-sm)',
              background: filterMode === 'all' ? 'var(--color-surface)' : 'transparent',
              color: filterMode === 'all' ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
              fontWeight: filterMode === 'all' ? 700 : 500,
              border: filterMode === 'all' ? '1px solid var(--color-border)' : 'none',
            }}
          >
            All Tracked ({allTopicsList.length})
          </button>
        </div>
      </div>

      {/* Grid of Topic Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '14px',
        }}
      >
        {displayedTopics.map((topicItem) => {
          const cfg = STATE_CONFIG[topicItem.state] || STATE_CONFIG['Not Enough Data'];
          const solvedPercent =
            topicItem.problemCount > 0
              ? Math.round((topicItem.solvedCount / topicItem.problemCount) * 100)
              : 0;

          return (
            <div
              key={topicItem.topic}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '16px 18px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                transition: 'all 0.15s ease',
              }}
            >
              <div>
                {/* Title & State Badge */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '10px' }}>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                    {topicItem.topic}
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-full)',
                      background: cfg.badgeBg,
                      color: cfg.textColor,
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        background: cfg.dotColor,
                      }}
                    />
                    {cfg.label}
                  </span>
                </div>

                {/* Problems Solved Progress */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Mastery Progress</span>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, color: 'var(--color-text-primary)' }}>
                      {topicItem.solvedCount}/{topicItem.problemCount}
                      {topicItem.problemCount > 0 ? ` (${solvedPercent}%)` : ''}
                    </span>
                  </div>
                  <div
                    style={{
                      width: '100%',
                      height: '5px',
                      borderRadius: 'var(--radius-full)',
                      background: 'var(--color-border)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${solvedPercent}%`,
                        height: '100%',
                        background: topicItem.solvedCount > 0 ? 'var(--color-accent)' : 'transparent',
                        borderRadius: 'var(--radius-full)',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </div>

                {/* Metrics Breakdown */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '8px',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    fontSize: '11.5px',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ color: 'var(--color-text-secondary)', fontSize: '10.5px' }}>Avg Recall</span>
                    <strong style={{ color: topicItem.avgTestScore !== null ? 'var(--color-text-primary)' : 'var(--color-text-secondary)', fontWeight: 600 }}>
                      {topicItem.avgTestScore !== null ? `${topicItem.avgTestScore}%` : 'No tests yet'}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ color: 'var(--color-text-secondary)', fontSize: '10.5px' }}>Last Revised</span>
                    <strong style={{ color: topicItem.lastRevisionDaysAgo !== null ? 'var(--color-text-primary)' : 'var(--color-text-secondary)', fontWeight: 600 }}>
                      {topicItem.lastRevisionDaysAgo !== null
                        ? topicItem.lastRevisionDaysAgo === 0
                          ? 'Today'
                          : `${topicItem.lastRevisionDaysAgo}d ago`
                        : 'Never'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '8px',
                  borderTop: '1px solid var(--color-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => navigate(`/vault?tag=${encodeURIComponent(topicItem.topic)}`)}
                  className="button ghost sm"
                  style={{
                    fontSize: '11px',
                    padding: '2px 6px',
                    height: '22px',
                    color: 'var(--color-text-secondary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  View in Vault
                  <ExternalLink size={10} />
                </button>

                {onSelectTopicForDiagnostic && topicItem.problemCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onSelectTopicForDiagnostic(topicItem.topic)}
                    className="button ghost sm"
                    style={{
                      fontSize: '11px',
                      padding: '2px 6px',
                      height: '22px',
                      color: 'var(--color-accent)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <HelpCircle size={11} />
                    Diagnostic
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
