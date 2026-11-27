import React, { useId } from 'react';

export function Input({
  label,
  error,
  hint,
  required = false,
  className = '',
  inputClassName = '',
  leftIcon = null,
  rightElement = null,
  multiline = false,
  rows = 3,
  id,
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  const baseFieldClasses = `w-full rounded-card border bg-white text-ink text-[15px] placeholder:text-ink-muted/70 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary disabled:bg-[#F4F3F9] disabled:text-ink-muted disabled:cursor-not-allowed ${
    error ? 'border-danger focus:border-danger focus:ring-danger/20' : 'border-border'
  }`;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="field-label">
          {label}
          {required && <span className="text-danger ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        {leftIcon && !multiline && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted">
            {leftIcon}
          </div>
        )}
        {multiline ? (
          <textarea
            id={inputId}
            rows={rows}
            aria-invalid={Boolean(error)}
            className={`${baseFieldClasses} px-3 py-2.5 resize-y ${inputClassName}`}
            {...props}
          />
        ) : (
          <input
            id={inputId}
            aria-invalid={Boolean(error)}
            className={`${baseFieldClasses} h-10 ${leftIcon ? 'pl-9' : 'px-3'} ${
              rightElement ? 'pr-10' : 'pr-3'
            } ${inputClassName}`}
            {...props}
          />
        )}
        {rightElement && !multiline && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">
            {rightElement}
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-danger">
          {error}
        </p>
      )}
      {!error && hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}
