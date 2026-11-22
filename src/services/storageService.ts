/**
 * Unified storage service abstraction for ProCode.
 * Handles localStorage persistence for problems, progress, notes, and test results.
 */

export const storageService = {
  getItem<T>(key: string, defaultValue: T): T {
    let value = localStorage.getItem(key);
    
    // Fallback migration for ProCode -> RecallHUB data transition
    if (!value) {
      let oldKey = '';
      if (key.startsWith('recallhub_')) {
        oldKey = key.replace('recallhub_', 'procode_');
      } else if (key.startsWith('recallhub-')) {
        oldKey = key.replace('recallhub-', 'procode-');
      }
      
      if (oldKey) {
        const oldValue = localStorage.getItem(oldKey);
        if (oldValue) {
          value = oldValue;
          localStorage.setItem(key, oldValue);
          localStorage.removeItem(oldKey);
        }
      }
    }

    if (!value) return defaultValue;
    try {
      return JSON.parse(value) as T;
    } catch {
      return defaultValue;
    }
  },

  setItem<T>(key: string, value: T): void {
    localStorage.setItem(key, JSON.stringify(value));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('local-storage-update'));
    }
  },

  updateItem<T>(key: string, patch: Partial<T>): T | null {
    const current = this.getItem<T | null>(key, null);
    if (!current) return null;

    const next = { ...current, ...patch };
    this.setItem(key, next);
    return next;
  },

  removeItem(key: string): void {
    localStorage.removeItem(key);
  },

  /**
   * Helper to update an item in a list stored under a key
   */
  updateListItem<T>(key: string, identityKey: keyof T, identityValue: any, patch: Partial<T>): T[] {
    const items = this.getItem<T[]>(key, []);
    const next = items.map((item) =>
      item[identityKey] === identityValue ? { ...item, ...patch } : item
    );
    this.setItem(key, next);
    return next;
  },

  /**
   * Helper to add/replace an item in a list stored under a key
   */
  upsertListItem<T>(key: string, identityKey: keyof T, newItem: T): T[] {
    const items = this.getItem<T[]>(key, []);
    const filtered = items.filter((item) => item[identityKey] !== newItem[identityKey]);
    const next = [newItem, ...filtered];
    this.setItem(key, next);
    return next;
  }
};
