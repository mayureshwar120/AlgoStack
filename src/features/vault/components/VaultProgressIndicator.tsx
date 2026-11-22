import type { Problem, VaultProgress } from '../../../types/domain';
import { calculateVaultProgress } from '../utils/vaultProgressCalculator';
import { useAuthStore } from '../../../store/authStore';

interface VaultProgressIndicatorProps {
  progress: VaultProgress;
  problem?: Problem;
  problemIdentifier?: string;
}

export function VaultProgressIndicator({ progress, problem, problemIdentifier }: VaultProgressIndicatorProps) {
  const user = useAuthStore((s) => s.user);
  const identifier = problem?.slug || problem?.id || problemIdentifier || progress.problemId;
  const { totalPercent, formattedPercent, completedCount, totalActivities } = calculateVaultProgress(
    progress,
    identifier,
    user?.id
  );

  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, totalPercent)) / 100) * circumference;

  return (
    <div className="vault-progress-card">
      <div className="vault-progress-ring-container">
        <svg width="48" height="48" viewBox="0 0 48 48">
          <circle
            className="ring-bg"
            strokeWidth="4"
            fill="transparent"
            r={radius}
            cx="24"
            cy="24"
          />
          <circle
            className="ring-fill pulse-ring"
            strokeWidth="4"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            fill="transparent"
            r={radius}
            cx="24"
            cy="24"
          />
          <text
            x="50%"
            y="50%"
            dominantBaseline="central"
            textAnchor="middle"
            className="progress-text"
          >
            {formattedPercent}%
          </text>
        </svg>
      </div>

      <div className="vault-progress-info">
        <p className="vault-progress-label">Vault Progress</p>
        <div className="vault-progress-meta">
          <strong>{completedCount}/{totalActivities}</strong>
          <span>completed</span>
        </div>
      </div>
    </div>
  );
}

