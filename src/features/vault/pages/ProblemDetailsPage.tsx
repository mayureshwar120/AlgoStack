import { useParams } from 'react-router-dom';
import { KnowledgeVaultView } from '../components/KnowledgeVaultView';

export function ProblemDetailsPage() {
  const { problemId } = useParams();

  if (!problemId) {
    return null;
  }

  return <KnowledgeVaultView problemId={problemId} />;
}
