import { ExecutionLanguage } from './execution.types.js';

export interface LanguageConfig {
  pistonLanguage: string;
  version: string;
  fileName: string;
}

export const LANGUAGE_CONFIGS: Record<ExecutionLanguage, LanguageConfig> = {
  cpp: {
    pistonLanguage: 'c++',
    version: '10.2.0',
    fileName: 'main.cpp',
  },
  c: {
    pistonLanguage: 'c',
    version: '10.2.0',
    fileName: 'main.c',
  },
  python: {
    pistonLanguage: 'python',
    version: '3.10.0',
    fileName: 'main.py',
  },
  java: {
    pistonLanguage: 'java',
    version: '15.0.2',
    fileName: 'Main.java',
  },
};

export const EXECUTION_LIMITS = {
  COMPILE_TIMEOUT: 10000, // 10 seconds
  RUN_TIMEOUT: 5000,      // 5 seconds
  MAX_OUTPUT_SIZE: 100000, // Limit output characters to keep response clean (approx 100KB)
};

