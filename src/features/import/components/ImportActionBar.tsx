import { CheckCircle2 } from 'lucide-react';

interface ImportActionBarProps {
  onImport: () => void;
  onClear: () => void;
  isReady: boolean;
  isImporting?: boolean;
}

export function ImportActionBar({ onImport, onClear, isReady, isImporting = false }: ImportActionBarProps) {
  return (
    <div className="import-action-bar">
      <div className="status-indicator">
        <CheckCircle2 size={18} className={isReady ? 'text-green' : 'text-muted'} />
        <span className={isReady ? 'text-green' : 'text-muted'}>
          {isImporting ? 'Importing solution...' : isReady ? 'Ready to Import' : 'Fill details to import'}
        </span>
      </div>
      <div className="action-buttons">
        <button type="button" className="button secondary" onClick={onClear} disabled={isImporting}>
          Clear
        </button>
        <button
          type="button"
          className="button primary"
          onClick={onImport}
          disabled={!isReady || isImporting}
        >
          {isImporting ? 'Importing...' : 'Import Solution'}
        </button>
      </div>
    </div>
  );
}
