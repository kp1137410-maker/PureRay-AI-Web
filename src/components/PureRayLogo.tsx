import React, { useId } from 'react';

interface PureRayLogoProps {
  className?: string;
}

export const PureRayLogo: React.FC<PureRayLogoProps> = ({ className = 'w-9 h-9' }) => {
  const uid = useId().replace(/:/g, '');
  const shieldGrad = `pr-sg-${uid}`;
  const rimGrad = `pr-rg-${uid}`;
  const leafGrad = `pr-lg-${uid}`;
  const glowGrad = `pr-gg-${uid}`;
  const beamGrad = `pr-bg-${uid}`;
  const clipId = `pr-cp-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={`${className} shrink-0`}
      role="img"
      aria-label="PureRay AI logo"
    >
      <defs>
        <linearGradient id={shieldGrad} x1="12%" y1="6%" x2="88%" y2="96%">
          <stop offset="0%" stopColor="#149A71" />
          <stop offset="55%" stopColor="#0D6E52" />
          <stop offset="100%" stopColor="#074734" />
        </linearGradient>
        <linearGradient id={rimGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#A7F3D0" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#063D2C" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id={leafGrad} x1="20%" y1="10%" x2="80%" y2="90%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2F8EE" />
        </linearGradient>
        <linearGradient id={glowGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#A7F3D0" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#A7F3D0" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={beamGrad} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0" />
          <stop offset="22%" stopColor="#D1FAE5" stopOpacity="0.9" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="78%" stopColor="#D1FAE5" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#6EE7B7" stopOpacity="0" />
        </linearGradient>
        <clipPath id={clipId}>
          <path d="M32 6L54 14.5V30.5C54 44.2 44.5 54.4 32 59C19.5 54.4 10 44.2 10 30.5V14.5L32 6Z" />
        </clipPath>
      </defs>

      <path
        d="M32 4.5L55.5 13.5V30.5C55.5 45.1 45.3 55.8 32 60.5C18.7 55.8 8.5 45.1 8.5 30.5V13.5L32 4.5Z"
        fill={`url(#${shieldGrad})`}
        stroke={`url(#${rimGrad})`}
        strokeWidth="1.5"
      />

      <g clipPath={`url(#${clipId})`}>
        <path
          d="M32 6L54 14.5V22C42 26 22 26 10 22V14.5L32 6Z"
          fill="#FFFFFF"
          fillOpacity="0.08"
        />

        <path
          d="M44.5 18.5C34 18.5 23.5 23.5 20.5 34.2C19.7 37 19.6 40 20.6 42.6C24.4 42.5 29.2 41.4 33.4 38.6C40.5 33.8 44.2 26.8 44.5 18.5Z"
          fill={`url(#${leafGrad})`}
        />
        <path
          d="M17.5 45.5C22.4 40 29.8 32 39.2 24.4"
          fill="none"
          stroke="#0D6E52"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M28.2 35C29.8 34.8 32 34.9 33.8 35.6M32.5 30.8C32.2 29 32.1 27.3 32.6 25.8"
          fill="none"
          stroke="#0D6E52"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />

        <rect x="9" y="31.5" width="46" height="10" fill={`url(#${glowGrad})`} />
        <rect x="9" y="30.2" width="46" height="2.4" rx="1.2" fill={`url(#${beamGrad})`} />
      </g>
    </svg>
  );
};
