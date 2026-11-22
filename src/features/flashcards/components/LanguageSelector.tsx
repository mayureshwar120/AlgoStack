import React from 'react';

interface LanguageSelectorProps {
  selectedLanguage: 'cpp' | 'python' | 'java' | 'c';
  onChange: (lang: 'cpp' | 'python' | 'java' | 'c') => void;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  selectedLanguage,
  onChange,
}) => {
  const languages: { key: 'cpp' | 'python' | 'java' | 'c'; label: string }[] = [
    { key: 'cpp', label: 'C++' },
    { key: 'python', label: 'Python' },
    { key: 'java', label: 'Java' },
    { key: 'c', label: 'C' },
  ];

  return (
    <div style={{ display: 'inline-flex', gap: '4px', background: 'var(--color-bg)', padding: '4px', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
      {languages.map((lang) => {
        const isActive = selectedLanguage === lang.key;
        return (
          <button
            key={lang.key}
            type="button"
            className="button sm"
            style={{
              padding: '4px 12px',
              height: '30px',
              fontSize: '12px',
              fontWeight: isActive ? 600 : 500,
              background: isActive ? 'var(--color-accent)' : 'transparent',
              color: isActive ? 'var(--color-bg)' : 'var(--color-text-secondary)',
              borderColor: 'transparent',
              borderRadius: 'var(--radius-sm)',
              boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              transition: 'all var(--transition-base)',
              cursor: 'pointer'
            }}
            onClick={() => onChange(lang.key)}
          >
            {lang.label}
          </button>
        );
      })}
    </div>
  );
};
