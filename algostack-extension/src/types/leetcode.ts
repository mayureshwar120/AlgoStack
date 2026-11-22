export type LeetCodeDifficulty = 'Easy' | 'Medium' | 'Hard' | string;

export interface LeetCodeProblem {
  title: string;
  slug: string;
  url: string;
  difficulty?: LeetCodeDifficulty;
  number?: string;
  language?: string;
  code?: string;
  detectedAt?: number;
}

export type ExtensionMessage =
  | { type: 'GET_PROBLEM_DATA' }
  | { type: 'PROBLEM_DETECTED'; data: LeetCodeProblem }
  | { type: 'URL_CHANGED'; url: string };

export interface ExtensionResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
