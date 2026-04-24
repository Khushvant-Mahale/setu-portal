import type { InputHTMLAttributes, SelectHTMLAttributes, ReactNode } from 'react';

type BaseFieldProps = {
  label: string;
  hint?: string;
  error?: string | null;
  children: ReactNode;
};

export function AuthField({ label, hint, error, children }: BaseFieldProps) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">{label}</span>
      {hint ? <span className="mt-1 block text-xs leading-5 text-slate-500">{hint}</span> : null}
      <div className="mt-2">{children}</div>
      {error ? <p className="mt-2 text-xs text-red-700">{error}</p> : null}
    </label>
  );
}

type AuthInputProps = InputHTMLAttributes<HTMLInputElement> & {
  hasError?: boolean;
};

export function AuthInput({ className = '', hasError, ...props }: AuthInputProps) {
  return (
    <input
      {...props}
      className={`${className} w-full rounded-xl border bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 ${hasError ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-slate-200'}`}
    />
  );
}

type AuthSelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  hasError?: boolean;
};

export function AuthSelect({ className = '', hasError, ...props }: AuthSelectProps) {
  return (
    <select
      {...props}
      className={`${className} w-full rounded-xl border bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 ${hasError ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-slate-200'}`}
    />
  );
}
