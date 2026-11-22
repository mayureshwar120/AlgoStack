import React from 'react';

interface InputPanelProps {
  value: string;
  onChange: (value: string) => void;
}

export const InputPanel: React.FC<InputPanelProps> = ({ value, onChange }) => {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '16px', height: '100%' }}>
      <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Standard Input (stdin)
      </label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Enter input parameters here..."
        style={{
          flex: 1,
          width: '100%',
          minHeight: '80px',
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-sm)',
          padding: '12px',
          fontSize: '13.5px',
          fontFamily: 'JetBrains Mono, monospace',
          color: 'var(--color-text-primary)',
          resize: 'none',
          outline: 'none',
          lineHeight: '1.5'
        }}
      />
    </div>
  );
};
