import { ArrowLeft, Layers } from 'lucide-react';
import { useEffect, useMemo, useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { StateBlock } from '../../../components/ui/StateBlock';
import { useKnowledgeVault } from '../hooks/useKnowledgeVault';
import { problemService } from '../../../services/problemService';
import { learningPlannerService } from '../../../services/learningPlannerService';
import { VaultLoadingSkeleton } from './VaultLoadingSkeleton';
import { VaultProgressIndicator } from './VaultProgressIndicator';
import { VaultToolbar } from './VaultToolbar';
import { BetterLogicSection } from './sections/BetterLogicSection';
import { BetterSolutionSection } from './sections/BetterSolutionSection';
import { OriginalLogicSection } from './sections/OriginalLogicSection';
import { OriginalSolutionSection } from './sections/OriginalSolutionSection';
import { PersonalNotesSection } from './sections/PersonalNotesSection';
import { ProblemStatementSection } from './sections/ProblemStatementSection';
import { RecommendedTutorialSection } from './sections/RecommendedTutorialSection';
import { SimilarQuestionsSection } from './sections/SimilarQuestionsSection';
import { RememberingTestSection } from './sections/RememberingTestSection';
import { LanguageSelector } from './ui/LanguageSelector';

const SECTIONS = [
  { id: 'vault-section-statement', label: 'Statement' },
  { id: 'vault-section-youtube', label: 'Videos' },
  { id: 'vault-section-original', label: 'Solution' },
  { id: 'vault-section-original-logic', label: 'Logic' },
  { id: 'vault-section-better', label: 'Better' },
  { id: 'vault-section-better-logic', label: 'Better logic' },
  { id: 'vault-section-similar', label: 'AI Challenges' },
  { id: 'vault-section-test', label: 'Test' },
  { id: 'vault-section-notes', label: 'Notes' },
];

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

interface KnowledgeVaultViewProps {
  problemId: string;
}

export function KnowledgeVaultView({ problemId }: KnowledgeVaultViewProps) {
  const navigate = useNavigate();
  const {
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
  } = useKnowledgeVault(problemId);

  const [activeSection, setActiveSection] = useState(SECTIONS[0].id);

  const [allProblems, setAllProblems] = useState<any[]>([]);
  useEffect(() => {
    problemService.listProblems().then(setAllProblems).catch(() => {});
  }, []);

  const loggedImpressionRef = useRef<string | null>(null);

  useEffect(() => {
    if (tutorialStatus === 'ready' && recommendedTutorial && problem) {
      const cacheKey = `${problem.id}:${recommendedTutorial.id}`;
      if (loggedImpressionRef.current !== cacheKey) {
        loggedImpressionRef.current = cacheKey;
        void problemService.logRecommendationEvent({
          problemId: problem.id,
          videoId: recommendedTutorial.id,
          eventType: 'IMPRESSION',
          scoreAtRecommendation: recommendedTutorial.scoreAtRecommendation,
          positionAtRecommendation: recommendedTutorial.positionAtRecommendation,
          query: recommendedTutorial.query,
        });
      }
    }
  }, [tutorialStatus, recommendedTutorial, problem]);

  const slugCount = useMemo(() => {
    if (!problem) return 0;
    return allProblems.filter((p) => p.slug === problem.slug).length;
  }, [allProblems, problem]);

  const { cleanTitle, copyNumber, language: parsedLang, isImport } = parseProblemTitle(problem?.title || '');
  const showCopyBadge = slugCount > 1 && copyNumber;
  const displayLang = parsedLang || (problem?.status === 'Imported' ? 'C++' : null);

  // Level 1: Log problem opened
  const loggedOpenRef = useRef<string | null>(null);
  useEffect(() => {
    if (problem && problem.id && loggedOpenRef.current !== problem.id) {
      loggedOpenRef.current = problem.id;
      void learningPlannerService.logActivity({
        problemId: problem.id,
        activityType: 'PROBLEM_OPENED',
        activityLevel: 1,
      });
    }
  }, [problem?.id]);

  // Level 2: Log section reviewed when scrolled into view
  const reviewedSectionsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible) {
          setActiveSection(visible.target.id);

          // Track Level 2 Reviewed
          if (problem?.id && !reviewedSectionsRef.current.has(visible.target.id)) {
            reviewedSectionsRef.current.add(visible.target.id);
            if (
              visible.target.id === 'vault-section-original-logic' ||
              visible.target.id === 'vault-section-better-logic'
            ) {
              void learningPlannerService.logActivity({
                problemId: problem.id,
                activityType: 'AI_LOGIC_VIEWED',
                activityLevel: 2,
                metadata: { sectionId: visible.target.id },
              });
            } else if (
              visible.target.id === 'vault-section-original' ||
              visible.target.id === 'vault-section-better'
            ) {
              void learningPlannerService.logActivity({
                problemId: problem.id,
                activityType: 'SOLUTION_VIEWED',
                activityLevel: 2,
                metadata: { sectionId: visible.target.id },
              });
            } else if (visible.target.id === 'vault-section-statement') {
              void learningPlannerService.logActivity({
                problemId: problem.id,
                activityType: 'PROBLEM_REVIEWED',
                activityLevel: 2,
                metadata: { sectionId: visible.target.id },
              });
            }
          }
        }
      },
      { threshold: 0.2, rootMargin: '-100px 0px -50% 0px' }
    );

    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [status, problem?.id]);

  if (status === 'loading') {
    return <VaultLoadingSkeleton />;
  }

  if (status === 'error' || !problem || !content) {
    return (
      <StateBlock
        type="error"
        title="Vault entry unavailable"
        message="We could not load this problem workspace."
      />
    );
  }

  const personalNote = notes.find((note) => note.type === 'personal');

  return (
    <section className="vault-page animate-fade-in">
      <div className="vault-header-block">
        <button className="vault-back-link" onClick={() => navigate('/vault')}>
          <ArrowLeft size={14} className="vault-back-icon" />
          <span>Back to Library</span>
        </button>

        <div className="vault-title-row">
          <div className="vault-title-main">
            <p className="vault-page-eyebrow">Knowledge Vault</p>
            <h1 className="vault-page-title">{cleanTitle}</h1>

            <div className="vault-header-meta">
              <span className={`vault-badge-chip badge-${problem.difficulty.toLowerCase()}`}>
                {problem.difficulty}
              </span>

              {displayLang && (
                <span className="vault-badge-chip vault-chip-lang">{displayLang}</span>
              )}

              {(isImport || problem.status === 'Imported') && (
                <span className="vault-badge-chip vault-chip-imported">Imported</span>
              )}

              {showCopyBadge && (
                <span className="vault-badge-chip vault-chip-copy">{copyNumber}</span>
              )}

              {problem.tags && problem.tags.length > 0 && problem.tags.map((tag) => (
                <span key={tag} className="vault-badge-chip vault-chip-tag">{tag}</span>
              ))}
            </div>

            <p className="vault-page-subtitle">
              Deep review workspace for understanding, recall, and personal notes.
            </p>
          </div>

          <div className="vault-header-progress-wrap">
            <VaultProgressIndicator progress={progress} problem={problem} />
          </div>
        </div>

        <div className="vault-workspace-toolbar">
          <div className="vault-toolbar-left">
            <LanguageSelector value={language} onChange={setLanguage} />
          </div>
          <div className="vault-toolbar-right" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {problem && (
              <Link
                to={`/flashcards/arrays/${problem.slug || problem.id}`}
                className="button secondary sm"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  height: '32px',
                  padding: '0 12px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                <Layers size={14} /> Flashcards
              </Link>
            )}
            <VaultToolbar onExpandAll={expandAll} onCollapseAll={collapseAll} />
          </div>
        </div>
      </div>

      <div className="vault-divider" />

      <div className="vault-layout">
        <div className="vault-main">
          <div className="vault-sections">
            <ProblemStatementSection
              problem={problem}
              intelligence={intelligence}
              status={problemStatementStatus}
              onRetry={retryProblemStatement}
            />

            <RecommendedTutorialSection
              tutorial={recommendedTutorial}
              status={tutorialStatus}
              onRetry={retryTutorial}
              onWatch={() => {
                if (recommendedTutorial && problem) {
                  void problemService.logRecommendationEvent({
                    problemId: problem.id,
                    videoId: recommendedTutorial.id,
                    eventType: 'OPEN',
                    scoreAtRecommendation: recommendedTutorial.scoreAtRecommendation,
                    positionAtRecommendation: recommendedTutorial.positionAtRecommendation,
                    query: recommendedTutorial.query,
                  });
                }
                void markProgress({ problemReview: true });
              }}
              isCompleted={progress.problemReview}
            />

            <OriginalSolutionSection
              content={content}
              isOpen={expandOriginal}
              onToggle={() => {
                if (!expandOriginal) {
                  void markProgress({ logicReview: true, originalSolutionOpened: true });
                }
                setExpandOriginal(!expandOriginal);
              }}
            />

            <OriginalLogicSection
              content={content}
              status={intelligenceStatus}
              onRetry={retryIntelligence}
              hasUserSolution={hasUserSolution}
              onWalkthroughComplete={() => {
                void markProgress({ originalLogicCompleted: true });
              }}
            />

            <BetterSolutionSection
              content={content}
              status={intelligenceStatus}
              isOpen={expandBetter}
              onToggle={() => {
                if (!expandBetter) {
                  void markProgress({ notesAdded: true, alternativeSolutionOpened: true });
                }
                setExpandBetter(!expandBetter);
              }}
            />

            <BetterLogicSection
              content={content}
              status={intelligenceStatus}
              onWalkthroughComplete={() => {
                void markProgress({ alternativeLogicCompleted: true });
              }}
            />

            <SimilarQuestionsSection
              problem={problem}
              language={language}
              progress={progress}
              onMarkProgress={markProgress}
            />

            <RememberingTestSection
              problem={problem}
              content={content}
              language={language}
              savedDraft={progress.testDraftCode}
              completedAt={progress.testCompletedAt}
              lastDurationSeconds={progress.testDurationSeconds}
              onStarted={() => undefined}
              onFinish={completeRememberingTest}
              onDraftChange={saveTestDraft}
            />

            <PersonalNotesSection initialBody={personalNote?.body ?? ''} onSave={saveNote} />
          </div>
        </div>

        <aside className="vault-side-progress">
          {SECTIONS.map((s) => (
            <div
              key={s.id}
              className={`vault-progress-dot ${activeSection === s.id ? 'active' : ''}`}
              title={s.label}
            />
          ))}
        </aside>
      </div>
    </section>
  );
}
