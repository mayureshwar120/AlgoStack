import { useEffect, useState, useCallback } from 'react';
import { learningPlannerService } from '../../../services/learningPlannerService';
import type { DashboardOverviewResponse, UserAchievementItem } from '../../../services/learningPlannerService';
import { calculateLocalStreak } from '../../../utils/streakCalculator';

export interface DashboardData {
  user: {
    id: string;
    name: string;
    email: string;
  };
  stats: {
    solvedCount: number;
    problemsCount: number;
    revisionDueCount: number;
    currentStreakDays: number;
    masteryPercent: number;
    testsCompleted: number;
    challengesCompleted: number;
    vaultRevisions: number;
  };
  weeklyActivity: Array<{
    day: string;
    date: string;
    count: number;
  }>;
  recentActivity: Array<{
    type: 'problem_solved' | 'test_completed' | 'challenge_completed' | 'vault_revision' | 'note';
    date: string;
    problemTitle: string;
    summary: string;
    score?: number | null;
  }>;
  continueProblem: {
    id: string;
    title: string;
    slug: string;
    difficulty: string;
    tags: string[];
  } | null;
  achievements: UserAchievementItem[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const defaultStats = {
  solvedCount: 0,
  problemsCount: 0,
  revisionDueCount: 0,
  currentStreakDays: 0,
  masteryPercent: 0,
  testsCompleted: 0,
  challengesCompleted: 0,
  vaultRevisions: 0,
};

export function useDashboardData(): DashboardData {
  const [data, setData] = useState<DashboardOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const overview = await learningPlannerService.getDashboardOverview();
      setData(overview);
      if (overview?.stats?.masteryPercent !== undefined) {
        window.dispatchEvent(
          new CustomEvent('algostack_mastery_updated', { detail: overview.stats.masteryPercent })
        );
      }
    } catch (err) {
      console.error('Failed to load dashboard overview:', err);
      setError(err instanceof Error ? err.message : 'Failed to load dashboard overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const localStreak = calculateLocalStreak(data?.user?.id);
  const effectiveStats = data?.stats || {
    ...defaultStats,
    currentStreakDays: localStreak.currentStreak,
  };

  return {
    user: data?.user || { id: '', name: 'Explorer', email: '' },
    stats: effectiveStats,
    weeklyActivity: data?.weeklyActivity || [],
    recentActivity: data?.recentActivity || [],
    continueProblem: data?.continueProblem || null,
    achievements: data?.achievements || [],
    loading,
    error,
    refetch: fetchOverview,
  };
}
