import type { Problem, ProblemIntelligence } from '../../../../types/domain';

interface ProblemStatementSectionProps {
  problem: Problem;
  intelligence?: ProblemIntelligence | null;
  status: 'loading' | 'ready' | 'error';
  onRetry: () => void;
}

const SEEDED_PROBLEM_EXAMPLES: Record<string, { input: string; output: string; explanation: string }> = {
  'two-sum': {
    input: 'nums = [2,7,11,15], target = 9',
    output: '[0,1]',
    explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].'
  },
  'valid-parentheses': {
    input: 's = "()"',
    output: 'true',
    explanation: 'The brackets close in the correct order and match corresponding types.'
  },
  'binary-search': {
    input: 'nums = [-1,0,3,5,9,12], target = 9',
    output: '4',
    explanation: '9 exists in nums and its index is 4.'
  },
  'koko-eating-bananas': {
    input: 'piles = [3,6,7,11], h = 8',
    output: '4',
    explanation: 'At speed 4, Koko eats all bananas in 8 hours.'
  },
  'number-of-islands': {
    input: 'grid = [\n  ["1","1","0"],\n  ["1","1","0"],\n  ["0","0","0"]\n]',
    output: '1',
    explanation: 'There is only one island formed by connected 1s.'
  }
};

export function ProblemStatementSection({ problem, intelligence, status, onRetry }: ProblemStatementSectionProps) {
  const cleanTitle = problem.title.replace(/\s*\(Copy #\d+ - [^)]+\)$/i, '');
  const descData = intelligence?.descriptionData;
  const seedExample = SEEDED_PROBLEM_EXAMPLES[problem.slug] || SEEDED_PROBLEM_EXAMPLES[problem.id];

  const statement = descData?.problemStatement || problem.description;
  const example = (descData?.example && (descData.example.input || descData.example.output))
    ? descData.example
    : seedExample;
  const constraints = descData?.constraints || problem.constraints || [];

  return (
    <article id="vault-section-statement" className="vault-section-card vault-reading-section vault-section-anchor">
      <div className="vault-section-header">
        <span className="vault-section-index">1</span>
        <div>
          <p className="vault-section-eyebrow">Problem Statement</p>
          <h1>{cleanTitle}</h1>
        </div>
      </div>

      <div className="vault-statement-meta">
        <span className={`badge ${problem.difficulty.toLowerCase()}`}>{problem.difficulty}</span>
        <div className="tag-row">
          {problem.tags.map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="vault-reading-body">
        {status === 'loading' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '8px 0' }}>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
              Loading problem statement...
            </p>
            <div className="vault-skeleton-block" style={{ width: '100%', height: '16px', background: 'var(--color-border)', borderRadius: 'var(--radius-sm)' }} />
            <div className="vault-skeleton-block" style={{ width: '90%', height: '16px', background: 'var(--color-border)', borderRadius: 'var(--radius-sm)' }} />
            <div className="vault-skeleton-block" style={{ width: '40%', height: '16px', background: 'var(--color-border)', borderRadius: 'var(--radius-sm)', marginTop: '8px' }} />
          </div>
        )}

        {status === 'error' && (
          <div style={{ padding: '8px 0' }}>
            <p style={{ margin: '0 0 12px 0', color: 'var(--status-error)', fontSize: '13px', fontWeight: 500 }}>
              Unable to load the problem statement.
            </p>
            <button
              type="button"
              className="button secondary sm"
              onClick={onRetry}
            >
              Retry
            </button>
          </div>
        )}

        {status === 'ready' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: '8px', fontFamily: "'Space Grotesk', sans-serif" }}>
                Problem Statement:
              </h4>
              <p style={{ margin: 0, lineHeight: 1.6, color: 'var(--color-text-primary)', whiteSpace: 'pre-wrap' }}>{statement}</p>
            </div>

            {example && (example.input || example.output) && (
              <div>
                <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: '8px', fontFamily: "'Space Grotesk', sans-serif" }}>
                  Example 1:
                </h4>
                <div style={{
                  background: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '16px',
                  fontFamily: 'monospace',
                  fontSize: '13px',
                  lineHeight: 1.5,
                  color: 'var(--color-text-primary)'
                }}>
                  {example.input && (
                    <div style={{ marginBottom: (example.output || example.explanation) ? '8px' : '0' }}>
                      <strong style={{ color: 'var(--color-text-secondary)' }}>Input:</strong>
                      <pre style={{ margin: '4px 0 0 0', whiteSpace: 'pre-wrap', fontFamily: 'inherit', color: 'inherit' }}>{example.input}</pre>
                    </div>
                  )}
                  {example.output && (
                    <div style={{ marginBottom: example.explanation ? '8px' : '0' }}>
                      <strong style={{ color: 'var(--color-text-secondary)' }}>Output:</strong>
                      <pre style={{ margin: '4px 0 0 0', whiteSpace: 'pre-wrap', fontFamily: 'inherit', color: 'inherit' }}>{example.output}</pre>
                    </div>
                  )}
                  {example.explanation && (
                    <div>
                      <strong style={{ color: 'var(--color-text-secondary)' }}>Explanation:</strong>
                      <p style={{ margin: '4px 0 0 0', fontFamily: 'inherit', color: 'inherit', whiteSpace: 'pre-wrap' }}>{example.explanation}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {constraints && constraints.length > 0 && (
              <div>
                <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: '8px', fontFamily: "'Space Grotesk', sans-serif" }}>
                  Constraints:
                </h4>
                <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--color-text-primary)', fontSize: '13px', lineHeight: 1.6 }}>
                  {constraints.map((constraintItem, idx) => (
                    <li key={idx} style={{ fontFamily: 'monospace' }}>
                      {constraintItem}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <a href={problem.sourceUrl} target="_blank" rel="noreferrer" className="vault-source-link" style={{ alignSelf: 'flex-start', marginTop: '12px' }}>
              View on LeetCode
            </a>
          </div>
        )}
      </div>
    </article>
  );
}
