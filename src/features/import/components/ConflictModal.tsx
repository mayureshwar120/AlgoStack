import { AlertCircle } from 'lucide-react';

interface ConflictModalProps {
  onUpdate: () => void;
  onCreateNew: () => void;
  onCancel: () => void;
}

export function ConflictModal({ onUpdate, onCreateNew, onCancel }: ConflictModalProps) {
  return (
    <div className="modal-overlay">
      <div className="modal-content floating-card animate-fade-in">
        <div className="modal-header">
          <AlertCircle size={24} className="text-amber" />
          <h2>Duplicate URL Detected</h2>
        </div>
        <div className="modal-body">
          <p>This LeetCode problem has already been imported. How would you like to proceed?</p>
        </div>
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={onCancel}>
            Cancel
          </button>
          <div className="modal-primary-actions">
            <button type="button" className="button secondary" onClick={onCreateNew}>
              Create Another Copy
            </button>
            <button type="button" className="button primary" onClick={onUpdate}>
              Update Existing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
