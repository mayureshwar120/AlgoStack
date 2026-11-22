import { VaultLanguage } from '../vault/utils/language';

export interface CodingPreferences {
  defaultLanguage: VaultLanguage;
  fontSize: number;
  tabSize: number;
  wordWrap: 'on' | 'off';
  theme: 'light' | 'dark' | 'system';
}

export interface LearningPreferences {
  dailyGoal: number;
  defaultDifficulty: 'Easy' | 'Medium' | 'Hard' | 'Mixed';
  flashcardLanguage: VaultLanguage;
}
export type { VaultLanguage };
