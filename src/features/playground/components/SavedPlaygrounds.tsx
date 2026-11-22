import React, { useState } from 'react';
import { Search, FolderOpen, Trash2, Code, Calendar } from 'lucide-react';
import { SavedPlayground } from '../types';
import { VAULT_LANGUAGE_LABELS } from '../../vault/utils/language';

interface SavedPlaygroundsProps {
  savedList: SavedPlayground[];
  onOpen: (playground: SavedPlayground) => void;
  onDelete: (id: string) => void;
}

export const SavedPlaygrounds: React.FC<SavedPlaygroundsProps> = ({
  savedList,
  onOpen,
  onDelete,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  // Filter list by search text in real time
  const filteredList = savedList.filter((item) =>
    item.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (isoStr: string) => {
    try {
      const dt = new Date(isoStr);
      return dt.toLocaleDateString(undefined, { 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--radius-lg)',
      padding: '20px',
      height: '100%',
      minHeight: '400px'
    }}>
      {/* Sidebar title */}
      <div>
        <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <FolderOpen size={16} /> Saved Playgrounds
        </h3>
      </div>

      {/* Sidebar search bar */}
      <div style={{ position: 'relative', width: '100%' }}>
        <div style={{
          position: 'absolute',
          left: '10px',
          top: '50%',
          transform: 'translateY(-50%)',
          color: 'var(--color-text-secondary)',
          display: 'flex',
          alignItems: 'center'
        }}>
          <Search size={14} />
        </div>
        <input
          type="text"
          placeholder="Filter saved workspaces..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            height: '36px',
            padding: '0 10px 0 32px',
            background: 'var(--color-bg)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '13px',
            outline: 'none',
            color: 'var(--color-text-primary)'
          }}
        />
      </div>

      {/* Sidebar list items */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        maxHeight: '420px',
        paddingRight: '4px'
      }}>
        {filteredList.length > 0 ? (
          filteredList.map((item) => (
            <div 
              key={item.id} 
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                padding: '12px',
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                transition: 'border-color var(--transition-base)',
                position: 'relative'
              }}
            >
              {/* Item Title & Language Tag */}
              <div>
                <h4 style={{ 
                  fontSize: '13.5px', 
                  fontWeight: 600, 
                  margin: '0 0 4px 0', 
                  color: 'var(--color-text-primary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '180px'
                }}>
                  {item.title}
                </h4>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className="tag" style={{ fontSize: '9.5px', padding: '2px 6px', background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                    {VAULT_LANGUAGE_LABELS[item.language] || item.language}
                  </span>
                  <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={10} /> {formatDate(item.updatedAt)}
                  </span>
                </div>
              </div>

              {/* Action row (Open / Delete) */}
              <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                <button
                  type="button"
                  className="button sm ghost"
                  onClick={() => onOpen(item)}
                  style={{
                    flex: 1,
                    height: '28px',
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: 0,
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)'
                  }}
                >
                  Open
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  style={{
                    width: '28px',
                    height: '28px',
                    background: 'transparent',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: 'var(--status-error)',
                    transition: 'all var(--transition-base)'
                  }}
                  title="Delete workspace"
                >
                  <Trash2 size={12} />
                </button>
              </div>

            </div>
          ))
        ) : (
          <div style={{ textAlign: 'center', color: 'var(--color-text-secondary)', fontSize: '12px', padding: '24px 0' }}>
            {searchQuery ? 'No matching workspaces.' : 'No saved playgrounds yet.'}
          </div>
        )}
      </div>

    </div>
  );
};
