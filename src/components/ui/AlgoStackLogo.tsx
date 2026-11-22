import React from 'react';
import logoLight from '../../assets/logo_light.png';
import logoDark from '../../assets/logo_dark.png';

export type LogoSize = 'small' | 'medium' | 'large' | number;

interface LogoProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'size'> {
  size?: LogoSize;
  showText?: boolean; // For backwards compatibility
  textColorClass?: string; // For backwards compatibility
  isAllCaps?: boolean; // For backwards compatibility
}

export const AlgoStackLogo: React.FC<LogoProps> = ({
  size = 'medium',
  showText = true,
  textColorClass,
  isAllCaps,
  style,
  className,
  ...props
}) => {
  // Map standard sizes to pixel heights
  let heightPx = 48;
  if (typeof size === 'number') {
    heightPx = size;
  } else {
    switch (size) {
      case 'small':
        heightPx = 72;
        break;
      case 'large':
        heightPx = 120;
        break;
      case 'medium':
      default:
        heightPx = 96;
        break;
    }
  }

  // Define unified image styles that bypass any parent or browser layout constraints
  const imageStyle: React.CSSProperties = {
    height: `${heightPx}px`,
    width: 'auto',
    objectFit: 'contain',
    flexShrink: 0,
    maxWidth: 'none',
    maxHeight: 'none',
    border: 'none',
    outline: 'none',
    ...style
  };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
      <img
        src={logoLight}
        alt="AlgoStack Logo"
        className={`logo-light ${className || ''}`}
        style={imageStyle}
        {...props}
      />
      <img
        src={logoDark}
        alt="AlgoStack Logo"
        className={`logo-dark ${className || ''}`}
        style={imageStyle}
        {...props}
      />
    </div>
  );
};
