import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Timer, Award, Clock } from 'lucide-react';
import type { StudyStatistics } from '../../../types/domain';

interface StudyTimerProps {
  stats: StudyStatistics | null;
  onAddStudyTime: (seconds: number) => void;
}

export function StudyTimer({ stats, onAddStudyTime }: StudyTimerProps) {
  const [mode, setMode] = useState<25 | 50 | 'custom'>(25);
  const [customMinutes, setCustomMinutes] = useState('10');
  const [secondsRemaining, setSecondsRemaining] = useState(25 * 60);
  const [initialSeconds, setInitialSeconds] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isCompletedState, setIsCompletedState] = useState(false);

  const timerRef = useRef<any>(null);

  // Synchronize base values when mode changes
  useEffect(() => {
    if (isRunning) return;
    if (mode === 25) {
      setSecondsRemaining(25 * 60);
      setInitialSeconds(25 * 60);
    } else if (mode === 50) {
      setSecondsRemaining(50 * 60);
      setInitialSeconds(50 * 60);
    } else {
      const parsed = parseInt(customMinutes, 10);
      const secs = isNaN(parsed) || parsed <= 0 ? 10 * 60 : parsed * 60;
      setSecondsRemaining(secs);
      setInitialSeconds(secs);
    }
    setIsCompletedState(false);
  }, [mode, customMinutes, isRunning]);

  // Main countdown loop
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning]);

  const handleTimerComplete = () => {
    setIsRunning(false);
    onAddStudyTime(initialSeconds);
    setIsCompletedState(true);
  };

  const handleStartPause = () => {
    setIsRunning(!isRunning);
    setIsCompletedState(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setIsCompletedState(false);
    if (mode === 25) {
      setSecondsRemaining(25 * 60);
    } else if (mode === 50) {
      setSecondsRemaining(50 * 60);
    } else {
      const parsed = parseInt(customMinutes, 10);
      setSecondsRemaining(isNaN(parsed) || parsed <= 0 ? 10 * 60: parsed * 60);
    }
  };

  const simulateFastForward = () => {
    setIsRunning(false);
    onAddStudyTime(secondsRemaining || 60); // Adds whatever is remaining or 60s
    setSecondsRemaining(0);
    setIsCompletedState(true);
  };

  // Helper formatting mm:ss
  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Format second counts for statistics
  const formatHourCount = (seconds: number) => {
    return (seconds / 3600).toFixed(2);
  };

  // Progress SVG Calculation
  const progressRatio = initialSeconds > 0 ? (initialSeconds - secondsRemaining) / initialSeconds : 0;
  const strokeDashoffset = 251.2 - 251.2 * progressRatio;

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      <h3 className="dashboard-section-title">
        <Timer size={14} />
        Study Session Focus Timer
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', margin: '8px 0' }}>
        {/* Visual Circular Countdown clock */}
        <div style={{ position: 'relative', width: '130px', height: '130px' }}>
          <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
            <circle cx="18" cy="18" r="16" fill="none" stroke="var(--color-bg)" strokeWidth="2.5" />
            <circle
              cx="18"
              cy="18"
              r="16"
              fill="none"
              stroke="var(--color-accent)"
              strokeWidth="2.5"
              strokeDasharray="100.5, 100"
              strokeDashoffset={progressRatio * 100.5}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.5s linear' }}
            />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
            <strong style={{ fontSize: '1.8rem', letterSpacing: '-0.02em', color: 'var(--color-text-primary)' }}>
              {formatTime(secondsRemaining)}
            </strong>
            <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
              {isRunning ? 'Focusing' : 'Paused'}
            </span>
          </div>
        </div>

        {/* Mode Selector */}
        <div className="filter-chips" style={{ width: '100%', justifyContent: 'center' }}>
          <button
            type="button"
            className={`filter-chip ${mode === 25 ? 'active' : ''}`}
            onClick={() => !isRunning && setMode(25)}
            disabled={isRunning}
            style={{ fontSize: '12px', padding: '4px 10px', height: '30px' }}
          >
            25 Mins
          </button>
          <button
            type="button"
            className={`filter-chip ${mode === 50 ? 'active' : ''}`}
            onClick={() => !isRunning && setMode(50)}
            disabled={isRunning}
            style={{ fontSize: '12px', padding: '4px 10px', height: '30px' }}
          >
            50 Mins
          </button>
          <button
            type="button"
            className={`filter-chip ${mode === 'custom' ? 'active' : ''}`}
            onClick={() => !isRunning && setMode('custom')}
            disabled={isRunning}
            style={{ fontSize: '12px', padding: '4px 10px', height: '30px' }}
          >
            Custom
          </button>
        </div>

        {/* Custom Input */}
        {mode === 'custom' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', justifyContent: 'center' }}>
            <label style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Minutes:</label>
            <input
              type="number"
              value={customMinutes}
              onChange={(e) => setCustomMinutes(e.target.value)}
              disabled={isRunning}
              style={{ width: '60px', height: '30px', padding: '0 8px', fontSize: '13px' }}
              min="1"
              max="240"
            />
          </div>
        )}

        {/* Controls Layout */}
        <div style={{ display: 'flex', gap: '12px', width: '100%' }}>
          <button
            type="button"
            className={`button ${isRunning ? 'secondary' : 'primary'}`}
            onClick={handleStartPause}
            style={{ flex: 1, height: '40px', gap: '6px', fontSize: '13px' }}
          >
            {isRunning ? <Pause size={14} /> : <Play size={14} />}
            {isRunning ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            className="button secondary"
            onClick={handleReset}
            style={{ width: '40px', height: '40px', minWidth: '40px', padding: 0 }}
            title="Reset Timer"
          >
            <RotateCcw size={14} />
          </button>
          
          <button
            type="button"
            className="button secondary sm"
            onClick={simulateFastForward}
            style={{ fontSize: '11px', padding: '0 8px', height: '40px', borderColor: 'var(--color-accent)' }}
            title="Simulate timer completion for testing"
          >
            Fast Forward ⚡
          </button>
        </div>
      </div>

      {isCompletedState && (
        <div style={{ background: 'var(--color-accent-tint)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Award color="var(--color-accent)" size={18} />
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-primary)' }}>Focus Session Complete! Logged time.</span>
        </div>
      )}

      <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', margin: '4px 0' }} />

      {/* Persistence Statistics display */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={12} /> Today's Focus
          </span>
          <strong style={{ fontSize: '13px' }}>
            {formatHourCount(stats?.todaySeconds || 0)} Hrs
          </strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={12} /> Weekly Focus
          </span>
          <strong style={{ fontSize: '13px' }}>
            {formatHourCount(stats?.weeklySeconds || 0)} Hrs
          </strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
            <Award size={12} /> Total Study Hours
          </span>
          <strong style={{ fontSize: '13px', color: 'var(--color-accent)' }}>
            {(stats?.totalHours || 0).toFixed(2)} Hrs
          </strong>
        </div>
      </div>
    </div>
  );
}
