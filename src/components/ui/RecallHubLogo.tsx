import React from 'react';

interface LogoProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  showText?: boolean;
  textColorClass?: string;
  isAllCaps?: boolean;
}

export const RecallHubLogo: React.FC<LogoProps> = ({
  size = 32,
  showText = true,
  textColorClass = 'var(--color-text-primary)',
  isAllCaps = true,
  ...props
}) => {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', height: `${size}px` }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
      >
        <defs>
          <linearGradient id="brain-logo-gradient" x1="170" y1="30" x2="30" y2="170" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#d946ef" /> {/* Fuchsia / Purple */}
            <stop offset="40%" stopColor="#a855f7" /> {/* Purple */}
            <stop offset="70%" stopColor="#6366f1" /> {/* Indigo */}
            <stop offset="100%" stopColor="#3b82f6" /> {/* Blue */}
          </linearGradient>
        </defs>

        {/* 1st Loop (Outer shell) */}
        <path
          d="M 128 128 C 85 135, 45 110, 52 82 C 58 55, 95 40, 132 55 C 168 70, 172 108, 148 128 C 138 136, 134 146, 133 155 C 132 165, 126 172, 118 165 C 105 155, 112 138, 122 132"
          stroke="url(#brain-logo-gradient)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.95"
        />

        {/* 2nd Loop (Inner fold) */}
        <path
          d="M 115 115 C 80 120, 55 95, 64 74 C 72 52, 110 52, 128 76 C 144 96, 130 115, 115 115 Z"
          stroke="url(#brain-logo-gradient)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.85"
        />

        {/* 3rd Loop (Top lobe) */}
        <path
          d="M 88 62 C 112 48, 145 58, 140 82 C 135 102, 105 110, 88 90"
          stroke="url(#brain-logo-gradient)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.75"
        />

        {/* 4th Loop (Core) */}
        <path
          d="M 75 90 C 66 76, 90 66, 104 80 C 114 90, 100 104, 90 100"
          stroke="url(#brain-logo-gradient)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.65"
        />
        
        {/* Tail point reinforcement */}
        <path
          d="M 132 132 C 132 145, 135 153, 138 160 C 133 157, 124 150, 118 143"
          stroke="url(#brain-logo-gradient)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      
      {showText && (
        <span style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontWeight: 800,
          fontSize: `${size * 0.7}px`,
          color: textColorClass,
          lineHeight: 1,
          letterSpacing: '-0.02em',
          display: 'flex',
          alignItems: 'center'
        }}>
          {isAllCaps ? 'RECALL' : 'Recall'}<span style={{
            background: 'linear-gradient(135deg, #d946ef, #3b82f6)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontWeight: 900
          }}>{isAllCaps ? 'HUB' : 'Hub'}</span>
        </span>
      )}
    </div>
  );
};
