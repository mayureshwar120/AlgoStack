import type { UserSolution } from '../types/domain';
import { apiClient } from './apiClient';

interface SolutionApiResponse {
  success: boolean;
  data?: UserSolution;
}

const SOLUTIONS_KEY = 'recallhub_user_solutions';

function readSolutions(): UserSolution[] {
  let value = localStorage.getItem(SOLUTIONS_KEY);
  if (!value) {
    const oldKey = 'procode_user_solutions';
    const oldValue = localStorage.getItem(oldKey);
    if (oldValue) {
      value = oldValue;
      localStorage.setItem(SOLUTIONS_KEY, oldValue);
      localStorage.removeItem(oldKey);
    }
  }
  if (!value) {
    return [];
  }
  try {
    return JSON.parse(value) as UserSolution[];
  } catch {
    return [];
  }
}

function writeSolutions(value: UserSolution[]) {
  localStorage.setItem(SOLUTIONS_KEY, JSON.stringify(value));
}

export const solutionService = {
  async getSolution(problemId: string, slug?: string): Promise<UserSolution | undefined> {
    try {
      const res = await apiClient<SolutionApiResponse>(`/problems/${problemId}/solutions`);
      if (res.success && res.data) {
        return res.data;
      }
    } catch (err) {
      console.warn(`Failed to fetch solution from backend for problem ${problemId}, falling back to localStorage`, err);
    }

    await new Promise((resolve) => setTimeout(resolve, 180));
    return readSolutions()
      .filter((solution) => solution.problemId === problemId || (slug && solution.problemId === slug))
      .sort((a, b) => Date.parse(b.submissionDate) - Date.parse(a.submissionDate))[0];
  },

  async saveSolution(input: Pick<UserSolution, 'problemId' | 'sourceCode' | 'language' | 'submissionDate' | 'importedFromLeetcode'>) {
    const now = new Date().toISOString();
    const solutions = readSolutions();
    const next: UserSolution = {
      id: crypto.randomUUID(),
      userId: 'local-user',
      createdAt: now,
      updatedAt: now,
      ...input,
    };
    writeSolutions([next, ...solutions]);
    return next;
  },

  async updateSolution(id: string, input: Partial<Pick<UserSolution, 'sourceCode' | 'language' | 'submissionDate' | 'importedFromLeetcode'>>) {
    const solutions = readSolutions();
    const existing = solutions.find((solution) => solution.id === id);
    if (!existing) return undefined;
    const next = { ...existing, ...input, updatedAt: new Date().toISOString() };
    writeSolutions(solutions.map((solution) => (solution.id === id ? next : solution)));
    return next;
  },
};
