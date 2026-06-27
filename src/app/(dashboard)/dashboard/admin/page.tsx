import Link from 'next/link';
import { redirect } from 'next/navigation';
import { installIncomeCertificateService, installNonCreamyLayerService } from '@/app/(dashboard)/dashboard/admin/actions';
import { AdminDashboardTabbedView } from '@/components/dashboard/admin/admin-dashboard-tabbed-view';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { SummaryCard } from '@/components/dashboard/agent/summary-card';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { getCurrentUser } from '@/lib/auth';
import { getAdminDashboardSummary, getAdminRecentApplications, getAdminStatusDistribution } from '@/lib/admin';

type AdminPageProps = {
  searchParams?: Promise<{
    status?: string;
    message?: string;
  }>;
};

function readinessBadge(value: 'Enabled' | 'Staging' | 'Development') {
  if (value === 'Enabled') {
    return 'border-emerald-300 bg-emerald-100 text-emerald-700';
  }

  return value === 'Staging'
    ? 'border-amber-300 bg-amber-100 text-amber-700'
    : 'border-sky-300 bg-sky-100 text-sky-700';
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export default async function AdminDashboardPage({ searchParams }: AdminPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const [summary, statusDistribution, recentApplications] = await Promise.all([
    getAdminDashboardSummary(),
    getAdminStatusDistribution(),
    getAdminRecentApplications(),
  ]);

  const isSuccess = resolvedSearchParams?.status === 'success';
  const hasMessage = Boolean(resolvedSearchParams?.message);
  const environmentLabel = process.env.APP_ENV ?? (process.env.NODE_ENV === 'production' ? 'Staging' : 'Development');

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Admin Control Center</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Portal Administrative Dashboard</h3>
        <p className="mt-2 text-sm text-slate-300">
          Monitor services, users, applications, and system readiness from one administrative dashboard.
        </p>
      </header>

      {hasMessage ? (
        <p
          className={`rounded-xl border px-4 py-3 text-sm ${
            isSuccess ? 'border-emerald-300/40 bg-emerald-500/10 text-emerald-200' : 'border-red-300/40 bg-red-500/10 text-red-200'
          }`}
        >
          {resolvedSearchParams?.message}
        </p>
      ) : null}

      <AdminDashboardTabbedView
        overviewTab={
          <div className="space-y-5">
            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <SummaryCard label="Total Services" value={summary.totalServices} />
              <SummaryCard label="Active Services" value={summary.activeServices} />
              <SummaryCard label="Total Applications" value={summary.totalApplications} />
              <SummaryCard label="Active Applications" value={summary.activeApplications} />
              <SummaryCard label="Completed Applications" value={summary.completedApplications} />
              <SummaryCard label="Rejected Applications" value={summary.rejectedApplications} />
              <SummaryCard label="Total Internal Users" value={summary.totalInternalUsers} />
              <SummaryCard label="Admins" value={summary.admins} />
              <SummaryCard label="Cyber Agents" value={summary.cyberAgents} />
              <SummaryCard label="Processors" value={summary.processors} />
            </section>

            <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Quick Actions</p>
                  <h4 className="mt-2 text-xl font-semibold text-white">Administrative Shortcuts</h4>
                  <p className="mt-2 text-sm text-slate-300">Access the most important administrative modules from one place.</p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <article className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="text-sm font-semibold text-slate-100">Manage Services</p>
                  <p className="mt-1 text-sm text-slate-300">Create, review, activate, and maintain portal services.</p>
                  <div className="mt-3">
                    <Link href="/dashboard/admin/services" className="inline-flex rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                      Open Service Administration
                    </Link>
                  </div>
                </article>

                <article className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="text-sm font-semibold text-slate-100">Manage Internal Users</p>
                  <p className="mt-1 text-sm text-slate-300">Create and monitor Admin, Processor, and Cyber Agent accounts.</p>
                  <div className="mt-3">
                    <Link href="/dashboard/admin/users" className="inline-flex rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                      Open Internal Users
                    </Link>
                  </div>
                </article>

                <article className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="text-sm font-semibold text-slate-100">View Applications</p>
                  <p className="mt-1 text-sm text-slate-300">Portal-wide application visibility is available in the applications module.</p>
                  <div className="mt-3">
                    <Link href="/dashboard/admin/applications" className="inline-flex rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                      Open Applications
                    </Link>
                  </div>
                </article>

                <article className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="text-sm font-semibold text-slate-100">Review Reports</p>
                  <p className="mt-1 text-sm text-slate-300">Review service volume, completion outcomes, and export operational records.</p>
                  <div className="mt-3">
                    <Link href="/dashboard/admin/reports" className="inline-flex rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                      Open Reports
                    </Link>
                  </div>
                </article>
              </div>

              <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-100">System Utility</p>
                    <p className="mt-1 text-sm text-slate-300">Install default service definitions when provisioning a fresh environment.</p>
                  </div>
                  <form action={installIncomeCertificateService}>
                    <input type="hidden" name="redirectTo" value="/dashboard/admin" />
                    <SubmitButton
                      idleLabel="Install Income Certificate"
                      pendingLabel="Installing Service..."
                      className="rounded-lg border border-emerald-300 bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
                    />
                  </form>
                  <form action={installNonCreamyLayerService} className="md:col-start-2">
                    <input type="hidden" name="redirectTo" value="/dashboard/admin" />
                    <SubmitButton
                      idleLabel="Install NCL Certificate"
                      pendingLabel="Installing Service..."
                      className="rounded-lg border border-emerald-300 bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
                    />
                  </form>
                </div>
              </div>
            </section>
          </div>
        }
        activityTab={
          <div className="space-y-5">
            <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Recent Activity</p>
                  <h4 className="mt-2 text-xl font-semibold text-white">Latest Applications</h4>
                  <p className="mt-2 text-sm text-slate-300">Most recent applications entering the portal workflow.</p>
                </div>
                <Link href="/dashboard/admin/applications" className="rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                  View All Applications
                </Link>
              </div>

              <div className="mt-4 overflow-x-auto rounded-xl border border-white/10">
                <table className="min-w-full divide-y divide-white/10 text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
                      <th className="px-4 py-3">Application</th>
                      <th className="px-4 py-3">Applicant</th>
                      <th className="px-4 py-3">Service</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-slate-200">
                    {recentApplications.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-slate-400">
                          No recent applications found.
                        </td>
                      </tr>
                    ) : (
                      recentApplications.map((application) => {
                        const hasActiveAssignment = application.assignments.length > 0;

                        return (
                          <tr key={application.id}>
                            <td className="px-4 py-3 font-medium text-slate-100">
                              <Link href={`/dashboard/admin/applications/${application.applicationNo}`} className="hover:underline">
                                {application.applicationNo}
                              </Link>
                            </td>
                            <td className="px-4 py-3">
                              <div>{application.applicant.name}</div>
                              <div className="text-xs text-slate-400">
                                Submitted by {application.submittedBy?.name ?? application.applicant.name}
                              </div>
                            </td>
                            <td className="px-4 py-3">{application.service.name}</td>
                            <td className="px-4 py-3">
                              <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={hasActiveAssignment} />
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-400">{formatDateTime(application.createdAt)}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
              <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Workflow Status Distribution</p>
              <h4 className="mt-2 text-xl font-semibold text-white">Application Status Snapshot</h4>
              <p className="mt-2 text-sm text-slate-300">Current application volume grouped by workflow state.</p>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {statusDistribution.map((statusItem) => (
                  <article key={statusItem.status} className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">{statusItem.label}</p>
                    <p className="mt-2 text-3xl font-semibold text-slate-100">{statusItem.count}</p>
                  </article>
                ))}
              </div>
            </section>
          </div>
        }
        readinessTab={
          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
            <p className="text-xs uppercase tracking-[0.16em] text-sky-300">System Readiness</p>
            <h4 className="mt-2 text-xl font-semibold text-white">Platform Readiness Status</h4>
            <p className="mt-2 text-sm text-slate-300">Operational capabilities currently enabled for this environment.</p>

            <div className="mt-4 space-y-3">
              {[
                { label: 'Document Security', value: 'Enabled' as const },
                { label: 'Notifications', value: 'Enabled' as const },
                { label: 'Dynamic Services', value: 'Enabled' as const },
                { label: 'Environment', value: environmentLabel as 'Staging' | 'Development' },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                  <span className="text-sm font-medium text-slate-100">{item.label}</span>
                  <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${readinessBadge(item.value)}`}>{item.value}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <p className="text-sm font-medium text-slate-100">Service Administration Note</p>
              <p className="mt-1 text-sm text-slate-300">
                Service creation and maintenance are available from the Service Administration module.
              </p>
            </div>
          </section>
        }
      />
    </section>
  );
}
