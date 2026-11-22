import React, { useState } from 'react';
import { X, CheckCircle, Clock, Sparkles } from 'lucide-react';
import type { CheckInPayload } from '../../../services/learningPlannerService';

interface CheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentValues?: CheckInPayload;
  onSubmit: (payload: CheckInPayload) => void;
}

const TOPICS = [
  'Arrays',
  'Strings',
  'Hash Table',
  'Linked List',
  'Stack',
  'Queue',
  'Trees',
  'Graphs',
  'Dynamic Programming',
  'Two Pointers',
  'Binary Search',
];

const CONFIDENCE_OPTIONS = [
  { value: 'confident', label: '🟢 Feeling confident' },
  { value: 'concepts_ok_struggle_problems', label: '🟡 Understand concepts but struggle with problems' },
  { value: 'easy_ok_medium_struggle', label: '🟠 Can solve Easy, struggling with Medium' },
  { value: 'feeling_rusty', label: '🔴 Feeling rusty' },
  { value: 'need_revision', label: '😵 Need revision' },
];

const FOCUS_OPTIONS = [
  { value: 'revision', label: '🔄 Revision' },
  { value: 'understanding', label: '🧠 Understanding' },
  { value: 'problem_solving', label: '⚡ Problem solving' },
  { value: 'recall', label: '🎯 Recall' },
  { value: 'decide', label: '🤷 Let AlgoStack decide' },
];

const TIME_OPTIONS = [15, 25, 30, 45, 60];

export const CheckInModal: React.FC<CheckInModalProps> = ({
  isOpen,
  onClose,
  currentValues,
  onSubmit,
}) => {
  const [topic, setTopic] = useState(currentValues?.currentlyStudying || 'Arrays');
  const [confidence, setConfidence] = useState(currentValues?.confidenceLevel || 'confident');
  const [focus, setFocus] = useState(currentValues?.focusToday || 'decide');
  const [time, setTime] = useState(currentValues?.dailyTimeBudgetMinutes || 25);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      currentlyStudying: topic,
      confidenceLevel: confidence,
      focusToday: focus,
      dailyTimeBudgetMinutes: time,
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
          maxWidth: '560px',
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
              Daily DSA Check-in
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', margin: '4px 0 0 0' }}>
              Help AlgoStack tailor your mission to your current progress & schedule.
            </p>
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
          {/* 1. What are you currently studying? */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '8px', color: 'var(--color-text-primary)' }}>
              1. What topic are you currently studying?
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {TOPICS.map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setTopic(t)}
                  style={{
                    padding: '6px 12px',
                    fontSize: '12.5px',
                    fontWeight: topic === t ? 700 : 500,
                    borderRadius: 'var(--radius-sm)',
                    background: topic === t ? 'var(--color-accent)' : 'var(--color-bg)',
                    color: topic === t ? '#ffffff' : 'var(--color-text-primary)',
                    border: `1px solid ${topic === t ? 'var(--color-accent)' : 'var(--color-border)'}`,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* 2. How are you currently doing? */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '8px', color: 'var(--color-text-primary)' }}>
              2. How are you currently feeling with this topic?
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {CONFIDENCE_OPTIONS.map((c) => (
                <label
                  key={c.value}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-md)',
                    background: confidence === c.value ? 'rgba(var(--color-accent-rgb, 74, 63, 140), 0.08)' : 'var(--color-bg)',
                    border: `1px solid ${confidence === c.value ? 'var(--color-accent)' : 'var(--color-border)'}`,
                    cursor: 'pointer',
                    fontSize: '13px',
                    color: 'var(--color-text-primary)',
                  }}
                >
                  <input
                    type="radio"
                    name="confidence"
                    checked={confidence === c.value}
                    onChange={() => setConfidence(c.value)}
                    style={{ accentColor: 'var(--color-accent)' }}
                  />
                  <span>{c.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 3. What do you want to focus on today? */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '8px', color: 'var(--color-text-primary)' }}>
              3. What do you want to focus on today?
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {FOCUS_OPTIONS.map((f) => (
                <button
                  type="button"
                  key={f.value}
                  onClick={() => setFocus(f.value)}
                  style={{
                    padding: '6px 12px',
                    fontSize: '12.5px',
                    fontWeight: focus === f.value ? 700 : 500,
                    borderRadius: 'var(--radius-sm)',
                    background: focus === f.value ? 'var(--color-accent)' : 'var(--color-bg)',
                    color: focus === f.value ? '#ffffff' : 'var(--color-text-primary)',
                    border: `1px solid ${focus === f.value ? 'var(--color-accent)' : 'var(--color-border)'}`,
                    cursor: 'pointer',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4. How much time do you have? */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '8px', color: 'var(--color-text-primary)' }}>
              4. How much time do you have today?
            </label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {TIME_OPTIONS.map((min) => (
                <button
                  type="button"
                  key={min}
                  onClick={() => setTime(min)}
                  style={{
                    padding: '8px 14px',
                    fontSize: '13px',
                    fontWeight: time === min ? 700 : 500,
                    borderRadius: 'var(--radius-md)',
                    background: time === min ? 'var(--color-accent)' : 'var(--color-bg)',
                    color: time === min ? '#ffffff' : 'var(--color-text-primary)',
                    border: `1px solid ${time === min ? 'var(--color-accent)' : 'var(--color-border)'}`,
                    cursor: 'pointer',
                  }}
                >
                  {min} min
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button type="button" onClick={onClose} className="button secondary sm">
              Cancel
            </button>
            <button type="submit" className="button primary sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <CheckCircle size={14} />
              Save Check-in & Update Plan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
