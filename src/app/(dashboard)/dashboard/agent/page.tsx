import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { SummaryCard } from '@/components/dashboard/agent/summary-card';
import { PortalBanner } from '@/components/dashboard/portal-banner';
import { getCurrentUser } from '@/lib/auth';
import { getCyberAgentSummary } from '@/lib/cyber-agent';
import { getActiveBannersForRole } from '@/lib/banner';
import { ClipboardCheck, Store, UserCheck, ArrowRight } from 'lucide-react';

type UnassignedItem = {
  id: string;
  applicationNo: string;
  applicant?: { name: string; phone?: string | null } | null;
  customerProfile?: { name: string; mobile?: string | null } | null;
  service?: { name: string } | null;
};

export default async function AgentDashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  const [data, customSlides] = await Promise.all([
    getCyberAgentSummary(user.id),
    getActiveBannersForRole(user.role),
  ]);

  return (
    <section className="space-y-6">
      <PortalBanner variant="agent" customSlides={customSlides} />

      {/* Dual-Desk Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Sender Submissions 🏪" value={data.metrics.total} />
        <SummaryCard label="Unassigned Pool ⚡" value={data.metrics.unassignedPoolCount} hint="Available in Receiver Desk to claim." />
        <SummaryCard label="My Assigned Queue 📋" value={data.metrics.assignedQueueCount} hint="Applications under verification." />
        <SummaryCard label="Need Correction" value={data.metrics.needCorrection} />
        <SummaryCard label="Completed" value={data.metrics.completed} />
        <SummaryCard label="Under Review" value={data.metrics.underReview} />
        <SummaryCard label="Today's Submissions" value={data.metrics.todaysSubmissions} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* SENDER DESK: Recent Applications */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Store className="h-5 w-5 text-blue-600" />
                <h4 className="text-lg font-bold text-slate-900">Recent Applications (Sender)</h4>
              </div>
              <Link href="/dashboard/agent/applications" className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" />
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
                      <td className="py-6 px-3 text-slate-500 text-center" colSpan={4}>
                        No applications submitted yet.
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
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              href="/dashboard/agent/new"
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition"
            >
              + Create New Application
            </Link>
          </div>
        </section>

        {/* RECEIVER DESK: Unassigned Pool Queue */}
        <section className="rounded-2xl border border-amber-200/80 bg-gradient-to-b from-amber-50/40 to-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-amber-100 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-amber-600" />
                <h4 className="text-lg font-bold text-slate-900">Unassigned Pool Queue (Receiver)</h4>
              </div>
              <Link href="/dashboard/processor/unassigned" className="text-sm font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1">
                <span>Open Pool →</span>
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs font-bold uppercase tracking-[0.08em] text-slate-600 bg-amber-50/80">
                    <th className="py-2.5 px-3">Application ID</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Service</th>
                    <th className="py-2.5 px-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.unassignedApplications.length === 0 ? (
                    <tr>
                      <td className="py-6 px-3 text-slate-500 text-center" colSpan={4}>
                        No unassigned applications currently waiting in pool.
                      </td>
                    </tr>
                  ) : (
                    data.unassignedApplications.map((item) => {
                      const app = item as unknown as UnassignedItem;
                      return (
                        <tr key={app.id} className="hover:bg-amber-50/30 transition">
                          <td className="py-3 px-3 font-semibold text-slate-900">{app.applicationNo}</td>
                          <td className="py-3 px-3 text-slate-700">{app.customerProfile?.name || app.applicant?.name || 'Walk-in'}</td>
                          <td className="py-3 px-3 text-slate-700">{app.service?.name}</td>
                          <td className="py-3 px-3">
                            <Link
                              href="/dashboard/processor/unassigned"
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-bold text-white shadow-xs hover:bg-amber-600 transition"
                            >
                              Claim
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-amber-100">
            <Link
              href="/dashboard/processor/assigned"
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-800 shadow-sm hover:bg-amber-100 transition"
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Go to My Assigned Verification Queue ({data.metrics.assignedQueueCount})</span>
            </Link>
          </div>
        </section>
      </div>

      {/* Quick Action Hub Footer */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h4 className="text-base font-bold text-slate-900 mb-3">Operator Quick Tools</h4>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          <Link href="/dashboard/tools" className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition">
            🛠️ Open Utility Tools Hub
          </Link>
          <Link href="/dashboard/payment-ledger" className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition">
            📓 KhataBook Customer Ledger
          </Link>
          <Link href="/dashboard/processor/earnings" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-800 hover:bg-amber-100 transition">
            💵 View Processor Earnings
          </Link>
        </div>
      </section>
    </section>
  );
}
