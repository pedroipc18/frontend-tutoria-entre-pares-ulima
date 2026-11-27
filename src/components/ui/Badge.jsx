import React from 'react';

const TONE_MAP = {
  primary: 'badge-primary',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
  info: 'badge-info',
  neutral: 'badge-neutral',
};

export function Badge({ children, tone = 'neutral', icon = null, className = '' }) {
  return (
    <span className={`badge-pill ${TONE_MAP[tone] || TONE_MAP.neutral} ${className}`}>
      {icon}
      <span>{children}</span>
    </span>
  );
}
