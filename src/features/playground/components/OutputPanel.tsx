import React from 'react';
import { Terminal, Clock, Cpu } from 'lucide-react';

interface OutputPanelProps {
  output: string;
  status: 'idle' | 'running' | 'success' | 'error';
  executionTime?: number; // mock ms
  memoryUsage?: number;   // mock MB
}

export const OutputPanel: React.FC<OutputPanelProps> = ({
  output,
  status,
  executionTime,
  memoryUsage,
}) => {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '16px', height: '100%', minHeight: '180px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Terminal size={14} /> Console Output (stdout)
        </label>
        
        {/* Status indicator */}
        {status !== 'idle' && (
          <span 
            className="tag" 
            style={{ 
              fontSize: '10px', 
              fontWeight: 700, 
              padding: '2px 8px', 
              textTransform: 'uppercase',
              background: status === 'success' ? 'rgba(47, 158, 92, 0.1)' : status === 'error' ? 'rgba(176, 71, 62, 0.1)' : 'rgba(199, 138, 31, 0.1)',
              color: status === 'success' ? 'var(--status-success)' : status === 'error' ? 'var(--status-error)' : 'var(--status-warning)',
              border: 'none'
            }}
          >
            {status === 'running' ? 'Running' : status === 'success' ? 'Finished' : 'Error'}
          </span>
        )}
      </div>

      {/* Terminal Board */}
      <div style={{
        flex: 1,
        background: '#151515',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-sm)',
        padding: '12px 16px',
        fontFamily: 'JetBrains Mono, Courier New, monospace',
        fontSize: '13px',
        color: '#dfdfdf',
        whiteSpace: 'pre-wrap',
        overflowY: 'auto',
        minHeight: '80px',
        maxHeight: '260px',
        textAlign: 'left',
        lineHeight: '1.6'
      }}>
        {status === 'idle' ? (
          <span style={{ color: 'var(--color-text-secondary)', fontStyle: 'italic' }}>
            Run code to view output console logs...
          </span>
        ) : status === 'running' ? (
          <span style={{ color: 'var(--status-warning)' }}>
            编译中... Compiling and running code...
          </span>
        ) : (
          output || <span style={{ color: 'var(--color-text-secondary)' }}>Code executed successfully with no output stdout.</span>
        )}
      </div>

      {/* Performance metrics banner */}
      {status === 'success' && executionTime !== undefined && memoryUsage !== undefined && (
        <div style={{ display: 'flex', gap: '16px', marginTop: '4px', fontSize: '12px', color: 'var(--color-text-secondary)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={12} /> <strong style={{ color: 'var(--color-text-primary)' }}>Time:</strong> {executionTime}ms
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Cpu size={12} /> <strong style={{ color: 'var(--color-text-primary)' }}>Memory:</strong> {memoryUsage}MB
          </span>
        </div>
      )}
    </div>
  );
};
