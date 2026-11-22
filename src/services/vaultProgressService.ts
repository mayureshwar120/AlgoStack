import type {
  RememberingQuizResponse,
  RememberingQuizSubmitResult,
  RememberingTestAttempt,
  VaultLanguage,
  VaultProgress,
} from '../types/domain';
import { DEFAULT_VAULT_LANGUAGE } from '../features/vault/utils/language';
import { apiClient } from './apiClient';
import { storageService } from './storageService';
import { useAuthStore } from '../store/authStore';

const PROGRESS_KEY = 'recallhub_vault_progress';
const ATTEMPTS_KEY = 'recallhub_remembering_attempts';

type ProgressApiResponse =
  | VaultProgress
  | { data?: VaultProgress | { progress?: VaultProgress } };

function unwrapProgress(response: ProgressApiResponse): VaultProgress {
  if ('data' in response && response.data) {
    if ('progress' in response.data && response.data.progress) {
      return response.data.progress;
    }

    return response.data as VaultProgress;
  }

  return response as VaultProgress;
}

function defaultProgress(problemId: string): VaultProgress {
  return {
    problemId,
    language: DEFAULT_VAULT_LANGUAGE,
    problemReview: false,
    logicReview: false,
    rememberingTest: false,
    notesAdded: false,
    updatedAt: new Date().toISOString(),
  };
}

export const vaultProgressService = {
  async getProgress(problemId: string): Promise<VaultProgress> {
    const userId = useAuthStore.getState().user?.id || 'guest';
    const extraKey = `algostack_progress_extra_${userId}_${problemId}`;
    const localExtra = storageService.getItem<Partial<VaultProgress>>(extraKey, {});

    let base: VaultProgress;
    try {
      const response = await apiClient<ProgressApiResponse>(`/problems/${problemId}/vault-progress`);
      base = unwrapProgress(response);
    } catch {
      const items = storageService.getItem<VaultProgress[]>(PROGRESS_KEY, []);
      base = items.find((item) => item.problemId === problemId) ?? defaultProgress(problemId);
    }
    return { ...base, ...localExtra };
  },

  async updateProgress(
    problemId: string,
    patch: Partial<Omit<VaultProgress, 'problemId' | 'updatedAt'>>,
  ): Promise<VaultProgress> {
    const userId = useAuthStore.getState().user?.id || 'guest';
    const extraKey = `algostack_progress_extra_${userId}_${problemId}`;
    const currentExtra = storageService.getItem<Partial<VaultProgress>>(extraKey, {});
    const nextExtra = { ...currentExtra, ...patch };
    storageService.setItem(extraKey, nextExtra);

    const current = await this.getProgress(problemId);
    const next: VaultProgress = {
      ...current,
      ...patch,
      problemId,
      updatedAt: new Date().toISOString(),
    };

    try {
      const response = await apiClient<ProgressApiResponse>(`/problems/${problemId}/vault-progress`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      const saved = unwrapProgress(response);
      const merged = { ...next, ...saved, ...nextExtra };
      storageService.upsertListItem(PROGRESS_KEY, 'problemId', merged);
      return merged;
    } catch {
      storageService.upsertListItem(PROGRESS_KEY, 'problemId', next);
      return next;
    }
  },

  async saveLanguage(problemId: string, language: VaultLanguage): Promise<VaultProgress> {
    return this.updateProgress(problemId, { language });
  },

  async saveTestDraft(problemId: string, testDraftCode: string): Promise<VaultProgress> {
    return this.updateProgress(problemId, { testDraftCode });
  },

  async completeRememberingTest(
    problemId: string,
    attempt: Omit<RememberingTestAttempt, 'problemId' | 'completedAt'> & { completedAt?: string; score?: number },
  ): Promise<VaultProgress> {
    const completedAt = attempt.completedAt ?? new Date().toISOString();
    const savedAttempt: RememberingTestAttempt = {
      problemId,
      code: attempt.code,
      language: attempt.language,
      durationSeconds: attempt.durationSeconds,
      completedAt,
    };

    try {
      const response = await apiClient<ProgressApiResponse>(`/problems/${problemId}/remembering-test`, {
        method: 'POST',
        body: JSON.stringify(savedAttempt),
      });
      const saved = unwrapProgress(response);
      storageService.upsertListItem(PROGRESS_KEY, 'problemId', saved);
    } catch {
      storageService.upsertListItem(ATTEMPTS_KEY, 'problemId', savedAttempt);
    }

    return this.updateProgress(problemId, {
      status: 'Solved',
      rememberingTest: true,
      testDraftCode: attempt.code,
      testDurationSeconds: attempt.durationSeconds,
      testCompletedAt: completedAt,
      ...(attempt.score !== undefined ? { testScore: attempt.score } : {}),
    });
  },

  async getRememberingQuiz(
    problemId: string,
    difficulty: string = 'Moderate',
    options?: { isNewTest?: boolean; testNumber?: number; excludeQuestions?: string[] }
  ): Promise<RememberingQuizResponse> {
    let response: any;
    if (options?.isNewTest) {
      response = await apiClient<any>(
        `/problems/${problemId}/remembering-test/quiz`,
        {
          method: 'POST',
          body: JSON.stringify({
            difficulty,
            isNewTest: true,
            testNumber: options.testNumber,
            excludeQuestions: options.excludeQuestions || [],
          }),
        }
      );
    } else {
      response = await apiClient<any>(
        `/problems/${problemId}/remembering-test/quiz?difficulty=${encodeURIComponent(difficulty)}`
      );
    }
    if (response && response.data) {
      return response.data as RememberingQuizResponse;
    }
    return response as RememberingQuizResponse;
  },

  async submitRememberingQuiz(
    problemId: string,
    payload: { quizId: string; answers: number[]; durationSeconds: number },
  ): Promise<RememberingQuizSubmitResult> {
    const response = await apiClient<any>(
      `/problems/${problemId}/remembering-test/quiz/submit`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    if (response && response.data) {
      return response.data as RememberingQuizSubmitResult;
    }
    return response as RememberingQuizSubmitResult;
  },
};
