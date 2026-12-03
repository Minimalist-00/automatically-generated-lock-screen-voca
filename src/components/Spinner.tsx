import React from 'react';

interface SpinnerProps {
  className?: string;
  strokeWidth?: number;
  label?: string;
}

export default function Spinner({
  className = 'w-5 h-5',
  strokeWidth = 3,
  label = 'Loading',
}: SpinnerProps) {
  return (
    <svg
      role="status"
      aria-label={label}
      viewBox="0 0 24 24"
      fill="none"
      className={`material-spinner shrink-0 ${className}`}
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        className="material-spinner-circle"
      />
    </svg>
  );
}
