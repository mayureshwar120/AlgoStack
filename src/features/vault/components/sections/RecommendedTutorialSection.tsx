import { Play, AlertCircle } from 'lucide-react';
import type { YouTubeVideo } from '../../../../types/domain';

interface RecommendedTutorialSectionProps {
  tutorial?: (YouTubeVideo & { explanation: string }) | null;
  status: 'loading' | 'ready' | 'error';
  onRetry: () => void;
  onWatch: () => void;
  isCompleted?: boolean;
}

export function RecommendedTutorialSection({
  tutorial,
  status,
  onRetry,
  onWatch,
  isCompleted = false,
}: RecommendedTutorialSectionProps) {
  return (
    <article id="vault-section-youtube" className="vault-section-card vault-section-anchor">
      <div className="vault-section-header">
        <div className="vault-section-index" style={{ background: 'var(--color-primary)', color: 'white' }}>
          <Play size={16} fill="currentColor" style={{ marginLeft: '2px' }} />
        </div>
        <div>
          <p className="vault-section-eyebrow">Video Tutorial</p>
          <h2>Recommended Tutorial</h2>
        </div>
      </div>

      <div className="vault-reading-body" style={{ marginTop: '20px' }}>
        {status === 'loading' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px 0' }}>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
              Finding a useful tutorial for this problem...
            </p>
            <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <div className="vault-skeleton-block" style={{ width: '180px', height: '110px', background: 'var(--color-border)', borderRadius: 'var(--radius-md)' }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '200px' }}>
                <div className="vault-skeleton-block" style={{ width: '80%', height: '16px', background: 'var(--color-border)', borderRadius: 'var(--radius-sm)' }} />
                <div className="vault-skeleton-block" style={{ width: '50%', height: '14px', background: 'var(--color-border)', borderRadius: 'var(--radius-sm)' }} />
                <div className="vault-skeleton-block" style={{ width: '90%', height: '14px', background: 'var(--color-border)', borderRadius: 'var(--radius-sm)', marginTop: '8px' }} />
              </div>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '24px 0', gap: '12px' }}>
            <AlertCircle size={32} style={{ color: 'var(--status-error)' }} />
            <div>
              <p style={{ margin: '0 0 4px 0', color: 'var(--color-text-primary)', fontSize: '14px', fontWeight: 600 }}>
                Unable to find a tutorial right now.
              </p>
              <p style={{ margin: 0, color: 'var(--color-text-secondary)', fontSize: '13px' }}>
                Please check your internet connection or try again.
              </p>
            </div>
            <button
              type="button"
              className="button secondary sm"
              onClick={onRetry}
              style={{ marginTop: '4px' }}
            >
              Retry Search
            </button>
          </div>
        )}

        {status === 'ready' && tutorial && (
          <div className="recommended-tutorial-card" style={{
            display: 'flex',
            gap: '24px',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg)',
            padding: '20px',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
            position: 'relative',
          }}>
            {/* Completion Indicator */}
            {isCompleted && (
              <span style={{
                position: 'absolute',
                top: '12px',
                right: '16px',
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--color-success)',
                background: 'var(--color-success-light, #e6f7ed)',
                padding: '2px 8px',
                borderRadius: '100px',
                border: '1px solid var(--color-success)'
              }}>
                Watched
              </span>
            )}

            {/* Thumbnail */}
            <div style={{
              width: '180px',
              height: '110px',
              borderRadius: 'var(--radius-md)',
              overflow: 'hidden',
              position: 'relative',
              background: 'var(--color-bg)',
              flexShrink: 0,
            }}>
              <img
                src={tutorial.thumbnailUrl}
                alt={tutorial.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0,0,0,0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: 0.9,
              }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: 'var(--color-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  boxShadow: 'var(--shadow-md)',
                }}>
                  <Play size={16} fill="currentColor" style={{ marginLeft: '2px' }} />
                </div>
              </div>
            </div>

            {/* Info */}
            <div style={{ flex: 1, minWidth: '240px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div>
                <h4 style={{
                  fontSize: '15px',
                  fontWeight: 600,
                  color: 'var(--color-text-primary)',
                  margin: '0 0 4px 0',
                  lineHeight: 1.4,
                  paddingRight: isCompleted ? '70px' : '0'
                }}>
                  {tutorial.title}
                </h4>
                <p style={{
                  fontSize: '12px',
                  color: 'var(--color-text-secondary)',
                  margin: 0,
                  fontWeight: 500,
                }}>
                  {tutorial.channelName}
                </p>
              </div>

              <div>
                <strong style={{ fontSize: '12px', color: 'var(--color-text-primary)', display: 'block', marginBottom: '2px' }}>
                  Why this tutorial?
                </strong>
                <p style={{
                  fontSize: '13px',
                  color: 'var(--color-text-secondary)',
                  margin: 0,
                  lineHeight: 1.5,
                }}>
                  {tutorial.explanation}
                </p>
              </div>

              <a
                href={tutorial.url}
                target="_blank"
                rel="noopener noreferrer"
                className="button primary sm"
                onClick={onWatch}
                style={{
                  alignSelf: 'flex-start',
                  marginTop: '6px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  textDecoration: 'none',
                }}
              >
                <Play size={12} fill="currentColor" />
                Watch Tutorial
              </a>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
