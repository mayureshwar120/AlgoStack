import { X, ChevronsUpDown } from 'lucide-react';

interface VaultToolbarProps {
  onExpandAll: () => void;
  onCollapseAll: () => void;
}

export function VaultToolbar({ onExpandAll, onCollapseAll }: VaultToolbarProps) {
  return (
    <div className="vault-toolbar-floating">
      <button type="button" className="vault-capsule-btn" onClick={onExpandAll}>
        <ChevronsUpDown size={16} className="icon-animate" />
        <span>Expand all</span>
      </button>
      <button type="button" className="vault-capsule-btn" onClick={onCollapseAll}>
        <X size={16} className="icon-animate" />
        <span>Collapse all</span>
      </button>
    </div>
  );
}
