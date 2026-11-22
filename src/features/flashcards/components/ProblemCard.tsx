import React from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { DeckProblem } from '../types';
import { Difficulty } from '../../../types/domain';

interface ProblemCardProps {
  deckId: string;
  problem: DeckProblem;
}

export const ProblemCard: React.FC<ProblemCardProps> = ({ deckId, problem }) => {
  const getDifficultyStyles = (diff: Difficulty) => {
    switch (diff) {
      case 'Easy':
        return {
          background: 'rgba(16, 185, 129, 0.08)',
          color: 'var(--status-success)'
        };
      case 'Medium':
        return {
          background: 'rgba(245, 158, 11, 0.08)',
          color: 'var(--status-warning)'
        };
      case 'Hard':
        return {
          background: 'rgba(239, 68, 68, 0.08)',
          color: 'var(--status-error)'
        };
      default:
        return {
          background: 'var(--color-bg)',
          color: 'var(--color-text-secondary)'
        };
    }
  };

  const diffStyle = getDifficultyStyles(problem.difficulty);
  const cardCount = problem.cardCount !== undefined ? problem.cardCount : (problem.flashcards ? problem.flashcards.length : 0);

  return (
    <div className="card" style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '20px 24px',
      gap: '16px',
      transition: 'transform var(--transition-base), border-color var(--transition-base)'
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h4 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--color-text-primary)', margin: 0 }}>
            {problem.title.replace(/\s*\(Copy #\d+ - [^)]+\)$/i, '')}
          </h4>
          <span
            className="tag"
            style={{
              background: diffStyle.background,
              color: diffStyle.color,
              fontSize: '11px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: 'var(--radius-sm)'
            }}
          >
            {problem.difficulty}
          </span>
        </div>
        <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
          {cardCount} {cardCount === 1 ? 'Flash Card' : 'Flash Cards'}
        </span>
      </div>

      <Link
        to={`/flashcards/${deckId}/${problem.id}`}
        className="button primary"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          height: '38px',
          padding: '0 16px',
          fontSize: '13px',
          fontWeight: 600
        }}
      >
        <Play size={12} fill="currentColor" /> Start
      </Link>
    </div>
  );
};
