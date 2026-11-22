import type { VaultProgress } from '../../../types/domain';
import { storageService } from '../../../services/storageService';
import { useAuthStore } from '../../../store/authStore';

export interface VaultProgressResult {
  totalPercent: number;
  formattedPercent: string;
  completedCount: number;
  totalActivities: number;
  breakdown: {
    tutorialWatched: { completed: boolean; score: number; max: number };
    originalSolutionOpened: { completed: boolean; score: number; max: number };
    originalLogicCompleted: { completed: boolean; score: number; max: number };
    alternativeSolutionOpened: { completed: boolean; score: number; max: number };
    alternativeLogicCompleted: { completed: boolean; score: number; max: number };
    challenge1Completed: { completed: boolean; score: number; max: number };
    challenge2Completed: { completed: boolean; score: number; max: number };
    rememberingTest: { completed: boolean; score: number; max: number; testScore: number };
  };
}

export function calculateVaultProgress(
  progress: VaultProgress,
  problemIdentifier?: string,
  userId?: string
): VaultProgressResult {
  const currentUserId = userId || useAuthStore.getState().user?.id || 'guest';
  const problemId = progress.problemId || problemIdentifier || '';

  // Retrieve any user-scoped extra progress properties saved locally
  const extraKey = `algostack_progress_extra_${currentUserId}_${problemId}`;
  const localExtra = storageService.getItem<Partial<VaultProgress>>(extraKey, {});

  // 1. Tutorial watched (20%)
  const tutorialWatched = Boolean(progress.problemReview || localExtra.problemReview);
  const tutorialScore = tutorialWatched ? 20 : 0;

  // 2. Original solution opened (10%)
  const originalSolutionOpened = Boolean(
    progress.originalSolutionOpened ||
    localExtra.originalSolutionOpened ||
    progress.logicReview ||
    localExtra.logicReview
  );
  const originalSolutionScore = originalSolutionOpened ? 10 : 0;

  // 3. Original solution logic/walkthrough completed (10%)
  const originalLogicCompleted = Boolean(
    progress.originalLogicCompleted ||
    localExtra.originalLogicCompleted ||
    storageService.getItem(`algostack_vault_${currentUserId}_${problemId}_original_walkthrough`, false)
  );
  const originalLogicScore = originalLogicCompleted ? 10 : 0;

  // 4. Alternative solution opened (10%)
  const alternativeSolutionOpened = Boolean(
    progress.alternativeSolutionOpened ||
    localExtra.alternativeSolutionOpened ||
    progress.notesAdded ||
    localExtra.notesAdded
  );
  const alternativeSolutionScore = alternativeSolutionOpened ? 10 : 0;

  // 5. Alternative solution logic/walkthrough completed (10%)
  const alternativeLogicCompleted = Boolean(
    progress.alternativeLogicCompleted ||
    localExtra.alternativeLogicCompleted ||
    storageService.getItem(`algostack_vault_${currentUserId}_${problemId}_better_walkthrough`, false)
  );
  const alternativeLogicScore = alternativeLogicCompleted ? 10 : 0;

  // 6 & 7. Similar Logic Challenges (10% each, 2 challenges)
  // Check progress flags or check challenges progress saved across languages
  let completedChallengeCount = 0;
  if (progress.challenge1Completed || localExtra.challenge1Completed) {
    completedChallengeCount = Math.max(completedChallengeCount, 1);
  }
  if (progress.challenge2Completed || localExtra.challenge2Completed) {
    completedChallengeCount = Math.max(completedChallengeCount, 2);
  }

  // Also query challenge storage maps for this user and problem
  const languages = ['cpp', 'python', 'java', 'c'];
  const completedIds = new Set<string>();

  for (const lang of languages) {
    const keysToCheck = [
      `procode_challenges_progress_${currentUserId}_${problemId}_${lang}`,
      `procode_challenges_progress_${problemId}_${lang}`,
    ];
    if (problemIdentifier && problemIdentifier !== problemId) {
      keysToCheck.push(`procode_challenges_progress_${currentUserId}_${problemIdentifier}_${lang}`);
      keysToCheck.push(`procode_challenges_progress_${problemIdentifier}_${lang}`);
    }

    for (const key of keysToCheck) {
      const savedMap = storageService.getItem<Record<string, { status?: string }>>(key, {});
      if (savedMap && typeof savedMap === 'object') {
        for (const [id, item] of Object.entries(savedMap)) {
          if (item?.status === 'Completed') {
            completedIds.add(id);
          }
        }
      }
    }
  }

  completedChallengeCount = Math.max(completedChallengeCount, completedIds.size);

  const challenge1Completed = completedChallengeCount >= 1;
  const challenge2Completed = completedChallengeCount >= 2;
  const challenge1Score = challenge1Completed ? 10 : 0;
  const challenge2Score = challenge2Completed ? 10 : 0;

  // 8. Remembering Test: maximum 20%, formula (Test Score / 100) * 20
  let rawTestScore: number | null = null;
  if (typeof progress.testScore === 'number') {
    rawTestScore = progress.testScore;
  } else if (typeof localExtra.testScore === 'number') {
    rawTestScore = localExtra.testScore;
  }

  if (rawTestScore === null) {
    // Check Remembering Test quiz history
    const historyKeys = [
      `algostack_remembering_history_${currentUserId}_${problemId}`,
      `algostack_remembering_history_${problemId}`,
    ];
    if (problemIdentifier && problemIdentifier !== problemId) {
      historyKeys.push(`algostack_remembering_history_${currentUserId}_${problemIdentifier}`);
      historyKeys.push(`algostack_remembering_history_${problemIdentifier}`);
    }

    for (const key of historyKeys) {
      try {
        const stored = localStorage.getItem(key);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const scores = parsed
              .map((r: any) => (typeof r.score === 'number' ? r.score : null))
              .filter((s): s is number => s !== null);
            if (scores.length > 0) {
              rawTestScore = Math.max(...scores);
              break;
            }
          }
        }
      } catch {}
    }
  }

  if (rawTestScore === null) {
    // Check remembering attempts list
    try {
      const attemptsStr = localStorage.getItem('recallhub_remembering_attempts');
      if (attemptsStr) {
        const attempts = JSON.parse(attemptsStr);
        if (Array.isArray(attempts)) {
          const matchingAttempts = attempts.filter(
            (a: any) => a.problemId === problemId || a.problemId === problemIdentifier
          );
          for (const att of matchingAttempts) {
            const match = att.code?.match(/Quiz:\s*(\d+)%/i) || att.code?.match(/:\s*(\d+)%/i) || att.output?.match(/Score:\s*(\d+)/i);
            if (match) {
              const parsedScore = parseInt(match[1], 10);
              if (!isNaN(parsedScore)) {
                rawTestScore = Math.max(rawTestScore ?? 0, parsedScore);
              }
            }
          }
        }
      }
    } catch {}
  }

  const finalTestScore = rawTestScore !== null ? Math.min(100, Math.max(0, rawTestScore)) : 0;
  // Formula: (Test Score / 100) * 20
  const testContribution = (finalTestScore / 100) * 20;

  // Sum all contributions
  const rawTotal =
    tutorialScore +
    originalSolutionScore +
    originalLogicScore +
    alternativeSolutionScore +
    alternativeLogicScore +
    challenge1Score +
    challenge2Score +
    testContribution;

  // Round precisely to 1 decimal place
  const totalPercent = Math.min(100, Math.max(0, Math.round(rawTotal * 10) / 10));
  const formattedPercent = Number.isInteger(totalPercent) ? totalPercent.toString() : totalPercent.toFixed(1);

  // Count completed activities out of 8
  const testCompleted = rawTestScore !== null && rawTestScore > 0;
  const completedActivities = [
    tutorialWatched,
    originalSolutionOpened,
    originalLogicCompleted,
    alternativeSolutionOpened,
    alternativeLogicCompleted,
    challenge1Completed,
    challenge2Completed,
    testCompleted,
  ];
  const completedCount = completedActivities.filter(Boolean).length;

  return {
    totalPercent,
    formattedPercent,
    completedCount,
    totalActivities: 8,
    breakdown: {
      tutorialWatched: { completed: tutorialWatched, score: tutorialScore, max: 20 },
      originalSolutionOpened: { completed: originalSolutionOpened, score: originalSolutionScore, max: 10 },
      originalLogicCompleted: { completed: originalLogicCompleted, score: originalLogicScore, max: 10 },
      alternativeSolutionOpened: { completed: alternativeSolutionOpened, score: alternativeSolutionScore, max: 10 },
      alternativeLogicCompleted: { completed: alternativeLogicCompleted, score: alternativeLogicScore, max: 10 },
      challenge1Completed: { completed: challenge1Completed, score: challenge1Score, max: 10 },
      challenge2Completed: { completed: challenge2Completed, score: challenge2Score, max: 10 },
      rememberingTest: {
        completed: testCompleted,
        score: Math.round(testContribution * 10) / 10,
        max: 20,
        testScore: finalTestScore,
      },
    },
  };
}
