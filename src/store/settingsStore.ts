import { create } from 'zustand';
import { VaultLanguage } from '../features/vault/utils/language';

interface SettingsState {
  theme: 'light' | 'dark' | 'system';
  defaultLanguage: VaultLanguage;
  fontSize: number;
  tabSize: number;
  wordWrap: 'on' | 'off';
  dailyGoal: number;
  defaultDifficulty: 'Easy' | 'Medium' | 'Hard' | 'Mixed';
  flashcardLanguage: VaultLanguage;

  updateSettings: (settings: Partial<Omit<SettingsState, 'updateSettings' | 'reset'>>) => void;
  reset: () => void;
}

const STORAGE_KEY = 'recallhub_settings';

const DEFAULT_SETTINGS = {
  theme: 'system' as const,
  defaultLanguage: 'cpp' as VaultLanguage,
  fontSize: 14,
  tabSize: 4,
  wordWrap: 'on' as const,
  dailyGoal: 3,
  defaultDifficulty: 'Mixed' as const,
  flashcardLanguage: 'cpp' as VaultLanguage,
};

const getInitialSettings = () => {
  let stored = localStorage.getItem(STORAGE_KEY);
  // Fallback migration
  if (!stored) {
    const oldStored = localStorage.getItem('procode_settings');
    if (oldStored) {
      stored = oldStored;
      localStorage.setItem(STORAGE_KEY, oldStored);
      localStorage.removeItem('procode_settings');
    }
  }
  if (!stored) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const useSettingsStore = create<SettingsState>((set) => ({
  ...getInitialSettings(),
  
  updateSettings: (newSettings) => set((state) => {
    const mergedSettings = { ...newSettings };
    if (mergedSettings.defaultLanguage) {
      mergedSettings.flashcardLanguage = mergedSettings.defaultLanguage;
    }
    const updated = { ...state, ...mergedSettings };
    // Filter out keys we don't want to persist (like methods)
    const persistData = {
      theme: updated.theme,
      defaultLanguage: updated.defaultLanguage,
      fontSize: updated.fontSize,
      tabSize: updated.tabSize,
      wordWrap: updated.wordWrap,
      dailyGoal: updated.dailyGoal,
      defaultDifficulty: updated.defaultDifficulty,
      flashcardLanguage: updated.flashcardLanguage,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persistData));
    return mergedSettings;
  }),

  reset: () => {
    localStorage.removeItem(STORAGE_KEY);
    set(DEFAULT_SETTINGS);
  }
}));
export type { SettingsState };
export { DEFAULT_SETTINGS };
