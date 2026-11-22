import React from 'react';
import { User, Lock, Edit3 } from 'lucide-react';

interface AccountInfoCardProps {
  name: string;
  email: string;
  onEditClick: () => void;
}

export const AccountInfoCard: React.FC<AccountInfoCardProps> = ({
  name,
  email,
  onEditClick,
}) => {
  const initial = name.charAt(0).toUpperCase() || 'U';

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Card Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--color-border)', paddingBottom: '12px' }}>
        <User size={18} color="var(--color-accent)" />
        <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Account Information
        </h3>
      </div>

      {/* Account Info Details */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {/* Avatar */}
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--color-text-primary)',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '24px',
          fontWeight: 700,
          fontFamily: 'Space Grotesk, sans-serif',
          flexShrink: 0
        }}>
          {initial}
        </div>

        {/* User parameters */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <strong style={{ fontSize: '16px', display: 'block', color: 'var(--color-text-primary)', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {name}
          </strong>
          <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)', display: 'block', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {email}
          </span>
        </div>

        {/* Edit Action Button */}
        <button
          type="button"
          onClick={onEditClick}
          className="button sm secondary"
          style={{ gap: '6px', height: '34px', flexShrink: 0 }}
        >
          <Edit3 size={13} /> Edit Profile
        </button>
      </div>

      {/* Password Management Note */}
      <div style={{
        background: 'var(--color-bg)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-sm)',
        padding: '12px 14px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '10px',
        fontSize: '12.5px',
        color: 'var(--color-text-secondary)',
        lineHeight: 1.4
      }}>
        <Lock size={14} style={{ marginTop: '2px', flexShrink: 0, color: 'var(--color-text-secondary)' }} />
        <span>
          Password management will be available when authentication is implemented.
        </span>
      </div>
    </div>
  );
};
export default AccountInfoCard;
