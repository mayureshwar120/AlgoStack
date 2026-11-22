import React from 'react';
import { Code } from 'lucide-react';
import { SettingsState } from '../../../store/settingsStore';
import { VAULT_LANGUAGES, VAULT_LANGUAGE_LABELS } from '../../vault/utils/language';

interface CodingPreferencesCardProps {
  settings: Omit<SettingsState, 'updateSettings' | 'reset'>;
  onUpdate: (newSettings: Partial<SettingsState>) => void;
}

export const CodingPreferencesCard: React.FC<CodingPreferencesCardProps> = ({
  settings,
  onUpdate,
}) => {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Card Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--color-border)', paddingBottom: '12px' }}>
        <Code size={18} color="var(--color-accent)" />
        <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Coding Preferences
        </h3>
      </div>

      {/* Inputs Form */}
      <div className="form-stack" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        
        {/* Default Language */}
        <div className="form-group" style={{ margin: 0 }}>
          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Default Language
          </label>
          <select
            value={settings.defaultLanguage}
            onChange={(e) => onUpdate({ defaultLanguage: e.target.value as any })}
            style={{ height: '40px', fontSize: '13.5px' }}
          >
            {VAULT_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {VAULT_LANGUAGE_LABELS[lang]}
              </option>
            ))}
          </select>
        </div>

        {/* Editor Font Size */}
        <div className="form-group" style={{ margin: 0 }}>
          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Editor Font Size (px)
          </label>
          <select
            value={settings.fontSize}
            onChange={(e) => onUpdate({ fontSize: parseInt(e.target.value, 10) })}
            style={{ height: '40px', fontSize: '13.5px' }}
          >
            {[12, 13, 14, 15, 16, 18, 20].map((size) => (
              <option key={size} value={size}>
                {size}px
              </option>
            ))}
          </select>
        </div>

        {/* Tab Size */}
        <div className="form-group" style={{ margin: 0 }}>
          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Tab Size
          </label>
          <select
            value={settings.tabSize}
            onChange={(e) => onUpdate({ tabSize: parseInt(e.target.value, 10) })}
            style={{ height: '40px', fontSize: '13.5px' }}
          >
            {[2, 4, 8].map((size) => (
              <option key={size} value={size}>
                {size} Spaces
              </option>
            ))}
          </select>
        </div>

        {/* Word Wrap */}
        <div className="form-group" style={{ margin: 0 }}>
          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Word Wrap
          </label>
          <select
            value={settings.wordWrap}
            onChange={(e) => onUpdate({ wordWrap: e.target.value as any })}
            style={{ height: '40px', fontSize: '13.5px' }}
          >
            <option value="on">On</option>
            <option value="off">Off</option>
          </select>
        </div>

        {/* Theme Settings */}
        <div className="form-group" style={{ margin: 0, gridColumn: 'span 1' }}>
          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Theme
          </label>
          <select
            value={settings.theme}
            onChange={(e) => onUpdate({ theme: e.target.value as any })}
            style={{ height: '40px', fontSize: '13.5px' }}
          >
            <option value="light">Light (Modern Slate)</option>
            <option value="dark">Dark (Editorial Dark)</option>
            <option value="system">Default (Cream Vault)</option>
          </select>
        </div>

      </div>
    </div>
  );
};
export default CodingPreferencesCard;
