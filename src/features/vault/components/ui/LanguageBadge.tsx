import { VAULT_LANGUAGE_LABELS, type VaultLanguage } from '../../utils/language';

interface LanguageBadgeProps {
  language: VaultLanguage;
}

export function LanguageBadge({ language }: LanguageBadgeProps) {
  return <span className="vault-language-badge">{VAULT_LANGUAGE_LABELS[language]}</span>;
}
