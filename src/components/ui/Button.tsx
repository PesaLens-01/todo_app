import { type VariantProps, cva } from 'class-variance-authority';
import * as React from 'react';

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap transition duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40',
  {
    variants: {
      variant: {
        // Solid ink block: the one main action on a screen.
        primary: 'rounded-full bg-ink text-paper shadow-card hover:bg-ink-soft hover:shadow-lift',
        secondary: 'rounded-full border border-rule bg-card text-ink shadow-card hover:border-ink',
        // Small underlined text action, like a cross-reference in a dictionary.
        ghost: 'rounded-lg text-ink-soft hover:bg-paper-sunk hover:text-ink',
        danger: 'rounded-lg text-accent hover:bg-accent/10',
      },
      size: {
        xs: 'min-h-8 px-2.5 text-sm',
        sm: 'min-h-11 px-3 text-sm',
        md: 'min-h-12 px-6 text-base font-medium',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={buttonVariants({ variant, size, className })}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? <span className='mr-2 italic opacity-70'>…</span> : null}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';

export { buttonVariants };
export default Button;
