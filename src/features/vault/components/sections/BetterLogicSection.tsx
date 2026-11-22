import { LogicTimeline } from '../ui/LogicTimeline';
import type { VaultContent } from '../../../../types/domain';
import { MarkdownRenderer } from '../../../../components/ui/MarkdownRenderer';
import { InteractiveWalkthrough } from '../ui/InteractiveWalkthrough';
import { splitLogicAndWalkthrough } from '../../utils/walkthroughParser';

interface BetterLogicSectionProps {
  content?: VaultContent;
  status: 'loading' | 'ready' | 'error';
  onWalkthroughComplete?: () => void;
}

export function BetterLogicSection({ content, status, onWalkthroughComplete }: BetterLogicSectionProps) {
  if (status === 'loading') {
    return (
      <article id="vault-section-better-logic" className="vault-section-card vault-logic-section vault-section-anchor vault-skeleton">
        <div className="vault-section-header">
          <span className="vault-section-index">5</span>
          <div>
            <p className="vault-section-eyebrow">Always visible</p>
            <h2>Logic Behind Better Solution</h2>
          </div>
        </div>
        <div className="vault-skeleton-block" style={{ height: '100px', width: '100%', borderRadius: 'var(--radius-md)' }} />
      </article>
    );
  }

  if (status === 'error' || !content || !content.alternativeSolution) {
    return null;
  }

  const altSol = content.alternativeSolution;

  if (altSol.type === 'none') {
    return null;
  }

  const isBetter = altSol.type === 'better';
  const heading = isBetter ? "Logic Behind Better Solution" : "Logic Behind Alternative Solution";
  const desc = isBetter ? "Why This Solution Is Better" : "Alternative Solution Complexity Profile";

  const { approachText, walkthroughText, walkthroughTitle } = splitLogicAndWalkthrough(altSol.logic || '');

  return (
    <article id="vault-section-better-logic" className="vault-section-card vault-logic-section vault-section-anchor">
      <div className="vault-section-header">
        <span className="vault-section-index">5</span>
        <div>
          <p className="vault-section-eyebrow">Always visible</p>
          <h2>{heading}</h2>
          <p className="vault-section-desc">{desc}</p>
          
          {approachText && (
            <div className="vault-section-desc" style={{ marginTop: '12px' }}>
              <MarkdownRenderer text={approachText} />
            </div>
          )}
        </div>
      </div>

      <InteractiveWalkthrough
        title={walkthroughTitle || '2. Walkthrough Example'}
        walkthroughText={walkthroughText}
        fallbackSteps={altSol.steps}
        onComplete={onWalkthroughComplete}
      />

      {altSol.steps && altSol.steps.length > 0 && (
        <LogicTimeline title="3. Logic Breakdown" steps={altSol.steps} />
      )}

      <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--color-border)' }}>
        <h3 className="text-base font-bold text-gray-900 dark:text-white mb-3" style={{ fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-text-secondary)' }}>
          4. Complexity
        </h3>
        <div className="vault-complexity-row" style={{ display: 'flex', gap: '24px', fontSize: '0.95rem' }}>
          <span><strong>Time Complexity:</strong> {altSol.timeComplexity}</span>
          <span><strong>Space Complexity:</strong> {altSol.spaceComplexity}</span>
        </div>
      </div>
    </article>
  );
}
