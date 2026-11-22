import { ChevronDown } from 'lucide-react';
import {
  VAULT_LANGUAGE_LABELS,
  VAULT_LANGUAGES,
  type VaultLanguage,
} from '../../utils/language';

interface LanguageSelectorProps {
  value: VaultLanguage;
  onChange: (language: VaultLanguage) => void;
}

export function LanguageSelector({ value, onChange }: LanguageSelectorProps) {
  return (
    <label className="vault-language-selector">
      <span className="vault-language-selector-label">Language</span>
      <div className="vault-language-select-wrap">
        <select value={value} onChange={(event) => onChange(event.target.value as VaultLanguage)}>
          {VAULT_LANGUAGES.map((language) => (
            <option key={language} value={language}>
              {VAULT_LANGUAGE_LABELS[language]}
            </option>
          ))}
        </select>
        <ChevronDown size={16} className="vault-language-chevron" aria-hidden />
      </div>
    </label>
  );
}
