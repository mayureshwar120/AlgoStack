import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { StateBlock } from '../../components/ui/StateBlock';
import { useDashboardData } from './hooks/useDashboardData';
import { 
  HeroStatWidget, 
  ProgressWidget, 
  ContinueLearningWidget,
  WeeklyActivityWidget,
  RecentActivityWidget,
  QuickActionsWidget,
  AchievementsWidget
} from './components/DashboardWidgets';
import { AchievementCertificateModal } from './components/AchievementCertificateModal';
import type { AchievementCertificate } from '../../services/learningPlannerService';
import { 
  CheckCircle,
  Zap,
  RefreshCcw, 
  Trophy 
} from 'lucide-react';

export function DashboardPage() {
  const navigate = useNavigate();
  const { 
    user,
    stats, 
    weeklyActivity,
    recentActivity, 
    continueProblem, 
    achievements,
    loading,
    error,
    refetch
  } = useDashboardData();

  const [selectedCert, setSelectedCert] = useState<AchievementCertificate | null>(null);

  if (loading) {
    return (
      <StateBlock 
        type="loading" 
        title="Analyzing your workspace" 
        message="Calculating metrics, verifying achievements, and preparing your dashboard." 
      />
    );
  }

  if (error) {
    return (
      <StateBlock
        type="error"
        title="Unable to load dashboard overview"
        message={error}
        action={
          <button type="button" className="button secondary" onClick={() => refetch()}>
            Retry
          </button>
        }
      />
    );
  }

  const displayName = user?.name?.trim() ? user.name.trim() : 'Explorer';

  return (
    <section className="page-stack">
      {/* Personalized Welcome Header */}
      <PageHeader
        eyebrow="OVERVIEW • ALGOSTACK DSA"
        title={`Welcome back, ${displayName}`}
        description="Track your active mastery, manage retention revisions, and unlock official DSA milestone credentials."
      />

      <div className="dashboard-grid">
        {/* Row 1: Hero Statistics */}
        <div className="col-span-3">
          <HeroStatWidget 
            label="PROBLEMS SOLVED" 
            value={`${stats.solvedCount} / ${stats.problemsCount}`} 
            icon={CheckCircle} 
            subtitle={`${stats.solvedCount} verified solutions`}
          />
        </div>
        <div className="col-span-3">
          <HeroStatWidget 
            label="REVISION DUE" 
            value={stats.revisionDueCount} 
            icon={RefreshCcw} 
            subtitle={stats.revisionDueCount === 0 ? "All caught up" : "Revisions waiting"}
          />
        </div>
        <div className="col-span-3">
          <HeroStatWidget 
            label="DAILY STREAK" 
            value={`${stats.currentStreakDays}d`} 
            icon={Zap} 
            subtitle={stats.currentStreakDays > 0 ? "Active streak" : "Solve today"}
          />
        </div>
        <div className="col-span-3">
          <HeroStatWidget 
            label="OVERALL MASTERY" 
            value={`${stats.masteryPercent}%`} 
            icon={Trophy} 
            subtitle="Active recall accuracy"
          />
        </div>

        {/* Row 2: Progress & Resume Problem */}
        <div className="col-span-8">
          <ProgressWidget 
            solved={stats.solvedCount} 
            total={stats.problemsCount} 
            accuracy={stats.masteryPercent}
            testsCompleted={stats.testsCompleted}
            challengesCompleted={stats.challengesCompleted}
            vaultRevisions={stats.vaultRevisions}
          />
        </div>
        <div className="col-span-4">
          <ContinueLearningWidget problem={continueProblem} />
        </div>

        {/* Row 3: Activity Overview (Weekly Strip & Recent Activity) */}
        <div className="col-span-6">
          <WeeklyActivityWidget data={weeklyActivity} />
        </div>
        <div className="col-span-6">
          <RecentActivityWidget activity={recentActivity} />
        </div>

        {/* Row 4: Quick Actions */}
        <div className="col-span-12">
          <QuickActionsWidget />
        </div>

        {/* Row 5: Achievements & Verified Milestones */}
        <div className="col-span-12">
          <AchievementsWidget 
            achievements={achievements} 
            onViewCertificate={(cert) => setSelectedCert(cert)}
          />
        </div>
      </div>

      {/* Official Achievement Certificate Modal */}
      {selectedCert && (
        <AchievementCertificateModal 
          certificate={selectedCert} 
          onClose={() => setSelectedCert(null)} 
        />
      )}
    </section>
  );
}
