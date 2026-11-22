import React from 'react';
import { UserCheck, Flame } from 'lucide-react';
import type { DsaProfileStats } from '../../../services/learningPlannerService';

interface DsaProfileSummaryProps {
  stats: DsaProfileStats;
}

function formatRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return '';
  const now = Date.now();
  const past = new Date(dateStr).getTime();
  const diffHours = Math.floor((now - past) / (1000 * 60 * 60));
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return 'Today';
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays}d ago`;
}

interface StatItem {
  label: string;
  value: string | number;
  subtext?: string;
  highlight?: boolean;
  isBadge?: boolean;
}

export const DsaProfileSummary: React.FC<DsaProfileSummaryProps> = ({ stats }) => {
  const statItems: StatItem[] = [
    { label: 'Problems Solved', value: stats.problemsSolved },
    { label: 'Topics Practiced', value: stats.topicsPracticed },
    { label: 'Vault Revisions', value: stats.vaultRevisions },
    { label: 'Tests Completed', value: stats.testsCompleted },
    { label: 'Logic Challenges', value: stats.logicChallengesCompleted },
    {
      label: 'Flashcard Reviews',
      value: stats.flashcardReviewsCount > 0 ? stats.flashcardReviewsCount : '0 reviews',
      subtext:
        stats.flashcardReviewsCount > 0 && stats.flashcardRecallRate !== null && stats.flashcardRecallRate !== undefined
          ? `${stats.flashcardRecallRate}% Recall${stats.lastFlashcardReviewedAt ? ` • ${formatRelativeTime(stats.lastFlashcardReviewedAt)}` : ''}`
          : undefined,
    },
    {
      label: 'Current Streak',
      value: `${stats.currentStreakDays} day${stats.currentStreakDays === 1 ? '' : 's'}`,
      highlight: stats.currentStreakDays > 0,
    },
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <UserCheck size={18} color="var(--color-accent)" />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
            Your DSA Profile
          </h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Flame size={16} color={stats.currentStreakDays > 0 ? 'var(--status-warning)' : 'var(--color-text-secondary)'} />
          <span style={{ fontSize: '13px', fontWeight: 700, color: stats.currentStreakDays > 0 ? 'var(--color-text-primary)' : 'var(--color-text-secondary)' }}>
            {stats.currentStreakDays} Day Streak
          </span>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '12px',
        }}
      >
        {statItems.map((item) => (
          <div
            key={item.label}
            style={{
              padding: '14px 16px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <span style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
              {item.label}
            </span>
            {item.isBadge ? (
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 600,
                  color: 'var(--color-text-secondary)',
                  background: 'var(--color-surface)',
                  padding: '3px 8px',
                  borderRadius: 'var(--radius-sm)',
                  alignSelf: 'flex-start',
                  border: '1px solid var(--color-border)',
                }}
              >
                Coming soon
              </span>
            ) : (
              <>
                <strong
                  style={{
                    fontSize: '18px',
                    fontWeight: 800,
                    color: item.highlight ? 'var(--status-warning)' : 'var(--color-text-primary)',
                  }}
                >
                  {item.value}
                </strong>
                {item.subtext && (
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--color-accent)',
                      marginTop: '2px',
                    }}
                  >
                    {item.subtext}
                  </span>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
