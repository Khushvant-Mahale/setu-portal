import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { SummaryCard } from '@/components/dashboard/agent/summary-card';
import { PortalBanner } from '@/components/dashboard/portal-banner';
import { getCurrentUser } from '@/lib/auth';
import { getUserSummary } from '@/lib/user';
import { getActiveBannersForRole } from '@/lib/banner';

export default async function UserDashboardPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'USER') {
    redirect('/login');
  }

  const [data, customSlides] = await Promise.all([
    getUserSummary(user.id),
    getActiveBannersForRole(user.role),
  ]);

  return (
    <section className="space-y-6">
      <PortalBanner variant="user" customSlides={customSlides} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard label="Total applications" value={data.metrics.total} />
        <SummaryCard label="Drafts" value={data.metrics.draft} />
        <SummaryCard label="Submitted" value={data.metrics.submitted} />
        <SummaryCard label="Under review" value={data.metrics.underReview} />
        <SummaryCard label="Need correction" value={data.metrics.needCorrection} />
        <SummaryCard label="Completed" value={data.metrics.completed} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h4 className="text-lg font-bold text-slate-900">Recent applications</h4>
            <Link href="/dashboard/user/applications" className="text-sm font-semibold text-blue-600 hover:text-blue-700">
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
                  <th className="py-2.5 px-3">Application ID</th>
                  <th className="py-2.5 px-3">Service</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 bg-white">
                {data.recentApplications.length === 0 ? (
                  <tr>
                    <td className="py-6 px-3 text-slate-500 text-center font-medium" colSpan={3}>
                      No applications yet. Start your first service request.
                    </td>
                  </tr>
                ) : (
                  data.recentApplications.map((application) => (
                    <tr key={application.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-3 font-bold text-slate-900">{application.applicationNo}</td>
                      <td className="py-3 px-3 font-medium text-slate-800">{application.service.name}</td>
                      <td className="py-3 px-3">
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
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="text-lg font-bold text-slate-900">Quick actions</h4>
            <div className="mt-4 flex flex-col gap-2">
              <Link href="/dashboard/user/new" className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 text-center">
                Start New Application
              </Link>
              <Link href="/dashboard/user/service-directory" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 text-center">
                Service Directory
              </Link>
              <Link href="/dashboard/user/fees" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 text-center">
                View Service Fees
              </Link>
              <Link href="/dashboard/user/applications?status=DRAFT" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 text-center">
                Resume Draft Applications
              </Link>
              <Link href="/dashboard/user/applications?status=NEED_CORRECTION" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 text-center">
                Respond to Corrections
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="text-lg font-bold text-slate-900">Today</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-800">
              <li className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 font-medium text-emerald-900">
                {data.metrics.todaysSubmissions} application(s) created today.
              </li>
              <li className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 font-medium text-amber-900">
                {data.metrics.needCorrection > 0 ? `${data.metrics.needCorrection} application(s) need your response.` : 'No correction requests pending.'}
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </section>
  );
}
