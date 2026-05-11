import type { ReactNode } from 'react';

type ToolPageShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  privacyNote?: string;
  children: ReactNode;
};

export function ToolPageShell({ eyebrow, title, description, privacyNote, children }: ToolPageShellProps) {
  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-700">{eyebrow}</p>
        <h3 className="mt-2 text-2xl font-semibold text-slate-900">{title}</h3>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">{description}</p>
        {privacyNote ? (
          <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {privacyNote}
          </p>
        ) : null}
      </header>

      {children}
    </section>
  );
}
