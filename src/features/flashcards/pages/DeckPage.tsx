import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronLeft, Inbox, Loader2 } from 'lucide-react';
import { flashcardService } from '../services/flashcardService';
import { FlashcardDeck } from '../types';
import { ProblemCard } from '../components/ProblemCard';

const DeckPage: React.FC = () => {
  const { deckId } = useParams<{ deckId: string }>();
  const [deck, setDeck] = useState<FlashcardDeck | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!deckId) return;
    let mounted = true;
    flashcardService
      .getDeck(deckId)
      .then((data) => {
        if (mounted) {
          setDeck(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err?.message || 'Failed to load topic deck');
          setLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, [deckId]);

  if (loading) {
    return (
      <div className="page-stack">
        <Link to="/flashcards" className="button secondary sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
          <ChevronLeft size={14} /> Back to Flash Cards
        </Link>
        <div className="card" style={{ padding: '48px 32px', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', color: 'var(--color-text-secondary)' }}>
          <Loader2 size={18} className="animate-spin" />
          <span style={{ fontSize: '14.5px' }}>Loading topic deck from database...</span>
        </div>
      </div>
    );
  }

  if (!deck || error) {
    return (
      <div className="page-stack">
        <Link to="/flashcards" className="button secondary sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
          <ChevronLeft size={14} /> Back to Flash Cards
        </Link>
        <div className="card" style={{ padding: '32px', textAlign: 'center' }}>
          <h3 style={{ color: 'var(--color-text-primary)', margin: '0 0 8px 0' }}>Deck Not Found</h3>
          <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>{error || 'The requested topic deck could not be loaded.'}</p>
        </div>
      </div>
    );
  }

  const totalCards = deck.problems.reduce((sum, p) => sum + (p.cardCount !== undefined ? p.cardCount : (p.flashcards ? p.flashcards.length : 0)), 0);

  return (
    <div className="page-stack" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
      {/* Header section with Back Button */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <Link
            to="/flashcards"
            className="button secondary sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', height: '32px', padding: '0 12px' }}
          >
            <ChevronLeft size={14} /> Back to Decks
          </Link>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
            {deck.name} Revision Deck
          </h1>
          <p style={{ fontSize: '14.5px', color: 'var(--color-text-secondary)', margin: 0 }}>
            {deck.problems.length} {deck.problems.length === 1 ? 'topic area' : 'topic areas'} • {totalCards} {totalCards === 1 ? 'total cards' : 'total cards'}
          </p>
        </div>
      </div>

      {/* Problems Card List */}
      {deck.problems.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {deck.problems.map((problem) => (
            <ProblemCard key={problem.id} deckId={deck.id} problem={problem} />
          ))}
        </div>
      ) : (
        <div className="card" style={{
          textAlign: 'center',
          padding: '48px 32px',
          color: 'var(--color-text-secondary)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px'
        }}>
          <Inbox size={32} color="var(--color-text-secondary)" />
          <p style={{ fontSize: '15px', margin: 0 }}>
            There are currently no revision cards created for this deck. Check back soon!
          </p>
        </div>
      )}
    </div>
  );
};

export default DeckPage;
