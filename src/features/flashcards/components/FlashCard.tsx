import React from 'react';
import { Clock, HardDrive, RefreshCw } from 'lucide-react';
import { FlashCard as FlashCardType } from '../types';

interface FlashCardProps {
  card: FlashCardType;
  isFlipped: boolean;
  onFlip: () => void;
  selectedLanguage: 'cpp' | 'python' | 'java' | 'c';
}

export const FlashCard: React.FC<FlashCardProps> = ({
  card,
  isFlipped,
  onFlip,
  selectedLanguage,
}) => {
  return (
    <div className="fc-container">
      {/* Component Specific CSS for 3D Animations */}
      <style>{`
        .fc-container {
          perspective: 1500px;
          width: 100%;
          max-width: 680px;
          height: 420px;
          margin: 0 auto;
        }
        .fc-inner {
          position: relative;
          width: 100%;
          height: 100%;
          transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
          transform-style: preserve-3d;
          cursor: pointer;
        }
        .fc-inner.flipped {
          transform: rotateY(180deg);
        }
        .fc-side {
          position: absolute;
          width: 100%;
          height: 100%;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
          border-radius: var(--radius-lg);
          border: 1px solid var(--color-border);
          background: var(--color-surface);
          display: flex;
          flex-direction: column;
          box-shadow: 0 10px 30px -15px rgba(0,0,0,0.1), var(--shadow-sm);
          padding: 32px;
          box-sizing: border-box;
        }
        .fc-front {
          justify-content: space-between;
          align-items: center;
          text-align: center;
        }
        .fc-back {
          transform: rotateY(180deg);
          justify-content: flex-start;
          gap: 18px;
          overflow-y: auto;
          text-align: left;
        }
        
        /* Custom scrollbar to keep layout clean */
        .fc-back::-webkit-scrollbar {
          width: 6px;
        }
        .fc-back::-webkit-scrollbar-track {
          background: transparent;
        }
        .fc-back::-webkit-scrollbar-thumb {
          background: var(--color-border);
          border-radius: 3px;
        }
      `}</style>

      <div className={`fc-inner ${isFlipped ? 'flipped' : ''}`} onClick={onFlip}>
        
        {/* FRONT SIDE */}
        <div className="fc-side fc-front">
          <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              DSA Concept Question
            </span>
            <span style={{ color: 'var(--color-accent)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 500 }}>
              <RefreshCw size={12} /> Tap to Flip
            </span>
          </div>

          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <h2 style={{ fontSize: '22px', fontWeight: 600, color: 'var(--color-text-primary)', lineHeight: '1.5', margin: 0 }}>
              {card.question}
            </h2>
          </div>

          <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontStyle: 'italic' }}>
            Think about the answer mentally, then flip the card.
          </div>
        </div>

        {/* BACK SIDE */}
        <div className="fc-side fc-back" onClick={(e) => e.stopPropagation()}>
          {/* Prevent flipping when clicking inside selection controls or copy buttons on the back */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              Optimal Answer explanation
            </span>
            <span 
              onClick={onFlip}
              style={{ color: 'var(--color-accent)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 500, cursor: 'pointer' }}
            >
              <RefreshCw size={12} /> Flip Back
            </span>
          </div>

          {/* Description */}
          <div>
            <p style={{ fontSize: '14.5px', color: 'var(--color-text-primary)', lineHeight: '1.6', margin: 0 }}>
              {card.answer}
            </p>
          </div>

          {/* Complexity analysis */}
          <div style={{ display: 'flex', gap: '12px' }}>
            {card.timeComplexity && (
              <span className="tag" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '6px 12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                <Clock size={12} color="var(--color-accent)" /> 
                <strong style={{ color: 'var(--color-text-primary)' }}>Time:</strong> {card.timeComplexity}
              </span>
            )}
            {card.spaceComplexity && (
              <span className="tag" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '6px 12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                <HardDrive size={12} color="var(--color-accent)" />
                <strong style={{ color: 'var(--color-text-primary)' }}>Space:</strong> {card.spaceComplexity}
              </span>
            )}
          </div>

          {/* Code block */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', fontFamily: 'JetBrains Mono', color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Implementation code
              </span>
            </div>
            
            <pre style={{
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: '16px',
              margin: 0,
              fontSize: '13px',
              fontFamily: 'JetBrains Mono, monospace',
              color: 'var(--color-text-primary)',
              overflowX: 'auto',
              lineHeight: '1.5',
              textAlign: 'left',
              maxHeight: '160px',
              overflowY: 'auto'
            }}>
              <code>{card.code[selectedLanguage] || '// Solution not modeled in this language.'}</code>
            </pre>
          </div>

        </div>

      </div>
    </div>
  );
};
