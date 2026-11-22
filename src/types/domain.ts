export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type ProblemStatus = 'Draft' | 'Not Started' | 'In Progress' | 'Solved' | 'Needs Review' | 'Imported';
export type ProblemStatusApi = 'Draft' | 'Not_Started' | 'In_Progress' | 'Solved' | 'Needs_Review';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  provider?: 'email' | 'github' | 'google';
}

export interface Problem {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  status: ProblemStatus;
  acceptanceRate: number;
  description: string;
  constraints: string[];
  relatedProblemIds: string[];
  sourceUrl: string;
}

export interface SolutionExplanation {
  label: 'Brute Force' | 'Better' | 'Optimal' | 'Alternative' | string;
  approach: string;
  steps: string[];
  timeComplexity: string;
  spaceComplexity: string;
  code?: string;
}

export type CodeLanguage = 'Python' | 'Java' | 'C++' | 'JavaScript';

export type VaultLanguage = 'cpp' | 'python' | 'c' | 'java';

export interface UserSolution {
  id: string;
  problemId: string;
  userId?: string;
  sourceCode: string;
  language: CodeLanguage | string;
  submissionDate: string;
  importedFromLeetcode: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CodeSnippet {
  language: CodeLanguage;
  code: string;
}

export interface LineExplanation {
  line: string;
  why: string;
  what: string;
}

export interface DryRunStep {
  label: string;
  state: string;
  explanation: string;
}

export interface SolutionLesson {
  codeSnippets: CodeSnippet[];
  lineExplanations: LineExplanation[];
  dryRun: {
    input: string;
    steps: DryRunStep[];
  };
  timeline: DryRunStep[];
  complexityBreakdown: {
    time: string;
    space: string;
  };
  patternRecognition: {
    pattern: string;
    whenToUse: string[];
  };
  variations: string[];
}

export interface YouTubeVideo {
  id: string;
  title: string;
  thumbnailUrl: string;
  channelName: string;
  url: string;
}

export interface SimilarQuestion {
  id: string;
  title: string;
  description: string;
  logic: string;
  starterCode?: string;
}

export interface OriginalSolution {
  code?: string;
  logic: string;
  timeComplexity: string;
  spaceComplexity: string;
}

export interface AlternativeSolution {
  type: 'better' | 'alternative' | 'none';
  code: string;
  logic: string;
  steps?: string[];
  timeComplexity: string;
  spaceComplexity: string;
}

export interface ProblemStatementData {
  title: string;
  difficulty: Difficulty | string;
  description: string;
  constraints: string[];
  example: {
    input: string;
    output: string;
    explanation: string;
  };
  sourceUrl?: string;
}

export interface ProblemIntelligence {
  problemId: string;
  generatedBy: 'seed' | 'ai';
  generatedAt: string;
  cacheKey: string;
  stale: boolean;
  coreIdea: {
    mainPattern: string;
    intuition: string;
    keyInsight: string;
  };
  solutionHub: SolutionExplanation[];
  commonMistakes: string[];
  interviewTips: string[];
  youtubeVideos?: YouTubeVideo[];
  similarQuestions?: SimilarQuestion[];
  descriptionData?: {
    problemStatement: string;
    constraints?: string[];
    example: {
      input: string;
      output: string;
      explanation: string;
    };
  };
  recommendedTutorial?: YouTubeVideo & { 
    explanation: string;
    scoreAtRecommendation?: number;
    positionAtRecommendation?: number;
    query?: string;
  };
  originalSolution?: OriginalSolution;
  alternativeSolution?: AlternativeSolution;
}

export interface Note {
  id: string;
  problemId: string;
  type: 'personal' | 'future-me';
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface VaultProgress {
  problemId: string;
  status?: ProblemStatus | ProblemStatusApi;
  language: VaultLanguage;
  problemReview: boolean;
  logicReview: boolean;
  originalSolutionOpened?: boolean;
  originalLogicCompleted?: boolean;
  alternativeSolutionOpened?: boolean;
  alternativeLogicCompleted?: boolean;
  challenge1Completed?: boolean;
  challenge2Completed?: boolean;
  testScore?: number;
  rememberingTest: boolean;
  notesAdded: boolean;
  testDraftCode?: string;
  testDurationSeconds?: number;
  testCompletedAt?: string;
  updatedAt: string;
}

export interface RememberingTestAttempt {
  problemId: string;
  code: string;
  language: VaultLanguage;
  durationSeconds: number;
  completedAt: string;
}

export interface RememberingQuizQuestion {
  id: number;
  question: string;
  options: string[];
}

export interface RememberingQuizResponse {
  quizId: string;
  difficulty: string;
  questions: RememberingQuizQuestion[];
}

export interface RememberingQuizReviewQuestion {
  id: number;
  question: string;
  options: string[];
  userAnswer: number;
  correctAnswer: number;
  isCorrect: boolean;
  explanation: string;
}

export interface RememberingQuizSubmitResult {
  quizId: string;
  difficulty: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  questions: RememberingQuizReviewQuestion[];
}

export interface VaultContent {
  originalCode: string;
  originalLanguage: VaultLanguage;
  originalApproach?: SolutionExplanation;
  betterCode?: string;
  betterLanguage?: VaultLanguage;
  betterApproach?: SolutionExplanation;
  betterLogicPoints?: string[];
  isBetter?: boolean;
  originalSolution?: OriginalSolution;
  alternativeSolution?: AlternativeSolution;
}
export interface ProblemImport {
  id: string;
  url: string;
  slug: string;
  title: string;
  language: string;
  code: string;
  notes?: string;
  tags: string[];
  difficulty: string;
  importedAt: string;
  lastEdited: string;
  version: number;
  status: 'Imported' | 'Processing' | 'Generated' | 'Failed';
}

export interface TrackVideo {
  id: string;
  title: string;
  url: string;
  status: 'Not Started' | 'In Progress' | 'Completed';
  duration?: string; // Standard duration representation if available
  playlistContextUrl: string; // The URL preserving list= parameter
}

export interface LearningTrack {
  id: string;
  title: string;
  thumbnailUrl: string;
  totalVideos: number;
  videos: TrackVideo[];
  importedAt: string;
  lastVideoId?: string; // Holds last opened or watched video ID
  notes?: string;
}

export interface StudyStatistics {
  todaySeconds: number;
  weeklySeconds: number;
  totalHours: number;
  lastUpdatedDate: string; // YYYY-MM-DD to detect daily reset
}

export type AchievementRequirementType = 'tracksCount' | 'completedVideosCount' | 'finishedTracksCount' | 'totalStudyHours';

export interface AchievementConfig {
  id: string;
  title: string;
  description: string;
  requirementType: AchievementRequirementType;
  threshold: number;
}

export interface LearningAchievement {
  id: string;
  unlockedAt: string;
}
