import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { SummaryCard } from '@/components/dashboard/agent/summary-card';
import { getCurrentUser } from '@/lib/auth';
import { getUserSummary } from '@/lib/user';

export default async function UserDashboardPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'USER') {
    redirect('/login');
  }

  const data = await getUserSummary(user.id);

  return (
    <section className="space-y-6">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-emerald-300">Citizen Dashboard</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Service Application Tracking</h3>
        <p className="mt-2 text-sm text-slate-300">
          Submit new service requests, continue pending drafts, and track the status of citizen applications through the portal.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard label="Total applications" value={data.metrics.total} />
        <SummaryCard label="Drafts" value={data.metrics.draft} />
        <SummaryCard label="Submitted" value={data.metrics.submitted} />
        <SummaryCard label="Under review" value={data.metrics.underReview} />
        <SummaryCard label="Need correction" value={data.metrics.needCorrection} />
        <SummaryCard label="Completed" value={data.metrics.completed} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h4 className="text-lg font-semibold text-white">Recent applications</h4>
            <Link href="/dashboard/user/applications" className="text-sm font-semibold text-emerald-300 hover:text-emerald-200">
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/10 text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
                  <th className="py-2 pr-3">Application ID</th>
                  <th className="py-2 pr-3">Service</th>
                  <th className="py-2 pr-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {data.recentApplications.length === 0 ? (
                  <tr>
                    <td className="py-4 text-slate-400" colSpan={3}>
                      No applications yet. Start your first service request.
                    </td>
                  </tr>
                ) : (
                  data.recentApplications.map((application) => (
                    <tr key={application.id}>
                      <td className="py-3 pr-3 font-medium text-slate-100">{application.applicationNo}</td>
                      <td className="py-3 pr-3 text-slate-300">{application.service.name}</td>
                      <td className="py-3 pr-3">
                        <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={application.assignments.length > 0} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h4 className="text-lg font-semibold text-white">Quick actions</h4>
            <div className="mt-4 flex flex-col gap-2">
              <Link href="/dashboard/user/new" className="rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300">
                Start New Application
              </Link>
              <Link href="/dashboard/user/service-directory" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                Service Directory
              </Link>
              <Link href="/dashboard/user/fees" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                View Service Fees
              </Link>
              <Link href="/dashboard/user/applications?status=DRAFT" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                Resume Draft Applications
              </Link>
              <Link href="/dashboard/user/applications?status=NEED_CORRECTION" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                Respond to Corrections
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h4 className="text-lg font-semibold text-white">Today</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-200">
              <li className="rounded-xl border border-emerald-300/30 bg-emerald-500/10 px-3 py-2">
                {data.metrics.todaysSubmissions} application(s) created today.
              </li>
              <li className="rounded-xl border border-amber-300/30 bg-amber-500/10 px-3 py-2">
                {data.metrics.needCorrection > 0 ? `${data.metrics.needCorrection} application(s) need your response.` : 'No correction requests pending.'}
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </section>
  );
}
