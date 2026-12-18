import { type VariantProps, cva } from 'class-variance-authority';
import * as React from 'react';

const buttonVariants = cva('inline-flex items-center justify-center rounded-md font-medium transition-all disabled:pointer-events-none disabled:opacity-50', {
  variants: {
    variant: {
      primary: 'bg-accent-amber text-[#060608] hover:bg-accent-amber-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-amber',
      secondary: 'bg-bg-elevated text-text-primary border border-border-card hover:bg-bg-glass-active focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-amber',
      danger: 'bg-accent-danger-dim text-accent-danger hover:bg-accent-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-danger',
      ghost: 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-amber',
    },
    size: {
      sm: 'h-9 px-3 text-sm',
      md: 'h-11 px-4 text-sm',
    },
  },
  defaultVariants: {
    variant: 'primary',
    size: 'md',
  },
});

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, loading, children, disabled, ...props }, ref) => {
  return (
    <button
      ref={ref}
      className={buttonVariants({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <svg
          className='animate-spin -ml-1 mr-2 h-4 w-4'
          xmlns='http://www.w3.org/2000/svg'
          fill='none'
          viewBox='0 0 24 24'
        >
          <circle className='opacity-25' cx='12' cy='12' r='10' stroke='currentColor' strokeWidth='4'></circle>
          <path className='opacity-75' fill='currentColor' d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'></path>
        </svg>
      ) : null}
      {children}
    </button>
  );
});

Button.displayName = 'Button';

export { buttonVariants };
export default Button;
