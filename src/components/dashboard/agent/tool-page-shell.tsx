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
      <header className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-white p-6 shadow-sm border-t-4 border-t-blue-600">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">{eyebrow}</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-950">{title}</h3>
        <p className="mt-2 max-w-3xl text-sm text-slate-700 leading-relaxed font-medium">{description}</p>
        {privacyNote ? (
          <p className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 shadow-xs">
            🛡️ {privacyNote}
          </p>
        ) : null}
      </header>

      {children}
    </section>
  );
}
