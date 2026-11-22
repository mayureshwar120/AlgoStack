import React from 'react';
import { Link } from 'react-router-dom';
import { Database, Type, Hash, GitCommit, SquareStack, CircleDot, Trees, Network, FolderKanban, Compass, Shuffle, GitMerge, Layers, Search, BookOpen, ArrowRight } from 'lucide-react';
import { FlashcardDeck } from '../types';

interface DeckCardProps {
  deck: FlashcardDeck;
}

const iconMap: Record<string, any> = {
  database: Database,
  type: Type,
  hash: Hash,
  'git-commit': GitCommit,
  'square-stack': SquareStack,
  'circle-dot': CircleDot,
  trees: Trees,
  network: Network,
  'folder-kanban': FolderKanban,
  compass: Compass,
  shuffle: Shuffle,
  'git-merge': GitMerge,
  layers: Layers,
  search: Search
};

export const DeckCard: React.FC<DeckCardProps> = ({ deck }) => {
  const IconComponent = iconMap[deck.iconName] || BookOpen;

  const totalCards = deck.problems.reduce((sum, prob) => sum + prob.flashcards.length, 0);

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', padding: '24px', position: 'relative', overflow: 'hidden' }}>
      <div>
        {/* Header Icon */}
        <div style={{
          width: '42px',
          height: '42px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--color-accent-tint)20',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '16px',
          color: 'var(--color-accent)'
        }}>
          <IconComponent size={22} />
        </div>

        {/* Title & Stats */}
        <h3 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: '8px' }}>
          {deck.name}
        </h3>
        <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '20px' }}>
          {deck.problems.length} {deck.problems.length === 1 ? 'Problem' : 'Problems'} • {totalCards} {totalCards === 1 ? 'Card' : 'Cards'}
        </p>
      </div>

      {/* Start Button */}
      <Link
        to={`/flashcards/${deck.id}`}
        className="button secondary"
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          height: '38px',
          fontSize: '13px',
          fontWeight: 600
        }}
      >
        Start Revision <ArrowRight size={14} />
      </Link>
    </div>
  );
};
