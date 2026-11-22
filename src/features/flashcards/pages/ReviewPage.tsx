import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ChevronLeft,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Plus,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { flashcardService } from '../services/flashcardService';
import { FlashCard as FlashCardType } from '../types';
import { FlashCard } from '../components/FlashCard';
import { LanguageSelector } from '../components/LanguageSelector';
import { useSettingsStore } from '../../../store/settingsStore';

const ReviewPage: React.FC = () => {
  const { deckId, problemId } = useParams<{ deckId: string; problemId: string }>();

  const settingsLanguage = useSettingsStore(
    (state) => state.flashcardLanguage || state.defaultLanguage || 'cpp'
  );

  // Page States
  const [cards, setCards] = useState<FlashCardType[]>([]);
  const [problemInfo, setProblemInfo] = useState<{ id: string; title: string; slug: string; difficulty: string } | null>(null);
  const [deckInfo, setDeckInfo] = useState<{ id: string; name: string } | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<'cpp' | 'python' | 'java' | 'c'>(
    () => settingsLanguage as any
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingMore, setAddingMore] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [reviewedCards, setReviewedCards] = useState<Record<string, boolean>>({});

  const cardStartTimeRef = useRef<number>(Date.now());

  // Sync reference language when settings language changes
  useEffect(() => {
    setSelectedLanguage(settingsLanguage as any);
  }, [settingsLanguage]);

  // Load cards from PostgreSQL via API (or trigger initial 25-card generation)
  useEffect(() => {
    if (!problemId) return;

    let mounted = true;
    setLoading(true);
    setError(null);
    setAddError(null);

    flashcardService
      .getProblemCards(problemId, deckId)
      .then((res) => {
        if (!mounted) return;
        setCards(res.cards || []);
        setProblemInfo(res.problem);
        setDeckInfo(res.deck);
        setLoading(false);
        cardStartTimeRef.current = Date.now();
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err?.message || 'Failed to load flash cards');
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [problemId, deckId]);

  // Reset timer whenever current card changes
  useEffect(() => {
    cardStartTimeRef.current = Date.now();
  }, [currentIndex]);

  const totalCards = cards.length;
  const currentCard = cards[currentIndex];

  const handlePrev = () => {
    if (currentIndex > 0) {
      setIsFlipped(false);
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < totalCards - 1) {
      setIsFlipped(false);
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  // Add More Cards (+25 cards up to 100 max)
  const handleAddMore = async () => {
    if (!problemId || addingMore || totalCards >= 100) return;

    setAddingMore(true);
    setAddError(null);

    try {
      const res = await flashcardService.addMoreCards(problemId);
      setCards(res.cards);
    } catch (err: any) {
      setAddError(err?.message || 'Unable to generate additional cards right now. Try again.');
    } finally {
      setAddingMore(false);
    }
  };

  // Record Review Result (Need Practice vs Got It)
  const handleRateReview = async (isCorrect: boolean) => {
    if (!currentCard || !problemInfo) return;

    const responseTimeMs = Math.max(100, Date.now() - cardStartTimeRef.current);
    setReviewedCards((prev) => ({ ...prev, [currentCard.id]: isCorrect }));

    try {
      await flashcardService.recordReview({
        cardId: currentCard.id,
        problemId: problemInfo.id,
        isCorrect,
        responseTimeMs,
      });
    } catch (err) {
      console.warn('Failed to record review to database:', err);
    }

    // Advance to next card if available
    if (currentIndex < totalCards - 1) {
      setTimeout(() => {
        setIsFlipped(false);
        setCurrentIndex((prev) => prev + 1);
      }, 250);
    }
  };

  if (loading) {
    return (
      <div className="page-stack" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <Link
          to={deckId ? `/flashcards/${deckId}` : '/flashcards'}
          className="button secondary sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', alignSelf: 'flex-start' }}
        >
          <ChevronLeft size={14} /> Back to Flash Cards
        </Link>
        <div
          className="card"
          style={{
            padding: '64px 32px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            color: 'var(--color-text-secondary)',
          }}
        >
          <Loader2 size={32} className="animate-spin" color="var(--color-accent)" />
          <h3 style={{ margin: 0, color: 'var(--color-text-primary)' }}>Loading Problem Flashcards</h3>
          <p style={{ margin: 0, fontSize: '14.5px', maxWidth: '420px', lineHeight: 1.5 }}>
            Synthesizing 25 problem-specific flashcards covering core logic, parameters, edge cases, and code implementation...
          </p>
        </div>
      </div>
    );
  }

  if (error || !problemInfo) {
    return (
      <div className="page-stack">
        <Link
          to={deckId ? `/flashcards/${deckId}` : '/flashcards'}
          className="button secondary sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}
        >
          <ChevronLeft size={14} /> Back to Flash Cards
        </Link>
        <div className="card" style={{ padding: '32px', textAlign: 'center' }}>
          <h3 style={{ color: 'var(--color-text-primary)', margin: '0 0 8px 0' }}>Problem Not Found</h3>
          <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>
            {error || 'The requested flash cards could not be loaded.'}
          </p>
        </div>
      </div>
    );
  }

  const currentDeckName = deckInfo?.name || 'Topic';
  const currentCardReviewState = currentCard ? reviewedCards[currentCard.id] : undefined;

  return (
    <div
      className="page-stack"
      style={{ display: 'flex', flexDirection: 'column', gap: '24px', alignItems: 'stretch' }}
    >
      {/* Top Header Block */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <Link
            to={`/flashcards/${deckId || deckInfo?.id || 'arrays'}`}
            className="button secondary sm"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              height: '32px',
              padding: '0 12px',
              alignSelf: 'flex-start',
            }}
          >
            <ChevronLeft size={14} /> Back to {currentDeckName}
          </Link>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
            <h1
              style={{
                fontSize: '1.75rem',
                fontWeight: 700,
                margin: 0,
                color: 'var(--color-text-primary)',
              }}
            >
              {problemInfo.title.replace(/\s*\(Copy #\d+ - [^)]+\)$/i, '')}
            </h1>
            <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>
              ({currentDeckName} Deck)
            </span>
          </div>
        </div>

        {/* Header Right Actions: Card Limits & Reference Language */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          {/* Card Count & Add More Button */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              padding: '4px 8px 4px 12px',
              borderRadius: 'var(--radius-md)',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--color-text-secondary)',
              }}
            >
              {totalCards} / 100 Cards
            </span>

            {totalCards < 100 ? (
              <button
                type="button"
                className="button secondary sm"
                onClick={handleAddMore}
                disabled={addingMore}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  height: '28px',
                  fontSize: '12px',
                  padding: '0 10px',
                  fontWeight: 600,
                }}
              >
                {addingMore ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
                {addingMore ? 'Adding +25...' : '+ Add 25 More'}
              </button>
            ) : (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: 'var(--status-success)',
                  background: 'rgba(16, 185, 129, 0.08)',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                Maximum Reached
              </span>
            )}
          </div>

          {/* Reference Language Selector */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--color-text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Reference Language
            </span>
            <LanguageSelector selectedLanguage={selectedLanguage} onChange={setSelectedLanguage} />
          </div>
        </div>
      </div>

      {/* Generation Error Banner */}
      {addError && (
        <div
          className="card"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '12px 18px',
            background: 'rgba(239, 68, 68, 0.06)',
            borderColor: 'rgba(239, 68, 68, 0.3)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--status-error)', fontSize: '13.5px' }}>
            <AlertCircle size={16} />
            <span>{addError}</span>
          </div>
          <button
            type="button"
            className="button secondary sm"
            onClick={handleAddMore}
            disabled={addingMore}
            style={{ height: '28px', fontSize: '12px' }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Progress & Card Index display */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '8px',
          margin: '8px 0 -8px 0',
        }}
      >
        <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
          Card <strong style={{ color: 'var(--color-text-primary)' }}>{currentIndex + 1}</strong> of{' '}
          <strong>{totalCards}</strong>
        </span>
        <div
          style={{
            width: '120px',
            height: '6px',
            background: 'var(--color-border)',
            borderRadius: '3px',
            overflow: 'hidden',
            display: 'inline-block',
          }}
        >
          <div
            style={{
              height: '100%',
              background: 'var(--color-accent)',
              width: `${((currentIndex + 1) / Math.max(1, totalCards)) * 100}%`,
              transition: 'width 0.3s ease',
            }}
          />
        </div>

        {currentCard?.category && (
          <span
            className="tag"
            style={{
              fontSize: '11px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(var(--color-accent-rgb, 99, 102, 241), 0.08)',
              color: 'var(--color-accent)',
              textTransform: 'uppercase',
            }}
          >
            {currentCard.category.replace(/_/g, ' ')}
          </span>
        )}
      </div>

      {/* Interactive flashcard Area */}
      <div style={{ margin: '12px 0' }}>
        {currentCard ? (
          <FlashCard
            card={currentCard}
            isFlipped={isFlipped}
            onFlip={handleFlip}
            selectedLanguage={selectedLanguage}
          />
        ) : (
          <div className="card" style={{ padding: '64px', textAlign: 'center' }}>
            No cards are available.
          </div>
        )}
      </div>

      {/* Recall Feedback Options (When Card is Flipped) */}
      {isFlipped && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <button
            type="button"
            className="button secondary"
            onClick={() => handleRateReview(false)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              height: '38px',
              padding: '0 16px',
              fontSize: '13px',
              fontWeight: 600,
              color: currentCardReviewState === false ? '#fff' : 'var(--status-error)',
              background: currentCardReviewState === false ? 'var(--status-error)' : 'rgba(239, 68, 68, 0.06)',
              borderColor: 'rgba(239, 68, 68, 0.3)',
            }}
          >
            <XCircle size={15} /> Need Practice
          </button>

          <button
            type="button"
            className="button secondary"
            onClick={() => handleRateReview(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              height: '38px',
              padding: '0 16px',
              fontSize: '13px',
              fontWeight: 600,
              color: currentCardReviewState === true ? '#fff' : 'var(--status-success)',
              background: currentCardReviewState === true ? 'var(--status-success)' : 'rgba(16, 185, 129, 0.06)',
              borderColor: 'rgba(16, 185, 129, 0.3)',
            }}
          >
            <CheckCircle2 size={15} /> Got It
          </button>
        </div>
      )}

      {/* Control Buttons */}
      <div
        style={{
          display: 'flex',
          justifyItems: 'center',
          justifyContent: 'center',
          gap: '16px',
          marginTop: '4px',
        }}
      >
        {/* Previous Button */}
        <button
          type="button"
          className="button secondary"
          onClick={handlePrev}
          disabled={currentIndex === 0}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            height: '42px',
            padding: '0 20px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: currentIndex === 0 ? 'not-allowed' : 'pointer',
          }}
        >
          <ArrowLeft size={16} /> Previous
        </button>

        {/* Flip Card Button */}
        <button
          type="button"
          className="button primary"
          onClick={handleFlip}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            height: '42px',
            padding: '0 24px',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          <RefreshCw size={16} /> Flip Card
        </button>

        {/* Next Button */}
        <button
          type="button"
          className="button secondary"
          onClick={handleNext}
          disabled={currentIndex === totalCards - 1}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            height: '42px',
            padding: '0 20px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: currentIndex === totalCards - 1 ? 'not-allowed' : 'pointer',
          }}
        >
          Next <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default ReviewPage;
