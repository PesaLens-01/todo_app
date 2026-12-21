import * as React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;

    return (
      <div className={`space-y-1.5 ${className ?? ''}`}>
        {label && (
          <label htmlFor={inputId} className='block text-xs font-medium uppercase tracking-widest text-ink-soft'>
            {label}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          className={`block min-h-12 w-full rounded-xl border bg-card px-4 text-base shadow-card transition placeholder:italic placeholder:text-ink-faint focus:border-ink focus:outline-none focus:ring-4 focus:ring-ink/10 disabled:opacity-40 ${
            error ? 'border-accent' : 'border-rule'
          }`}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...props}
        />
        {error && (
          <p id={`${inputId}-error`} className='text-sm italic text-accent' role='alert'>
            {error}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';

export default Input;
