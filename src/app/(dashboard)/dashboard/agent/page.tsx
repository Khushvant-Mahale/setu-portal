import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { SummaryCard } from '@/components/dashboard/agent/summary-card';
import { PortalBanner } from '@/components/dashboard/portal-banner';
import { getCurrentUser } from '@/lib/auth';
import { getCyberAgentSummary } from '@/lib/cyber-agent';
import { getActiveBannersForRole } from '@/lib/banner';

export default async function AgentDashboardPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const [data, customSlides] = await Promise.all([
    getCyberAgentSummary(user.id),
    getActiveBannersForRole(user.role),
  ]);

  return (
    <section className="space-y-6">
      <PortalBanner variant="agent" customSlides={customSlides} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total applications" value={data.metrics.total} />
        <SummaryCard label="Submitted" value={data.metrics.submitted} />
        <SummaryCard label="Under review" value={data.metrics.underReview} />
        <SummaryCard label="Need correction" value={data.metrics.needCorrection} />
        <SummaryCard label="Completed" value={data.metrics.completed} />
        <SummaryCard label="Rejected" value={data.metrics.rejected} />
        <SummaryCard label="Today's submissions" value={data.metrics.todaysSubmissions} />
        <SummaryCard label="Wallet balance" value={data.metrics.walletBalance ?? 'Not configured'} hint="Use Payment Ledger for manual balances." />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h4 className="text-lg font-bold text-slate-900">Recent Applications</h4>
            <Link href="/dashboard/agent/applications" className="text-sm font-semibold text-blue-600 hover:text-blue-700">
              View all →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-bold uppercase tracking-[0.08em] text-slate-600 bg-slate-50/80">
                  <th className="py-2.5 px-3">Application ID</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Service</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentApplications.length === 0 ? (
                  <tr>
                    <td className="py-4 px-3 text-slate-500" colSpan={4}>
                      No applications yet. Start your first submission.
                    </td>
                  </tr>
                ) : (
                  data.recentApplications.map((application) => (
                    <tr key={application.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3 px-3 font-semibold text-slate-900">{application.applicationNo}</td>
                      <td className="py-3 px-3 text-slate-700">{application.applicant.name}</td>
                      <td className="py-3 px-3 text-slate-700">{application.service.name}</td>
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
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h4 className="text-lg font-bold text-slate-900">Quick Actions</h4>
            <div className="mt-4 flex flex-col gap-2.5">
              <Link href="/dashboard/agent/new" className="rounded-xl bg-[#1a73e8] px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700 shadow-sm flex items-center justify-center gap-2">
                + Start New Application
              </Link>
              <Link href="/dashboard/agent/payment-ledger" className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900">
                Open Payment Ledger
              </Link>
              <Link href="/dashboard/agent/certificate-followups" className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900">
                Open Expiry Reminders
              </Link>
              <Link href="/dashboard/agent/followups" className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900">
                Open Follow-ups
              </Link>
              <Link href="/dashboard/agent/bulk-message" className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900">
                Open Bulk Message
              </Link>
              <Link href="/dashboard/agent/applications?status=DRAFT" className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900">
                Resume Draft Applications
              </Link>
              <Link href="/dashboard/agent/applications?status=NEED_CORRECTION" className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900">
                Review Corrections
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h4 className="text-lg font-bold text-slate-900">Alerts</h4>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 font-medium text-amber-900">
                {data.alerts.correctionCount > 0
                  ? `${data.alerts.correctionCount} application(s) need correction.`
                  : 'No correction requests pending.'}
              </li>
              <li className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-medium text-slate-700">Use Payment Ledger for Khatabook-style dues and collections.</li>
              <li>
                <Link
                  href="/dashboard/agent/certificate-followups"
                  className="block rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-medium text-rose-900 hover:bg-rose-100/80 transition"
                >
                  {data.alerts.certificateReminders > 0
                    ? `${data.alerts.certificateReminders} certificate expiry reminder(s) due`
                    : 'No expiry reminders due.'}
                </Link>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </section>
  );
}
