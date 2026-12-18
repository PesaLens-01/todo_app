import * as React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ label, error, className, id, ...props }, ref) => {
  const inputId = id || React.useId();

  return (
    <div className='space-y-1'>
      {label && (
        <label htmlFor={inputId} className='text-sm text-text-secondary'>
          {label}
        </label>
      )}
      <input
        id={inputId}
        ref={ref}
        className={`w-full h-10 rounded-md border border-border-card bg-bg-surface text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-accent-amber focus:border-transparent disabled:opacity-50 disabled:pointer-events-none ${error ? 'border-accent-danger' : ''} ${className ?? ''}`}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${inputId}-error`} className='text-xs text-accent-danger' role='alert'>
          {error}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
