import type { SolutionExplanation, VaultLanguage } from '../../../types/domain';

export type { VaultLanguage };

export const DEFAULT_VAULT_LANGUAGE: VaultLanguage = 'cpp';

export const VAULT_LANGUAGES: VaultLanguage[] = ['cpp', 'python', 'c', 'java'];

export const VAULT_LANGUAGE_LABELS: Record<VaultLanguage, string> = {
  cpp: 'C++',
  python: 'Python',
  c: 'C',
  java: 'Java',
};

export const VAULT_TO_MONACO: Record<VaultLanguage, string> = {
  cpp: 'cpp',
  python: 'python',
  c: 'c',
  java: 'java',
};

const LEGACY_TO_VAULT: Record<string, VaultLanguage> = {
  cpp: 'cpp',
  cplusplus: 'cpp',
  'c++': 'cpp',
  python: 'python',
  py: 'python',
  c: 'c',
  java: 'java',
  javascript: 'cpp',
  js: 'cpp',
  typescript: 'cpp',
};

export function normalizeVaultLanguage(value?: string | null): VaultLanguage {
  if (!value) return DEFAULT_VAULT_LANGUAGE;
  const key = value.trim().toLowerCase();
  return LEGACY_TO_VAULT[key] ?? DEFAULT_VAULT_LANGUAGE;
}

export function detectLanguageFromCode(code: string, importedLanguage?: string): VaultLanguage {
  if (importedLanguage) {
    return normalizeVaultLanguage(importedLanguage);
  }

  const sample = code.trim();
  if (/^\s*#include\s*<stdio|^\s*#include\s*<stdlib|malloc\s*\(|struct\s+\w+/m.test(sample)) {
    if (!/std::|vector<|unordered_map|string\s+/m.test(sample)) return 'c';
  }
  if (/^\s*#include|std::|vector<|unordered_map|class\s+Solution\s*\{/m.test(sample)) return 'cpp';
  if (/^\s*def\s+\w+|:\s*$|self\.|enumerate\s*\(/m.test(sample)) return 'python';
  if (/^\s*public\s+class|void\s+main\s*\(|System\.|new\s+int\[\]/m.test(sample)) return 'java';
  return DEFAULT_VAULT_LANGUAGE;
}

export function getStarterTemplate(language: VaultLanguage): string {
  const templates: Record<VaultLanguage, string> = {
    cpp: '#include <bits/stdc++.h>\nusing namespace std;\n\nclass Solution {\npublic:\n    // Rebuild the solution from memory\n};\n',
    python: '# Rebuild the solution from memory\n\ndef solve():\n    pass\n',
    c: '#include <stdio.h>\n#include <stdlib.h>\n\n// Rebuild the solution from memory\n',
    java: 'class Solution {\n    // Rebuild the solution from memory\n}\n',
  };
  return templates[language];
}

export type SolutionLabel = SolutionExplanation['label'];
