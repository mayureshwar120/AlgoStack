import React, { useState } from 'react';
import { X, Save, Sliders, ShieldAlert } from 'lucide-react';
import type { StudyPreferencesPayload } from '../../../services/learningPlannerService';

interface TeachAlgoStackModalProps {
  isOpen: boolean;
  onClose: () => void;
  preferences?: StudyPreferencesPayload;
  onSavePreferences: (prefs: StudyPreferencesPayload) => void;
}

const ALL_TOPICS = [
  'Arrays',
  'Strings',
  'Hash Table',
  'Linked List',
  'Stack',
  'Queue',
  'Trees',
  'Binary Search',
  'Two Pointers',
  'Sliding Window',
  'Graphs',
  'Dynamic Programming',
  'Greedy',
  'Backtracking',
];

export const TeachAlgoStackModal: React.FC<TeachAlgoStackModalProps> = ({
  isOpen,
  onClose,
  preferences,
  onSavePreferences,
}) => {
  const [topicsStudied, setTopicsStudied] = useState<string[]>(preferences?.topicsStudied || ['Arrays']);
  const [struggles, setStruggles] = useState<string[]>(preferences?.struggleAreas || []);
  const [excludedTopics, setExcludedTopics] = useState<string[]>(preferences?.excludedTopics || []);
  const [goalNotes, setGoalNotes] = useState<string>(preferences?.goalNotes || '');
  const [noNewTopics, setNoNewTopics] = useState<boolean>(
    preferences?.excludedTopics?.includes('NO_NEW_TOPICS') || false
  );

  if (!isOpen) return null;

  const toggleTopicStudied = (t: string) => {
    setTopicsStudied((prev) => (prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t]));
  };

  const toggleStruggle = (t: string) => {
    setStruggles((prev) => (prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalExcluded = noNewTopics
      ? Array.from(new Set([...excludedTopics, 'NO_NEW_TOPICS']))
      : excludedTopics.filter((x) => x !== 'NO_NEW_TOPICS');

    onSavePreferences({
      topicsStudied,
      struggleAreas: struggles,
      excludedTopics: finalExcluded,
      goalNotes: goalNotes.trim(),
    });
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(4px)',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: '640px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '28px',
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border-strong)',
          boxShadow: 'var(--shadow-lg)',
          borderRadius: 'var(--radius-lg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sliders size={20} color="var(--color-accent)" />
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
                Teach AlgoStack About Me
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', margin: '4px 0 0 0' }}>
                Define your boundaries, course preferences, and areas where you need guidance.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--color-text-secondary)',
              padding: '4px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Important Restriction Toggle */}
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              background: noNewTopics ? 'rgba(var(--color-accent-rgb, 74, 63, 140), 0.1)' : 'var(--color-bg)',
              border: `1px solid ${noNewTopics ? 'var(--color-accent)' : 'var(--color-border)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
            onClick={() => setNoNewTopics(!noNewTopics)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <ShieldAlert size={18} color="var(--color-accent)" />
              <div>
                <strong style={{ fontSize: '13.5px', color: 'var(--color-text-primary)', display: 'block' }}>
                  Don't suggest new DSA topics
                </strong>
                <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                  I follow my own college/YouTube syllabus. Only help me revise what I import.
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={noNewTopics}
              onChange={(e) => setNoNewTopics(e.target.checked)}
              style={{ width: '18px', height: '18px', accentColor: 'var(--color-accent)' }}
            />
          </div>

          {/* Topics already studied */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '8px', color: 'var(--color-text-primary)' }}>
              What topics have you already covered?
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {ALL_TOPICS.map((t) => {
                const active = topicsStudied.includes(t);
                return (
                  <button
                    type="button"
                    key={t}
                    onClick={() => toggleTopicStudied(t)}
                    style={{
                      padding: '5px 10px',
                      fontSize: '12px',
                      borderRadius: 'var(--radius-sm)',
                      background: active ? 'var(--color-accent)' : 'var(--color-bg)',
                      color: active ? '#ffffff' : 'var(--color-text-primary)',
                      border: `1px solid ${active ? 'var(--color-accent)' : 'var(--color-border)'}`,
                      cursor: 'pointer',
                    }}
                  >
                    {active ? '✓ ' : ''}{t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Topics you struggle with */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '8px', color: 'var(--color-text-primary)' }}>
              Which areas do you struggle with the most?
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {ALL_TOPICS.map((t) => {
                const active = struggles.includes(t);
                return (
                  <button
                    type="button"
                    key={t}
                    onClick={() => toggleStruggle(t)}
                    style={{
                      padding: '5px 10px',
                      fontSize: '12px',
                      borderRadius: 'var(--radius-sm)',
                      background: active ? 'rgba(220, 38, 38, 0.12)' : 'var(--color-bg)',
                      color: active ? 'var(--status-error)' : 'var(--color-text-primary)',
                      border: `1px solid ${active ? 'var(--status-error)' : 'var(--color-border)'}`,
                      cursor: 'pointer',
                    }}
                  >
                    {active ? '⚠️ ' : ''}{t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom learning instruction */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-primary)' }}>
              Any specific instructions for AlgoStack's Study Planner?
            </label>
            <textarea
              placeholder="e.g. Focus heavily on Trees and Recursion this week. Don't give me Hard DP problems."
              value={goalNotes}
              onChange={(e) => setGoalNotes(e.target.value)}
              rows={3}
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text-primary)',
                fontSize: '13px',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" onClick={onClose} className="button secondary sm">
              Cancel
            </button>
            <button type="submit" className="button primary sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Save size={14} />
              Save Preferences
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
