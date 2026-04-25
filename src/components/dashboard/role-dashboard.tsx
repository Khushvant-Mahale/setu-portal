import type { Role } from '@prisma/client';
import Link from 'next/link';
import { ROLE_DASHBOARD_CONFIG, ROLE_LABELS } from '@/lib/portal-config';

type RoleDashboardProps = {
  role: Role;
};

export function RoleDashboard({ role }: RoleDashboardProps) {
  const config = ROLE_DASHBOARD_CONFIG[role];

  return (
    <section className="space-y-8">
      <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-lg shadow-black/10">
          <p className="text-xs uppercase tracking-[0.28em] text-emerald-300">{ROLE_LABELS[role]}</p>
          <h3 className="mt-3 text-3xl font-semibold text-white">{config.title}</h3>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">{config.summary}</p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={config.primaryAction.href} className="rounded-full bg-emerald-400 px-5 py-3 text-sm font-medium text-slate-950 transition hover:bg-emerald-300">
              {config.primaryAction.label}
            </Link>
            {config.secondaryAction ? (
              <Link href={config.secondaryAction.href} className="rounded-full border border-white/15 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/10">
                {config.secondaryAction.label}
              </Link>
            ) : null}
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
          <p className="text-xs uppercase tracking-[0.28em] text-sky-300">Audience</p>
          <p className="mt-3 text-sm leading-7 text-slate-300">{config.audience}</p>
          <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
            This dashboard is intentionally narrow: each role sees only the controls needed for its part of the workflow.
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {config.metrics.map((metric) => (
          <article key={metric.label} className="rounded-3xl border border-white/10 bg-white/5 p-5">
            <p className="text-sm text-slate-300">{metric.label}</p>
            <p className="mt-3 text-4xl font-semibold text-white">{metric.value}</p>
            <p className="mt-2 text-sm leading-6 text-slate-400">{metric.description}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border border-white/10 bg-white/5 p-6">
          <p className="text-sm uppercase tracking-[0.24em] text-sky-300">Responsibilities</p>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-300">
            {config.responsibilities.map((item) => (
              <li key={item} className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3">
                {item}
              </li>
            ))}
          </ul>
        </article>

        <article className="rounded-3xl border border-white/10 bg-white/5 p-6">
          <p className="text-sm uppercase tracking-[0.24em] text-sky-300">Workflow focus</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {config.workflowFocus.map((item) => (
              <span key={item} className="rounded-full border border-white/10 bg-slate-900/60 px-4 py-2 text-sm text-slate-300">
                {item}
              </span>
            ))}
          </div>
          <div className="mt-6 rounded-2xl border border-dashed border-white/15 p-4 text-sm leading-6 text-slate-400">
            Future screens in this portal should consume the same service and workflow metadata so new services can be added without hardcoding every form.
          </div>
        </article>
      </div>
    </section>
  );
}
