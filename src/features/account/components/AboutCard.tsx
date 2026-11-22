import React from 'react';
import { Info, MessageSquare } from 'lucide-react';

interface AboutCardProps {
  onActionTrigger?: (action: string) => void;
}

export const AboutCard: React.FC<AboutCardProps> = () => {
  const currentVersion = 'v1.0.0-release';

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Card Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--color-border)', paddingBottom: '12px' }}>
        <Info size={18} color="var(--color-accent)" />
        <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          About AlgoStack
        </h3>
      </div>

      {/* Description */}
      <p style={{ margin: 0, fontSize: '13px', lineHeight: '1.6', color: 'var(--color-text-secondary)' }}>
        <strong style={{ color: 'var(--color-text-primary)' }}>AlgoStack</strong> is a DSA learning platform designed to help you understand, practice, remember, and retain programming concepts.
      </p>

      {/* Details List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Version Line */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
          <span style={{ color: 'var(--color-text-secondary)' }}>Software Version</span>
          <strong style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--color-text-primary)', fontSize: '12px' }}>
            {currentVersion}
          </strong>
        </div>

        {/* Separator */}
        <div style={{ borderBottom: '1px solid var(--color-border)', margin: '2px 0' }} />

        {/* Functional Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <a
            href="mailto:support@algostack.dev?subject=AlgoStack%20Feedback"
            className="button sm secondary"
            style={{ 
              height: '34px', 
              fontSize: '12.5px', 
              gap: '6px', 
              display: 'inline-flex',
              alignItems: 'center',
              textDecoration: 'none',
              padding: '0 12px',
              border: '1px solid var(--color-border)',
              background: 'var(--color-bg)'
            }}
          >
            <MessageSquare size={13} /> Send Feedback
          </a>
        </div>
      </div>
    </div>
  );
};
export default AboutCard;

