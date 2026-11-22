import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Brain,
  RotateCw,
  Sliders,
  HelpCircle,
  Sparkles,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Lightbulb,
} from 'lucide-react';
import { useStudyPlanner } from '../hooks/useStudyPlanner';
import { HeroRecommendationCard } from '../components/HeroRecommendationCard';
import { RevisionDueWidget } from '../components/RevisionDueWidget';
import { DailyGoalsWidget } from '../components/DailyGoalsWidget';
import { DailyMissionWidget } from '../components/DailyMissionWidget';
import { DsaTopicKnowledgeMap } from '../components/DsaTopicKnowledgeMap';
import { WeakAreasIntelligenceWidget } from '../components/WeakAreasIntelligenceWidget';
import { KnowledgeRadarWidget } from '../components/KnowledgeRadarWidget';
import { NowNextReviewWidget } from '../components/NowNextReviewWidget';
import { PatternExposureWidget } from '../components/PatternExposureWidget';
import { MistakeMemoryWidget } from '../components/MistakeMemoryWidget';
import { LearningBalanceWidget } from '../components/LearningBalanceWidget';
import { DsaProfileSummary } from '../components/DsaProfileSummary';
import { WhyThisModal } from '../components/WhyThisModal';
import { NotNowModal } from '../components/NotNowModal';
import { CheckInModal } from '../components/CheckInModal';
import { TeachAlgoStackModal } from '../components/TeachAlgoStackModal';
import { WhyStrugglingModal } from '../components/WhyStrugglingModal';
import { StateBlock } from '../../../components/ui/StateBlock';

export function LearningEnginePage() {
  const navigate = useNavigate();
  const {
    plan,
    profile,
    loading,
    refreshing,
    error,
    isCheckInOpen,
    setIsCheckInOpen,
    isTeachModalOpen,
    setIsTeachModalOpen,
    isWhyThisOpen,
    setIsWhyThisOpen,
    isNotNowOpen,
    setIsNotNowOpen,
    isWhyStrugglingOpen,
    setIsWhyStrugglingOpen,
    diagnostic,
    diagnosticLoading,
    dailyGoal,
    updateDailyGoalTarget,
    refreshPlan,
    toggleMissionStep,
    submitCheckIn,
    updatePreferences,
    submitNotNowFeedback,
    loadStrugglingDiagnostic,
  } = useStudyPlanner();

  const [showDetailedInsights, setShowDetailedInsights] = useState(false);

  const handleAdjustGoal = () => {
    const currentTarget = dailyGoal?.target || 3;
    const newTarget = prompt('Enter new daily target number of learning activities:', String(currentTarget));
    if (newTarget) {
      const num = parseInt(newTarget, 10);
      if (!isNaN(num) && num > 0) {
        updateDailyGoalTarget(num);
      }
    }
  };

  if (loading && !plan) {
    return (
      <StateBlock
        type="loading"
        title="Synthesizing Your DSA Learning Profile"
        message="AlgoStack is analyzing your Vault interactions, recall tests, and practice history..."
      />
    );
  }

  if (error && !plan) {
    return (
      <StateBlock
        type="error"
        title="Could not load Study Planner"
        message={error}
        action={
          <button type="button" className="button secondary" onClick={() => refreshPlan()}>
            Retry
          </button>
        }
      />
    );
  }

  if (!plan || !profile) return null;

  const handleStartSession = () => {
    navigate(`/vault/${plan.heroRecommendation.problemSlug}#${plan.heroRecommendation.targetSection}`);
  };

  const handleSelectTopicForStruggling = (topic: string) => {
    loadStrugglingDiagnostic(topic);
    setIsWhyStrugglingOpen(true);
  };

  const availableTopics = profile.topicStates.map((ts) => ts.topic);

  return (
    <section className="page-stack" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
      {/* 1. Header Bar: DSA STUDY ENGINE */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--color-accent)',
              }}
            >
              DSA STUDY ENGINE
            </span>
          </div>
          <h1
            style={{
              fontSize: '2rem',
              fontWeight: 800,
              margin: 0,
              color: 'var(--color-text-primary)',
              letterSpacing: '-0.02em',
            }}
          >
            Your learning. Your pace. Your progress.
          </h1>

          {/* Currently Studying Pill */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
            <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
              Currently studying:
            </span>
            <span
              style={{
                fontSize: '13px',
                fontWeight: 700,
                color: 'var(--color-text-primary)',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                padding: '3px 10px',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              {profile.currentlyStudying}
            </span>
            <button
              onClick={() => setIsCheckInOpen(true)}
              className="button secondary sm"
              style={{ fontSize: '11.5px', padding: '2px 8px', height: '24px' }}
            >
              Change
            </button>
          </div>
        </div>

        {/* Top Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => {
              loadStrugglingDiagnostic(profile.currentlyStudying);
              setIsWhyStrugglingOpen(true);
            }}
            className="button secondary sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}
          >
            <HelpCircle size={14} />
            Why Am I Struggling?
          </button>

          <button
            onClick={() => setIsTeachModalOpen(true)}
            className="button secondary sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}
          >
            <Sliders size={14} />
            Teach AlgoStack About Me
          </button>

          <button
            onClick={() => refreshPlan()}
            disabled={refreshing}
            className="button secondary sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}
            title="Force fresh AI study plan"
          >
            <RotateCw size={13} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* 2. Confidence vs Observed Performance Alert (If Mismatch or Relevant) */}
      {profile.confidenceComparison && (
        <div
          className="card"
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
            padding: '14px 18px',
            background: profile.confidenceComparison.mismatchDetected
              ? 'rgba(217, 119, 6, 0.08)'
              : 'rgba(var(--color-accent-rgb, 74, 63, 140), 0.06)',
            borderColor: profile.confidenceComparison.mismatchDetected
              ? 'var(--status-warning)'
              : 'var(--color-border)',
          }}
        >
          <Lightbulb
            size={18}
            color={profile.confidenceComparison.mismatchDetected ? 'var(--status-warning)' : 'var(--color-accent)'}
            style={{ flexShrink: 0, marginTop: '2px' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span style={{ fontSize: '13.5px', color: 'var(--color-text-primary)', lineHeight: 1.45 }}>
              {profile.confidenceComparison.message}
            </span>
          </div>
        </div>
      )}

      {/* 3. TODAY'S FOCUS: Hero Recommendation ("What should I work on now?") */}
      <HeroRecommendationCard
        recommendation={plan.heroRecommendation}
        hasData={profile.recentProblems.length > 0}
        onStartSession={handleStartSession}
        onOpenWhyThis={() => setIsWhyThisOpen(true)}
        onOpenNotNow={() => setIsNotNowOpen(true)}
        onImport={() => navigate('/import')}
      />

      {/* 4. Active Workflow: Revision Due Today & Daily Goals */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 'var(--space-lg)',
        }}
      >
        <RevisionDueWidget
          revisions={profile.revisionsDue || []}
          hasProblems={profile.recentProblems.length > 0}
        />
        <DailyGoalsWidget
          goal={dailyGoal}
          steps={plan.todayMission.steps}
          onAdjustTarget={handleAdjustGoal}
          onToggleStep={toggleMissionStep}
        />
      </div>

      {/* 5. Today's DSA Mission (Review ➔ Recall ➔ Practice) */}
      <DailyMissionWidget
        durationMinutes={plan.todayMission.durationMinutes}
        progressPercent={plan.todayMission.progressPercent}
        isCompleted={plan.todayMission.isCompleted}
        steps={plan.todayMission.steps}
        onToggleStep={toggleMissionStep}
      />

      {/* 6. Now / Next / Review Soon Adaptive Trio */}
      <NowNextReviewWidget data={plan.nowNextReview} />

      {/* 7. DSA TOPIC KNOWLEDGE MAP (Creative Topic Progress Visualization) */}
      <DsaTopicKnowledgeMap
        topicStates={profile.topicStates}
        onSelectTopicForDiagnostic={handleSelectTopicForStruggling}
      />

      {/* 8. Actionable Insights: Weak Areas & Knowledge Radar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 'var(--space-lg)',
        }}
      >
        <WeakAreasIntelligenceWidget
          topicStates={profile.topicStates}
          userStruggleAreas={profile.struggleAreas}
          onSelectTopicForDiagnostic={handleSelectTopicForStruggling}
        />
        <KnowledgeRadarWidget
          topicStates={profile.topicStates}
          onSelectTopicForStruggling={handleSelectTopicForStruggling}
        />
      </div>

      {/* 9. DSA Profile Snapshot */}
      <DsaProfileSummary stats={profile.stats} />

      {/* 8. Progressive Disclosure Toggle: Detailed Insights */}
      <div style={{ display: 'flex', justifyContent: 'center', margin: '4px 0' }}>
        <button
          onClick={() => setShowDetailedInsights(!showDetailedInsights)}
          className="button secondary"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13.5px',
            padding: '8px 20px',
            borderRadius: 'var(--radius-full)',
          }}
        >
          {showDetailedInsights ? (
            <>
              Hide Detailed Insights <ChevronUp size={15} />
            </>
          ) : (
            <>
              View Detailed Insights (Patterns, Mistakes, Balance) <ChevronDown size={15} />
            </>
          )}
        </button>
      </div>

      {/* Expandable Deeper Analytics Section */}
      {showDetailedInsights && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
          {/* Row: Learning Balance & Repeated Mistakes */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 'var(--space-lg)',
            }}
          >
            <LearningBalanceWidget balance={profile.learningBalance} />
            <MistakeMemoryWidget mistakes={profile.repeatedMistakes} />
          </div>

          {/* Row: Pattern Exposure */}
          <PatternExposureWidget patterns={profile.patternExposure} />
        </div>
      )}

      {/* Interactive Modals */}
      <WhyThisModal
        isOpen={isWhyThisOpen}
        onClose={() => setIsWhyThisOpen(false)}
        recommendation={plan.heroRecommendation}
      />

      <NotNowModal
        isOpen={isNotNowOpen}
        onClose={() => setIsNotNowOpen(false)}
        recommendation={plan.heroRecommendation}
        onSubmitFeedback={submitNotNowFeedback}
      />

      <CheckInModal
        isOpen={isCheckInOpen}
        onClose={() => setIsCheckInOpen(false)}
        currentValues={{
          currentlyStudying: profile.currentlyStudying,
          confidenceLevel: profile.confidenceLevel,
          focusToday: profile.focusToday,
          dailyTimeBudgetMinutes: profile.dailyTimeBudgetMinutes,
        }}
        onSubmit={submitCheckIn}
      />

      <TeachAlgoStackModal
        isOpen={isTeachModalOpen}
        onClose={() => setIsTeachModalOpen(false)}
        preferences={{
          topicsStudied: profile.topicsStudied,
          struggleAreas: profile.struggleAreas,
          excludedTopics: profile.excludedTopics,
        }}
        onSavePreferences={updatePreferences}
      />

      <WhyStrugglingModal
        isOpen={isWhyStrugglingOpen}
        onClose={() => setIsWhyStrugglingOpen(false)}
        availableTopics={availableTopics}
        diagnostic={diagnostic}
        loading={diagnosticLoading}
        onSelectTopic={loadStrugglingDiagnostic}
      />
    </section>
  );
}
