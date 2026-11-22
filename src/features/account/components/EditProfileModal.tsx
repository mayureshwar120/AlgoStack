import React, { useState, useEffect } from 'react';
import { X, User, Mail } from 'lucide-react';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialName: string;
  initialEmail: string;
  onSave: (name: string, email: string) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  initialName,
  initialEmail,
  onSave,
}) => {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState('');

  // Hydrate form states when modal is shown
  useEffect(() => {
    if (isOpen) {
      setName(initialName);
      setEmail(initialEmail);
      setError('');
    }
  }, [isOpen, initialName, initialEmail]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a valid full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    onSave(name.trim(), email.trim());
    onClose();
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 100,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(17, 40, 75, 0.4)',
      backdropFilter: 'blur(4px)',
      animation: 'fadeIn 0.2s ease-out'
    }}>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { transform: translateY(16px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .modal-card {
          animation: slideUp 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
      `}</style>

      {/* Modal Box */}
      <div 
        className="card modal-card" 
        style={{
          width: '90%',
          maxWidth: '440px',
          padding: '28px',
          boxShadow: 'var(--shadow-lg), 0 20px 25px -5px rgba(0,0,0,0.1)',
          background: 'var(--color-surface)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          position: 'relative'
        }}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          style={{
            position: 'absolute',
            right: '18px',
            top: '18px',
            background: 'transparent',
            border: 'none',
            color: 'var(--color-text-secondary)',
            cursor: 'pointer',
            padding: '4px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <X size={18} />
        </button>

        <h3 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
          Edit Profile Information
        </h3>
        
        <p style={{ fontSize: '13.5px', color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.5 }}>
          Update your account's display name and contact email address.
        </p>

        <form onSubmit={handleSubmit} className="form-stack" style={{ marginTop: '4px' }}>
          
          {/* Full Name */}
          <div className="form-group">
            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Full Name
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <User size={16} style={{ position: 'absolute', left: '12px', color: 'var(--color-text-secondary)' }} />
              <input
                type="text"
                autoFocus
                placeholder="e.g. John Doe"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                style={{
                  height: '42px',
                  padding: '0 12px 0 38px',
                  fontSize: '13.5px',
                  width: '100%'
                }}
              />
            </div>
          </div>

          {/* Email Address */}
          <div className="form-group">
            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Email Address
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Mail size={16} style={{ position: 'absolute', left: '12px', color: 'var(--color-text-secondary)' }} />
              <input
                type="email"
                placeholder="e.g. john@domain.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                style={{
                  height: '42px',
                  padding: '0 12px 0 38px',
                  fontSize: '13.5px',
                  width: '100%'
                }}
              />
            </div>
            {error && (
              <span className="form-error" style={{ fontSize: '12px', marginTop: '4px', color: 'var(--status-error)' }}>
                {error}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
            <button
              type="button"
              className="button secondary sm"
              onClick={onClose}
              style={{ height: '36px', padding: '0 16px' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="button primary sm"
              style={{ height: '36px', padding: '0 20px' }}
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default EditProfileModal;
