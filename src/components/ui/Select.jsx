import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';

export function Select({
  label,
  error,
  hint,
  required = false,
  options = [],
  placeholder = '',
  className = '',
  selectClassName = '',
  id,
  children,
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className="field-label">
          {label}
          {required && <span className="text-danger ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={Boolean(error)}
          className={`w-full h-10 appearance-none rounded-card border bg-white pl-3 pr-9 text-[15px] text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary disabled:bg-[#F4F3F9] disabled:text-ink-muted disabled:cursor-not-allowed ${
            error ? 'border-danger focus:border-danger focus:ring-danger/20' : 'border-border'
          } ${selectClassName}`}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {children ||
            options.map((opt) => {
              const value = typeof opt === 'string' ? opt : opt.value;
              const text = typeof opt === 'string' ? opt : opt.label;
              return (
                <option key={value} value={value}>
                  {text}
                </option>
              );
            })}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted"
          aria-hidden="true"
        />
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
