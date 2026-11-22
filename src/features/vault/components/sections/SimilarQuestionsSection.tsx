import Editor from '@monaco-editor/react';
import {
  CheckCircle2,
  Play,
  RefreshCw,
  XCircle,
  Eye,
  RotateCcw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useEffect, useState, useMemo, useCallback } from 'react';
import type { Problem, VaultLanguage, VaultProgress } from '../../../../types/domain';
import { VAULT_LANGUAGE_LABELS, VAULT_TO_MONACO } from '../../utils/language';
import { useEditorConfig } from '../../../../hooks/useEditorConfig';
import { apiClient } from '../../../../services/apiClient';
import { storageService } from '../../../../services/storageService';
import { useAuthStore } from '../../../../store/authStore';

interface SimilarQuestionsSectionProps {
  problem: Problem;
  language: VaultLanguage;
  progress?: VaultProgress;
  onMarkProgress?: (patch: Partial<Omit<VaultProgress, 'problemId' | 'updatedAt'>>) => Promise<void>;
}

export interface PracticeProblem {
  id: string;
  title: string;
  description: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  exampleInput: string;
  exampleOutput: string;
  exampleExplanation: string;
  difficulty: string;
  concept: string;
  language: string;
  starterCode: string;
  visibleTestCases: { input: string; output: string }[];
}

export interface TestResult {
  index: number;
  isHidden: boolean;
  passed: boolean;
  input?: string;
  expected?: string;
  actual?: string;
  compileError?: string;
  stderr?: string;
}

export interface AIFeedback {
  correctPoints: string;
  wrongPoints: string;
  timeComplexity: string;
  spaceComplexity: string;
  hint: string;
  passed: boolean;
}

export type ChallengeProgressStatus = 'Not Started' | 'In Progress' | 'Completed';

interface SavedChallengeState {
  code: string;
  status: ChallengeProgressStatus;
  testResults: TestResult[] | null;
  feedback: AIFeedback | null;
  revealedSolution?: string | null;
}

type StorageProgressMap = Record<string, SavedChallengeState>;

function renderFormattedDescription(desc: string) {
  if (!desc) return null;
  // If description contains backtick codes, format them with the indigo pill chip style
  if (desc.includes('`')) {
    const parts = desc.split(/(`[^`]+`)/g);
    return parts.map((part, i) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={i}
            style={{
              background: 'rgba(99, 102, 241, 0.1)',
              color: '#4338CA',
              padding: '2px 6px',
              borderRadius: '4px',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '12px',
              fontWeight: 500,
            }}
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  }

  // Format common variable tokens like mat[i][j], res[i][j], mat, res into chips
  const tokensRegex = /(\b(?:mat|res|nums|ans|matrix|grid|head|root)(?:\[[^\]]+\])*\b)/g;
  const parts = desc.split(tokensRegex);
  return parts.map((part, i) => {
    if (tokensRegex.test(part)) {
      return (
        <code
          key={i}
          style={{
            background: 'rgba(99, 102, 241, 0.1)',
            color: '#4338CA',
            padding: '2px 6px',
            borderRadius: '4px',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '12px',
            fontWeight: 500,
          }}
        >
          {part}
        </code>
      );
    }
    return part;
  });
}

function renderFormattedExplanation(text: string) {
  if (!text) return null;
  // Format numbers/values wrapped in curly braces like {2}, {3} or bold numbers
  const parts = text.split(/(\{[^}]+\})/g);
  return parts.map((part, i) => {
    if (part.startsWith('{') && part.endsWith('}')) {
      return (
        <strong key={i} style={{ color: 'var(--color-text-primary, #0F172A)' }}>
          {part}
        </strong>
      );
    }
    return part;
  });
}

export function SimilarQuestionsSection({
  problem,
  language,
  progress,
  onMarkProgress,
}: SimilarQuestionsSectionProps) {
  const editorConfig = useEditorConfig();
  const [challenges, setChallenges] = useState<PracticeProblem[]>([]);
  const [activeTab, setActiveTab] = useState<number>(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');

  // Independent per-challenge states keyed by challenge ID
  const [challengeStates, setChallengeStates] = useState<Record<string, SavedChallengeState>>({});
  const [isSubmitting, setIsSubmitting] = useState<Record<string, boolean>>({});
  const [isRevealing, setIsRevealing] = useState<Record<string, boolean>>({});
  const [isReferenceOpen, setIsReferenceOpen] = useState<Record<string, boolean>>({});
  const [expandedTestCases, setExpandedTestCases] = useState<Record<string, Record<number, boolean>>>({});

  const apiLangName = useMemo(() => {
    return language === 'cpp' ? 'C++' : language === 'python' ? 'Python' : language === 'java' ? 'Java' : 'C++';
  }, [language]);

  const user = useAuthStore((s) => s.user);
  const problemIdentifier = problem.slug || problem.id;

  const storageKey = useMemo(() => {
    return `procode_challenges_progress_${user?.id || 'guest'}_${problemIdentifier}_${language}`;
  }, [user?.id, problemIdentifier, language]);

  const legacyStorageKey = useMemo(() => {
    return `procode_challenges_progress_${problem.id}_${language}`;
  }, [problem.id, language]);

  // Load challenges from backend (which checks database cache before calling Grok)
  const fetchPracticeProblems = useCallback(async () => {
    setStatus('loading');
    try {
      const res = await apiClient<{
        success: boolean;
        data: {
          challenges?: PracticeProblem[];
        } & PracticeProblem;
      }>(`/problems/${problem.id}/practice?language=${encodeURIComponent(apiLangName)}`);

      if (res.success && res.data) {
        let loaded: PracticeProblem[] = [];
        if (Array.isArray(res.data.challenges) && res.data.challenges.length > 0) {
          loaded = res.data.challenges;
        } else if (res.data.id) {
          loaded = [res.data];
        }

        setChallenges(loaded);

        // Restore saved progress states from storageService
        const savedMap: StorageProgressMap = {
          ...storageService.getItem<StorageProgressMap>(legacyStorageKey, {}),
          ...storageService.getItem<StorageProgressMap>(storageKey, {}),
        };
        const initializedStates: Record<string, SavedChallengeState> = {};

        for (const ch of loaded) {
          if (savedMap[ch.id]) {
            initializedStates[ch.id] = {
              code: savedMap[ch.id].code !== undefined ? savedMap[ch.id].code : ch.starterCode,
              status: savedMap[ch.id].status || 'Not Started',
              testResults: savedMap[ch.id].testResults || null,
              feedback: savedMap[ch.id].feedback || null,
              revealedSolution: savedMap[ch.id].revealedSolution || null,
            };
          } else {
            initializedStates[ch.id] = {
              code: ch.starterCode,
              status: 'Not Started',
              testResults: null,
              feedback: null,
              revealedSolution: null,
            };
          }
        }

        setChallengeStates(initializedStates);
        setStatus('ready');

        // Sync loaded challenge completions with vault progress
        if (loaded[0] && savedMap[loaded[0].id]?.status === 'Completed' && !progress?.challenge1Completed) {
          void onMarkProgress?.({ challenge1Completed: true });
        }
        if (loaded[1] && savedMap[loaded[1].id]?.status === 'Completed' && !progress?.challenge2Completed) {
          void onMarkProgress?.({ challenge2Completed: true });
        }
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  }, [problem.id, apiLangName, storageKey]);

  useEffect(() => {
    fetchPracticeProblems();
  }, [fetchPracticeProblems]);

  const activeChallenge = challenges[activeTab] || challenges[0] || null;
  const activeState = activeChallenge
    ? challengeStates[activeChallenge.id] || {
        code: activeChallenge.starterCode,
        status: 'Not Started' as ChallengeProgressStatus,
        testResults: null,
        feedback: null,
        revealedSolution: null,
      }
    : null;

  const updateActiveState = useCallback(
    (patch: Partial<SavedChallengeState>) => {
      if (!activeChallenge) return;
      setChallengeStates((prev) => {
        const current = prev[activeChallenge.id] || {
          code: activeChallenge.starterCode,
          status: 'Not Started',
          testResults: null,
          feedback: null,
          revealedSolution: null,
        };
        const updated = { ...current, ...patch };
        const nextAll = { ...prev, [activeChallenge.id]: updated };

        // Save to storageService
        storageService.setItem(storageKey, nextAll);
        storageService.setItem(legacyStorageKey, nextAll);
        return nextAll;
      });
    },
    [activeChallenge, storageKey, legacyStorageKey]
  );

  const handleCodeChange = useCallback(
    (newCode: string) => {
      if (!activeChallenge) return;
      const currentStatus = activeState?.status || 'Not Started';
      const nextStatus: ChallengeProgressStatus = currentStatus === 'Completed' ? 'Completed' : 'In Progress';
      updateActiveState({ code: newCode, status: nextStatus });
      void onMarkProgress?.({ status: 'In Progress' });
    },
    [activeChallenge, activeState?.status, updateActiveState, onMarkProgress]
  );

  const handleResetCode = useCallback(() => {
    if (!activeChallenge) return;
    updateActiveState({ code: activeChallenge.starterCode });
  }, [activeChallenge, updateActiveState]);

  const handleSubmit = async () => {
    if (!activeChallenge || !activeState || isSubmitting[activeChallenge.id]) return;

    setIsSubmitting((prev) => ({ ...prev, [activeChallenge.id]: true }));

    try {
      const res = await apiClient<{
        success: boolean;
        data: {
          passed: boolean;
          testResults: TestResult[];
          feedback: AIFeedback;
        };
      }>(`/problems/${activeChallenge.id}/practice/submit`, {
        method: 'POST',
        body: JSON.stringify({
          code: activeState.code,
          language: apiLangName,
        }),
      });

      if (res.success && res.data) {
        const isPassed = res.data.passed;
        const nextStatus: ChallengeProgressStatus = isPassed ? 'Completed' : 'In Progress';

        const updatedChallengeState: SavedChallengeState = {
          ...activeState,
          status: nextStatus,
          testResults: res.data.testResults,
          feedback: res.data.feedback,
        };

        // Automatically expand failed tests, collapse passed ones
        const defaultExpanded: Record<number, boolean> = {};
        res.data.testResults.forEach((t) => {
          defaultExpanded[t.index] = !t.passed;
        });
        setExpandedTestCases((prev) => ({
          ...prev,
          [activeChallenge.id]: defaultExpanded,
        }));

        setChallengeStates((prev) => {
          const nextAll = { ...prev, [activeChallenge.id]: updatedChallengeState };
          storageService.setItem(storageKey, nextAll);
          storageService.setItem(legacyStorageKey, nextAll);

          // Update individual challenge completion in vault progress
          if (isPassed) {
            const isCh1 = activeTab === 0 || challenges[0]?.id === activeChallenge.id;
            const isCh2 = activeTab === 1 || challenges[1]?.id === activeChallenge.id;
            if (isCh1) {
              void onMarkProgress?.({ challenge1Completed: true, status: 'In Progress' });
            } else if (isCh2) {
              void onMarkProgress?.({ challenge2Completed: true, status: 'In Progress' });
            }
          }

          // Check if BOTH challenges are completed
          if (challenges.length >= 2) {
            const allCompleted = challenges.every((c) => {
              const s = c.id === activeChallenge.id ? nextStatus : prev[c.id]?.status;
              return s === 'Completed';
            });
            if (allCompleted) {
              void onMarkProgress?.({ status: 'In Progress' });
            }
          }

          return nextAll;
        });
      }
    } catch (err) {
      console.error('Submission failed', err);
    } finally {
      setIsSubmitting((prev) => ({ ...prev, [activeChallenge.id]: false }));
    }
  };

  const handleRevealSolution = async () => {
    if (!activeChallenge || isRevealing[activeChallenge.id] || activeState?.revealedSolution) return;

    setIsRevealing((prev) => ({ ...prev, [activeChallenge.id]: true }));
    try {
      const res = await apiClient<{ success: boolean; data: { solutionCode: string } }>(
        `/problems/${activeChallenge.id}/practice/solution`
      );
      if (res.success && res.data?.solutionCode) {
        updateActiveState({ revealedSolution: res.data.solutionCode });
        setIsReferenceOpen((prev) => ({ ...prev, [activeChallenge.id]: true }));
      }
    } catch (err) {
      console.error('Failed to reveal solution', err);
    } finally {
      setIsRevealing((prev) => ({ ...prev, [activeChallenge.id]: false }));
    }
  };

  const toggleTestCase = (idx: number) => {
    if (!activeChallenge) return;
    setExpandedTestCases((prev) => {
      const curChallengeExpanded = prev[activeChallenge.id] || {};
      return {
        ...prev,
        [activeChallenge.id]: {
          ...curChallengeExpanded,
          [idx]: !curChallengeExpanded[idx],
        },
      };
    });
  };

  // Progress metrics
  const completedCount = useMemo(() => {
    return challenges.filter((c) => challengeStates[c.id]?.status === 'Completed').length;
  }, [challenges, challengeStates]);

  const totalChallenges = challenges.length || 2;

  const currentExpandedMap = useMemo(() => {
    return (activeChallenge && expandedTestCases[activeChallenge.id]) || {};
  }, [activeChallenge, expandedTestCases]);

  const visibleTests = useMemo(() => {
    return activeState?.testResults?.filter((r) => !r.isHidden) || [];
  }, [activeState?.testResults]);

  const hiddenTests = useMemo(() => {
    return activeState?.testResults?.filter((r) => r.isHidden) || [];
  }, [activeState?.testResults]);

  const hiddenPassedCount = useMemo(() => {
    return hiddenTests.filter((r) => r.passed).length;
  }, [hiddenTests]);

  const hiddenTotalCount = hiddenTests.length;

  return (
    <article
      id="vault-section-similar"
      className="vault-section-anchor"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        scrollMarginTop: '120px',
      }}
    >
      {/* 1. TOP HEADER */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          {/* Eyebrow / Brand tag */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '22px',
                height: '22px',
                borderRadius: '6px',
                background: '#381fd1',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                boxShadow: '0 2px 4px rgba(56, 31, 209, 0.25)',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" />
              </svg>
            </div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: 'var(--color-text-secondary, #64748B)',
                textTransform: 'uppercase',
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              PRACTICE ARENA
            </span>
            <span style={{ color: 'var(--color-border-strong, #CBD5E1)', margin: '0 2px' }}>/</span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11.5px',
                fontWeight: 600,
                color: 'var(--color-text-secondary, #64748B)',
              }}
            >
              <Zap size={11} fill="#F59E0B" color="#F59E0B" />
              Grok AI
            </span>
          </div>

          {/* Overall Completion Pill */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: 700,
              padding: '4px 14px',
              borderRadius: '9999px',
              background: 'var(--color-surface, #FFFFFF)',
              border: '1px solid var(--color-border, #E2E8F0)',
              color: 'var(--color-text-primary, #1E293B)',
              fontFamily: "'JetBrains Mono', monospace",
              boxShadow: '0 1px 2px rgba(0, 0, 0, 0.02)',
            }}
          >
            <span>
              {completedCount} / {totalChallenges} Completed
            </span>
          </div>
        </div>

        {/* Title */}
        <h2
          style={{
            fontSize: '26px',
            fontWeight: 700,
            margin: '4px 0 2px 0',
            letterSpacing: '-0.02em',
            color: 'var(--color-text-primary, #0F172A)',
          }}
        >
          Similar Logic Challenges
        </h2>

        {/* Short description */}
        <p
          style={{
            margin: 0,
            color: 'var(--color-text-secondary, #475569)',
            fontSize: '13.5px',
            lineHeight: 1.5,
          }}
        >
          Two original practice challenges testing the same underlying pattern (
          <strong style={{ color: 'var(--color-text-primary, #0F172A)' }}>
            {problem.tags[0] || 'algorithm'}
          </strong>
          ). Implement each independently to verify your logic.
        </p>
      </div>

      {/* Loading state */}
      {status === 'loading' && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            padding: '32px 20px',
            background: 'var(--color-surface, #FFFFFF)',
            border: '1px solid var(--color-border, #E2E8F0)',
            borderRadius: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <RefreshCw className="animate-spin" size={16} style={{ color: '#2563EB' }} />
            <span style={{ fontSize: '13px', color: 'var(--color-text-secondary, #64748B)', fontWeight: 500 }}>
              Loading practice challenges for {problem.title}...
            </span>
          </div>
          <div
            className="vault-skeleton-block"
            style={{ width: '100%', height: '20px', background: 'var(--color-border, #E2E8F0)', borderRadius: '6px' }}
          />
          <div
            className="vault-skeleton-block"
            style={{ width: '80%', height: '20px', background: 'var(--color-border, #E2E8F0)', borderRadius: '6px' }}
          />
          <div
            className="vault-skeleton-block"
            style={{ width: '55%', height: '20px', background: 'var(--color-border, #E2E8F0)', borderRadius: '6px' }}
          />
        </div>
      )}

      {/* Error state */}
      {status === 'error' && (
        <div
          style={{
            padding: '28px 20px',
            textAlign: 'center',
            background: 'var(--color-surface, #FFFFFF)',
            borderRadius: '16px',
            border: '1px solid var(--color-border, #E2E8F0)',
          }}
        >
          <p style={{ margin: '0 0 14px 0', color: '#DC2626', fontSize: '13.5px', fontWeight: 500 }}>
            Unable to load practice challenges.
          </p>
          <button
            type="button"
            className="button secondary sm"
            onClick={fetchPracticeProblems}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={13} />
            <span>Retry Generation</span>
          </button>
        </div>
      )}

      {/* Ready state */}
      {status === 'ready' && challenges.length > 0 && activeChallenge && activeState && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* 2. CHALLENGE SELECTOR TABS / CARDS */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px',
            }}
          >
            {challenges.map((ch, idx) => {
              const chStatus = challengeStates[ch.id]?.status || 'Not Started';
              const isSelected = activeTab === idx;

              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveTab(idx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    padding: '16px 18px',
                    background: 'var(--color-surface, #FFFFFF)',
                    border: isSelected
                      ? '1.5px solid #2563EB'
                      : '1px solid var(--color-border, #E2E8F0)',
                    borderTop: isSelected
                      ? '3.5px solid #2563EB'
                      : '1px solid var(--color-border, #E2E8F0)',
                    borderRadius: '12px',
                    boxShadow: isSelected
                      ? '0 4px 12px -2px rgba(37, 99, 235, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.03)'
                      : '0 1px 2px rgba(0, 0, 0, 0.02)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                    position: 'relative',
                  }}
                >
                  {/* Circle with number or checkmark */}
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      fontSize: '12px',
                      fontWeight: 700,
                      fontFamily: "'JetBrains Mono', monospace",
                      ...(isSelected
                        ? {
                            background: chStatus === 'Completed' ? '#16A34A' : '#2563EB',
                            color: '#FFFFFF',
                            border: 'none',
                          }
                        : chStatus === 'Completed'
                        ? {
                            background: 'rgba(22, 163, 74, 0.1)',
                            color: '#16A34A',
                            border: '1.5px solid #16A34A',
                          }
                        : {
                            background: 'transparent',
                            color: 'var(--color-text-secondary, #64748B)',
                            border: '1.5px solid var(--color-border-strong, #CBD5E1)',
                          }),
                    }}
                  >
                    {chStatus === 'Completed' ? <CheckCircle2 size={15} /> : idx + 1}
                  </div>

                  {/* Content (Title & Status) */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0, flex: 1 }}>
                    <span
                      style={{
                        fontSize: '14px',
                        fontWeight: isSelected ? 700 : 600,
                        color: isSelected
                          ? 'var(--color-text-primary, #0F172A)'
                          : 'var(--color-text-secondary, #475569)',
                        lineHeight: 1.3,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={ch.title}
                    >
                      {ch.title}
                    </span>

                    {/* Status row */}
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '12px',
                        fontWeight: isSelected ? 600 : 500,
                        color:
                          chStatus === 'Completed'
                            ? '#16A34A'
                            : chStatus === 'In Progress'
                            ? isSelected
                              ? '#2563EB'
                              : '#D97706'
                            : 'var(--color-text-secondary, #94A3B8)',
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-block',
                          width: '6px',
                          height: '6px',
                          borderRadius: '50%',
                          background:
                            chStatus === 'Completed'
                              ? '#16A34A'
                              : chStatus === 'In Progress'
                              ? isSelected
                                ? '#2563EB'
                                : '#D97706'
                              : '#94A3B8',
                        }}
                      />
                      <span>
                        {chStatus === 'Completed'
                          ? 'Completed'
                          : chStatus === 'In Progress'
                          ? 'In progress'
                          : 'Not started'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 3. SELECTED CHALLENGE WORKSPACE (PROBLEM CARD) */}
          <div
            style={{
              background: 'var(--color-surface, #FFFFFF)',
              border: '1px solid var(--color-border, #E2E8F0)',
              borderRadius: '16px',
              padding: '24px 28px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
            }}
          >
            {/* Header: Title & Badges */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <h3
                  style={{
                    fontSize: '20px',
                    fontWeight: 700,
                    margin: 0,
                    color: 'var(--color-text-primary, #0F172A)',
                    letterSpacing: '-0.015em',
                  }}
                >
                  {activeChallenge.title}
                </h3>

                {/* Metadata Badges */}
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 10px',
                      borderRadius: '9999px',
                      background: '#FEF3C7',
                      color: '#92400E',
                    }}
                  >
                    {activeChallenge.difficulty || 'Easy'}
                  </span>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 10px',
                      borderRadius: '9999px',
                      background: '#EEF2FF',
                      color: '#4338CA',
                    }}
                  >
                    {activeChallenge.concept || 'General'}
                  </span>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 10px',
                      borderRadius: '9999px',
                      background: '#FFEDD5',
                      color: '#9A3412',
                    }}
                  >
                    {VAULT_LANGUAGE_LABELS[language] || 'C++'}
                  </span>
                </div>
              </div>

              {/* Short concept/category subtitle */}
              <span
                style={{
                  fontSize: '13px',
                  color: 'var(--color-text-secondary, #64748B)',
                  fontWeight: 500,
                }}
              >
                {activeChallenge.concept || 'General'}
              </span>
            </div>

            {/* Problem statement */}
            <p
              style={{
                margin: 0,
                fontSize: '13.5px',
                lineHeight: 1.65,
                color: 'var(--color-text-primary, #1E293B)',
              }}
            >
              {renderFormattedDescription(activeChallenge.description)}
            </p>

            {/* INPUT & OUTPUT Cards */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '14px',
              }}
            >
              {/* INPUT Card */}
              <div
                style={{
                  background: 'var(--color-bg, #F8FAFC)',
                  border: '1px solid var(--color-border, #E2E8F0)',
                  borderRadius: '10px',
                  padding: '12px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '10.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: 'var(--color-text-secondary, #64748B)',
                  }}
                >
                  INPUT
                </span>
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '12.5px',
                    color: 'var(--color-text-primary, #1E293B)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {activeChallenge.inputFormat}
                </span>
              </div>

              {/* OUTPUT Card */}
              <div
                style={{
                  background: 'var(--color-bg, #F8FAFC)',
                  border: '1px solid var(--color-border, #E2E8F0)',
                  borderRadius: '10px',
                  padding: '12px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '10.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: 'var(--color-text-secondary, #64748B)',
                  }}
                >
                  OUTPUT
                </span>
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '12.5px',
                    color: 'var(--color-text-primary, #1E293B)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {activeChallenge.outputFormat}
                </span>
              </div>
            </div>

            {/* CONSTRAINTS */}
            {activeChallenge.constraints && activeChallenge.constraints.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '10.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: 'var(--color-text-secondary, #64748B)',
                  }}
                >
                  CONSTRAINTS
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {activeChallenge.constraints.map((c, i) => (
                    <span
                      key={i}
                      style={{
                        background: 'var(--color-bg, #F8FAFC)',
                        border: '1px solid var(--color-border, #CBD5E1)',
                        borderRadius: '6px',
                        padding: '4px 10px',
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '12px',
                        color: 'var(--color-text-primary, #334155)',
                      }}
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* WALKTHROUGH */}
            <div
              style={{
                background: 'var(--color-bg, #F8FAFC)',
                border: '1px solid var(--color-border, #E2E8F0)',
                borderRadius: '12px',
                padding: '16px 18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '10.5px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--color-text-secondary, #64748B)',
                }}
              >
                WALKTHROUGH
              </span>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 500,
                      color: 'var(--color-text-secondary, #475569)',
                    }}
                  >
                    Input
                  </span>
                  <div
                    style={{
                      background: 'var(--color-surface, #FFFFFF)',
                      border: '1px solid var(--color-border, #E2E8F0)',
                      borderRadius: '6px',
                      padding: '8px 12px',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '12.5px',
                      color: 'var(--color-text-primary, #1E293B)',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  >
                    {activeChallenge.exampleInput}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 500,
                      color: 'var(--color-text-secondary, #475569)',
                    }}
                  >
                    Output
                  </span>
                  <div
                    style={{
                      background: 'var(--color-surface, #FFFFFF)',
                      border: '1px solid var(--color-border, #E2E8F0)',
                      borderRadius: '6px',
                      padding: '8px 12px',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '12.5px',
                      color: 'var(--color-text-primary, #1E293B)',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  >
                    {activeChallenge.exampleOutput}
                  </div>
                </div>
              </div>

              {activeChallenge.exampleExplanation && (
                <>
                  <div
                    style={{
                      borderBottom: '1px solid var(--color-border, #E2E8F0)',
                      margin: '2px 0',
                    }}
                  />
                  <p
                    style={{
                      margin: 0,
                      fontSize: '12.5px',
                      lineHeight: 1.6,
                      color: 'var(--color-text-secondary, #475569)',
                    }}
                  >
                    {renderFormattedExplanation(activeChallenge.exampleExplanation)}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* 4. CODE EDITOR CARD */}
          <div
            style={{
              background: 'var(--color-surface, #FFFFFF)',
              border: '1px solid var(--color-border, #E2E8F0)',
              borderRadius: '16px',
              padding: '16px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
            }}
          >
            {/* Header: Dot + Title + Reset Button */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    display: 'inline-block',
                    width: '7px',
                    height: '7px',
                    borderRadius: '50%',
                    background: '#D97706',
                  }}
                />
                <span
                  style={{
                    fontSize: '13.5px',
                    fontWeight: 600,
                    color: 'var(--color-text-primary, #0F172A)',
                  }}
                >
                  Your Solution — {VAULT_LANGUAGE_LABELS[language] || 'C++'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleResetCode}
                title="Reset editor back to starter template"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 500,
                  color: 'var(--color-text-secondary, #475569)',
                  background: 'var(--color-surface, #FFFFFF)',
                  border: '1px solid var(--color-border, #E2E8F0)',
                  borderRadius: '6px',
                  padding: '5px 10px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <RotateCcw size={12} />
                <span>Reset starter code</span>
              </button>
            </div>

            {/* Monaco Container */}
            <div
              style={{
                borderRadius: '10px',
                overflow: 'hidden',
                border: '1px solid var(--color-border, #E2E8F0)',
                background: '#0D1117',
              }}
            >
              <Editor
                height="320px"
                language={VAULT_TO_MONACO[language] || 'cpp'}
                theme="vs-dark"
                value={activeState.code}
                onChange={(val) => handleCodeChange(val ?? '')}
                options={{
                  fontSize: editorConfig.fontSize,
                  tabSize: editorConfig.tabSize,
                  minimap: { enabled: false },
                  wordWrap: editorConfig.wordWrap,
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                }}
              />
            </div>
          </div>

          {/* 5. ACTION BUTTONS (REVEAL & SUBMIT) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            {/* Secondary Action: Reveal Solution */}
            <button
              type="button"
              disabled={isRevealing[activeChallenge.id] || !!activeState.revealedSolution}
              onClick={handleRevealSolution}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '13px',
                fontWeight: 500,
                background: 'var(--color-surface, #FFFFFF)',
                border: '1px solid var(--color-border-strong, #CBD5E1)',
                borderRadius: '8px',
                padding: '8px 18px',
                color: 'var(--color-text-primary, #1E293B)',
                cursor: activeState.revealedSolution ? 'default' : 'pointer',
                opacity: activeState.revealedSolution ? 0.65 : 1,
                transition: 'all 0.15s ease',
              }}
            >
              {isRevealing[activeChallenge.id] ? (
                <RefreshCw className="animate-spin" size={13} />
              ) : (
                <Eye size={13} />
              )}
              <span>
                {activeState.revealedSolution ? 'Solution Revealed' : 'Reveal solution'}
              </span>
            </button>

            {/* Primary Action: Submit Solution */}
            <button
              type="button"
              disabled={isSubmitting[activeChallenge.id] || !activeState.code.trim()}
              onClick={handleSubmit}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                fontWeight: 600,
                background: '#2563EB',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '9px 22px',
                cursor: isSubmitting[activeChallenge.id] ? 'not-allowed' : 'pointer',
                opacity: isSubmitting[activeChallenge.id] || !activeState.code.trim() ? 0.65 : 1,
                transition: 'all 0.15s ease',
                boxShadow: '0 2px 4px rgba(37, 99, 235, 0.2)',
              }}
            >
              {isSubmitting[activeChallenge.id] ? (
                <>
                  <RefreshCw className="animate-spin" size={14} />
                  <span>Evaluating solution...</span>
                </>
              ) : (
                <>
                  <Play size={13} fill="currentColor" />
                  <span>Submit solution</span>
                </>
              )}
            </button>
          </div>

          {/* 6. REFERENCE SOLUTION (COLLAPSIBLE OFFICIAL SOLUTION) */}
          {activeState.revealedSolution && (
            <div
              style={{
                background: 'var(--color-surface, #FFFFFF)',
                border: '1px solid var(--color-border, #E2E8F0)',
                borderRadius: '12px',
                overflow: 'hidden',
              }}
            >
              <button
                type="button"
                onClick={() =>
                  setIsReferenceOpen((prev) => ({
                    ...prev,
                    [activeChallenge.id]: !prev[activeChallenge.id],
                  }))
                }
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 18px',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck size={16} style={{ color: 'var(--color-gold, #B4832C)' }} />
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--color-text-primary, #0F172A)',
                    }}
                  >
                    Reference Solution ({VAULT_LANGUAGE_LABELS[language]})
                  </span>
                  <span
                    style={{
                      fontSize: '10.5px',
                      padding: '1px 6px',
                      borderRadius: '4px',
                      background: 'rgba(180, 131, 44, 0.12)',
                      color: 'var(--color-gold, #B4832C)',
                      fontWeight: 600,
                    }}
                  >
                    Official
                  </span>
                </div>
                {isReferenceOpen[activeChallenge.id] ?? true ? (
                  <ChevronUp size={15} color="var(--color-text-secondary, #64748B)" />
                ) : (
                  <ChevronDown size={15} color="var(--color-text-secondary, #64748B)" />
                )}
              </button>

              {(isReferenceOpen[activeChallenge.id] ?? true) && (
                <div
                  style={{
                    borderTop: '1px solid var(--color-border, #E2E8F0)',
                    background: '#0D1117',
                  }}
                >
                  <Editor
                    height="240px"
                    language={VAULT_TO_MONACO[language] || 'cpp'}
                    theme="vs-dark"
                    value={activeState.revealedSolution}
                    options={{
                      readOnly: true,
                      fontSize: editorConfig.fontSize,
                      tabSize: editorConfig.tabSize,
                      minimap: { enabled: false },
                      wordWrap: editorConfig.wordWrap,
                      lineNumbers: 'on',
                      scrollBeyondLastLine: false,
                      automaticLayout: true,
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* 7. TEST RESULTS SECTION (COMPACT EXPANDABLE ROWS) */}
          {activeState.testResults && (
            <div
              style={{
                background: 'var(--color-surface, #FFFFFF)',
                border: '1px solid var(--color-border, #E2E8F0)',
                borderRadius: '16px',
                padding: '20px 22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '15px',
                      fontWeight: 700,
                      color: 'var(--color-text-primary, #0F172A)',
                    }}
                  >
                    Test Results
                  </span>
                </div>

                {/* Score Pill */}
                {(() => {
                  const passedCount = activeState.testResults.filter((r) => r.passed).length;
                  const totalCount = activeState.testResults.length;
                  const allPassed = passedCount === totalCount;

                  return (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '12px',
                        fontWeight: 700,
                        padding: '3px 12px',
                        borderRadius: '9999px',
                        background: allPassed ? 'rgba(22, 163, 74, 0.1)' : 'rgba(220, 38, 38, 0.1)',
                        color: allPassed ? '#16A34A' : '#DC2626',
                        border: `1px solid ${allPassed ? 'rgba(22, 163, 74, 0.25)' : 'rgba(220, 38, 38, 0.25)'}`,
                        fontFamily: "'JetBrains Mono', monospace",
                      }}
                    >
                      {allPassed ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                      <span>
                        {passedCount} / {totalCount} Passed
                      </span>
                    </span>
                  );
                })()}
              </div>

              {/* Visible Test Cases */}
              {visibleTests.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {visibleTests.map((result) => {
                    const isExpanded = !!currentExpandedMap[result.index];

                    return (
                      <div
                        key={result.index}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          background: 'var(--color-bg, #F8FAFC)',
                          border: `1px solid ${
                            result.passed
                              ? 'var(--color-border, #E2E8F0)'
                              : 'rgba(220, 38, 38, 0.35)'
                          }`,
                          borderRadius: '8px',
                          overflow: 'hidden',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {/* Row Header */}
                        <button
                          type="button"
                          onClick={() => toggleTestCase(result.index)}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '10px 14px',
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            {result.passed ? (
                              <CheckCircle2 size={15} style={{ color: '#16A34A', flexShrink: 0 }} />
                            ) : (
                              <XCircle size={15} style={{ color: '#DC2626', flexShrink: 0 }} />
                            )}
                            <span
                              style={{
                                fontSize: '13px',
                                fontWeight: 600,
                                color: 'var(--color-text-primary, #1E293B)',
                              }}
                            >
                              Case {result.index + 1}
                            </span>
                          </div>

                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            <span
                              style={{
                                fontSize: '11px',
                                fontWeight: 700,
                                color: result.passed ? '#16A34A' : '#DC2626',
                                fontFamily: "'JetBrains Mono', monospace",
                              }}
                            >
                              {result.passed ? 'PASSED' : 'FAILED'}
                            </span>
                            {isExpanded ? (
                              <ChevronUp size={14} color="var(--color-text-secondary, #64748B)" />
                            ) : (
                              <ChevronDown size={14} color="var(--color-text-secondary, #64748B)" />
                            )}
                          </div>
                        </button>

                        {/* Expandable Details */}
                        {isExpanded && (
                          <div
                            style={{
                              padding: '10px 14px',
                              borderTop: '1px solid var(--color-border, #E2E8F0)',
                              background: 'var(--color-surface, #FFFFFF)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px',
                            }}
                          >
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                                gap: '8px',
                                fontSize: '12px',
                                fontFamily: "'JetBrains Mono', monospace",
                              }}
                            >
                              {result.input !== undefined && (
                                <div
                                  style={{
                                    background: 'var(--color-bg, #F8FAFC)',
                                    padding: '6px 10px',
                                    borderRadius: '6px',
                                    border: '1px solid var(--color-border, #E2E8F0)',
                                  }}
                                >
                                  <strong
                                    style={{
                                      color: 'var(--color-text-secondary, #64748B)',
                                      display: 'block',
                                      fontSize: '10px',
                                      textTransform: 'uppercase',
                                      marginBottom: '2px',
                                    }}
                                  >
                                    Input
                                  </strong>
                                  <span style={{ color: 'var(--color-text-primary, #1E293B)' }}>
                                    {result.input}
                                  </span>
                                </div>
                              )}
                              {result.expected !== undefined && (
                                <div
                                  style={{
                                    background: 'var(--color-bg, #F8FAFC)',
                                    padding: '6px 10px',
                                    borderRadius: '6px',
                                    border: '1px solid var(--color-border, #E2E8F0)',
                                  }}
                                >
                                  <strong
                                    style={{
                                      color: 'var(--color-text-secondary, #64748B)',
                                      display: 'block',
                                      fontSize: '10px',
                                      textTransform: 'uppercase',
                                      marginBottom: '2px',
                                    }}
                                  >
                                    Expected
                                  </strong>
                                  <span style={{ color: 'var(--color-text-primary, #1E293B)' }}>
                                    {result.expected}
                                  </span>
                                </div>
                              )}
                              {result.actual !== undefined && (
                                <div
                                  style={{
                                    background: 'var(--color-bg, #F8FAFC)',
                                    padding: '6px 10px',
                                    borderRadius: '6px',
                                    border: '1px solid var(--color-border, #E2E8F0)',
                                  }}
                                >
                                  <strong
                                    style={{
                                      color: 'var(--color-text-secondary, #64748B)',
                                      display: 'block',
                                      fontSize: '10px',
                                      textTransform: 'uppercase',
                                      marginBottom: '2px',
                                    }}
                                  >
                                    Your Output
                                  </strong>
                                  <span
                                    style={{
                                      color: result.passed ? '#16A34A' : '#DC2626',
                                      fontWeight: 600,
                                    }}
                                  >
                                    {result.actual || '(no output)'}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Stderr / Compile Error */}
                            {(result.compileError || result.stderr) && (
                              <div
                                style={{
                                  padding: '8px 10px',
                                  borderRadius: '6px',
                                  background: 'rgba(220, 38, 38, 0.08)',
                                  border: '1px solid rgba(220, 38, 38, 0.25)',
                                  color: '#DC2626',
                                  fontSize: '11.5px',
                                  fontFamily: "'JetBrains Mono', monospace",
                                  whiteSpace: 'pre-wrap',
                                }}
                              >
                                {result.compileError || result.stderr}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Hidden Tests Summary */}
              {hiddenTests.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    background: 'var(--color-bg, #F8FAFC)',
                    border: '1px solid var(--color-border, #E2E8F0)',
                    borderRadius: '8px',
                    padding: '12px 14px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <ShieldCheck size={15} style={{ color: 'var(--color-text-secondary, #64748B)' }} />
                      <span
                        style={{
                          fontSize: '13px',
                          fontWeight: 600,
                          color: 'var(--color-text-primary, #1E293B)',
                        }}
                      >
                        Hidden tests:
                      </span>
                    </div>

                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        fontFamily: "'JetBrains Mono', monospace",
                        color: hiddenPassedCount === hiddenTotalCount ? '#16A34A' : '#DC2626',
                        background:
                          hiddenPassedCount === hiddenTotalCount
                            ? 'rgba(22, 163, 74, 0.1)'
                            : 'rgba(220, 38, 38, 0.1)',
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        border: `1px solid ${
                          hiddenPassedCount === hiddenTotalCount
                            ? 'rgba(22, 163, 74, 0.25)'
                            : 'rgba(220, 38, 38, 0.25)'
                        }`,
                      }}
                    >
                      {hiddenPassedCount} / {hiddenTotalCount} Passed
                    </span>
                  </div>

                  {hiddenPassedCount < hiddenTotalCount && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                      {hiddenTests
                        .filter((h) => !h.passed)
                        .map((h) => (
                          <span
                            key={h.index}
                            style={{
                              fontSize: '11.5px',
                              color: '#DC2626',
                              fontFamily: "'JetBrains Mono', monospace",
                            }}
                          >
                            • Hidden Case {h.index + 1}: FAILED (Input & output parameters are hidden)
                          </span>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 8. AI FEEDBACK CARD */}
          {activeState.feedback && (
            <div
              style={{
                background: 'var(--color-surface, #FFFFFF)',
                border: '1px solid var(--color-border, #E2E8F0)',
                borderRadius: '16px',
                padding: '20px 22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <Zap size={16} fill="#F59E0B" color="#F59E0B" />
                  <span
                    style={{
                      fontSize: '15px',
                      fontWeight: 700,
                      color: 'var(--color-text-primary, #0F172A)',
                    }}
                  >
                    AI Feedback
                  </span>
                </div>

                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    background: 'rgba(245, 158, 11, 0.1)',
                    color: '#D97706',
                    border: '1px solid rgba(245, 158, 11, 0.25)',
                  }}
                >
                  <Sparkles size={10} />
                  Grok AI
                </span>
              </div>

              {/* Feedback Content */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {/* Working Aspects */}
                {activeState.feedback.correctPoints && (
                  <div
                    style={{
                      background: 'rgba(22, 163, 74, 0.04)',
                      border: '1px solid rgba(22, 163, 74, 0.2)',
                      borderRadius: '10px',
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: '#166534',
                        letterSpacing: '0.04em',
                      }}
                    >
                      ✓ Working aspects
                    </span>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '13px',
                        lineHeight: 1.55,
                        color: 'var(--color-text-primary, #1E293B)',
                      }}
                    >
                      {activeState.feedback.correctPoints}
                    </p>
                  </div>
                )}

                {/* What to Improve */}
                {activeState.feedback.wrongPoints &&
                  activeState.feedback.wrongPoints !== 'None' &&
                  activeState.feedback.wrongPoints !== 'none' && (
                    <div
                      style={{
                        background: 'rgba(220, 38, 38, 0.04)',
                        border: '1px solid rgba(220, 38, 38, 0.2)',
                        borderRadius: '10px',
                        padding: '12px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          color: '#991B1B',
                          letterSpacing: '0.04em',
                        }}
                      >
                        ⚠ What to improve
                      </span>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '13px',
                          lineHeight: 1.55,
                          color: '#991B1B',
                        }}
                      >
                        {activeState.feedback.wrongPoints}
                      </p>
                    </div>
                  )}

                {/* Complexity Metrics */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                    gap: '10px',
                  }}
                >
                  <div
                    style={{
                      background: 'var(--color-bg, #F8FAFC)',
                      border: '1px solid var(--color-border, #E2E8F0)',
                      borderRadius: '8px',
                      padding: '10px 14px',
                    }}
                  >
                    <span
                      style={{
                        display: 'block',
                        fontSize: '10.5px',
                        color: 'var(--color-text-secondary, #64748B)',
                        textTransform: 'uppercase',
                        fontWeight: 600,
                        letterSpacing: '0.04em',
                        marginBottom: '2px',
                      }}
                    >
                      Time Complexity
                    </span>
                    <span
                      style={{
                        fontSize: '13px',
                        fontFamily: "'JetBrains Mono', monospace",
                        fontWeight: 700,
                        color: 'var(--color-text-primary, #0F172A)',
                      }}
                    >
                      {activeState.feedback.timeComplexity}
                    </span>
                  </div>

                  <div
                    style={{
                      background: 'var(--color-bg, #F8FAFC)',
                      border: '1px solid var(--color-border, #E2E8F0)',
                      borderRadius: '8px',
                      padding: '10px 14px',
                    }}
                  >
                    <span
                      style={{
                        display: 'block',
                        fontSize: '10.5px',
                        color: 'var(--color-text-secondary, #64748B)',
                        textTransform: 'uppercase',
                        fontWeight: 600,
                        letterSpacing: '0.04em',
                        marginBottom: '2px',
                      }}
                    >
                      Space Complexity
                    </span>
                    <span
                      style={{
                        fontSize: '13px',
                        fontFamily: "'JetBrains Mono', monospace",
                        fontWeight: 700,
                        color: 'var(--color-text-primary, #0F172A)',
                      }}
                    >
                      {activeState.feedback.spaceComplexity}
                    </span>
                  </div>
                </div>

                {/* Actionable Hint */}
                {activeState.feedback.hint && (
                  <div
                    style={{
                      background: 'rgba(217, 119, 6, 0.05)',
                      border: '1px solid rgba(217, 119, 6, 0.2)',
                      borderRadius: '10px',
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: '#92400E',
                        letterSpacing: '0.04em',
                      }}
                    >
                      💡 Hint
                    </span>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '13px',
                        lineHeight: 1.55,
                        color: 'var(--color-text-primary, #1E293B)',
                      }}
                    >
                      {activeState.feedback.hint}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
