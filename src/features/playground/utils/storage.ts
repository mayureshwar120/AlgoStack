import { SavedPlayground } from '../types';
import { VaultLanguage } from '../../vault/utils/language';

const STORAGE_KEY = 'recallhub_playgrounds';

export function getSavedPlaygrounds(): SavedPlayground[] {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    // Fallback migration from ProCode
    if (!raw) {
      const oldRaw = localStorage.getItem('procode_playgrounds');
      if (oldRaw) {
        raw = oldRaw;
        localStorage.setItem(STORAGE_KEY, oldRaw);
        localStorage.removeItem('procode_playgrounds');
      }
    }
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedPlayground[];
    // Sort descending by last edited/updated date
    return parsed.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } catch (e) {
    console.error('Error loading saved playgrounds:', e);
    return [];
  }
}

export function savePlayground(
  title: string,
  language: VaultLanguage,
  code: string,
  input: string
): SavedPlayground {
  const playgrounds = getSavedPlaygrounds();
  const now = new Date().toISOString();
  
  const newItem: SavedPlayground = {
    id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
    title: title.trim() || 'Untitled Workspace',
    language,
    code,
    input,
    createdAt: now,
    updatedAt: now
  };

  playgrounds.push(newItem);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(playgrounds));
  return newItem;
}

export function updatePlayground(
  id: string,
  updates: Partial<Omit<SavedPlayground, 'id' | 'createdAt'>>
): SavedPlayground | null {
  const playgrounds = getSavedPlaygrounds();
  const idx = playgrounds.findIndex(p => p.id === id);
  if (idx === -1) return null;

  const updatedItem: SavedPlayground = {
    ...playgrounds[idx],
    ...updates,
    updatedAt: new Date().toISOString()
  };

  playgrounds[idx] = updatedItem;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(playgrounds));
  return updatedItem;
}

export function deletePlayground(id: string): void {
  const playgrounds = getSavedPlaygrounds();
  const filtered = playgrounds.filter(p => p.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}
