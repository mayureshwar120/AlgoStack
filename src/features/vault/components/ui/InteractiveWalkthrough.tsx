import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { parseWalkthrough, type ParsedWalkthrough } from '../../utils/walkthroughParser';
import { AlgorithmVisualizer } from './AlgorithmVisualizer';
import { MarkdownRenderer } from '../../../../components/ui/MarkdownRenderer';

interface InteractiveWalkthroughProps {
  title?: string;
  walkthroughText?: string;
  fallbackSteps?: string[];
  onComplete?: () => void;
}

export function InteractiveWalkthrough({
  title = 'Walkthrough Example',
  walkthroughText,
  fallbackSteps,
  onComplete,
}: InteractiveWalkthroughProps) {
  const parsed: ParsedWalkthrough = useMemo(() => {
    return parseWalkthrough(walkthroughText || '', fallbackSteps, title);
  }, [walkthroughText, fallbackSteps, title]);

  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  const totalSteps = parsed.steps.length;
  const currentStep = parsed.steps[currentStepIndex] || parsed.steps[0];
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === totalSteps - 1;

  // Mark completion when last step is reached
  useEffect(() => {
    if (isLastStep && totalSteps > 0) {
      onComplete?.();
    }
  }, [isLastStep, totalSteps, onComplete]);

  // Reset to step 0 if walkthrough data changes
  useEffect(() => {
    setCurrentStepIndex(0);
  }, [walkthroughText, fallbackSteps]);

  const handleNext = useCallback(() => {
    if (currentStepIndex < totalSteps - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    }
  }, [currentStepIndex, totalSteps]);

  const handlePrev = useCallback(() => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  }, [currentStepIndex]);

  const handleRestart = useCallback(() => {
    setCurrentStepIndex(0);
  }, []);

  // Keyboard arrow navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev]);

  if (!currentStep) {
    return null;
  }

  return (
    <div className="vault-walkthrough-container">
      {/* Top Header: Title + Step Badge */}
      <div className="vault-walkthrough-header">
        <div className="walkthrough-title-area">
          <span className="walkthrough-eyebrow">Walkthrough Example</span>
          <h3 className="walkthrough-heading">{title}</h3>
        </div>
        <div className="walkthrough-step-badge">
          Step {currentStepIndex + 1} of {totalSteps}
        </div>
      </div>

      {/* Stepper Progress Segments */}
      {totalSteps > 1 && (
        <div className="walkthrough-stepper-track" role="tablist" aria-label="Step progress">
          {parsed.steps.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`stepper-segment ${
                idx < currentStepIndex
                  ? 'completed'
                  : idx === currentStepIndex
                  ? 'active'
                  : ''
              }`}
              onClick={() => setCurrentStepIndex(idx)}
              aria-label={`Jump to step ${idx + 1}`}
              title={`Jump to step ${idx + 1}`}
            />
          ))}
        </div>
      )}

      {/* Active Step Spotlight Card */}
      <div className="walkthrough-card-wrapper">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep.stepNumber}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="walkthrough-card"
          >
            {/* Step Title Header */}
            <div className="walkthrough-card-header">
              <span className="step-tag">Step {currentStep.stepNumber}</span>
              <h4 className="walkthrough-step-title">{currentStep.title}</h4>
            </div>

            {/* Clear explanation of what is happening */}
            <div className="walkthrough-explanation">
              <MarkdownRenderer text={currentStep.explanation} />
            </div>

            {/* Optional Key-Value highlight pills */}
            {currentStep.keyValues && currentStep.keyValues.length > 0 && (
              <div className="walkthrough-keyvalues-row">
                {currentStep.keyValues.map((kv, i) => (
                  <span key={i} className="walkthrough-kv-pill">
                    <span className="kv-label">{kv.label}:</span>
                    <span className="kv-val">{kv.value}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Optional visual (ONLY IF HELPFUL) */}
            <AlgorithmVisualizer step={currentStep} />

            {/* Optional final result if present */}
            {currentStep.result && (
              <div className="walkthrough-result-box">
                <span className="result-label">Result:</span>
                <span className="result-value">{currentStep.result}</span>
              </div>
            )}

            {/* Navigation Controls Bar */}
            <div className="walkthrough-controls">
              <button
                type="button"
                className="button secondary walkthrough-nav-btn"
                onClick={handlePrev}
                disabled={isFirstStep}
                title="Go to previous step (Left Arrow)"
              >
                <ChevronLeft size={16} />
                <span>Previous</span>
              </button>

              <span className="walkthrough-nav-hint">
                Use ← → keys
              </span>

              {isLastStep ? (
                <button
                  type="button"
                  className="button secondary walkthrough-nav-btn"
                  onClick={handleRestart}
                  title="Restart walkthrough from step 1"
                >
                  <RotateCcw size={15} />
                  <span>Restart Walkthrough</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="button primary walkthrough-nav-btn"
                  onClick={handleNext}
                  title="Advance to next step (Right Arrow)"
                >
                  <span>Next Step</span>
                  <ChevronRight size={16} />
                </button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
