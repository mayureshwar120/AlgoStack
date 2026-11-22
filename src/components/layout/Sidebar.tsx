import { useState, useEffect, useCallback } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Award,
  BrainCircuit,
  Database,
  Gamepad2,
  LayoutDashboard,
  User,
  Zap,
  Flame,
  Trophy,
} from 'lucide-react';
import { AlgoStackLogo } from '../ui/AlgoStackLogo';
import { learningPlannerService } from '../../services/learningPlannerService';
import { useAuthStore } from '../../store/authStore';
import { calculateLocalStreak, formatDateInTimezone } from '../../utils/streakCalculator';

const groups = [
  {
    label: 'Main',
    items: [
      { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
      { name: 'Problem Import', icon: Zap, path: '/import' },
      { name: 'Knowledge Vault', icon: Database, path: '/vault' },
      { name: 'Learning Engine', icon: BrainCircuit, path: '/learning-engine' },
    ],
  },
  {
    label: 'Practice',
    items: [
      { name: 'Playground', icon: Gamepad2, path: '/playground' },
      { name: 'Flashcards', icon: Award, path: '/flashcards' },
    ],
  },
];

export function Sidebar() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    currentStreak: 0,
    bestStreak: 0,
    weeklyProgress: [false, false, false, false, false, false, false] as boolean[],
    mastery: 0
  });

  const syncSidebarStats = useCallback(async () => {
    const local = calculateLocalStreak(user?.id);

    try {
      const overview = await learningPlannerService.getDashboardOverview();
      if (overview?.stats) {
        const activityDateSet = new Set(
          (overview.weeklyActivity || [])
            .filter((w) => w.count > 0)
            .map((w) => w.date)
        );

        const now = new Date();
        const currentDayOfWeek = now.getDay();
        const mondayOffset = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;

        const weeklyProgress = Array.from({ length: 7 }).map((_, i) => {
          const d = new Date(now);
          d.setDate(d.getDate() + mondayOffset + i);
          const dateStr = formatDateInTimezone(d);
          return activityDateSet.has(dateStr) || local.weeklyProgress[i];
        });

        setStats({
          currentStreak: overview.stats.currentStreakDays,
          bestStreak: overview.stats.bestStreakDays ?? Math.max(overview.stats.currentStreakDays, local.bestStreak),
          weeklyProgress,
          mastery: overview.stats.masteryPercent,
        });
        return;
      }
    } catch {
      // Unauthenticated or offline fallback
    }

    setStats((prev) => ({
      ...prev,
      currentStreak: local.currentStreak,
      bestStreak: local.bestStreak,
      weeklyProgress: local.weeklyProgress,
    }));
  }, [user?.id]);

  useEffect(() => {
    syncSidebarStats();

    const handleMasteryUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<number>;
      if (typeof customEvent.detail === 'number') {
        setStats((prev) => ({ ...prev, mastery: customEvent.detail }));
      }
      syncSidebarStats();
    };

    window.addEventListener('algostack_mastery_updated', handleMasteryUpdate);
    window.addEventListener('local-storage-update', syncSidebarStats);
    window.addEventListener('storage', syncSidebarStats);

    return () => {
      window.removeEventListener('algostack_mastery_updated', handleMasteryUpdate);
      window.removeEventListener('local-storage-update', syncSidebarStats);
      window.removeEventListener('storage', syncSidebarStats);
    };
  }, [syncSidebarStats, location.pathname]);

  return (
    <aside className="sidebar">
      <NavLink to="/dashboard" className="brand" style={{ padding: '0 var(--space-xs) var(--space-md)', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
        <AlgoStackLogo size={110} />
      </NavLink>
      <nav className="sidebar-nav">
        {groups.map((group) => (
          <section key={group.label}>
            <p className="nav-group">{group.label}</p>
            {group.items.map((item) => (
              <NavLink key={item.path} to={item.path} end={item.path === '/dashboard'} className="nav-link">
                <item.icon size={20} strokeWidth={2} />
                <span>{item.name}</span>
              </NavLink>
            ))}
          </section>
        ))}
      </nav>

      {/* Daily Streak Card Widget */}
      <div style={{
        margin: 'var(--space-xs) var(--space-sm) var(--space-xs)',
        padding: '10px 12px',
        background: 'var(--sidebar-inner-bg)',
        border: '1px solid var(--sidebar-border)',
        borderRadius: 'var(--radius-md)',
        display: 'flex',
        flexDirection: 'column',
        gap: '2px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Flame size={14} color="var(--sidebar-accent)" strokeWidth={2} />
            <span style={{ 
              fontSize: '9px', 
              fontWeight: 700, 
              color: 'var(--sidebar-text-secondary)', 
              textTransform: 'uppercase', 
              letterSpacing: '0.08em' 
            }}>
              Daily Streak
            </span>
          </div>
          <span style={{ fontSize: '9px', fontWeight: 600, color: 'var(--sidebar-text-secondary)' }}>
            Best: {stats.bestStreak}
          </span>
        </div>
        <strong style={{ fontSize: '18px', fontWeight: 800, color: 'var(--sidebar-text-primary)', marginTop: '0px' }}>
          {stats.currentStreak} Days
        </strong>
        {/* 7-dot weekly completion tracker */}
        <div style={{ display: 'flex', gap: '5px', marginTop: '4px' }}>
          {stats.weeklyProgress.map((done, i) => (
            <div
              key={i}
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: done ? 'var(--sidebar-text-primary)' : 'transparent',
                border: `1px solid ${done ? 'var(--sidebar-text-primary)' : 'var(--sidebar-border)'}`
              }}
              title={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}
            />
          ))}
        </div>
      </div>

      {/* Overall Mastery Card Widget */}
      <div style={{
        margin: '0 var(--space-sm) var(--space-xs)',
        padding: '10px 12px',
        background: 'var(--sidebar-inner-bg)',
        border: '1px solid var(--sidebar-border)',
        borderRadius: 'var(--radius-md)',
        display: 'flex',
        flexDirection: 'column',
        gap: '2px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Trophy size={14} color="var(--sidebar-accent)" strokeWidth={2} />
            <span style={{ 
              fontSize: '9px', 
              fontWeight: 700, 
              color: 'var(--sidebar-text-secondary)', 
              textTransform: 'uppercase', 
              letterSpacing: '0.08em' 
            }}>
              Overall Mastery
            </span>
          </div>
        </div>
        <strong style={{ fontSize: '18px', fontWeight: 800, color: 'var(--sidebar-text-primary)', marginTop: '0px' }}>
          {stats.mastery}%
        </strong>
        {/* Mastery Progress Bar */}
        <div style={{ 
          width: '100%', 
          height: '4px', 
          background: 'var(--sidebar-border)', 
          borderRadius: 'var(--radius-full)', 
          overflow: 'hidden', 
          marginTop: '4px' 
        }}>
          <div style={{ width: `${stats.mastery}%`, height: '100%', background: 'var(--sidebar-text-primary)' }} />
        </div>
      </div>

      <div className="sidebar-footer">
        <p className="nav-group" style={{ margin: '0 0 var(--space-2xs) 12px' }}>Account</p>
        <NavLink to="/account" className="nav-link">
          <User size={18} strokeWidth={2} />
          <span>Account</span>
        </NavLink>
      </div>
    </aside>
  );
}
