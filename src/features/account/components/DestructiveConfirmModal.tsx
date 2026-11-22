import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface DestructiveConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
}

export const DestructiveConfirmModal: React.FC<DestructiveConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Yes, Delete All',
}) => {
  if (!isOpen) return null;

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

      {/* Modal Content Box */}
      <div 
        className="card modal-card" 
        style={{
          width: '90%',
          maxWidth: '420px',
          padding: '24px',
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
            right: '16px',
            top: '16px',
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

        {/* Warning Icon header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: 'rgba(176, 71, 62, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--status-error)'
          }}>
            <AlertTriangle size={20} />
          </div>
          <h3 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
            {title}
          </h3>
        </div>
        
        <p style={{ fontSize: '13.5px', color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.5 }}>
          {description}
        </p>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
          <button
            type="button"
            className="button secondary sm"
            onClick={onClose}
            style={{ height: '36px', padding: '0 16px' }}
          >
            Cancel
          </button>
          <button
            type="button"
            className="button primary sm"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            style={{ 
              height: '36px', 
              padding: '0 20px', 
              background: 'var(--status-error)', 
              borderColor: 'var(--status-error)' 
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};
export default DestructiveConfirmModal;
