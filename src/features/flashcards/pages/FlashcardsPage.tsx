import React, { useState, useEffect } from 'react';
import { Search, Info, Loader2 } from 'lucide-react';
import { flashcardService } from '../services/flashcardService';
import { FlashcardDeck } from '../types';
import { DeckCard } from '../components/DeckCard';

const FlashcardsPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    flashcardService
      .getDecks()
      .then((data) => {
        if (mounted) {
          setDecks(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err?.message || 'Failed to load flashcard decks');
          setLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Filter decks by name or by problem titles contained inside the deck
  const filteredDecks = decks.filter((deck) => {
    const query = searchQuery.toLowerCase();
    const matchesDeckName = deck.name.toLowerCase().includes(query);
    const matchesProblemName = deck.problems.some((prob) =>
      prob.title.toLowerCase().includes(query)
    );
    return matchesDeckName || matchesProblemName;
  });

  return (
    <div className="page-stack" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
      {/* Header section */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)', letterSpacing: '-0.02em' }}>
          Flash Cards
        </h1>
        <p style={{ fontSize: '15px', color: 'var(--color-text-secondary)', margin: 0 }}>
          Quick DSA Revision. Mentally formulate solution outlines and flip cards to double-check complexities and implementations.
        </p>
      </div>

      {/* Info Notice Panel */}
      <div className="card" style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '12px',
        padding: '16px 20px',
        background: 'rgba(var(--color-accent-rgb, 99, 102, 241), 0.04)',
        borderColor: 'var(--color-accent-tint)50',
      }}>
        <Info size={18} color="var(--color-accent)" style={{ marginTop: '2px', flexShrink: 0 }} />
        <span style={{ fontSize: '13.5px', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
          <strong>No scoring, no quizzes.</strong> Active learning is most effective when you formulate details yourself. Review at your own pace click through key steps of optimal implementations to reinforce memory before coding templates.
        </span>
      </div>

      {/* Search Controls */}
      <div style={{ position: 'relative', width: '100%', maxWidth: '400px' }}>
        <div style={{
          position: 'absolute',
          left: '12px',
          top: '50%',
          transform: 'translateY(-50%)',
          color: 'var(--color-text-secondary)',
          display: 'flex',
          alignItems: 'center'
        }}>
          <Search size={16} />
        </div>
        <input
          type="text"
          placeholder="Search decks or topics (e.g. Heap, Array)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            height: '42px',
            padding: '0 16px 0 38px',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--color-text-primary)',
            fontSize: '14.5px',
            outline: 'none',
            transition: 'border-color var(--transition-base)'
          }}
        />
      </div>

      {/* Deck Grid List */}
      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 32px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
          <Loader2 size={18} className="animate-spin" />
          <span style={{ fontSize: '14.5px' }}>Loading topic decks from database...</span>
        </div>
      ) : error ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 32px', color: 'var(--status-error)' }}>
          <p style={{ fontSize: '15px', margin: 0 }}>{error}</p>
        </div>
      ) : filteredDecks.length > 0 ? (
        <div className="track-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: 'var(--space-lg)'
        }}>
          {filteredDecks.map((deck) => (
            <div key={deck.id} className="deck-card-wrap">
              <DeckCard deck={deck} />
            </div>
          ))}
        </div>
      ) : (
        <div className="card" style={{
          textAlign: 'center',
          padding: '48px 32px',
          color: 'var(--color-text-secondary)'
        }}>
          <p style={{ fontSize: '15px', margin: 0 }}>
            No topics matched "{searchQuery}". Try searching for dynamic variables, trees, or stacks.
          </p>
        </div>
      )}
    </div>
  );
};

export default FlashcardsPage;
