import { useCallback, useEffect, useMemo, useState } from 'react';
import { buildVaultContent, resolveInitialLanguage } from '../../../services/vaultContentService';
import { problemService } from '../../../services/problemService';
import { solutionService } from '../../../services/solutionService';
import { vaultProgressService } from '../../../services/vaultProgressService';
import type { Note, Problem, ProblemIntelligence, VaultContent, VaultLanguage, VaultProgress, YouTubeVideo } from '../../../types/domain';
import { DEFAULT_VAULT_LANGUAGE } from '../utils/language';
import { useSettingsStore } from '../../../store/settingsStore';

export type RecommendedTutorialData = YouTubeVideo & {
  explanation: string;
  scoreAtRecommendation?: number;
  positionAtRecommendation?: number;
  query?: string;
};

interface UseKnowledgeVaultResult {
  problem: Problem | undefined;
  intelligence: ProblemIntelligence | undefined;
  recommendedTutorial: RecommendedTutorialData | undefined;
  content: VaultContent | undefined;
  notes: Note[];
  progress: VaultProgress;
  language: VaultLanguage;
  status: 'loading' | 'ready' | 'error';
  intelligenceStatus: 'loading' | 'ready' | 'error';
  problemStatementStatus: 'loading' | 'ready' | 'error';
  tutorialStatus: 'loading' | 'ready' | 'error';
  hasUserSolution: boolean;
  retryIntelligence: () => void;
  retryProblemStatement: () => void;
  retryTutorial: () => void;
  expandOriginal: boolean;
  expandBetter: boolean;
  setExpandOriginal: (value: boolean) => void;
  setExpandBetter: (value: boolean) => void;
  setLanguage: (language: VaultLanguage) => Promise<void>;
  expandAll: () => void;
  collapseAll: () => void;
  markProgress: (patch: Partial<Omit<VaultProgress, 'problemId' | 'updatedAt'>>) => Promise<void>;
  saveNote: (body: string) => Promise<void>;
  completeRememberingTest: (input: { code: string; durationSeconds: number; score?: number }) => Promise<void>;
  saveTestDraft: (code: string) => Promise<void>;
}

export function useKnowledgeVault(problemId: string | undefined): UseKnowledgeVaultResult {
  const defaultLanguage = useSettingsStore((state) => state.defaultLanguage);
  
  const [problem, setProblem] = useState<Problem>();
  const [intelligence, setIntelligence] = useState<ProblemIntelligence>();
  const [recommendedTutorial, setRecommendedTutorial] = useState<RecommendedTutorialData>();
  const [content, setContent] = useState<VaultContent>();
  const [hasUserSolution, setHasUserSolution] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [progress, setProgress] = useState<VaultProgress>(() => ({
    problemId: problemId ?? '',
    language: useSettingsStore.getState().defaultLanguage,
    problemReview: false,
    logicReview: false,
    rememberingTest: false,
    notesAdded: false,
    updatedAt: new Date().toISOString(),
  }));
  const [language, setLanguageState] = useState<VaultLanguage>(() => useSettingsStore.getState().defaultLanguage);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(problemId ? 'loading' : 'error');
  const [intelligenceStatus, setIntelligenceStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [problemStatementStatus, setProblemStatementStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [tutorialStatus, setTutorialStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [expandOriginal, setExpandOriginal] = useState(false);
  const [expandBetter, setExpandBetter] = useState(false);

  const rebuildContent = useCallback(async (item: Problem, intel: ProblemIntelligence | undefined, nextLanguage: VaultLanguage) => {
    const vaultContent = await buildVaultContent(item, intel, nextLanguage, problemId);
    setContent(vaultContent);
  }, [problemId]);

  // Update active language state and content when the default language setting changes
  useEffect(() => {
    setLanguageState(defaultLanguage);
    if (problem) {
      rebuildContent(problem, intelligence, defaultLanguage);
    }
  }, [defaultLanguage, problem, intelligence, rebuildContent]);

  useEffect(() => {
    if (!problemId) return;

    let cancelled = false;

    async function load() {
      try {
        const item = await problemService.getProblem(problemId!);
        if (!item) {
          if (!cancelled) setStatus('error');
          return;
        }

        const [userSolution, loadedNotes, loadedProgress] = await Promise.all([
          solutionService.getSolution(problemId!, item.slug),
          problemService.listNotes(item.id),
          vaultProgressService.getProgress(item.id),
        ]);

        const initialLanguage = resolveInitialLanguage(
          loadedProgress.language,
          userSolution?.language,
          userSolution?.sourceCode,
        );

        // Build content with undefined intelligence initially
        const vaultContent = await buildVaultContent(item, undefined, initialLanguage, problemId);

        if (cancelled) return;

        const hasSol = !!(userSolution && userSolution.sourceCode && userSolution.sourceCode.trim());

        setProblem(item);
        setNotes(loadedNotes);
        setLanguageState(initialLanguage);
        setProgress({ ...loadedProgress, language: initialLanguage });
        setHasUserSolution(hasSol);

        let nextProgress = { ...loadedProgress, language: initialLanguage };
        if (!loadedProgress.language || loadedProgress.language !== initialLanguage) {
          nextProgress = await vaultProgressService.saveLanguage(item.id, initialLanguage);
        }

        setProgress(nextProgress);
        setContent(vaultContent);
        setStatus('ready');

        // Trigger high-priority deterministic problem statement fetch
        setProblemStatementStatus('loading');
        problemService.getProblemStatement(item)
          .then((descData) => {
            if (!cancelled) {
              const descriptionData = {
                problemStatement: descData.description,
                constraints: descData.constraints,
                example: descData.example,
              };

              setProblem((prev) => {
                if (!prev) return item;
                return {
                  ...prev,
                  description: descData.description || prev.description,
                  constraints: descData.constraints && descData.constraints.length > 0 ? descData.constraints : prev.constraints,
                };
              });

              setIntelligence((prev) => {
                const base = prev || {
                  problemId: item.id,
                  generatedBy: 'seed',
                  generatedAt: new Date().toISOString(),
                  cacheKey: `${item.slug}:statement`,
                  stale: false,
                  coreIdea: { mainPattern: item.tags?.[0] || 'General', intuition: '', keyInsight: '' },
                  solutionHub: [],
                  commonMistakes: [],
                  interviewTips: [],
                };
                return { ...base, descriptionData };
              });
              setProblemStatementStatus('ready');
            }
          })
          .catch((err) => {
            if (!cancelled) {
              console.error('Failed to fetch problem statement:', err);
              setProblemStatementStatus('error');
            }
          });

        // Trigger background solution explanation generation
        if (!hasSol) {
          setIntelligenceStatus('ready');
        } else {
          setIntelligenceStatus('loading');
          problemService.getProblemIntelligence(item, userSolution)
            .then((intel) => {
              if (!cancelled) {
                setIntelligence((prev) => {
                  return prev ? { ...intel, descriptionData: prev.descriptionData || intel.descriptionData } : intel;
                });
                setIntelligenceStatus('ready');
                buildVaultContent(item, intel, initialLanguage, problemId).then((updatedContent) => {
                  if (!cancelled) setContent(updatedContent);
                });
              }
            })
            .catch((err) => {
              if (!cancelled) {
                console.error(err);
                setIntelligenceStatus('error');
              }
            });
        }

        // Trigger background recommended tutorial loading
        setTutorialStatus('loading');
        problemService.getRecommendedTutorial(item, userSolution)
          .then((video) => {
            if (!cancelled) {
              setRecommendedTutorial(video);
              setTutorialStatus('ready');
            }
          })
          .catch((err) => {
            if (!cancelled) {
              console.error(err);
              setTutorialStatus('error');
            }
          });
      } catch {
        if (!cancelled) setStatus('error');
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [problemId]);

  const retryIntelligence = useCallback(async () => {
    if (!problem) return;
    setIntelligenceStatus('loading');
    try {
      const userSolution = await solutionService.getSolution(problemId!, problem.slug);
      const hasSol = !!(userSolution && userSolution.sourceCode && userSolution.sourceCode.trim());
      setHasUserSolution(hasSol);
      if (!hasSol) {
        setIntelligenceStatus('ready');
        return;
      }
      const intel = await problemService.getProblemIntelligence(problem, userSolution);
      setIntelligence(intel);
      setIntelligenceStatus('ready');
      const updatedContent = await buildVaultContent(problem, intel, language, problemId);
      setContent(updatedContent);
    } catch (err) {
      console.error(err);
      setIntelligenceStatus('error');
    }
  }, [problem, language, problemId]);

  const retryProblemStatement = useCallback(async () => {
    if (!problem) return;
    setProblemStatementStatus('loading');
    try {
      const cached = localStorage.getItem('recallhub_problem_intelligence_cache');
      if (cached) {
        try {
          const parsed = JSON.parse(cached) as ProblemIntelligence[];
          const next = parsed.map((item) => {
            if (item.problemId === problem.id) {
              const { descriptionData, ...rest } = item;
              return rest;
            }
            return item;
          });
          localStorage.setItem('recallhub_problem_intelligence_cache', JSON.stringify(next));
        } catch (e) {
          console.warn('Failed to clean cache for retry:', e);
        }
      }

      const descData = await problemService.getProblemStatement(problem);
      const descriptionData = {
        problemStatement: descData.description,
        constraints: descData.constraints,
        example: descData.example,
      };

      setProblem((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          description: descData.description || prev.description,
          constraints: descData.constraints && descData.constraints.length > 0 ? descData.constraints : prev.constraints,
        };
      });

      setIntelligence((prev) => {
        const base = prev || {
          problemId: problem.id,
          generatedBy: 'seed',
          generatedAt: new Date().toISOString(),
          cacheKey: `${problem.slug}:statement`,
          stale: false,
          coreIdea: { mainPattern: problem.tags?.[0] || 'General', intuition: '', keyInsight: '' },
          solutionHub: [],
          commonMistakes: [],
          interviewTips: [],
        };
        return { ...base, descriptionData };
      });
      setProblemStatementStatus('ready');
    } catch (err) {
      console.error(err);
      setProblemStatementStatus('error');
    }
  }, [problem]);

  const retryTutorial = useCallback(async () => {
    if (!problem) return;
    setTutorialStatus('loading');
    try {
      const cached = localStorage.getItem('recallhub_problem_intelligence_cache');
      if (cached) {
        try {
          const parsed = JSON.parse(cached) as ProblemIntelligence[];
          const next = parsed.map((item) => {
            if (item.problemId === problem.id) {
              const { recommendedTutorial, ...rest } = item;
              return rest;
            }
            return item;
          });
          localStorage.setItem('recallhub_problem_intelligence_cache', JSON.stringify(next));
        } catch (e) {
          console.warn('Failed to clean cache for retry:', e);
        }
      }

      const userSolution = await solutionService.getSolution(problemId!, problem.slug);
      const video = await problemService.getRecommendedTutorial(problem, userSolution);
      setRecommendedTutorial(video);
      setTutorialStatus('ready');
    } catch (err) {
      console.error(err);
      setTutorialStatus('error');
    }
  }, [problem, problemId]);

  const markProgress = useCallback(async (patch: Partial<Omit<VaultProgress, 'problemId' | 'updatedAt'>>) => {
    if (!problem) return;
    const updated = await vaultProgressService.updateProgress(problem.id, patch);
    setProgress(updated);
  }, [problem]);

  const setLanguage = useCallback(async (nextLanguage: VaultLanguage) => {
    if (!problem) return;
    setLanguageState(nextLanguage);
    const updated = await vaultProgressService.saveLanguage(problem.id, nextLanguage);
    setProgress(updated);
    await rebuildContent(problem, intelligence, nextLanguage);
  }, [intelligence, problem, rebuildContent]);

  const saveNote = useCallback(async (body: string) => {
    if (!problem) return;
    const saved = await problemService.saveNote(problem.id, 'personal', body);
    setNotes((current) => {
      const existing = current.find((note) => note.id === saved.id);
      if (existing) return current.map((note) => (note.id === saved.id ? saved : note));
      return [saved, ...current.filter((note) => note.type !== 'personal')];
    });
  }, [problem]);

  const saveTestDraft = useCallback(async (code: string) => {
    if (!problem) return;
    const updated = await vaultProgressService.saveTestDraft(problem.id, code);
    setProgress(updated);
  }, [problem]);

  const completeRememberingTest = useCallback(async (input: { code: string; durationSeconds: number; score?: number }) => {
    if (!problem) return;
    const updated = await vaultProgressService.completeRememberingTest(problem.id, {
      code: input.code,
      language,
      durationSeconds: input.durationSeconds,
      score: input.score,
    });
    setProgress(updated);
  }, [language, problem]);

  const expandAll = useCallback(() => {
    setExpandOriginal(true);
    setExpandBetter(true);
    void markProgress({
      originalSolutionOpened: true,
      alternativeSolutionOpened: true,
      logicReview: true,
      notesAdded: true,
    });
  }, [markProgress]);

  const collapseAll = useCallback(() => {
    setExpandOriginal(false);
    setExpandBetter(false);
  }, []);

  return useMemo(
    () => ({
      problem,
      intelligence,
      content,
      notes,
      progress,
      language,
      status,
      intelligenceStatus,
      problemStatementStatus,
      tutorialStatus,
      hasUserSolution,
      retryIntelligence,
      retryProblemStatement,
      retryTutorial,
      recommendedTutorial,
      expandOriginal,
      expandBetter,
      setExpandOriginal,
      setExpandBetter,
      setLanguage,
      expandAll,
      collapseAll,
      markProgress,
      saveNote,
      completeRememberingTest,
      saveTestDraft,
    }),
    [
      collapseAll,
      completeRememberingTest,
      content,
      expandAll,
      expandBetter,
      expandOriginal,
      intelligence,
      language,
      markProgress,
      notes,
      problem,
      progress,
      saveNote,
      saveTestDraft,
      setLanguage,
      status,
      intelligenceStatus,
      problemStatementStatus,
      tutorialStatus,
      hasUserSolution,
      retryIntelligence,
      retryProblemStatement,
      retryTutorial,
      recommendedTutorial,
    ],
  );
}
