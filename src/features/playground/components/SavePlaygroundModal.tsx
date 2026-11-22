import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface SavePlaygroundModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (title: string) => void;
  initialTitle?: string;
}

export const SavePlaygroundModal: React.FC<SavePlaygroundModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialTitle = '',
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [error, setError] = useState('');

  // Reset states when modal gets opened
  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle);
      setError('');
    }
  }, [isOpen, initialTitle]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a valid title for your playground.');
      return;
    }
    onSave(title.trim());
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
          Save Workspace
        </h3>
        
        <p style={{ fontSize: '13.5px', color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.5 }}>
          Give your playground workspace a descriptive name to easily retrieve it later.
        </p>

        <form onSubmit={handleSubmit} className="form-stack" style={{ marginTop: '4px' }}>
          <div className="form-group">
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Playground Title
            </label>
            <input
              type="text"
              autoFocus
              placeholder="e.g., QuickSort Revision, Hashmap Dryrun..."
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              style={{
                height: '42px',
                padding: '0 12px',
                fontSize: '13.5px'
              }}
            />
            {error && (
              <span className="form-error" style={{ fontSize: '12px', marginTop: '4px' }}>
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
