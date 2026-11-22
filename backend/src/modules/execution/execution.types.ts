export type ExecutionLanguage = 'cpp' | 'python' | 'java' | 'c';

export function normalizeExecutionLanguage(lang?: string): ExecutionLanguage {
  const clean = (lang || '').trim().toLowerCase().replace(/\s+/g, '');
  if (clean === 'c++' || clean === 'cpp') return 'cpp';
  if (clean === 'c') return 'c';
  if (clean === 'java') return 'java';
  if (clean === 'python' || clean === 'py') return 'python';
  return 'python';
}

export interface ExecutionRequest {
  language: ExecutionLanguage;
  code: string;
  input?: string;
  problemId?: string;
}

export interface ExecutionResult {
  output: string;
  stderr: string;
  compileError: string;
  executionTime: number;
}

export interface PistonFile {
  name?: string;
  content: string;
}

export interface PistonExecuteRequest {
  language: string;
  version: string;
  files: PistonFile[];
  stdin?: string;
  compile_timeout?: number;
  run_timeout?: number;
}

export interface PistonStageResult {
  stdout: string;
  stderr: string;
  code: number;
  signal: string | null;
  output: string;
}

export interface PistonExecuteResponse {
  language: string;
  version: string;
  run: PistonStageResult;
  compile?: PistonStageResult;
}

