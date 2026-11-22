import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, Sparkles, AlertCircle } from 'lucide-react';
import type { NowNextReview } from '../../../services/learningPlannerService';

interface NowNextReviewWidgetProps {
  data: NowNextReview;
}

export const NowNextReviewWidget: React.FC<NowNextReviewWidgetProps> = ({ data }) => {
  const navigate = useNavigate();

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '14px',
      }}
    >
      {/* 🟢 NOW */}
      <div
        className="card"
        style={{
          padding: '18px 20px',
          background: 'var(--color-surface)',
          border: '1px solid rgba(61, 122, 84, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--status-success)',
                background: 'rgba(61, 122, 84, 0.12)',
                padding: '2px 8px',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              🟢 NOW
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', color: 'var(--color-text-secondary)' }}>
              <Clock size={12} />
              <span>{data.now.durationMinutes}m</span>
            </div>
          </div>

          <h4 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--color-text-primary)' }}>
            {data.now.title}
          </h4>
          <p style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.45 }}>
            {data.now.reason}
          </p>
        </div>

        <button
          onClick={() => navigate(`/vault/${data.now.problemSlug}`)}
          className="button secondary sm"
          style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
        >
          Open Focus Problem <ArrowRight size={13} />
        </button>
      </div>

      {/* 🔵 NEXT */}
      <div
        className="card"
        style={{
          padding: '18px 20px',
          background: 'var(--color-surface)',
          border: '1px solid rgba(37, 99, 235, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--color-accent)',
                background: 'rgba(74, 63, 140, 0.12)',
                padding: '2px 8px',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              🔵 NEXT
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', color: 'var(--color-text-secondary)' }}>
              <Clock size={12} />
              <span>{data.next.durationMinutes}m</span>
            </div>
          </div>

          <h4 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--color-text-primary)' }}>
            {data.next.title}
          </h4>
          <p style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.45 }}>
            {data.next.reason}
          </p>
        </div>

        <button
          onClick={() => navigate(`/vault/${data.next.problemSlug}`)}
          className="button secondary sm"
          style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
        >
          View Next Question <ArrowRight size={13} />
        </button>
      </div>

      {/* 🟣 REVIEW SOON */}
      <div
        className="card"
        style={{
          padding: '18px 20px',
          background: 'var(--color-surface)',
          border: '1px solid rgba(180, 131, 44, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--color-gold)',
                background: 'rgba(180, 131, 44, 0.12)',
                padding: '2px 8px',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              🟣 REVIEW SOON
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', color: 'var(--color-text-secondary)' }}>
              <Clock size={12} />
              <span>{data.reviewSoon.durationMinutes}m</span>
            </div>
          </div>

          <h4 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--color-text-primary)' }}>
            {data.reviewSoon.title}
          </h4>
          <p style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.45 }}>
            {data.reviewSoon.reason}
          </p>
        </div>

        <button
          onClick={() => navigate(`/vault/${data.reviewSoon.problemSlug}`)}
          className="button secondary sm"
          style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
        >
          Check Concept <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );
};
