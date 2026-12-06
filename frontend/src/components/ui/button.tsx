import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';
import { forwardRef } from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  asChild?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    const variants = {
      default: 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all hover:shadow-blue-500/50 active:scale-95',
      destructive: 'bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-500/30 transition-all active:scale-95',
      outline: 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 shadow-sm transition-all active:scale-95',
      secondary: 'bg-slate-100 text-slate-900 hover:bg-slate-200 shadow-sm transition-all active:scale-95',
      ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all active:scale-95',
      link: 'text-blue-600 underline-offset-4 hover:underline transition-colors',
    };
    const sizes = {
      default: 'h-11 px-6 py-3 text-sm font-medium rounded-xl',
      sm: 'h-9 px-3 text-xs font-medium rounded-md',
      lg: 'h-12 px-8 text-lg font-medium rounded-xl',
      icon: 'h-11 w-11 rounded-xl',
    };
    return (
      <Comp
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center whitespace-nowrap',
          'disabled:pointer-events-none disabled:opacity-50',
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { Button };
