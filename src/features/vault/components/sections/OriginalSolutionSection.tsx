import { CollapsibleCard } from '../ui/CollapsibleCard';
import { CodePanel } from '../ui/CodePanel';
import type { VaultContent } from '../../../../types/domain';

interface OriginalSolutionSectionProps {
  content: VaultContent;
  isOpen: boolean;
  onToggle: () => void;
}

export function OriginalSolutionSection({ content, isOpen, onToggle }: OriginalSolutionSectionProps) {
  return (
    <CollapsibleCard
      id="vault-section-original"
      sectionNumber={2}
      title="My Original Solution"
      triggerLabel="View My Original Solution"
      isOpen={isOpen}
      onToggle={onToggle}
    >
      <CodePanel code={content.originalCode} language={content.originalLanguage} />
    </CollapsibleCard>
  );
}
