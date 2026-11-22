import { VaultLanguage } from '../vault/utils/language';

export interface SavedPlayground {
  id: string;
  title: string;
  language: VaultLanguage;
  code: string;
  input: string;
  createdAt: string;
  updatedAt: string;
}
