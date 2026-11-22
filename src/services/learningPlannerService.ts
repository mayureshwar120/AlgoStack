import { apiClient } from './apiClient';

export type TopicState =
  | 'Stable'
  | 'Improving'
  | 'Refresh Soon'
  | 'Needs Practice'
  | 'Recall Weak'
  | 'Not Enough Data';

export type KnowledgeStatusCategory =
  | 'Demonstrated strength'
  | 'Improving'
  | 'Needs revision'
  | 'Possible knowledge gap'
  | 'Needs practice'
  | 'Insufficient evidence';

export type RevisionRiskLevel = 'Low' | 'Medium' | 'High';

export interface TopicKnowledgeState {
  topic: string;
  state: TopicState;
  statusCategory?: KnowledgeStatusCategory;
  problemCount: number;
  testedProblemCount?: number;
  solvedCount: number;
  reviewedCount: number;
  activeRevisionCount: number;
  lastRevisionDaysAgo: number | null;
  avgTestScore: number | null;
  latestTestScore?: number | null;
  previousTestScore?: number | null;
  avgChallengeScore: number | null;
  flashcardRecallRate?: number | null;
  riskLevel: RevisionRiskLevel;
  evidenceSummary?: string;
  isLimitedEvidence?: boolean;
}

export interface PatternExposureItem {
  pattern: string;
  count: number;
  percentage: number;
}

export interface MistakeMemoryItem {
  category: string;
  count: number;
  examples: string[];
}

export interface LearningBalance {
  hasActivityData?: boolean;
  problemSolvingPercent: number;
  revisionPercent: number;
  recallTestsPercent: number;
  logicPracticePercent: number;
  summaryExplanation: string;
}

export interface DsaProfileStats {
  problemsSolved: number;
  topicsPracticed: number;
  vaultRevisions: number;
  testsCompleted: number;
  logicChallengesCompleted: number;
  flashcardReviewsCount: number;
  flashcardRecallRate?: number | null;
  lastFlashcardReviewedAt?: string | null;
  currentStreakDays: number;
  bestStreakDays?: number;
}

export interface ConfidenceComparison {
  userConfidence: string;
  observedRecallScore: number | null;
  mismatchDetected: boolean;
  message: string;
}

export interface RevisionDueProblem {
  problemId: string;
  title: string;
  slug: string;
  difficulty: string;
  tags: string[];
  reason: 'Unrevised' | 'Recall Decay' | 'Scheduled Refresh';
  daysSinceRevision: number | null;
  avgScore: number | null;
}

export interface StructuredLearningProfile {
  userId: string;
  currentlyStudying: string;
  confidenceLevel: string;
  focusToday: string;
  dailyTimeBudgetMinutes: number;
  topicsStudied: string[];
  struggleAreas: string[];
  excludedTopics: string[];
  lastCheckInAt: string | null;
  stats: DsaProfileStats;
  learningBalance: LearningBalance;
  topicStates: TopicKnowledgeState[];
  patternExposure: PatternExposureItem[];
  repeatedMistakes: MistakeMemoryItem[];
  confidenceComparison: ConfidenceComparison;
  revisionsDue: RevisionDueProblem[];
  recentProblems: Array<{
    id: string;
    slug: string;
    title: string;
    difficulty: string;
    tags: string[];
    openCount: number;
    reviewCount: number;
    activeRevisionCount: number;
    lastActiveRevisionAt: string | null;
    daysSinceRevision?: number | null;
    avgTestScore: number | null;
    latestTestScore?: number | null;
    effectiveScore?: number | null;
    isImproving?: boolean;
    statusCategory?: KnowledgeStatusCategory;
    evidenceSummary?: string;
  }>;
}

export interface DailyMissionStep {
  id: string;
  stepNumber: number;
  type: 'VAULT_REVIEW' | 'REMEMBERING_TEST' | 'LOGIC_CHALLENGE';
  title: string;
  problemId: string;
  problemTitle: string;
  problemSlug: string;
  sectionId: string;
  durationMinutes: number;
  completed: boolean;
}

export interface RecommendationCard {
  topic: string;
  headline: string;
  synopsis: string;
  problemId: string;
  problemTitle: string;
  problemSlug: string;
  recommendedDurationMinutes: number;
  reasons: string[];
  targetSection: string;
}

export interface NowNextReview {
  now: {
    title: string;
    topic: string;
    problemId: string;
    problemSlug: string;
    durationMinutes: number;
    reason: string;
  };
  next: {
    title: string;
    topic: string;
    problemId: string;
    problemSlug: string;
    durationMinutes: number;
    reason: string;
  };
  reviewSoon: {
    title: string;
    topic: string;
    problemId: string;
    problemSlug: string;
    durationMinutes: number;
    reason: string;
  };
}

export interface StudyPlanResponse {
  heroRecommendation: RecommendationCard;
  todayMission: {
    durationMinutes: number;
    progressPercent: number;
    isCompleted: boolean;
    steps: DailyMissionStep[];
  };
  nowNextReview: NowNextReview;
  confidenceInsight: string | null;
  generatedAt: string;
}

export interface StrugglingDiagnosticDimension {
  name: string;
  status: 'Good' | 'Fair' | 'Weak' | 'Insufficient Evidence';
  score: number | null;
  evidence: string;
  hasData?: boolean;
}

export interface StrugglingDiagnostic {
  topicOrProblem: string;
  overallScore: number;
  summary: string;
  dimensions: {
    implementation: StrugglingDiagnosticDimension;
    conceptRecall: StrugglingDiagnosticDimension;
    problemRecognition: StrugglingDiagnosticDimension;
    logicExplanation: StrugglingDiagnosticDimension;
    revisionFrequency: StrugglingDiagnosticDimension;
  };
  recommendedAction: string;
}

export interface CheckInPayload {
  currentlyStudying: string;
  confidenceLevel: string;
  focusToday: string;
  dailyTimeBudgetMinutes: number;
}

export interface StudyPreferencesPayload {
  currentlyStudying?: string;
  confidenceLevel?: string;
  focusToday?: string;
  dailyTimeBudgetMinutes?: number;
  topicsStudied?: string[];
  struggleAreas?: string[];
  excludedTopics?: string[];
  goalNotes?: string;
}

export interface RecommendationFeedbackPayload {
  recommendationTopic: string;
  problemId?: string;
  reason:
    | "I'm currently studying something else"
    | 'I already know this'
    | "I don't have enough time"
    | 'I want something harder'
    | 'I want something easier'
    | 'Other';
  customNotes?: string;
}

export interface LogActivityPayload {
  problemId?: string;
  activityType:
    | 'PROBLEM_OPENED'
    | 'PROBLEM_REVIEWED'
    | 'SOLUTION_VIEWED'
    | 'AI_LOGIC_VIEWED'
    | 'ALTERNATIVE_SOLUTION_VIEWED'
    | 'REMEMBERING_TEST_STARTED'
    | 'REMEMBERING_TEST_COMPLETED'
    | 'CHALLENGE_STARTED'
    | 'CHALLENGE_COMPLETED'
    | 'FLASHCARD_REVIEWED'
    | 'STUDY_SESSION_STARTED'
    | 'STUDY_SESSION_COMPLETED'
    | 'RECOMMENDATION_ACCEPTED'
    | 'RECOMMENDATION_SKIPPED'
    | 'RECOMMENDATION_REJECTED';
  activityLevel?: 1 | 2 | 3;
  metadata?: Record<string, any>;
}

export type AchievementState = 'LOCKED' | 'IN_PROGRESS' | 'COMPLETED';

export interface AchievementCertificate {
  certificateId: string;
  achievementKey: string;
  achievementTitle: string;
  achievementDescription: string;
  certificateTitle: string;
  recipientName: string;
  completedAt: string;
  verificationSeal: 'ALGOSTACK VERIFIED';
}

export interface UserAchievementItem {
  key: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  state: AchievementState;
  progress: number;
  target: number;
  percent: number;
  unlockedAt: string | null;
  certificate: AchievementCertificate | null;
}

export interface DashboardOverviewResponse {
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
    bestStreakDays?: number;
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
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const learningPlannerService = {
  async getDashboardOverview(): Promise<DashboardOverviewResponse> {
    const res = await apiClient<ApiResponse<DashboardOverviewResponse>>('/learning/dashboard-overview');
    return res.data;
  },

  async getStudyPlan(forceRefresh = false): Promise<StudyPlanResponse> {
    const res = await apiClient<ApiResponse<StudyPlanResponse>>(
      `/learning/plan${forceRefresh ? '?refresh=true' : ''}`
    );
    return res.data;
  },

  async refreshStudyPlan(): Promise<StudyPlanResponse> {
    const res = await apiClient<ApiResponse<StudyPlanResponse>>('/learning/plan/refresh', {
      method: 'POST',
    });
    return res.data;
  },

  async getLearningProfile(): Promise<StructuredLearningProfile> {
    const res = await apiClient<ApiResponse<StructuredLearningProfile>>('/learning/profile');
    return res.data;
  },

  async getPreferences(): Promise<StudyPreferencesPayload> {
    const res = await apiClient<ApiResponse<StudyPreferencesPayload>>('/learning/preferences');
    return res.data;
  },

  async updatePreferences(payload: StudyPreferencesPayload): Promise<StudyPreferencesPayload> {
    const res = await apiClient<ApiResponse<StudyPreferencesPayload>>('/learning/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async submitCheckIn(payload: CheckInPayload): Promise<StudyPreferencesPayload> {
    const res = await apiClient<ApiResponse<StudyPreferencesPayload>>('/learning/check-in', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async recordFeedback(payload: RecommendationFeedbackPayload): Promise<{ success: boolean; message: string }> {
    const res = await apiClient<ApiResponse<{ success: boolean; message: string }>>('/learning/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async logActivity(payload: LogActivityPayload): Promise<void> {
    try {
      await apiClient('/learning/activity', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.warn('Failed to log learning activity:', err);
    }
  },

  async diagnoseStruggling(topicOrProblem: string): Promise<StrugglingDiagnostic> {
    const res = await apiClient<ApiResponse<StrugglingDiagnostic>>(
      `/learning/struggling-analysis?topic=${encodeURIComponent(topicOrProblem)}`
    );
    return res.data;
  },
};
