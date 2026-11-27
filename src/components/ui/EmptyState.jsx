import React from 'react';
import { Info } from 'lucide-react';

export function EmptyState({
  icon: Icon = Info,
  title,
  description,
  action = null,
  secondaryAction = null,
  className = '',
}) {
  return (
    <div
      className={`ulima-card px-6 py-12 text-center flex flex-col items-center justify-center ${className}`}
    >
      <div className="w-11 h-11 rounded-full bg-primary-soft text-primary flex items-center justify-center mb-3.5">
        <Icon className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="text-[17px] font-bold text-ink">{title}</h3>
      {description && (
        <p className="text-[14px] text-ink-muted max-w-md mt-1.5 leading-relaxed">{description}</p>
      )}
      {(action || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
