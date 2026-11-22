import React from 'react';
import { Play, Save, Plus, Copy, Trash2, CheckCircle2, RotateCw } from 'lucide-react';
import { VaultLanguage, VAULT_LANGUAGE_LABELS, VAULT_LANGUAGES } from '../../vault/utils/language';

interface ToolbarProps {
  language: VaultLanguage;
  onLanguageChange: (lang: VaultLanguage) => void;
  onRun: () => void;
  onSave: () => void;
  onNewPlayground: () => void;
  onCopy: () => void;
  onClear: () => void;
  isRunning: boolean;
  isCopied: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  language,
  onLanguageChange,
  onRun,
  onSave,
  onNewPlayground,
  onCopy,
  onClear,
  isRunning,
  isCopied,
}) => {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '12px',
      padding: '12px 18px',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--radius-md) var(--radius-md) 0 0',
      borderBottom: 'none'
    }}>
      {/* Language Selector Left side */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Language:
        </span>
        <select
          value={language}
          onChange={(e) => onLanguageChange(e.target.value as VaultLanguage)}
          style={{
            height: '34px',
            padding: '0 32px 0 12px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--color-border)',
            background: 'var(--color-bg)',
            color: 'var(--color-text-primary)',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            outline: 'none',
            backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%235b5b5e\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3cpolyline points=\'6 9 12 15 18 9\'%3e%3c/polyline%3e%3c/svg%3e")',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'right 8px center',
            backgroundSize: '14px',
            appearance: 'none',
            WebkitAppearance: 'none'
          }}
        >
          {VAULT_LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              {VAULT_LANGUAGE_LABELS[lang]}
            </option>
          ))}
        </select>
      </div>

      {/* Action Buttons Right side */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        
        {/* New Playground */}
        <button
          type="button"
          onClick={onNewPlayground}
          className="button sm secondary"
          title="Start fresh playground"
          style={{ height: '34px', padding: '0 12px', gap: '6px', fontSize: '13px' }}
        >
          <Plus size={14} /> New
        </button>

        {/* Clear Editor */}
        <button
          type="button"
          onClick={onClear}
          className="button sm secondary"
          title="Clear editor code"
          style={{ height: '34px', padding: '0 12px', gap: '6px', fontSize: '13px' }}
        >
          <Trash2 size={13} /> Clear
        </button>

        {/* Copy Code */}
        <button
          type="button"
          onClick={onCopy}
          className="button sm secondary"
          style={{ height: '34px', padding: '0 12px', gap: '6px', fontSize: '13px', minWidth: '85px' }}
        >
          {isCopied ? (
            <>
              <CheckCircle2 size={13} color="var(--status-success)" /> Copied
            </>
          ) : (
            <>
              <Copy size={13} /> Copy
            </>
          )}
        </button>

        {/* Save Code */}
        <button
          type="button"
          onClick={onSave}
          className="button sm secondary"
          style={{ height: '34px', padding: '0 12px', gap: '6px', fontSize: '13px' }}
        >
          <Save size={13} /> Save Code
        </button>

        {/* Run Code Button */}
        <button
          type="button"
          onClick={onRun}
          className="button sm primary"
          disabled={isRunning}
          style={{ height: '34px', padding: '0 16px', gap: '6px', fontSize: '13px', display: 'flex', alignItems: 'center' }}
        >
          {isRunning ? (
            <>
              <RotateCw size={13} className="spin" /> Executing
            </>
          ) : (
            <>
              <Play size={13} fill="currentColor" /> Run Code
            </>
          )}
        </button>

      </div>
    </div>
  );
};
