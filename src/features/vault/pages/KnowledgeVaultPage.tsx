import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Filter,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Circle,
  BarChart2,
  ArrowRight,
  Tag as TagIcon,
} from 'lucide-react';
import { PageHeader } from '../../../components/ui/PageHeader';
import { StateBlock } from '../../../components/ui/StateBlock';
import { problemService } from '../../../services/problemService';
import type { Difficulty, Problem } from '../../../types/domain';

const difficulties: Array<Difficulty | 'All'> = ['All', 'Easy', 'Medium', 'Hard'];

function parseProblemTitle(title: string) {
  const regex = /^(.*) \(Copy #(\d+) - ([^)]+)\)$/i;
  const match = title.match(regex);
  if (match) {
    return {
      cleanTitle: match[1].trim(),
      copyNumber: `Copy #${match[2]}`,
      language: match[3].trim(),
      isImport: true,
    };
  }
  return {
    cleanTitle: title,
    copyNumber: null,
    language: null,
    isImport: false,
  };
}

export function KnowledgeVaultPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [problems, setProblems] = useState<Problem[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  const slugCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of problems) {
      counts[p.slug] = (counts[p.slug] || 0) + 1;
    }
    return counts;
  }, [problems]);

  const difficulty = (searchParams.get('difficulty') as Difficulty | 'All') || 'All';
  const tag = searchParams.get('tag') || 'All';

  const setDifficulty = (newDiff: Difficulty | 'All') => {
    const params = new URLSearchParams(searchParams);
    if (newDiff === 'All') {
      params.delete('difficulty');
    } else {
      params.set('difficulty', newDiff);
    }
    setSearchParams(params);
  };

  const setTag = (newTag: string) => {
    const params = new URLSearchParams(searchParams);
    if (newTag === 'All') {
      params.delete('tag');
    } else {
      params.set('tag', newTag);
    }
    setSearchParams(params);
  };

  useEffect(() => {
    problemService
      .listProblems()
      .then((items) => {
        setProblems(items);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  const tags = useMemo(
    () => ['All', ...Array.from(new Set(problems.flatMap((problem) => problem.tags))).sort()],
    [problems],
  );

  const filteredProblems = useMemo(() => {
    const normalized = query.toLowerCase();
    return problems.filter((problem) => {
      const matchesQuery =
        problem.title.toLowerCase().includes(normalized) ||
        problem.tags.some((problemTag) => problemTag.toLowerCase().includes(normalized));
      const matchesDifficulty = difficulty === 'All' || problem.difficulty === difficulty;
      const matchesTag = tag === 'All' || problem.tags.includes(tag);
      return matchesQuery && matchesDifficulty && matchesTag;
    });
  }, [difficulty, problems, query, tag]);

  const resetFilters = () => {
    setQuery('');
    setSearchParams({});
  };

  const getDifficultyBadge = (diff: Difficulty) => {
    switch (diff) {
      case 'Easy':
        return {
          bg: 'rgba(61, 122, 84, 0.12)',
          color: 'var(--status-success)',
          border: 'rgba(61, 122, 84, 0.25)',
          label: 'Easy',
        };
      case 'Medium':
        return {
          bg: 'rgba(180, 131, 44, 0.12)',
          color: 'var(--status-warning)',
          border: 'rgba(180, 131, 44, 0.25)',
          label: 'Medium',
        };
      case 'Hard':
        return {
          bg: 'rgba(176, 71, 62, 0.12)',
          color: 'var(--status-error)',
          border: 'rgba(176, 71, 62, 0.25)',
          label: 'Hard',
        };
      default:
        return {
          bg: 'var(--color-bg)',
          color: 'var(--color-text-secondary)',
          border: 'var(--color-border)',
          label: diff,
        };
    }
  };

  const getStatusBadge = (probStatus: string) => {
    switch (probStatus) {
      case 'Solved':
        return {
          icon: CheckCircle2,
          color: 'var(--status-success)',
          bg: 'rgba(61, 122, 84, 0.1)',
          border: 'rgba(61, 122, 84, 0.2)',
          label: 'Solved',
        };
      case 'In Progress':
        return {
          icon: Clock,
          color: 'var(--status-warning)',
          bg: 'rgba(180, 131, 44, 0.1)',
          border: 'rgba(180, 131, 44, 0.2)',
          label: 'In Progress',
        };
      case 'Needs Review':
        return {
          icon: AlertCircle,
          color: 'var(--status-error)',
          bg: 'rgba(176, 71, 62, 0.1)',
          border: 'rgba(176, 71, 62, 0.2)',
          label: 'Needs Review',
        };
      default:
        return {
          icon: Circle,
          color: 'var(--color-text-secondary)',
          bg: 'var(--color-bg)',
          border: 'var(--color-border)',
          label: probStatus || 'Not Started',
        };
    }
  };

  if (status === 'loading') {
    return <StateBlock type="loading" title="Loading Knowledge Vault" message="Fetching problems and notes." />;
  }

  if (status === 'error') {
    return <StateBlock type="error" title="Vault unavailable" message="The problem service could not be loaded." />;
  }

  return (
    <section className="page-stack">
      <PageHeader
        eyebrow="Knowledge Vault"
        title="Problem Library"
        description="Open any solved problem for deep review - logic breakdowns, recall tests, and personal notes."
        actions={
          <button type="button" className="button secondary" onClick={resetFilters}>
            Reset filters
          </button>
        }
      />

      <div className="metric-grid">
        <div className="metric-card">
          <span>Total problems</span>
          <strong>{problems.length}</strong>
          <p>Every item currently seeded in the vault.</p>
        </div>
        <div className="metric-card">
          <span>Matching results</span>
          <strong>{filteredProblems.length}</strong>
          <p>These match your current filters.</p>
        </div>
        <div className="metric-card">
          <span>Active filter</span>
          <strong>{tag === 'All' ? difficulty : tag}</strong>
          <p>Switch tags or difficulty to refine.</p>
        </div>
      </div>

      <div className="vault-toolbar">
        <div className="vault-filter-panel">
          <div className="filter-group">
            <span className="filter-label">
              <Filter size={14} />
              Difficulty
            </span>
            <div className="filter-chips">
              {difficulties.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`button filter-chip ${difficulty === item ? 'active' : ''}`}
                  onClick={() => setDifficulty(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <span className="filter-label">Tags</span>
            <div className="filter-chips">
              {tags.slice(0, 8).map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`button filter-chip ${tag === item ? 'active' : ''}`}
                  onClick={() => setTag(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="search-container" style={{ maxWidth: '320px' }}>
          <label className="search-box">
            <Search size={18} className="search-icon" />
            <input 
              value={query} 
              onChange={(event) => setQuery(event.target.value)} 
              placeholder="Search library..." 
            />
          </label>
        </div>
      </div>

      {filteredProblems.length === 0 ? (
        <StateBlock type="empty" title="No matching problems" message="Try a different search query, difficulty level, or tag filter." />
      ) : (
        <div className="problem-list">
          {filteredProblems.map((problem) => {
            const { cleanTitle, copyNumber, language, isImport } = parseProblemTitle(problem.title);
            const showCopyBadge = slugCounts[problem.slug] > 1 && copyNumber;
            const displayLang = language || (problem.status === 'Imported' ? 'C++' : null);
            const diffInfo = getDifficultyBadge(problem.difficulty);
            const statusInfo = getStatusBadge(problem.status);
            const StatusIcon = statusInfo.icon;

            return (
              <Link
                to={`/vault/${problem.id}`}
                className={`problem-card-item diff-${problem.difficulty.toLowerCase()}`}
                key={problem.id}
              >
                {/* Header Row: Title & Badges on left, Difficulty & Status on right */}
                <div className="problem-card-header">
                  <div className="problem-card-title-group">
                    <h2 className="problem-card-title">{cleanTitle}</h2>
                    {(showCopyBadge || displayLang || isImport || problem.status === 'Imported') && (
                      <div className="problem-card-badges">
                        {showCopyBadge && (
                          <span className="vault-badge copy-badge">{copyNumber}</span>
                        )}
                        {displayLang && (
                          <span className="vault-badge lang-badge">{displayLang}</span>
                        )}
                        {(isImport || problem.status === 'Imported') && (
                          <span className="vault-badge imported-badge">Imported</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="problem-card-status-group">
                    <span
                      className="problem-difficulty-badge"
                      style={{
                        backgroundColor: diffInfo.bg,
                        color: diffInfo.color,
                        borderColor: diffInfo.border,
                      }}
                    >
                      {diffInfo.label}
                    </span>

                    <span
                      className="problem-status-pill"
                      style={{
                        backgroundColor: statusInfo.bg,
                        color: statusInfo.color,
                        borderColor: statusInfo.border,
                      }}
                    >
                      <StatusIcon size={13} strokeWidth={2.2} />
                      <span>{statusInfo.label}</span>
                    </span>
                  </div>
                </div>

                {/* Middle Row: Tags */}
                {problem.tags && problem.tags.length > 0 && (
                  <div className="problem-card-tags">
                    {problem.tags.map((problemTag) => (
                      <span key={problemTag} className="problem-card-tag">
                        <TagIcon size={11} className="tag-icon" />
                        {problemTag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Footer Row: Acceptance rate on left, Open Vault on right */}
                <div className="problem-card-footer">
                  <div className="problem-card-metric">
                    <BarChart2 size={14} className="metric-icon" />
                    <span className="metric-label">Acceptance:</span>
                    <strong className="metric-value">{problem.acceptanceRate}%</strong>
                  </div>

                  <div className="problem-card-action">
                    <span>Open Vault</span>
                    <ArrowRight size={15} className="action-arrow" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
