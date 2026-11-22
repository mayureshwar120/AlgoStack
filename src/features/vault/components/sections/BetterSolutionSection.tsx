import { CollapsibleCard } from '../ui/CollapsibleCard';
import { CodePanel } from '../ui/CodePanel';
import type { VaultContent } from '../../../../types/domain';

interface BetterSolutionSectionProps {
  content?: VaultContent;
  status: 'loading' | 'ready' | 'error';
  isOpen: boolean;
  onToggle: () => void;
}

export function BetterSolutionSection({ content, status, isOpen, onToggle }: BetterSolutionSectionProps) {
  if (status === 'loading') {
    return (
      <CollapsibleCard
        id="vault-section-better"
        sectionNumber={4}
        title="Better Solution"
        triggerLabel="View Better Solution"
        isOpen={isOpen}
        onToggle={onToggle}
      >
        <div className="vault-skeleton-block" style={{ height: '140px', width: '100%', borderRadius: 'var(--radius-md)' }} />
      </CollapsibleCard>
    );
  }

  if (status === 'error' || !content || !content.alternativeSolution) {
    return null;
  }

  const altSol = content.alternativeSolution;

  if (altSol.type === 'none') {
    return (
      <CollapsibleCard
        id="vault-section-better"
        sectionNumber={4}
        title="Better / Alternative Solution"
        triggerLabel="View Solution"
        isOpen={isOpen}
        onToggle={onToggle}
      >
        <div className="text-gray-500 dark:text-gray-400 py-4 text-center">
          No better or alternative solution is available.
        </div>
      </CollapsibleCard>
    );
  }

  const isBetter = altSol.type === 'better';
  const sectionTitle = isBetter ? "Better Solution" : "Alternative Solution";
  const triggerLabel = isBetter ? "View Better Solution" : "View Alternative Solution";

  return (
    <CollapsibleCard
      id="vault-section-better"
      sectionNumber={4}
      title={sectionTitle}
      triggerLabel={triggerLabel}
      isOpen={isOpen}
      onToggle={onToggle}
    >
      <div className="flex flex-col gap-4 pb-2">
        {/* Badge */}
        <div>
          <span 
            className={`inline-block px-2.5 py-1 text-xs font-bold rounded-full tracking-wide text-white uppercase ${
              isBetter ? 'bg-green-600 dark:bg-green-700' : 'bg-blue-600 dark:bg-blue-700'
            }`}
          >
            {isBetter ? 'BETTER SOLUTION' : 'ALTERNATIVE SOLUTION'}
          </span>
        </div>

        {/* Code Block (at the top) */}
        <div>
          <CodePanel code={altSol.code} language={content.betterLanguage || 'cpp'} />
        </div>

        {/* Complexity directly below code */}
        <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
          <div>Time Complexity: <code className="bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded font-mono text-xs">{altSol.timeComplexity}</code></div>
          <div className="mt-1">Space Complexity: <code className="bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded font-mono text-xs">{altSol.spaceComplexity}</code></div>
        </div>
      </div>
    </CollapsibleCard>
  );
}
