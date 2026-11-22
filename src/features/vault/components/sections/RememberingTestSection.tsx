import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Award,
  Brain,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  HelpCircle,
  Lightbulb,
  Play,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuthStore } from '../../../../store/authStore';
import { WormLoader } from '../../../../components/ui/worm-loader';
import type {
  Problem,
  RememberingQuizQuestion,
  RememberingQuizResponse,
  RememberingQuizSubmitResult,
  VaultContent,
  VaultLanguage,
} from '../../../../types/domain';
import { vaultProgressService } from '../../../../services/vaultProgressService';

interface RememberingTestSectionProps {
  problem: Problem;
  content?: VaultContent;
  language?: VaultLanguage;
  savedDraft?: string;
  completedAt?: string;
  lastDurationSeconds?: number;
  onStarted?: () => void;
  onFinish?: (input: { code: string; durationSeconds: number; score?: number }) => Promise<void>;
  onDraftChange?: (code: string) => void;
}

type TestPhase =
  | 'idle'
  | 'difficulty_selection'
  | 'generating'
  | 'testing'
  | 'submitting'
  | 'completed';

type DifficultyLevel = 'Easy' | 'Moderate' | 'Hard';

const PREPARATION_STEPS = [
  'Analyzing the problem...',
  'Identifying important concepts...',
  'Preparing your recall challenge...',
  'Generating questions...',
  'Checking question quality...',
  'Finalizing your assessment...',
];

function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

interface CompletedTestRecord {
  testNumber: number;
  quizId: string;
  difficulty: DifficultyLevel;
  score: number;
  passed: boolean;
  durationSeconds: number;
  completedAt: string;
  questionTexts: string[];
}

export function RememberingTestSection({
  problem,
  onStarted,
  onFinish,
}: RememberingTestSectionProps) {
  const user = useAuthStore((state) => state.user);
  const userName = user?.name?.trim() || 'AlgoStack Engineer';
  const cleanTitle = useMemo(
    () => problem.title.replace(/\s*\(Copy #\d+ - [^)]+\)$/i, ''),
    [problem.title]
  );

  const [phase, setPhase] = useState<TestPhase>('idle');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Moderate');
  const [quiz, setQuiz] = useState<RememberingQuizResponse | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>(() => Array(15).fill(-1));
  const [result, setResult] = useState<RememberingQuizSubmitResult | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [showConfirmFinish, setShowConfirmFinish] = useState(false);
  const [showCertModal, setShowCertModal] = useState(false);

  const [completedTests, setCompletedTests] = useState<CompletedTestRecord[]>(() => {
    try {
      const key = user?.id
        ? `algostack_remembering_history_${user.id}_${problem.id}`
        : `algostack_remembering_history_${problem.id}`;
      const stored = localStorage.getItem(key);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      const key = user?.id
        ? `algostack_remembering_history_${user.id}_${problem.id}`
        : `algostack_remembering_history_${problem.id}`;
      const stored = localStorage.getItem(key);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setCompletedTests(parsed);
          return;
        }
      }
      setCompletedTests([]);
    } catch {
      setCompletedTests([]);
    }
  }, [user?.id, problem.id]);

  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const isGeneratingRef = useRef(false);

  // Timer loop for active test
  useEffect(() => {
    if (phase === 'testing') {
      startTimeRef.current = Date.now() - elapsedSeconds * 1000;
      timerRef.current = window.setInterval(() => {
        if (startTimeRef.current) {
          setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
        }
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase]);

  // Loading animation step cycle during 'generating' phase
  useEffect(() => {
    if (phase !== 'generating') return;
    setLoadingStepIdx(0);
    const interval = window.setInterval(() => {
      setLoadingStepIdx((prev) => (prev + 1) % PREPARATION_STEPS.length);
    }, 2200);
    return () => window.clearInterval(interval);
  }, [phase]);

  // Start Preparation & Fetch/Generate Quiz upon difficulty selection
  const handleSelectDifficulty = async (selectedDiff: DifficultyLevel) => {
    if (isGeneratingRef.current) return;
    isGeneratingRef.current = true;

    setDifficulty(selectedDiff);
    setError(null);
    setPhase('generating');
    onStarted?.();

    try {
      const response = await vaultProgressService.getRememberingQuiz(problem.id, selectedDiff);
      if (!response || !Array.isArray(response.questions) || response.questions.length !== 15) {
        throw new Error('Received an invalid quiz format. Exactly 15 questions required.');
      }
      setQuiz(response);
      setAnswers(Array(15).fill(-1));
      setCurrentIdx(0);
      setElapsedSeconds(0);
      setPhase('testing');
    } catch (err: any) {
      console.error('Failed to load remembering quiz:', err);
      setError(err?.message || 'Could not generate questions. Please try again.');
      setPhase('idle');
    } finally {
      isGeneratingRef.current = false;
    }
  };

  // Option selection
  const handleSelectOption = (optIdx: number) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIdx] = optIdx;
      return next;
    });
  };

  // Submit test
  const handleSubmitTest = async () => {
    if (!quiz) return;
    setShowConfirmFinish(false);
    setPhase('submitting');

    try {
      const submitResult = await vaultProgressService.submitRememberingQuiz(problem.id, {
        quizId: quiz.quizId,
        answers,
        durationSeconds: elapsedSeconds,
      });

      setResult(submitResult);
      setPhase('completed');

      const record: CompletedTestRecord = {
        testNumber: completedTests.length + 1,
        quizId: quiz.quizId,
        difficulty,
        score: submitResult.score,
        passed: submitResult.passed,
        durationSeconds: elapsedSeconds,
        completedAt: new Date().toISOString(),
        questionTexts: quiz.questions.map((q) => q.question),
      };

      const updatedHistory = [...completedTests, record];
      setCompletedTests(updatedHistory);
      try {
        if (user?.id) {
          localStorage.setItem(
            `algostack_remembering_history_${user.id}_${problem.id}`,
            JSON.stringify(updatedHistory)
          );
        } else {
          localStorage.setItem(
            `algostack_remembering_history_${problem.id}`,
            JSON.stringify(updatedHistory)
          );
        }
      } catch {}

      await onFinish?.({
        code: `Active Recall Assessment (${difficulty}): ${submitResult.score}%`,
        durationSeconds: elapsedSeconds,
        score: submitResult.score,
      });
    } catch (err: any) {
      console.error('Failed to submit quiz:', err);
      setError(err?.message || 'Failed to submit quiz. Please try again.');
      setPhase('testing');
    }
  };

  // Retake test (resets back to idle intro)
  const handleRetakeTest = () => {
    setQuiz(null);
    setResult(null);
    setAnswers(Array(15).fill(-1));
    setCurrentIdx(0);
    setElapsedSeconds(0);
    setError(null);
    setShowReview(false);
    setShowCertModal(false);
    setPhase('idle');
  };

  // Generate completely NEW test (keeping selected difficulty, 100% fresh questions, preserving previous test history)
  const handleStartAnotherTest = async () => {
    if (isGeneratingRef.current) return;
    isGeneratingRef.current = true;

    setError(null);
    setShowReview(false);
    setShowCertModal(false);
    setPhase('generating');

    try {
      const excludeQuestions = [
        ...completedTests.flatMap((t) => t.questionTexts || []),
        ...(quiz?.questions.map((q) => q.question) || []),
      ];

      const response = await vaultProgressService.getRememberingQuiz(
        problem.id,
        difficulty,
        {
          isNewTest: true,
          testNumber: completedTests.length + 1,
          excludeQuestions,
        }
      );

      if (!response || !Array.isArray(response.questions) || response.questions.length !== 15) {
        throw new Error('Received an invalid quiz format. Exactly 15 questions required.');
      }

      setQuiz(response);
      setAnswers(Array(15).fill(-1));
      setCurrentIdx(0);
      setElapsedSeconds(0);
      setResult(null);
      setPhase('testing');
    } catch (err: any) {
      console.error('Failed to generate another remembering test:', err);
      setError(err?.message || 'Could not generate another test. Please try again.');
      setPhase('completed');
    } finally {
      isGeneratingRef.current = false;
    }
  };

  const answeredCount = answers.filter((a) => a !== -1).length;
  const currentQuestion: RememberingQuizQuestion | undefined = quiz?.questions[currentIdx];

  return (
    <article className="vault-section" id="vault-section-test">
      <div className="remembering-root">
        <AnimatePresence mode="wait">
          {/* ================================================================ */}
          {/* STEP 1 — INTRO STATE (Landing Card, NO difficulty buttons)       */}
          {/* ================================================================ */}
          {phase === 'idle' && (
            <motion.div
              key="intro-state"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="remembering-card"
            >
              <div className="remembering-glow-top" />
              <div className="remembering-glow-bottom" />

              <div style={{ position: 'relative', zIndex: 10 }}>
                {/* Header Row */}
                <div className="remembering-header-row">
                  <div className="remembering-badge-eyebrow">
                    <Brain size={14} className="animate-pulse" />
                    <span>Active Recall Assessment</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="remembering-badge-pill neutral">15 Questions</span>
                    <span className="remembering-badge-pill pass">Pass: &gt;75%</span>
                  </div>
                </div>

                {/* Title & Subtitle */}
                <h2 className="remembering-title">
                  <span>Remembering Test</span>
                  <Sparkles size={24} style={{ color: 'var(--color-accent)' }} />
                </h2>
                <p className="remembering-subtitle">
                  Test how well you remember the logic, state transitions, boundary conditions, and complexity of{' '}
                  <span style={{ color: 'var(--color-accent)', fontWeight: 700 }}>{cleanTitle}</span> without looking at the solution.
                </p>

                {/* Error Banner if any */}
                {error && (
                  <div className="remembering-error-banner">
                    <AlertTriangle size={18} style={{ color: 'var(--status-error)', flexShrink: 0 }} />
                    <span>{error}</span>
                  </div>
                )}

                {/* 3 Small Metadata Cards */}
                <div className="remembering-meta-grid">
                  <div className="remembering-meta-card">
                    <div
                      className="remembering-meta-icon"
                      style={{
                        background: 'var(--color-accent-tint)',
                        border: '1px solid color-mix(in srgb, var(--color-accent) 30%, transparent)',
                        color: 'var(--color-accent)',
                      }}
                    >
                      <Target size={18} />
                    </div>
                    <h4 className="remembering-meta-title">15 Questions</h4>
                    <p className="remembering-meta-desc">
                      Calibrated multiple choice challenges assessing core invariants, logic patterns, and critical edge cases.
                    </p>
                  </div>

                  <div className="remembering-meta-card">
                    <div
                      className="remembering-meta-icon"
                      style={{
                        background: 'color-mix(in srgb, var(--color-accent-secondary) 15%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--color-accent-secondary) 30%, transparent)',
                        color: 'var(--color-accent-secondary)',
                      }}
                    >
                      <Zap size={18} />
                    </div>
                    <h4 className="remembering-meta-title">MCQ Format</h4>
                    <p className="remembering-meta-desc">
                      Focused one-by-one sequential challenges to replicate real technical interview recall pressure.
                    </p>
                  </div>

                  <div className="remembering-meta-card">
                    <div
                      className="remembering-meta-icon"
                      style={{
                        background: 'color-mix(in srgb, var(--color-gold) 15%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--color-gold) 30%, transparent)',
                        color: 'var(--color-gold)',
                      }}
                    >
                      <Award size={18} />
                    </div>
                    <h4 className="remembering-meta-title">No Code Required</h4>
                    <p className="remembering-meta-desc">
                      Pure conceptual and architectural evaluation. Score strictly above 75% to earn an AlgoStack Verified Certificate.
                    </p>
                  </div>
                </div>

                {/* Action Row: Single Primary CTA */}
                <div className="remembering-action-footer">
                  <div className="remembering-trust-badge">
                    <ShieldCheck size={16} style={{ color: 'var(--color-accent)', flexShrink: 0 }} />
                    <span>Answers evaluated after submission. 100% problem-grounded.</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setPhase('difficulty_selection');
                    }}
                    className="remembering-btn-primary"
                  >
                    <Play size={18} fill="currentColor" />
                    <span>Start Test</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================================================================ */}
          {/* STEP 2 — PREPARATION & DIFFICULTY SELECTION                      */}
          {/* ================================================================ */}
          {phase === 'difficulty_selection' && (
            <motion.div
              key="difficulty-selection-state"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="remembering-card"
            >
              <div className="remembering-glow-top" />
              <div className="remembering-glow-bottom" />

              <div className="remembering-prep-card" style={{ position: 'relative', zIndex: 10 }}>
                {/* Visual Centerpiece: Worm Loader */}
                <WormLoader size="md" />

                {/* Difficulty Prompt */}
                <h3 className="remembering-prep-title">
                  How challenging should this test be?
                </h3>
                <p className="remembering-prep-desc">
                  Choose the depth of algorithmic reasoning and edge-case scrutiny for{' '}
                  <strong style={{ color: 'var(--color-text-primary)' }}>{cleanTitle}</strong>.
                </p>

                {/* 3 Difficulty Selection Cards */}
                <div className="remembering-diff-grid">
                  <button
                    type="button"
                    onClick={() => handleSelectDifficulty('Easy')}
                    className="remembering-diff-card easy"
                  >
                    <div className="remembering-diff-header">
                      <span className="remembering-diff-level">Easy</span>
                      <span className="remembering-diff-dot easy" />
                    </div>
                    <p className="remembering-diff-copy">
                      Core logic, basic invariants &amp; standard edge cases
                    </p>
                    <div className="remembering-diff-footer">
                      <span>15 Questions</span>
                      <span style={{ color: 'var(--status-success)', fontWeight: 600 }}>Select &rarr;</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectDifficulty('Moderate')}
                    className="remembering-diff-card moderate"
                  >
                    <div className="remembering-diff-header">
                      <span className="remembering-diff-level">Moderate</span>
                      <span className="remembering-diff-dot moderate" />
                    </div>
                    <p className="remembering-diff-copy">
                      State nuances, branch subtleties &amp; boundary conditions
                    </p>
                    <div className="remembering-diff-footer">
                      <span>15 Questions</span>
                      <span style={{ color: 'var(--color-accent)', fontWeight: 600 }}>Select &rarr;</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectDifficulty('Hard')}
                    className="remembering-diff-card hard"
                  >
                    <div className="remembering-diff-header">
                      <span className="remembering-diff-level">Hard</span>
                      <span className="remembering-diff-dot hard" />
                    </div>
                    <p className="remembering-diff-copy">
                      Subtle invariant proofs, traps &amp; asymptotic trade-offs
                    </p>
                    <div className="remembering-diff-footer">
                      <span>15 Questions</span>
                      <span style={{ color: 'var(--status-warning)', fontWeight: 600 }}>Select &rarr;</span>
                    </div>
                  </button>
                </div>

                {/* Back / Navigation Action */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    maxWidth: '680px',
                    paddingTop: '16px',
                    borderTop: '1px solid var(--color-border)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setPhase('idle');
                    }}
                    className="remembering-btn-secondary"
                  >
                    <ChevronLeft size={14} />
                    <span>Back to Overview</span>
                  </button>
                  <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                    Score &gt;75% required for Certificate
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================================================================ */}
          {/* STEP 3 — GENERATING STATE (Worm Loader + 6 Live Steps)          */}
          {/* ================================================================ */}
          {phase === 'generating' && (
            <motion.div
              key="generating-state"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.25 }}
              className="remembering-card"
            >
              <div className="remembering-glow-top" />
              <div className="remembering-glow-bottom" />

              <div className="remembering-prep-card" style={{ position: 'relative', zIndex: 10, minHeight: '380px' }}>
                {/* Visual Centerpiece: Worm Loader */}
                <WormLoader size="lg" />

                {/* Badges */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px' }}>
                  <span className={`remembering-badge-pill diff-${difficulty.toLowerCase()}`}>
                    {difficulty} Recall
                  </span>
                  <span className="remembering-badge-pill neutral">15 Questions</span>
                </div>

                {/* Title */}
                <h3 className="remembering-prep-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
                  <span>Preparing your recall test...</span>
                  <Sparkles size={20} style={{ color: 'var(--color-accent)' }} className="animate-pulse" />
                </h3>

                <p className="remembering-prep-desc">
                  Synthesizing 15 active challenges calibrated to <strong style={{ color: 'var(--color-text-primary)' }}>{cleanTitle}</strong>.
                  Feel free to watch the animation while we prepare.
                </p>

                {/* Rotating Live Step Pill */}
                <div className="remembering-step-pill">
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: 'var(--color-accent)',
                      boxShadow: '0 0 8px var(--color-accent)',
                    }}
                    className="animate-ping"
                  />
                  <span>{PREPARATION_STEPS[loadingStepIdx]}</span>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================================================================ */}
          {/* STEP 4 — TEST UI (One question at a time: 1 -> 2 -> ... -> 15)  */}
          {/* ================================================================ */}
          {phase === 'testing' && quiz && currentQuestion && (
            <motion.div
              key={`question-${currentIdx}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="remembering-card remembering-quiz-container"
            >
              {/* Top Bar */}
              <div className="remembering-quiz-header">
                <div className="remembering-quiz-meta">
                  <span
                    className="remembering-badge-pill neutral"
                    style={{ borderColor: 'color-mix(in srgb, var(--color-accent) 35%, transparent)', color: 'var(--color-accent)', fontWeight: 700 }}
                  >
                    Question {currentIdx + 1} of 15
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                    {cleanTitle} • {difficulty}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '12px',
                      fontFamily: 'JetBrains Mono, monospace',
                      color: 'var(--color-text-secondary)',
                      background: 'var(--color-bg)',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-border)',
                    }}
                  >
                    <Clock size={14} style={{ color: 'var(--color-accent)' }} />
                    <span>{formatDuration(elapsedSeconds)}</span>
                  </div>
                  <div style={{ fontSize: '12px', fontFamily: 'JetBrains Mono, monospace', color: 'var(--color-text-secondary)' }}>
                    Answered: <strong style={{ color: 'var(--color-accent)' }}>{answeredCount}</strong>/15
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="remembering-progress-track">
                <div
                  className="remembering-progress-fill"
                  style={{ width: `${((currentIdx + 1) / 15) * 100}%` }}
                />
              </div>

              {/* Question Heading */}
              <div className="remembering-question-box">
                <div className="remembering-question-tag">
                  Recall Challenge #{currentIdx + 1}
                </div>
                <h3 className="remembering-question-title">
                  {currentQuestion.question}
                </h3>
              </div>

              {/* Options List */}
              <div className="remembering-options-list">
                {currentQuestion.options.map((optText, optIdx) => {
                  const isSelected = answers[currentIdx] === optIdx;
                  const letter = String.fromCharCode(65 + optIdx); // A, B, C, D

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleSelectOption(optIdx)}
                      className={`remembering-option-card ${isSelected ? 'selected' : ''}`}
                    >
                      <div className="remembering-opt-letter">{letter}</div>
                      <div className="remembering-opt-text">{optText}</div>
                      <div className="remembering-opt-check">
                        {isSelected && <Check size={14} strokeWidth={3} />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Question Navigation Pills (01 .. 15) */}
              <div className="remembering-nav-strip">
                {quiz?.questions.map((_, qIndex) => {
                  const isCurrent = qIndex === currentIdx;
                  const isAnswered = answers[qIndex] !== -1;
                  const pillNum = (qIndex + 1).toString().padStart(2, '0');

                  return (
                    <button
                      key={qIndex}
                      type="button"
                      onClick={() => setCurrentIdx(qIndex)}
                      className={`remembering-nav-pill ${
                        isCurrent ? 'current' : isAnswered ? 'answered' : ''
                      }`}
                      title={`Go to question ${qIndex + 1}`}
                    >
                      {pillNum}
                    </button>
                  );
                })}
              </div>

              {/* Navigation Actions */}
              <div className="remembering-actions-row">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
                  className="remembering-btn-secondary"
                >
                  <ChevronLeft size={16} />
                  <span>Previous</span>
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {currentIdx < 14 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((prev) => Math.min(14, prev + 1))}
                      className="remembering-btn-next"
                    >
                      <span>Next</span>
                      <ChevronRight size={16} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (answeredCount < 15) {
                          setShowConfirmFinish(true);
                        } else {
                          handleSubmitTest();
                        }
                      }}
                      className="remembering-btn-finish"
                    >
                      <CheckCircle2 size={16} />
                      <span>Finish Test</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Unanswered Questions Confirmation Modal */}
              {showConfirmFinish && (
                <div className="remembering-confirm-overlay">
                  <div className="remembering-confirm-modal">
                    <AlertTriangle size={38} style={{ color: 'var(--status-warning)', margin: '0 auto 12px' }} />
                    <h4 className="remembering-confirm-title">Unanswered Questions</h4>
                    <p className="remembering-confirm-desc">
                      You have answered <strong style={{ color: 'var(--color-accent)' }}>{answeredCount}</strong> of 15 questions. Unanswered questions will be scored as incorrect.
                    </p>
                    <div className="remembering-confirm-btn-row">
                      <button
                        type="button"
                        onClick={() => setShowConfirmFinish(false)}
                        className="remembering-btn-secondary"
                      >
                        Keep Answering
                      </button>
                      <button
                        type="button"
                        onClick={handleSubmitTest}
                        className="remembering-btn-finish"
                        style={{ background: 'var(--status-warning)', color: 'var(--color-bg)' }}
                      >
                        Submit Anyway
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* ================================================================ */}
          {/* STEP 5 — SUBMITTING STATE                                        */}
          {/* ================================================================ */}
          {phase === 'submitting' && (
            <motion.div
              key="submitting-state"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="remembering-card"
            >
              <div className="remembering-prep-card" style={{ minHeight: '360px' }}>
                <WormLoader size="md" />
                <h3 className="remembering-prep-title" style={{ marginTop: '20px' }}>
                  Evaluating Your Active Recall...
                </h3>
                <p className="remembering-prep-desc">
                  Grading conceptual accuracy, computing your retention score, and preparing explanations.
                </p>
              </div>
            </motion.div>
          )}

          {/* ================================================================ */}
          {/* STEP 6 — RESULT VIEW (Circular Score, Certificate, Review)       */}
          {/* ================================================================ */}
          {phase === 'completed' && result && (
            <motion.div
              key="result-state"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              {/* Main Results Card */}
              <div className="remembering-result-card">
                {/* Header Row */}
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '24px' }}>
                  <div>
                    <h3
                      style={{
                        fontSize: '28px',
                        fontWeight: 900,
                        color: 'var(--color-text-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        margin: 0,
                        fontFamily: 'Space Grotesk, sans-serif',
                      }}
                    >
                      {result.passed ? (
                        <>
                          <span>Test Completed 🎉</span>
                          <span className="remembering-badge-pill pass">PASSED</span>
                          <span className="remembering-badge-pill neutral">
                            Test {completedTests.length || 1}
                          </span>
                        </>
                      ) : (
                        <>
                          <span>Keep Practicing</span>
                          <span
                            className="remembering-badge-pill diff-hard"
                            style={{
                              color: 'var(--status-error)',
                              borderColor: 'color-mix(in srgb, var(--status-error) 40%, transparent)',
                              background: 'color-mix(in srgb, var(--status-error) 12%, transparent)',
                            }}
                          >
                            KEEP PRACTICING
                          </span>
                          <span className="remembering-badge-pill neutral">
                            Test {completedTests.length || 1}
                          </span>
                        </>
                      )}
                    </h3>
                    <p style={{ fontSize: '13.5px', color: 'var(--color-text-secondary)', margin: '6px 0 0 0' }}>
                      {result.passed
                        ? `Outstanding recall! You scored above 75% and verified active conceptual mastery of ${cleanTitle}.`
                        : `You scored ${result.score}/100. A score strictly above 75% is required to earn the Certificate.`}
                    </p>
                  </div>

                  {/* Actions in Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {result.passed ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setShowCertModal(true)}
                          className="remembering-btn-primary"
                          style={{ padding: '10px 22px', fontSize: '13px' }}
                        >
                          <Award size={16} />
                          <span>View Certificate</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRetakeTest}
                          className="remembering-btn-secondary"
                          style={{ padding: '10px 18px', fontSize: '13px' }}
                        >
                          <RotateCcw size={14} />
                          <span>Try Again</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={handleRetakeTest}
                        className="remembering-btn-primary"
                        style={{ padding: '10px 24px', fontSize: '13px' }}
                      >
                        <RotateCcw size={14} />
                        <span>Retake Test</span>
                      </button>
                    )}

                    {/* Show [ Another Test ] button ONLY after completing all 3 available tests */}
                    {completedTests.length >= 3 && (
                      <button
                        type="button"
                        onClick={handleStartAnotherTest}
                        className="remembering-btn-primary"
                        style={{ padding: '10px 20px', fontSize: '13px' }}
                        title="Generate a brand new 15-question test with fresh questions"
                      >
                        <Sparkles size={15} />
                        <span>Another Test</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Circular Score Ring Visual */}
                <div className="remembering-score-container">
                  <div className="remembering-score-ring">
                    <svg width="150" height="150" viewBox="0 0 150 150">
                      <defs>
                        <linearGradient id="score-grad-pass" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="var(--color-accent)" />
                          <stop offset="100%" stopColor="var(--status-success)" />
                        </linearGradient>
                        <linearGradient id="score-grad-fail" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="var(--status-warning)" />
                          <stop offset="100%" stopColor="var(--status-error)" />
                        </linearGradient>
                      </defs>
                      {/* Background track */}
                      <circle
                        cx="75"
                        cy="75"
                        r="58"
                        stroke="var(--color-border)"
                        strokeWidth="10"
                        fill="none"
                      />
                      {/* Animated Progress Arc */}
                      <circle
                        cx="75"
                        cy="75"
                        r="58"
                        stroke={result.passed ? 'url(#score-grad-pass)' : 'url(#score-grad-fail)'}
                        strokeWidth="10"
                        strokeDasharray={364.4}
                        strokeDashoffset={
                          364.4 - (364.4 * Math.min(100, Math.max(0, result.score))) / 100
                        }
                        strokeLinecap="round"
                        fill="none"
                        transform="rotate(-90 75 75)"
                        style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.16, 1, 0.3, 1)' }}
                      />
                    </svg>
                    <div className="remembering-score-center">
                      <span
                        className="remembering-score-number"
                        style={{ color: result.passed ? 'var(--status-success)' : 'var(--status-warning)' }}
                      >
                        {result.score}
                      </span>
                      <span className="remembering-score-max" style={{ color: 'var(--color-text-secondary)' }}>/ 100</span>
                    </div>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="remembering-result-stats-grid">
                  <div className="remembering-stat-box">
                    <div className="remembering-stat-label">Your Score</div>
                    <div
                      className="remembering-stat-val"
                      style={{ color: result.passed ? 'var(--status-success)' : 'var(--status-warning)' }}
                    >
                      {result.score}/100
                    </div>
                  </div>

                  <div className="remembering-stat-box">
                    <div className="remembering-stat-label">Correct Answers</div>
                    <div className="remembering-stat-val">
                      {result.correctCount}/15
                    </div>
                  </div>

                  <div className="remembering-stat-box">
                    <div className="remembering-stat-label">Time Taken</div>
                    <div className="remembering-stat-val">
                      {formatDuration(elapsedSeconds)}
                    </div>
                  </div>

                  <div className="remembering-stat-box">
                    <div className="remembering-stat-label">Difficulty</div>
                    <div className="remembering-stat-val" style={{ color: 'var(--color-accent)', textTransform: 'uppercase' }}>
                      {result.difficulty}
                    </div>
                  </div>
                </div>

                {/* Performance Analysis Box */}
                <div className="remembering-feedback-box">
                  <Lightbulb size={20} style={{ color: 'var(--color-accent)', flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <strong style={{ color: 'var(--color-text-primary)', display: 'block', marginBottom: '2px' }}>
                      Performance Analysis:
                    </strong>
                    {result.score >= 90 &&
                      'Exceptional recall! You demonstrated comprehensive mastery over the algorithmic invariants, edge cases, and time/space mechanics.'}
                    {result.score > 75 &&
                      result.score < 90 &&
                      'Proficient recall! You understand the foundational mechanics and boundary nuances well. Review any missed points below to cement complete mastery.'}
                    {result.score <= 75 &&
                      'Keep practicing! Review the explanations for any missed questions below, re-examine the core algorithm notes in the vault, and take the test again.'}
                  </div>
                </div>
              </div>

              {/* Certificate Modal (Rendered ONLY when score > 75 & user opens it) */}
              {showCertModal && result.passed && (
                <div
                  className="remembering-cert-modal-backdrop"
                  onClick={() => setShowCertModal(false)}
                >
                  <div
                    className="remembering-cert-modal-content"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Close Button */}
                    <button
                      type="button"
                      onClick={() => setShowCertModal(false)}
                      className="remembering-modal-close-btn"
                      title="Close Certificate"
                    >
                      <X size={18} />
                    </button>

                    <div className="remembering-certificate-frame" style={{ padding: '40px 32px', textAlign: 'center' }}>
                      <div className="remembering-certificate-inner-border" />

                      <div style={{ position: 'relative', zIndex: 10, maxWidth: '640px', margin: '0 auto' }}>
                        {/* Top Branding */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            color: 'var(--color-gold)',
                            fontSize: '11px',
                            fontFamily: 'JetBrains Mono, monospace',
                            fontWeight: 700,
                            letterSpacing: '0.2em',
                            textTransform: 'uppercase',
                            marginBottom: '16px',
                          }}
                        >
                          <Award size={16} />
                          <span>AlgoStack Knowledge Vault • Active Recall</span>
                          <Award size={16} />
                        </div>

                        {/* Title */}
                        <h2
                          style={{
                            fontSize: '32px',
                            fontWeight: 900,
                            color: 'var(--color-gold)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                            margin: '0 0 12px 0',
                            fontFamily: 'Space Grotesk, sans-serif',
                          }}
                        >
                          Certificate of Mastery
                        </h2>

                        <p
                          style={{
                            fontSize: '11px',
                            fontFamily: 'JetBrains Mono, monospace',
                            color: 'var(--color-text-secondary)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.15em',
                            margin: '0 0 16px 0',
                          }}
                        >
                          This certifies that
                        </p>

                        {/* Authenticated User Name */}
                        <div
                          style={{
                            fontSize: '34px',
                            fontWeight: 800,
                            color: 'var(--color-text-primary)',
                            margin: '0 0 16px 0',
                            textDecoration: 'underline',
                            textDecorationColor: 'color-mix(in srgb, var(--color-gold) 45%, transparent)',
                            textUnderlineOffset: '8px',
                            fontFamily: 'Space Grotesk, sans-serif',
                          }}
                        >
                          {userName}
                        </div>

                        {/* Description */}
                        <p
                          style={{
                            fontSize: '14px',
                            color: 'var(--color-text-secondary)',
                            lineHeight: 1.6,
                            maxWidth: '560px',
                            margin: '0 auto 28px',
                            fontStyle: 'italic',
                          }}
                        >
                          has demonstrated algorithmic comprehension, structural logic retention, and edge-case mastery by successfully passing the official Remembering Test for{' '}
                          <strong style={{ color: 'var(--color-accent)', fontStyle: 'normal' }}>
                            "{cleanTitle}"
                          </strong>
                          .
                        </p>

                        {/* Badge & Seal Row */}
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-around',
                            gap: '20px',
                            paddingTop: '20px',
                            borderTop: '1px solid color-mix(in srgb, var(--color-gold) 35%, transparent)',
                          }}
                        >
                          <div style={{ textAlign: 'left' }}>
                            <div
                              style={{
                                fontSize: '10px',
                                fontFamily: 'JetBrains Mono, monospace',
                                textTransform: 'uppercase',
                                letterSpacing: '0.1em',
                                color: 'var(--color-text-secondary)',
                              }}
                            >
                              Score Achieved
                            </div>
                            <div
                              style={{
                                fontSize: '20px',
                                fontWeight: 800,
                                fontFamily: 'JetBrains Mono, monospace',
                                color: 'var(--color-gold)',
                              }}
                            >
                              {result.score} / 100 (PASSED)
                            </div>
                          </div>

                          {/* Official Gold Seal */}
                          <div
                            className="remembering-gold-seal"
                            style={{
                              width: '76px',
                              height: '76px',
                              borderRadius: '50%',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              textAlign: 'center',
                              color: 'var(--color-bg)',
                              fontWeight: 900,
                            }}
                          >
                            <ShieldCheck size={20} style={{ color: 'var(--color-bg)', marginBottom: '2px' }} />
                            <span
                              style={{
                                fontSize: '8px',
                                letterSpacing: '-0.02em',
                                textTransform: 'uppercase',
                                lineHeight: 1.1,
                                fontWeight: 900,
                              }}
                            >
                              ALGOSTACK
                              <br />
                              VERIFIED
                            </span>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <div
                              style={{
                                fontSize: '10px',
                                fontFamily: 'JetBrains Mono, monospace',
                                textTransform: 'uppercase',
                                letterSpacing: '0.1em',
                                color: 'var(--color-text-secondary)',
                              }}
                            >
                              Date Issued
                            </div>
                            <div
                              style={{
                                fontSize: '14px',
                                fontWeight: 700,
                                fontFamily: 'JetBrains Mono, monospace',
                                color: 'var(--color-text-primary)',
                              }}
                            >
                              {new Date().toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Print Certificate Action */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '12px',
                            marginTop: '28px',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="remembering-btn-primary"
                            style={{
                              padding: '10px 22px',
                              fontSize: '13px',
                            }}
                          >
                            <Printer size={15} />
                            <span>Print Certificate</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowCertModal(false)}
                            className="remembering-btn-secondary"
                            style={{ padding: '10px 20px', fontSize: '13px' }}
                          >
                            <span>Close</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Question Breakdown & Explanations Accordion */}
              <div className="remembering-review-container">
                <div className="remembering-review-header">
                  <div>
                    <h4
                      style={{
                        fontSize: '17px',
                        fontWeight: 700,
                        color: 'var(--color-text-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        margin: 0,
                      }}
                    >
                      <HelpCircle size={18} style={{ color: 'var(--color-accent)' }} />
                      <span>Question Breakdown &amp; Explanations</span>
                    </h4>
                    <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: '4px 0 0 0' }}>
                      Review each challenge to solidify algorithmic invariants and conceptual mechanics.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowReview((prev) => !prev)}
                    className="remembering-btn-secondary"
                    style={{ fontSize: '12px', padding: '8px 16px' }}
                  >
                    {showReview ? 'Hide Breakdown' : 'Show All 15 Questions'}
                  </button>
                </div>

                {showReview && (
                  <div style={{ paddingTop: '16px', borderTop: '1px solid var(--color-border)' }}>
                    {result.questions.map((q, idx) => {
                      return (
                        <div
                          key={q.id || idx}
                          className={`remembering-review-item ${
                            q.isCorrect ? 'correct' : 'incorrect'
                          }`}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              justifyContent: 'space-between',
                              gap: '12px',
                              marginBottom: '10px',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                              <span
                                style={{
                                  fontSize: '12px',
                                  fontFamily: 'JetBrains Mono, monospace',
                                  fontWeight: 700,
                                  color: 'var(--color-text-secondary)',
                                  marginTop: '2px',
                                }}
                              >
                                Q{idx + 1}.
                              </span>
                              <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text-primary)', lineHeight: 1.5 }}>
                                {q.question}
                              </span>
                            </div>
                            {q.isCorrect ? (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '12px',
                                  color: 'var(--status-success)',
                                  fontFamily: 'JetBrains Mono, monospace',
                                  fontWeight: 700,
                                  flexShrink: 0,
                                }}
                              >
                                <CheckCircle2 size={16} /> Correct
                              </span>
                            ) : (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '12px',
                                  color: 'var(--status-error)',
                                  fontFamily: 'JetBrains Mono, monospace',
                                  fontWeight: 700,
                                  flexShrink: 0,
                                }}
                              >
                                <XCircle size={16} /> Incorrect
                              </span>
                            )}
                          </div>

                          {/* Options Preview */}
                          <div className="remembering-review-grid">
                            {q.options.map((opt, optIdx) => {
                              const isUserChoice = q.userAnswer === optIdx;
                              const isCorrectChoice = q.correctAnswer === optIdx;

                              let optClass = 'default';
                              if (isCorrectChoice) {
                                optClass = 'correct-answer';
                              } else if (isUserChoice && !isCorrectChoice) {
                                optClass = 'user-wrong';
                              }

                              return (
                                <div
                                  key={optIdx}
                                  className={`remembering-review-opt ${optClass}`}
                                >
                                  <span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, opacity: 0.75 }}>
                                    {String.fromCharCode(65 + optIdx)}.
                                  </span>
                                  <span style={{ flex: 1 }}>{opt}</span>
                                  {isCorrectChoice && (
                                    <CheckCircle2 size={14} style={{ color: 'var(--status-success)', flexShrink: 0 }} />
                                  )}
                                  {isUserChoice && !isCorrectChoice && (
                                    <XCircle size={14} style={{ color: 'var(--status-error)', flexShrink: 0 }} />
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Explanation Box */}
                          <div className="remembering-review-explanation">
                            <Lightbulb size={16} style={{ color: 'var(--color-accent)', flexShrink: 0, marginTop: '2px' }} />
                            <div>
                              <strong style={{ color: 'var(--color-accent)' }}>Explanation: </strong>
                              <span>{q.explanation}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </article>
  );
}
