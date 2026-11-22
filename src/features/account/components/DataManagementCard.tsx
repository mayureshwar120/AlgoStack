import React, { useRef } from 'react';
import { Database, Download, Upload, Trash2, RefreshCw } from 'lucide-react';

interface DataManagementCardProps {
  onExport: () => void;
  onImport: (file: File) => void;
  onClear: () => void;
  onReset: () => void;
}

export const DataManagementCard: React.FC<DataManagementCardProps> = ({
  onExport,
  onImport,
  onClear,
  onReset,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImport(file);
      // Reset input value so same file can be uploaded again
      e.target.value = '';
    }
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Card Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--color-border)', paddingBottom: '12px' }}>
        <Database size={18} color="var(--color-accent)" />
        <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Data Management
        </h3>
      </div>

      {/* Grid of Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        
        {/* Export & Import (Primary/Safe actions) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <button
            type="button"
            onClick={onExport}
            className="button sm secondary"
            style={{ gap: '6px', height: '38px', justifyContent: 'center' }}
            title="Download all workspace data as a JSON file"
          >
            <Download size={13} /> Export Backup
          </button>
          
          <button
            type="button"
            onClick={handleImportClick}
            className="button sm secondary"
            style={{ gap: '6px', height: '38px', justifyContent: 'center' }}
            title="Upload a previously exported JSON backup"
          >
            <Upload size={13} /> Import Backup
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json"
            style={{ display: 'none' }}
          />
        </div>

        {/* Separator line */}
        <div style={{ borderBottom: '1px dashed var(--color-border)', margin: '4px 0' }} />

        {/* Clear Workspace Data (Destructive Action 1) */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)' }}>Clear Workspace</span>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>Clear custom notes, tests, and playgrounds</span>
          </div>
          <button
            type="button"
            onClick={onClear}
            className="button sm ghost"
            style={{ 
              borderColor: 'rgba(176, 71, 62, 0.4)', 
              color: 'var(--status-error)', 
              height: '34px',
              fontSize: '12px',
              flexShrink: 0
            }}
          >
            <Trash2 size={12} /> Clear Data
          </button>
        </div>

        {/* Reset App State (Destructive Action 2) */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)' }}>Reset Application</span>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>Restore factory defaults and log out</span>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="button sm ghost"
            style={{ 
              borderColor: 'rgba(176, 71, 62, 0.4)', 
              color: 'var(--status-error)', 
              height: '34px',
              fontSize: '12px',
              flexShrink: 0
            }}
          >
            <RefreshCw size={12} /> Reset App
          </button>
        </div>

      </div>
    </div>
  );
};
export default DataManagementCard;
