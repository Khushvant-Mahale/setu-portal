import { RoleCard } from '@/components/dashboard/role-card';
import { DASHBOARD_ROLE_ORDER, ROLE_DASHBOARD_CONFIG, ROLE_LABELS } from '@/lib/portal-config';

export default function DashboardIndexPage() {
  return (
    <section>
      <div className="mb-6 rounded-3xl border border-white/10 bg-white/5 p-6 text-sm leading-7 text-slate-300">
        The dashboard entry point is role-aware. Each workspace is built from the same service and workflow model, with role-specific screens layered on top.
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {DASHBOARD_ROLE_ORDER.map((role) => {
          const config = ROLE_DASHBOARD_CONFIG[role];

          return <RoleCard key={role} title={ROLE_LABELS[role]} href={config.primaryAction.href} summary={config.summary} />;
        })}
      </div>
    </section>
  );
}
