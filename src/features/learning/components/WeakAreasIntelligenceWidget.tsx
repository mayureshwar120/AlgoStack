import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, AlertCircle, ChevronRight, HelpCircle, BookOpen } from 'lucide-react';
import type { TopicKnowledgeState } from '../../../services/learningPlannerService';

interface WeakAreasIntelligenceWidgetProps {
  topicStates: TopicKnowledgeState[];
  userStruggleAreas?: string[];
  onSelectTopicForDiagnostic?: (topic: string) => void;
}

export const WeakAreasIntelligenceWidget: React.FC<WeakAreasIntelligenceWidgetProps> = ({
  topicStates,
  userStruggleAreas = [],
  onSelectTopicForDiagnostic,
}) => {
  const navigate = useNavigate();

  const hasTestedTopics = topicStates.some(
    (ts) => ts.avgTestScore !== null || (ts.testedProblemCount && ts.testedProblemCount > 0)
  );

  // Find genuine weak topics based on real performance signals
  const weakTopics = topicStates
    .filter((ts) => {
      if (ts.problemCount === 0) return false;
      // Demonstrated strength, improving recall, or routine revision needs are not weaknesses
      if (ts.state === 'Stable' || ts.state === 'Improving' || ts.state === 'Refresh Soon') {
        return false;
      }
      if (ts.avgTestScore !== null && ts.avgTestScore >= 75) {
        return false;
      }

      const isRecallWeak = ts.state === 'Recall Weak';
      const hasLowScore = ts.avgTestScore !== null && ts.avgTestScore < 60;
      const isDeclaredStruggle =
        userStruggleAreas.some((sa) => sa.toLowerCase() === ts.topic.toLowerCase()) &&
        (ts.avgTestScore === null || ts.avgTestScore < 75);

      return isRecallWeak || hasLowScore || isDeclaredStruggle;
    })
    .map((ts) => {
      let evidence = 'Needs Practice';
      if (ts.evidenceSummary) {
        evidence = ts.evidenceSummary;
      } else if (ts.avgTestScore !== null && ts.avgTestScore < 60) {
        evidence = `Low Quiz Score: ${ts.avgTestScore}%`;
      } else if (ts.state === 'Recall Weak' && ts.lastRevisionDaysAgo !== null) {
        evidence = `Recall Decayed (${ts.lastRevisionDaysAgo}d ago)`;
      } else if (userStruggleAreas.some((sa) => sa.toLowerCase() === ts.topic.toLowerCase())) {
        evidence = 'Identified Struggle Area';
      }

      return {
        topic: ts.topic,
        evidence,
        avgScore: ts.avgTestScore,
        lastRevisionDaysAgo: ts.lastRevisionDaysAgo,
        problemCount: ts.problemCount,
      };
    });

  return (
    <div
      className="card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100%',
        padding: '22px 24px',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
      }}
    >
      <div>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={17} color="var(--status-error)" />
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
              Weak Areas & Recall Risks
            </h3>
          </div>
          {weakTopics.length > 0 && (
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                background: 'rgba(220, 38, 38, 0.12)',
                color: 'var(--status-error)',
                padding: '2px 8px',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              {weakTopics.length} IDENTIFIED
            </span>
          )}
        </div>

        {/* Content */}
        {weakTopics.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {weakTopics.slice(0, 4).map((w) => (
              <div
                key={w.topic}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                      {w.topic}
                    </span>
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        background: 'rgba(220, 38, 38, 0.1)',
                        color: 'var(--status-error)',
                        padding: '1px 6px',
                        borderRadius: '3px',
                      }}
                    >
                      {w.evidence}
                    </span>
                  </div>
                  <span style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)' }}>
                    {w.problemCount} problem{w.problemCount === 1 ? '' : 's'} in vault
                    {w.avgScore !== null ? ` • Test Avg: ${w.avgScore}%` : ''}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {onSelectTopicForDiagnostic && (
                    <button
                      type="button"
                      onClick={() => onSelectTopicForDiagnostic(w.topic)}
                      className="button ghost sm"
                      style={{
                        fontSize: '11px',
                        padding: '2px 6px',
                        height: '24px',
                        color: 'var(--color-accent)',
                      }}
                      title="Why am I struggling?"
                    >
                      <HelpCircle size={13} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(`/vault?tag=${encodeURIComponent(w.topic)}`)}
                    className="button secondary sm"
                    style={{
                      fontSize: '11.5px',
                      padding: '3px 10px',
                      height: '24px',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    Practice
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : hasTestedTopics ? (
          <div
            style={{
              padding: '24px 16px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              background: 'var(--color-bg)',
              borderRadius: 'var(--radius-md)',
              border: '1px dashed var(--color-border)',
            }}
          >
            <BookOpen size={22} color="var(--status-success)" style={{ opacity: 0.9 }} />
            <strong style={{ fontSize: '13.5px', color: 'var(--color-text-primary)' }}>
              No Active Knowledge Gaps
            </strong>
            <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: 0, maxWidth: '280px', lineHeight: 1.45 }}>
              No active knowledge gaps identified based on your test results. Keep up the strong recall!
            </p>
          </div>
        ) : (
          <div
            style={{
              padding: '24px 16px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              background: 'var(--color-bg)',
              borderRadius: 'var(--radius-md)',
              border: '1px dashed var(--color-border)',
            }}
          >
            <AlertCircle size={22} color="var(--color-text-secondary)" style={{ opacity: 0.7 }} />
            <strong style={{ fontSize: '13.5px', color: 'var(--color-text-primary)' }}>
              Not enough data yet
            </strong>
            <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', margin: 0, maxWidth: '280px', lineHeight: 1.45 }}>
              Complete Remembering Quizzes and Similar Logic Challenges in the Knowledge Vault to detect topics needing reinforcement.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
