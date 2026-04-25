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
        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-800">{ROLE_LABELS[role]}</p>
          <h3 className="mt-3 text-3xl font-semibold text-slate-900">{config.title}</h3>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">{config.summary}</p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={config.primaryAction.href} className="rounded-md bg-[#0b3b82] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#0d4a9b]">
              {config.primaryAction.label}
            </Link>
            {config.secondaryAction ? (
              <Link href={config.secondaryAction.href} className="rounded-md border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
                {config.secondaryAction.label}
              </Link>
            ) : null}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-800">User Category</p>
          <p className="mt-3 text-sm leading-7 text-slate-600">{config.audience}</p>
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
            This dashboard exposes only the records and controls relevant to the current role within the service workflow.
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {config.metrics.map((metric) => (
          <article key={metric.label} className="rounded-3xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-600">{metric.label}</p>
            <p className="mt-3 text-4xl font-semibold text-slate-900">{metric.value}</p>
            <p className="mt-2 text-sm leading-6 text-slate-500">{metric.description}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border border-slate-200 bg-white p-6">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-800">Responsibilities</p>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
            {config.responsibilities.map((item) => (
              <li key={item} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                {item}
              </li>
            ))}
          </ul>
        </article>

        <article className="rounded-3xl border border-slate-200 bg-white p-6">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-800">Workflow Focus</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {config.workflowFocus.map((item) => (
              <span key={item} className="rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-sm text-slate-700">
                {item}
              </span>
            ))}
          </div>
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm leading-6 text-slate-500">
            Future screens in this portal should continue using shared service metadata and workflow records so new services can be added without rewriting the application flow.
          </div>
        </article>
      </div>
    </section>
  );
}
