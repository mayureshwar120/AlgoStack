import { LogicTimeline } from '../ui/LogicTimeline';
import type { VaultContent } from '../../../../types/domain';
import { MarkdownRenderer } from '../../../../components/ui/MarkdownRenderer';
import { InteractiveWalkthrough } from '../ui/InteractiveWalkthrough';
import { splitLogicAndWalkthrough } from '../../utils/walkthroughParser';

interface OriginalLogicSectionProps {
  content?: VaultContent;
  status: 'loading' | 'ready' | 'error';
  onRetry?: () => void;
  hasUserSolution?: boolean;
  onWalkthroughComplete?: () => void;
}

export function OriginalLogicSection({
  content,
  status,
  onRetry,
  hasUserSolution = true,
  onWalkthroughComplete,
}: OriginalLogicSectionProps) {
  if (!hasUserSolution) {
    return (
      <article id="vault-section-original-logic" className="vault-section-card vault-logic-section vault-section-anchor">
        <div className="vault-section-header">
          <span className="vault-section-index">3</span>
          <div>
            <p className="vault-section-eyebrow">Always visible</p>
            <h2>Logic Behind My Solution</h2>
          </div>
        </div>
        <div 
          style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center', 
            padding: '40px 24px', 
            textAlign: 'center' 
          }}
        >
          <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>
            No solution code was provided.
          </p>
        </div>
      </article>
    );
  }

  if (status === 'loading') {
    return (
      <article id="vault-section-original-logic" className="vault-section-card vault-logic-section vault-section-anchor vault-skeleton">
        <div className="vault-section-header">
          <span className="vault-section-index">3</span>
          <div>
            <p className="vault-section-eyebrow">Always visible</p>
            <h2>Logic Behind My Solution</h2>
          </div>
        </div>
        <div 
          className="vault-skeleton-block vault-skeleton-card" 
          style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center', 
            gap: '8px', 
            padding: '24px' 
          }}
        >
          <p className="font-semibold text-gray-700 dark:text-gray-300 animate-pulse" style={{ margin: 0, fontSize: '1.1rem' }}>
            AI is analyzing your solution...
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400" style={{ margin: 0 }}>
            Wait a moment — AI is generating your solution logic.
          </p>
        </div>
      </article>
    );
  }

  if (status === 'error' || !content || !content.originalApproach) {
    return (
      <article id="vault-section-original-logic" className="vault-section-card vault-logic-section vault-section-anchor">
        <div className="vault-section-header">
          <span className="vault-section-index">3</span>
          <div>
            <p className="vault-section-eyebrow">Always visible</p>
            <h2>Logic Behind My Solution</h2>
          </div>
        </div>
        <div 
          style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center', 
            gap: '16px', 
            padding: '40px 24px', 
            textAlign: 'center' 
          }}
        >
          <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>
            Failed to generate AI logic explanation.
          </p>
          {onRetry && (
            <button className="button primary" onClick={onRetry}>
              Retry Analysis
            </button>
          )}
        </div>
      </article>
    );
  }

  const approachRaw = content.originalApproach.approach || '';
  const { approachText, walkthroughText, walkthroughTitle } = splitLogicAndWalkthrough(approachRaw);

  return (
    <article id="vault-section-original-logic" className="vault-section-card vault-logic-section vault-section-anchor">
      <div className="vault-section-header">
        <span className="vault-section-index">3</span>
        <div>
          <p className="vault-section-eyebrow">Always visible</p>
          <h2>Logic Behind My Solution</h2>
          {approachText && (
            <div className="vault-section-desc" style={{ marginTop: '12px' }}>
              <MarkdownRenderer text={approachText} />
            </div>
          )}
        </div>
      </div>

      <InteractiveWalkthrough
        title={walkthroughTitle || 'Walkthrough Example'}
        walkthroughText={walkthroughText}
        fallbackSteps={content.originalApproach.steps}
        onComplete={onWalkthroughComplete}
      />

      <LogicTimeline title="Logic Breakdown" steps={content.originalApproach.steps} />
      <div className="vault-complexity-row">
        <span>Time: {content.originalApproach.timeComplexity}</span>
        <span>Space: {content.originalApproach.spaceComplexity}</span>
      </div>
    </article>
  );
}
