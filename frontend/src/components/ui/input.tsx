import * as React from 'react';
import { cn } from '@/lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  className?: string;
  label?: string;
  error?: string;
}

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  className?: string;
}

const InputField = React.forwardRef<HTMLInputElement, InputFieldProps>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    type="text"
    className={cn(
      'flex h-11 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm ring-offset-white file:border-0 file:py-0 file:px-4 file:text-sm file:text-slate-500 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50 transition-all hover:border-blue-300/50',
      className,
    )}
    {...props}
  />
));
InputField.displayName = 'InputField';

export { InputField };

export function Input({ className, label, error, ...props }: InputProps) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          {label}
        </label>
      )}
      <InputField className={cn(error && 'border-red-500 focus-visible:ring-red-500', className)} {...props} />
      {error && <p className="mt-1.5 text-sm text-red-500">{error}</p>}
    </div>
  );
}
