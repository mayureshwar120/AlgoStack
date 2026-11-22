"use client";

import React from "react";

export interface WormLoaderProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export const WormLoader: React.FC<WormLoaderProps> = ({
  className = "",
  size = "md",
}) => {
  const sizeMap = {
    sm: { width: 140, height: 70 },
    md: { width: 210, height: 105 },
    lg: { width: 280, height: 140 },
  };

  const dimensions = sizeMap[size] || sizeMap.md;

  return (
    <div className={`worm-loader-container ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        height={`${dimensions.height}px`}
        width={`${dimensions.width}px`}
        viewBox="0 0 256 128"
        className="worm-loader-svg"
        style={{ width: dimensions.width, height: dimensions.height, display: 'block' }}
      >
        <defs>
          <linearGradient y2={0} x2={1} y1={0} x1={0} id="worm-grad1">
            <stop stopColor="var(--color-accent, #4A3F8C)" offset="0%" />
            <stop stopColor="var(--color-accent-secondary, #6C5FB0)" offset="33%" />
            <stop stopColor="var(--color-gold, #B4832C)" offset="67%" />
            <stop stopColor="var(--status-success, #3D7A54)" offset="100%" />
          </linearGradient>
          <linearGradient y2={0} x2={0} y1={0} x1={1} id="worm-grad2">
            <stop stopColor="var(--color-gold, #B4832C)" offset="0%" />
            <stop stopColor="var(--color-accent-secondary, #6C5FB0)" offset="33%" />
            <stop stopColor="var(--color-accent, #4A3F8C)" offset="67%" />
            <stop stopColor="var(--status-success, #3D7A54)" offset="100%" />
          </linearGradient>
        </defs>
        <g strokeWidth={16} strokeLinecap="round" fill="none">
          {/* Track (Dark and Light responsive) */}
          <g className="worm-track-path">
            <path d="M8,64s0-56,60-56,60,112,120,112,60-56,60-56" />
            <path d="M248,64s0-56-60-56-60,112-120,112S8,64,8,64" />
          </g>

          {/* Animated Dual Worms */}
          <g strokeDasharray="180 656">
            <path
              d="M8,64s0-56,60-56,60,112,120,112,60-56,60-56"
              stroke="url(#worm-grad1)"
              className="animate-worm1"
            />
            <path
              d="M248,64s0-56-60-56-60,112-120,112S8,64,8,64"
              stroke="url(#worm-grad2)"
              className="animate-worm2"
            />
          </g>
        </g>
      </svg>
    </div>
  );
};

export default WormLoader;
