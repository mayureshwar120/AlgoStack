import React from 'react';
import { Award, Lock, CheckCircle2 } from 'lucide-react';
import { ACHIEVEMENTS_CONFIG } from '../services/learningService';
import type { LearningAchievement } from '../../../types/domain';

interface AchievementsListProps {
  unlockedList: LearningAchievement[];
}

export function AchievementsList({ unlockedList }: AchievementsListProps) {
  // Mapping list for easy lookup
  const unlockedMap = React.useMemo(() => {
    const map = new Map<string, string>();
    unlockedList.forEach(a => map.set(a.id, a.unlockedAt));
    return map;
  }, [unlockedList]);

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      <h3 className="dashboard-section-title">
        <Award size={14} />
        Learning Milestones
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {ACHIEVEMENTS_CONFIG.map((ach) => {
          const unlockedAt = unlockedMap.get(ach.id);
          const isUnlocked = !!unlockedAt;

          return (
            <div
              key={ach.id}
              style={{
                display: 'flex',
                gap: '12px',
                padding: '12px',
                borderRadius: 'var(--radius-md)',
                background: isUnlocked ? 'var(--color-bg)' : 'transparent',
                border: `1px solid ${isUnlocked ? 'var(--color-accent)' : 'var(--color-border)'}`,
                opacity: isUnlocked ? 1 : 0.6,
                transition: 'all var(--transition-base)',
                alignItems: 'flex-start'
              }}
            >
              {/* Badge Icon */}
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: isUnlocked ? 'var(--color-accent-tint)' : 'var(--color-bg)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                {isUnlocked ? (
                  <Award size={18} color="var(--color-accent)" />
                ) : (
                  <Lock size={16} color="var(--color-text-secondary)" />
                )}
              </div>

              {/* Achievement Body */}
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '13px', color: 'var(--color-text-primary)' }}>{ach.title}</strong>
                  {isUnlocked && <CheckCircle2 size={12} color="var(--status-success)" />}
                </div>
                <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginTop: '2px', lineHeight: 1.4 }}>
                  {ach.description}
                </p>
                {isUnlocked && unlockedAt && (
                  <small style={{ display: 'block', fontSize: '9px', color: 'var(--color-text-secondary)', marginTop: '4px', fontFamily: 'JetBrains Mono' }}>
                    Unlocked {new Date(unlockedAt).toLocaleDateString()}
                  </small>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
export default AchievementsList;
