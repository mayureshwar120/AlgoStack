import { detectLanguageFromCode } from '../../vault/utils/language';

export function extractSlugFromUrl(url: string): string {
  try {
    const parts = url.split('/');
    const problemsIndex = parts.indexOf('problems');
    if (problemsIndex !== -1 && parts[problemsIndex + 1]) {
      return parts[problemsIndex + 1];
    }
    return '';
  } catch {
    return '';
  }
}

export function detectLanguage(code: string): string {
  // Use existing vault utility and return the label or key
  const detected = detectLanguageFromCode(code);
  return detected;
}

export function validateLeetCodeUrl(url: string): boolean {
  const pattern = /leetcode\.com\/problems\/[a-z0-9-]+\/?/i;
  return pattern.test(url);
}
