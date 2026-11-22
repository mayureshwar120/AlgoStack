import React from 'react';
import { Target } from 'lucide-react';
import { SettingsState } from '../../../store/settingsStore';
import { VAULT_LANGUAGES, VAULT_LANGUAGE_LABELS } from '../../vault/utils/language';

interface LearningPreferencesCardProps {
  settings: Omit<SettingsState, 'updateSettings' | 'reset'>;
  onUpdate: (newSettings: Partial<SettingsState>) => void;
}

export const LearningPreferencesCard: React.FC<LearningPreferencesCardProps> = ({
  settings,
  onUpdate,
}) => {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Card Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--color-border)', paddingBottom: '12px' }}>
        <Target size={18} color="var(--color-accent)" />
        <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Learning Preferences
        </h3>
      </div>

      {/* Inputs Form */}
      <div className="form-stack" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        
        {/* Daily Goal */}
        <div className="form-group" style={{ margin: 0 }}>
          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Daily Goal (Problems per day)
          </label>
          <select
            value={settings.dailyGoal}
            onChange={(e) => onUpdate({ dailyGoal: parseInt(e.target.value, 10) })}
            style={{ height: '40px', fontSize: '13.5px' }}
          >
            {[1, 2, 3, 5, 10].map((goal) => (
              <option key={goal} value={goal}>
                {goal} {goal === 1 ? 'problem' : 'problems'} / day
              </option>
            ))}
          </select>
        </div>

        {/* Default Difficulty */}
        <div className="form-group" style={{ margin: 0 }}>
          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Default Difficulty
          </label>
          <select
            value={settings.defaultDifficulty}
            onChange={(e) => onUpdate({ defaultDifficulty: e.target.value as any })}
            style={{ height: '40px', fontSize: '13.5px' }}
          >
            <option value="Mixed">Mixed</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        {/* Flashcard Language */}
        <div className="form-group" style={{ margin: 0 }}>
          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Flashcard Language
          </label>
          <select
            value={settings.flashcardLanguage}
            onChange={(e) => onUpdate({ flashcardLanguage: e.target.value as any })}
            style={{ height: '40px', fontSize: '13.5px' }}
          >
            {VAULT_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {VAULT_LANGUAGE_LABELS[lang]}
              </option>
            ))}
          </select>
        </div>

      </div>
    </div>
  );
};
export default LearningPreferencesCard;
