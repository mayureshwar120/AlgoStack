import React from 'react';
import type { WalkthroughStep } from '../../utils/walkthroughParser';

interface AlgorithmVisualizerProps {
  step: WalkthroughStep;
}

export const AlgorithmVisualizer: React.FC<AlgorithmVisualizerProps> = ({ step }) => {
  const visual = step.visual;

  if (!visual) {
    return null;
  }

  return (
    <div className="walkthrough-visual-container">
      {visual.type === 'array' && (
        <div className="walkthrough-array-wrapper">
          <div className="walkthrough-array-strip">
            {visual.items.map((item, idx) => (
              <div key={idx} className="walkthrough-array-col">
                <div className="walkthrough-pointers-slot">
                  {item.pointers?.map((ptr) => (
                    <span key={ptr} className="walkthrough-pointer-tag">
                      {ptr} ↓
                    </span>
                  ))}
                </div>
                <div
                  className={`walkthrough-array-cell ${
                    item.isMatch ? 'match' : item.isCompared ? 'compared' : ''
                  }`}
                >
                  {item.value}
                </div>
                <span className="walkthrough-array-idx">[{item.index}]</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {visual.type === 'stack' && (
        <div className="walkthrough-stack-wrapper">
          <span className="walkthrough-visual-label">Stack (top → bottom):</span>
          <div className="walkthrough-stack-strip">
            {visual.items.length === 0 ? (
              <span className="walkthrough-empty-tag">Empty</span>
            ) : (
              visual.items.map((val, idx) => (
                <div key={idx} className="walkthrough-stack-cell">
                  {val}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {visual.type === 'nodes' && (
        <div className="walkthrough-nodes-wrapper">
          <div className="walkthrough-nodes-strip">
            {visual.items.map((node, idx) => (
              <div key={idx} className="walkthrough-node-group">
                <div
                  className={`walkthrough-node-cell ${node.isCurrent ? 'current' : ''}`}
                >
                  <span className="node-val">{node.value}</span>
                  {node.label && <span className="node-label">{node.label}</span>}
                </div>
                {idx < visual.items.length - 1 && (
                  <span className="walkthrough-node-arrow">→</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
