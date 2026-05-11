import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { SummaryCard } from '@/components/dashboard/agent/summary-card';
import { getCurrentUser } from '@/lib/auth';
import { getCyberAgentSummary } from '@/lib/cyber-agent';

export default async function AgentDashboardPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const data = await getCyberAgentSummary(user.id);

  return (
    <section className="space-y-6">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Cyber Agent Dashboard</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Application Management Dashboard</h3>
        <p className="mt-2 text-sm text-slate-300">
          Review customer service applications, monitor correction requests, and initiate fresh assisted-service submissions from the authorized portal dashboard.
        </p>
      </header>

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
        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h4 className="text-lg font-semibold text-white">Recent applications</h4>
            <Link href="/dashboard/agent/applications" className="text-sm font-semibold text-sky-300 hover:text-sky-200">
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/10 text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
                  <th className="py-2 pr-3">Application ID</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Service</th>
                  <th className="py-2 pr-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {data.recentApplications.length === 0 ? (
                  <tr>
                    <td className="py-4 text-slate-400" colSpan={4}>
                      No applications yet. Start your first submission.
                    </td>
                  </tr>
                ) : (
                  data.recentApplications.map((application) => (
                    <tr key={application.id}>
                      <td className="py-3 pr-3 font-medium text-slate-100">{application.applicationNo}</td>
                      <td className="py-3 pr-3 text-slate-300">{application.applicant.name}</td>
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
              <Link href="/dashboard/agent/new" className="rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400">
                Start New Application
              </Link>
              <Link href="/dashboard/agent/payment-ledger" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                Open Payment Ledger
              </Link>
              <Link href="/dashboard/agent/certificate-followups" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                Open Certificate Follow-up
              </Link>
              <Link href="/dashboard/agent/applications?status=DRAFT" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                Resume Draft Applications
              </Link>
              <Link href="/dashboard/agent/applications?status=NEED_CORRECTION" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
                Review Corrections
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h4 className="text-lg font-semibold text-white">Alerts</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-200">
              <li className="rounded-xl border border-amber-300/30 bg-amber-500/10 px-3 py-2">
                {data.alerts.correctionCount > 0
                  ? `${data.alerts.correctionCount} application(s) need correction.`
                  : 'No correction requests pending.'}
              </li>
                <li className="rounded-xl border border-slate-300/30 bg-slate-500/10 px-3 py-2">Use Payment Ledger for Khatabook-style dues and collections.</li>
                <li>
                  <Link
                    href="/dashboard/agent/certificate-followups"
                    className="block rounded-xl border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-rose-200 hover:bg-rose-500/5"
                  >
                    {data.alerts.certificateReminders > 0
                      ? `${data.alerts.certificateReminders} certificate follow-up(s) due`
                      : 'No certificate follow-ups due.'}
                  </Link>
                </li>
            </ul>
          </section>
        </aside>
      </div>
    </section>
  );
}
