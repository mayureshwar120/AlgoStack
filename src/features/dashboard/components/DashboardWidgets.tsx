import React from 'react';
import { 
  Trophy, Zap, CheckCircle, Target, 
  BookOpen, Play, RefreshCcw, Layout, 
  Terminal, CreditCard, ChevronRight, 
  Clock, AlertCircle, TrendingUp,
  Import, BarChart2, Award, ShieldCheck,
  Lock, Compass
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { UserAchievementItem, AchievementCertificate } from '../../../services/learningPlannerService';

/* Sub-components */

export const HeroStatWidget = ({ 
  label, 
  value, 
  icon: Icon, 
  trend,
  subtitle
}: { 
  label: string; 
  value: string | number; 
  icon: any; 
  trend?: string;
  subtitle?: string;
}) => {
  const getLeftBorderColor = (lbl: string) => {
    const l = lbl.toUpperCase();
    if (l.includes('SOLVED') || l.includes('PROGRESS')) return 'var(--color-accent)';
    if (l.includes('DUE') || l.includes('REVISION')) return 'var(--color-gold)';
    if (l.includes('STREAK')) return 'var(--color-gold)';
    if (l.includes('MASTERY') || l.includes('ACCURACY')) return 'var(--color-success)';
    return 'var(--color-accent)';
  };

  return (
    <div className="card card-compact" style={{ 
      borderLeft: `3px solid ${getLeftBorderColor(label)}`,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      height: '100%'
    }}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-sm)' }}>
          <span className="eyebrow" style={{ 
            marginBottom: 0, 
            fontFamily: "'JetBrains Mono', monospace", 
            fontSize: '10px', 
            letterSpacing: '1.5px',
            color: 'var(--color-text-secondary)'
          }}>{label}</span>
          <Icon size={16} color="var(--color-text-secondary)" style={{ opacity: 0.8 }} />
        </div>
        <strong style={{ 
          fontSize: '28px', 
          fontFamily: "'Space Grotesk', sans-serif",
          fontWeight: 700,
          lineHeight: 1.1, 
          display: 'block', 
          margin: 'var(--space-xs) 0 4px',
          color: 'var(--color-text-primary)'
        }}>{value}</strong>
      </div>
      {trend ? (
        <div style={{ 
          fontSize: '11px', 
          fontFamily: "'JetBrains Mono', monospace",
          color: 'var(--color-success)', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '4px',
          marginTop: 'var(--space-xs)' 
        }}>
          <TrendingUp size={12} />
          {trend.toUpperCase()}
        </div>
      ) : subtitle ? (
        <div style={{
          fontSize: '11px',
          fontFamily: "'JetBrains Mono', monospace",
          color: 'var(--color-text-secondary)',
          marginTop: 'var(--space-xs)'
        }}>
          {subtitle}
        </div>
      ) : null}
    </div>
  );
};

export const ProgressWidget = ({ 
  solved, 
  total, 
  accuracy,
  testsCompleted = 0,
  challengesCompleted = 0,
  vaultRevisions = 0
}: { 
  solved: number; 
  total: number; 
  accuracy: number;
  testsCompleted?: number;
  challengesCompleted?: number;
  vaultRevisions?: number;
}) => {
  const solvedPercent = total > 0 ? Math.round((solved / total) * 100) : 0;
  
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', height: '100%', justifyContent: 'space-between' }}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 className="dashboard-section-title" style={{ margin: 0 }}>
            ◇ OVERALL PROGRESS
          </h3>
          <span style={{ fontSize: '11px', fontFamily: "'JetBrains Mono', monospace", color: 'var(--color-text-secondary)' }}>
            {solved}/{total} SOLVED ({solvedPercent}%)
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', marginTop: 'var(--space-lg)' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)' }}>Problem Registry Solved</span>
              <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontFamily: "'JetBrains Mono', monospace" }}>{solved}/{total}</span>
            </div>
            <div className="progress-bar-wrap">
              <div className="progress-bar-fill" style={{ width: `${solvedPercent}%`, background: 'var(--color-accent)' }} />
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)' }}>Active Recall Accuracy</span>
              <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontFamily: "'JetBrains Mono', monospace" }}>{accuracy}%</span>
            </div>
            <div className="progress-bar-wrap">
              <div className="progress-bar-fill" style={{ width: `${accuracy}%`, background: 'var(--color-success)' }} />
            </div>
          </div>
        </div>
      </div>
      
      <div>
        <hr style={{ 
          border: 'none', 
          borderTop: '1px dashed var(--color-border-strong)', 
          margin: 'var(--space-sm) 0',
          width: '100%'
        }} />
        
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
            <div style={{ position: 'relative', width: '56px', height: '56px', flexShrink: 0 }}>
              <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                <circle cx="18" cy="18" r="16" fill="none" stroke="var(--color-border)" strokeWidth="3.5" />
                <circle cx="18" cy="18" r="16" fill="none" stroke="var(--color-accent)" strokeWidth="3.5" 
                  strokeDasharray={`${accuracy}, 100`} strokeLinecap="round" />
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <strong style={{ fontSize: '12px', fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, color: 'var(--color-text-primary)' }}>{accuracy}%</strong>
              </div>
            </div>
            <div>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-primary)', fontFamily: "'Space Grotesk', sans-serif" }}>Overall Mastery</span>
              <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginTop: '2px', lineHeight: 1.4 }}>
                Based on active recall scores &amp; verified problem retention.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-md)', fontFamily: "'JetBrains Mono', monospace", fontSize: '11px' }}>
            <div style={{ background: 'var(--color-surface)', padding: '6px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
              <span style={{ color: 'var(--color-text-secondary)', display: 'block', fontSize: '9px' }}>TESTS</span>
              <strong style={{ color: 'var(--color-gold)' }}>{testsCompleted}</strong>
            </div>
            <div style={{ background: 'var(--color-surface)', padding: '6px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
              <span style={{ color: 'var(--color-text-secondary)', display: 'block', fontSize: '9px' }}>CHALLENGES</span>
              <strong style={{ color: 'var(--color-accent)' }}>{challengesCompleted}</strong>
            </div>
            <div style={{ background: 'var(--color-surface)', padding: '6px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
              <span style={{ color: 'var(--color-text-secondary)', display: 'block', fontSize: '9px' }}>REVISIONS</span>
              <strong style={{ color: 'var(--color-success)' }}>{vaultRevisions}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ContinueLearningWidget = ({ 
  problem 
}: { 
  problem: {
    id: string;
    title: string;
    slug: string;
    difficulty?: string;
    tags?: string[];
  } | null;
}) => (
  <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
    <h3 className="dashboard-section-title" style={{ marginBottom: 'var(--space-md)' }}>
      ▷ CONTINUE LEARNING
    </h3>
    {problem ? (
      <div style={{ 
        background: 'var(--color-amber-tint)', 
        padding: '18px', 
        borderRadius: 'var(--radius-md)', 
        border: '1px solid var(--color-border-strong)',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
      }}>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
          {problem.tags?.[0] && (
            <span style={{ 
              display: 'inline-block',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '9px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '1px',
              background: '#101A33',
              color: '#EDE9DC',
              padding: '2px 8px',
              borderRadius: '4px',
            }}>
              {problem.tags[0]}
            </span>
          )}
          {problem.difficulty && (
            <span style={{
              fontSize: '10px',
              fontFamily: "'JetBrains Mono', monospace",
              fontWeight: 700,
              color: problem.difficulty === 'Hard' ? 'var(--color-danger, #ef4444)' : problem.difficulty === 'Medium' ? 'var(--color-gold)' : 'var(--color-success)',
            }}>
              {problem.difficulty.toUpperCase()}
            </span>
          )}
        </div>
        <h4 style={{ fontSize: '16px', fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
          {problem.title.replace(/\s*\(Copy #\d+ - [^)]+\)$/i, '')}
        </h4>
        <Link to={`/vault/${problem.slug || problem.id}`} className="button secondary sm" style={{ 
          fontWeight: 600,
          marginTop: '4px',
          width: 'fit-content'
        }}>
          Continue to Vault
          <ChevronRight size={14} style={{ marginLeft: '2px' }} />
        </Link>
      </div>
    ) : (
      <div className="empty-state-hint" style={{ padding: 'var(--space-xl)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', textAlign: 'center' }}>
        <span>No active problem in progress.</span>
        <Link to="/vault" className="button ghost sm" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', color: 'var(--color-accent)' }}>
          Browse Vault
        </Link>
      </div>
    )}
  </div>
);

export const WeeklyActivityWidget = ({ 
  data 
}: { 
  data: Array<{ day: string; date: string; count: number }>;
}) => {
  const totalCount = data.reduce((sum, d) => sum + (d.count || 0), 0);
  const maxCount = Math.max(...data.map(d => d.count || 0), 1);

  return (
    <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 className="dashboard-section-title" style={{ margin: 0 }}>
          ~ WEEKLY ACTIVITY
        </h3>
        <span style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '11px',
          color: totalCount > 0 ? 'var(--color-accent)' : 'var(--color-text-secondary)',
          fontWeight: 600,
        }}>
          {totalCount} {totalCount === 1 ? 'EVENT' : 'EVENTS'} (7D)
        </span>
      </div>

      {data && data.length > 0 ? (
        <div style={{
          height: '160px',
          display: 'flex',
          alignItems: 'stretch',
          justifyContent: 'space-between',
          gap: '12px',
          marginTop: 'var(--space-xl)',
          padding: '0 var(--space-md)',
        }}>
          {data.map((d, i) => {
            const isZero = !d.count || d.count <= 0;
            const heightPercent = !isZero ? Math.max(Math.round((d.count / maxCount) * 100), 14) : 0;
            return (
              <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', minWidth: 0, justifyContent: 'space-between' }}>
                <span style={{
                  fontSize: '10px',
                  fontFamily: "'JetBrains Mono', monospace",
                  color: d.count > 0 ? 'var(--color-gold)' : 'transparent',
                  fontWeight: 700,
                  height: '14px',
                  lineHeight: '14px',
                  userSelect: 'none',
                }}>
                  {d.count > 0 ? d.count : ''}
                </span>
                <div
                  title={`${d.day}${d.date ? ` (${d.date})` : ''}: ${d.count || 0} ${d.count === 1 ? 'activity' : 'activities'}`}
                  style={{
                    flex: 1,
                    width: '100%',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    padding: '6px 0',
                    minHeight: 0,
                  }}
                >
                  <div
                    style={{
                      width: '12px',
                      height: isZero ? '4px' : `${heightPercent}%`,
                      minHeight: '4px',
                      background: isZero
                        ? 'var(--color-border-strong)'
                        : 'linear-gradient(180deg, var(--color-gold) 0%, var(--color-accent) 100%)',
                      borderRadius: 'var(--radius-full)',
                      transition: 'height 0.3s ease',
                    }}
                  />
                </div>
                <span style={{
                  fontSize: '11px',
                  color: d.count > 0 ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                  fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: 600,
                  lineHeight: '14px',
                }}>
                  {d.day}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state-hint" style={{ marginTop: 'var(--space-md)', padding: 'var(--space-xl)', textAlign: 'center' }}>
          No activities recorded in the last 7 days. Solve problems, take tests, or practice to build your weekly streak.
        </div>
      )}
    </div>
  );
};

export const RecentActivityWidget = ({ 
  activity 
}: { 
  activity: Array<{
    type: 'problem_solved' | 'test_completed' | 'challenge_completed' | 'vault_revision' | 'note';
    date: string;
    problemTitle: string;
    summary: string;
    score?: number | null;
  }>;
}) => {
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'test_completed':
        return 'var(--color-success)';
      case 'challenge_completed':
        return 'var(--color-accent)';
      case 'vault_revision':
        return 'var(--color-gold)';
      case 'problem_solved':
        return 'var(--color-emerald, #10b981)';
      case 'note':
        return 'var(--color-blue, #3b82f6)';
      default:
        return 'var(--color-accent)';
    }
  };

  const formatActivityDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoStr;
    }
  };

  return (
    <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <h3 className="dashboard-section-title">
        ⊙ RECENT ACTIVITY
      </h3>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-md)',
        marginTop: 'var(--space-lg)',
        flex: 1,
        justifyContent: activity && activity.length > 0 ? 'flex-start' : 'center',
        maxHeight: '280px',
        overflowY: 'auto',
      }}>
        {activity && activity.length > 0 ? (
          activity.slice(0, 8).map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: 'var(--space-md)', alignItems: 'flex-start' }}>
              <div style={{
                marginTop: '6px',
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: getTypeColor(item.type),
                flexShrink: 0,
                boxShadow: `0 0 6px ${getTypeColor(item.type)}40`,
              }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                  <span style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'var(--color-text-primary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}>
                    {item.problemTitle || 'General Session'}
                  </span>
                  <span style={{
                    fontSize: '11px',
                    color: 'var(--color-text-secondary)',
                    fontFamily: "'JetBrains Mono', monospace",
                    flexShrink: 0,
                  }}>
                    {formatActivityDate(item.date)}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '2px' }}>
                  <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: 0 }}>
                    {item.summary}
                  </p>
                  {item.score !== undefined && item.score !== null && (
                    <span style={{
                      fontSize: '10px',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 700,
                      color: item.score >= 75 ? 'var(--color-success)' : 'var(--color-gold)',
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      padding: '1px 6px',
                      borderRadius: '4px',
                      marginLeft: '6px',
                    }}>
                      {item.score}%
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="empty-state-hint" style={{ width: '100%', padding: 'var(--space-xl)', textAlign: 'center' }}>
            No recent activity recorded yet.
          </div>
        )}
      </div>
    </div>
  );
};

export const QuickActionsWidget = () => (
  <div className="card">
    <h3 className="dashboard-section-title">
      ✦ QUICK ACTIONS
    </h3>
    <div className="grid-cols-4" style={{ display: 'grid', gap: 'var(--space-md)', marginTop: 'var(--space-lg)' }}>
      {[
        { label: 'Import', icon: Import, to: '/import', color: 'var(--color-accent)' },
        { label: 'Playground', icon: Terminal, to: '/playground', color: 'var(--color-text-primary)' },
        { label: 'Vault', icon: BookOpen, to: '/vault', color: 'var(--color-accent)' },
        { label: 'Flashcards', icon: CreditCard, to: '/flashcards', color: 'var(--color-success)' },
      ].map(action => (
        <Link key={action.label} to={action.to} className="button ghost card-compact" style={{ 
          height: 'auto', 
          flexDirection: 'column', 
          gap: '8px', 
          padding: 'var(--space-md)',
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)'
        }}>
          <action.icon size={18} color={action.color} />
          <span style={{ fontSize: '10px', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--color-text-primary)' }}>{action.label}</span>
        </Link>
      ))}
    </div>
  </div>
);

export const AchievementsWidget = ({ 
  achievements,
  onViewCertificate
}: { 
  achievements?: UserAchievementItem[];
  onViewCertificate?: (cert: AchievementCertificate) => void;
}) => {
  const items = achievements || [];

  const getIconComponent = (iconName: string) => {
    switch (iconName?.toLowerCase()) {
      case 'import':
      case 'compass':
        return Compass;
      case 'trophy':
        return Trophy;
      case 'zap':
      case 'flame':
        return Zap;
      case 'check':
      case 'checkcircle':
        return CheckCircle;
      case 'shield':
      case 'shieldcheck':
        return ShieldCheck;
      case 'book':
      case 'bookopen':
        return BookOpen;
      case 'target':
        return Target;
      case 'award':
        return Award;
      default:
        return Award;
    }
  };

  const completedCount = items.filter(a => a.state === 'COMPLETED').length;

  return (
    <div className="card" style={{ border: '1px solid var(--color-border-strong)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
        <div>
          <h3 className="dashboard-section-title" style={{ margin: 0 }}>
            ✦ ACHIEVEMENTS &amp; VERIFIED MILESTONES
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: '4px 0 0 0' }}>
            Earn verifiable credentials by demonstrating real algorithmic competency and active recall mastery.
          </p>
        </div>
        <span style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '11px',
          fontWeight: 700,
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          padding: '4px 10px',
          borderRadius: 'var(--radius-md)',
          color: completedCount > 0 ? 'var(--color-gold)' : 'var(--color-text-secondary)',
        }}>
          {completedCount} / {items.length} UNLOCKED
        </span>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
        gap: 'var(--space-md)',
        marginTop: 'var(--space-md)',
      }}>
        {items.map(ach => {
          const IconComp = getIconComponent(ach.icon);
          const isCompleted = ach.state === 'COMPLETED';
          const isInProgress = ach.state === 'IN_PROGRESS';

          return (
            <div
              key={ach.key}
              style={{
                background: isCompleted ? 'radial-gradient(circle at top left, rgba(244, 217, 153, 0.08) 0%, var(--color-surface) 100%)' : 'var(--color-surface)',
                border: isCompleted
                  ? '1px solid var(--color-gold)'
                  : isInProgress
                  ? '1px dashed var(--color-border-strong)'
                  : '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '12px',
                opacity: isCompleted ? 1 : isInProgress ? 0.9 : 0.5,
                transition: 'all var(--transition-base)',
                boxShadow: isCompleted ? '0 0 16px -4px rgba(244, 217, 153, 0.15)' : 'none',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '8px',
                    background: isCompleted ? 'var(--color-amber-tint)' : 'var(--color-bg)',
                    border: `1px solid ${isCompleted ? 'var(--color-gold)' : 'var(--color-border)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    {isCompleted ? (
                      <IconComp size={18} color="var(--color-gold)" />
                    ) : isInProgress ? (
                      <IconComp size={18} color="var(--color-accent)" />
                    ) : (
                      <Lock size={16} color="var(--color-text-secondary)" />
                    )}
                  </div>

                  <span style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '9px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    background: isCompleted ? 'var(--color-amber-tint)' : 'transparent',
                    color: isCompleted ? 'var(--color-gold)' : isInProgress ? 'var(--color-accent)' : 'var(--color-text-secondary)',
                    border: `1px solid ${isCompleted ? 'var(--color-gold)' : 'var(--color-border)'}`,
                    padding: '2px 7px',
                    borderRadius: '4px',
                    letterSpacing: '0.5px',
                  }}>
                    {isCompleted ? 'VERIFIED' : isInProgress ? 'IN PROGRESS' : 'LOCKED'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                  <span style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '9px',
                    color: 'var(--color-text-secondary)',
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                  }}>
                    {ach.category}
                  </span>
                </div>

                <h4 style={{
                  fontSize: '14px',
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontWeight: 700,
                  color: 'var(--color-text-primary)',
                  margin: 0,
                  lineHeight: 1.3,
                }}>
                  {ach.title}
                </h4>

                <p style={{
                  fontSize: '11px',
                  color: 'var(--color-text-secondary)',
                  lineHeight: 1.45,
                  marginTop: '6px',
                  minHeight: '32px',
                }}>
                  {ach.description}
                </p>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', fontFamily: "'JetBrains Mono', monospace", color: 'var(--color-text-secondary)', marginBottom: '4px' }}>
                  <span>PROGRESS</span>
                  <span>{ach.progress} / {ach.target} ({ach.percent}%)</span>
                </div>
                <div className="progress-bar-wrap" style={{ height: '4px', background: 'var(--color-border)' }}>
                  <div
                    className="progress-bar-fill"
                    style={{
                      width: `${ach.percent}%`,
                      background: isCompleted ? 'var(--color-gold)' : isInProgress ? 'var(--color-accent)' : 'var(--color-border)',
                    }}
                  />
                </div>

                {isCompleted && ach.certificate && onViewCertificate && (
                  <button
                    type="button"
                    onClick={() => onViewCertificate(ach.certificate!)}
                    className="button secondary sm"
                    style={{
                      width: '100%',
                      marginTop: '12px',
                      fontSize: '11px',
                      padding: '6px 10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      borderColor: 'var(--color-gold)',
                      color: 'var(--color-gold)',
                      cursor: 'pointer',
                    }}
                  >
                    <Award size={13} />
                    <span>View Certificate</span>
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
