import { useState, useEffect, useCallback } from 'react';
import {
  learningPlannerService,
  type StudyPlanResponse,
  type StructuredLearningProfile,
  type DailyMissionStep,
  type CheckInPayload,
  type StudyPreferencesPayload,
  type RecommendationFeedbackPayload,
  type StrugglingDiagnostic,
} from '../../../services/learningPlannerService';
import { useAuthStore } from '../../../store/authStore';

export function useStudyPlanner() {
  const [plan, setPlan] = useState<StudyPlanResponse | null>(null);
  const [profile, setProfile] = useState<StructuredLearningProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modals state
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [isTeachModalOpen, setIsTeachModalOpen] = useState(false);
  const [isWhyThisOpen, setIsWhyThisOpen] = useState(false);
  const [isNotNowOpen, setIsNotNowOpen] = useState(false);
  const [isWhyStrugglingOpen, setIsWhyStrugglingOpen] = useState(false);

  // Diagnostic state
  const [diagnostic, setDiagnostic] = useState<StrugglingDiagnostic | null>(null);
  const [diagnosticLoading, setDiagnosticLoading] = useState(false);

  const { user } = useAuthStore();
  const userId = user?.id || '';
  const missionStorageKey = userId ? `algostack_mission_progress_${userId}` : 'algostack_mission_progress';
  const goalTargetKey = userId ? `algostack_daily_goal_target_${userId}` : 'algostack_daily_goal_target';

  // Daily Goal target management
  const [dailyGoalTarget, setDailyGoalTarget] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(goalTargetKey);
      if (saved) {
        const num = parseInt(saved, 10);
        if (!isNaN(num) && num > 0) return num;
      }
    } catch {
      // Ignored
    }
    return 3;
  });

  const updateDailyGoalTarget = (newTarget: number) => {
    try {
      localStorage.setItem(goalTargetKey, String(newTarget));
    } catch {
      // Ignored
    }
    setDailyGoalTarget(newTarget);
  };

  // Load mission progress from local storage
  const getStoredMissionProgress = useCallback((): Record<string, boolean> => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const saved = localStorage.getItem(missionStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.date === today && parsed.completedSteps) {
          return parsed.completedSteps;
        }
      }
    } catch {
      // Ignored
    }
    return {};
  }, [missionStorageKey]);

  const saveMissionProgress = (stepsMap: Record<string, boolean>) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      localStorage.setItem(
        missionStorageKey,
        JSON.stringify({ date: today, completedSteps: stepsMap })
      );
    } catch {
      // Ignored
    }
  };

  // Initial Data Fetch
  const loadData = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const [planData, profileData] = await Promise.all([
        learningPlannerService.getStudyPlan(forceRefresh),
        learningPlannerService.getLearningProfile(),
      ]);

      // Overlay saved mission progress onto plan
      const savedProgress = getStoredMissionProgress();
      if (planData && planData.todayMission && planData.todayMission.steps) {
        const updatedSteps = planData.todayMission.steps.map((s: DailyMissionStep) => ({
          ...s,
          completed: savedProgress[s.id] ?? s.completed,
        }));
        const completedCount = updatedSteps.filter((s) => s.completed).length;
        const progressPercent = Math.round((completedCount / updatedSteps.length) * 100);

        planData.todayMission.steps = updatedSteps;
        planData.todayMission.progressPercent = progressPercent;
        planData.todayMission.isCompleted = progressPercent === 100;
      }

      setPlan(planData);
      setProfile(profileData);
    } catch (err: any) {
      console.error('Failed to load study planner data:', err);
      setError(err?.message || 'Could not load DSA Study Planner data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [getStoredMissionProgress]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Actions
  const refreshPlan = async () => {
    try {
      setRefreshing(true);
      const newPlan = await learningPlannerService.refreshStudyPlan();
      const profileData = await learningPlannerService.getLearningProfile();
      setPlan(newPlan);
      setProfile(profileData);
    } catch (err: any) {
      console.error('Failed to regenerate plan:', err);
    } finally {
      setRefreshing(false);
    }
  };

  const toggleMissionStep = (stepId: string) => {
    if (!plan || !plan.todayMission) return;

    const savedProgress = getStoredMissionProgress();
    const currentCompleted = savedProgress[stepId] ?? false;
    const nextCompleted = !currentCompleted;
    savedProgress[stepId] = nextCompleted;
    saveMissionProgress(savedProgress);

    const updatedSteps = plan.todayMission.steps.map((s) =>
      s.id === stepId ? { ...s, completed: nextCompleted } : s
    );

    const completedCount = updatedSteps.filter((s) => s.completed).length;
    const progressPercent = Math.round((completedCount / updatedSteps.length) * 100);

    setPlan({
      ...plan,
      todayMission: {
        ...plan.todayMission,
        steps: updatedSteps,
        progressPercent,
        isCompleted: progressPercent === 100,
      },
    });

    if (nextCompleted) {
      void learningPlannerService.logActivity({
        activityType: 'STUDY_SESSION_COMPLETED',
        activityLevel: 3,
        metadata: { stepId },
      });
    }
  };

  const submitCheckIn = async (payload: CheckInPayload) => {
    try {
      await learningPlannerService.submitCheckIn(payload);
      setIsCheckInOpen(false);
      await loadData(true);
    } catch (err: any) {
      console.error('Failed to submit check-in:', err);
    }
  };

  const updatePreferences = async (payload: StudyPreferencesPayload) => {
    try {
      await learningPlannerService.updatePreferences(payload);
      setIsTeachModalOpen(false);
      await loadData(true);
    } catch (err: any) {
      console.error('Failed to update study preferences:', err);
    }
  };

  const submitNotNowFeedback = async (payload: RecommendationFeedbackPayload) => {
    try {
      await learningPlannerService.recordFeedback(payload);
      setIsNotNowOpen(false);
      await refreshPlan();
    } catch (err: any) {
      console.error('Failed to record not now feedback:', err);
    }
  };

  const loadStrugglingDiagnostic = async (topicOrProblem: string) => {
    try {
      setDiagnosticLoading(true);
      const res = await learningPlannerService.diagnoseStruggling(topicOrProblem);
      setDiagnostic(res);
    } catch (err: any) {
      console.error('Failed to load struggling diagnostic:', err);
    } finally {
      setDiagnosticLoading(false);
    }
  };

  const completedGoalsCount = plan?.todayMission?.steps?.filter((s) => s.completed).length || 0;
  const dailyGoal = {
    target: dailyGoalTarget,
    current: completedGoalsCount,
    percent: Math.min(100, Math.round((completedGoalsCount / (dailyGoalTarget || 1)) * 100)),
  };

  return {
    plan,
    profile,
    loading,
    refreshing,
    error,
    isCheckInOpen,
    setIsCheckInOpen,
    isTeachModalOpen,
    setIsTeachModalOpen,
    isWhyThisOpen,
    setIsWhyThisOpen,
    isNotNowOpen,
    setIsNotNowOpen,
    isWhyStrugglingOpen,
    setIsWhyStrugglingOpen,
    diagnostic,
    diagnosticLoading,
    dailyGoal,
    updateDailyGoalTarget,
    refreshPlan,
    toggleMissionStep,
    submitCheckIn,
    updatePreferences,
    submitNotNowFeedback,
    loadStrugglingDiagnostic,
  };
}
