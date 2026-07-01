import { ApplicationStatus } from '@prisma/client';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { SummaryCard } from '@/components/dashboard/agent/summary-card';
import { getCurrentUser } from '@/lib/auth';
import { formatMoney, getCyberAgentReports } from '@/lib/cyber-agent';

const STATUS_OPTIONS: Array<{ label: string; value: ApplicationStatus }> = [
  { label: 'Draft', value: 'DRAFT' },
  { label: 'Submitted', value: 'SUBMITTED' },
  { label: 'Under Review', value: 'UNDER_REVIEW' },
  { label: 'In Process', value: 'IN_PROCESS' },
  { label: 'Need Correction', value: 'NEED_CORRECTION' },
  { label: 'Corrected', value: 'CORRECTED' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Rejected', value: 'REJECTED' },
];

type AgentReportsPageProps = {
  searchParams?: Promise<{
    status?: string | string[];
    serviceId?: string | string[];
    dateFrom?: string | string[];
    dateTo?: string | string[];
  }>;
};

function firstValue(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function isApplicationStatus(value?: string): value is ApplicationStatus {
  if (!value) {
    return false;
  }

  return STATUS_OPTIONS.some((status) => status.value === value);
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

function buildExportHref(filters: { status?: string; serviceId?: string; dateFrom?: string; dateTo?: string }) {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.serviceId) params.set('serviceId', filters.serviceId);
  if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
  if (filters.dateTo) params.set('dateTo', filters.dateTo);
  const query = params.toString();
  return `/api/cyber-agent/reports/export${query ? `?${query}` : ''}`;
}

export default async function CyberAgentReportsPage({ searchParams }: AgentReportsPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const rawStatus = firstValue(resolvedSearchParams?.status);
  const normalizedStatus = rawStatus?.trim().toUpperCase();
  const selectedStatus = isApplicationStatus(normalizedStatus) ? normalizedStatus : undefined;
  const selectedServiceId = firstValue(resolvedSearchParams?.serviceId) || undefined;
  const selectedDateFrom = firstValue(resolvedSearchParams?.dateFrom) || undefined;
  const selectedDateTo = firstValue(resolvedSearchParams?.dateTo) || undefined;

  const report = await getCyberAgentReports(user.id, {
    status: selectedStatus,
    serviceId: selectedServiceId,
    dateFrom: selectedDateFrom,
    dateTo: selectedDateTo,
  });

  const processedCount =
    report.metrics.unassigned +
    report.metrics.assigned +
    report.metrics.underReview +
    report.metrics.inProcess +
    report.metrics.needCorrection +
    report.metrics.corrected +
    report.metrics.completed +
    report.metrics.rejected;

  const completionRate = processedCount > 0 ? (report.metrics.completed / processedCount) * 100 : 0;
  const correctionRate = processedCount > 0 ? ((report.metrics.needCorrection + report.metrics.corrected) / processedCount) * 100 : 0;
  const exportHref = buildExportHref({
    status: selectedStatus,
    serviceId: selectedServiceId,
    dateFrom: selectedDateFrom,
    dateTo: selectedDateTo,
  });

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-purple-50/50 to-white p-6 shadow-sm border-t-4 border-t-indigo-600 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-800">Operational Analytics</p>
          <h3 className="mt-1 text-2xl font-bold text-slate-950">Cyber Agent Performance & Financial Reports</h3>
          <p className="mt-1 text-sm text-slate-700 font-medium">Filter performance metrics, track settlement commissions, and export detailed Excel/CSV reports.</p>
        </div>
        <a href={exportHref} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-indigo-700 shrink-0 w-fit">
          📥 Export CSV Report
        </a>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <form method="get" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            Status
            <select
              name="status"
              defaultValue={selectedStatus ?? ''}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            Service
            <select
              name="serviceId"
              defaultValue={selectedServiceId ?? ''}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
            >
              <option value="">All services</option>
              {report.services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            Date from
            <input
              type="date"
              name="dateFrom"
              defaultValue={selectedDateFrom ?? ''}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            Date to
            <input
              type="date"
              name="dateTo"
              defaultValue={selectedDateTo ?? ''}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </label>

          <div className="flex flex-wrap gap-2 sm:col-span-2 xl:col-span-4 pt-1">
            <button type="submit" className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
              Apply filters
            </button>
            <Link href="/dashboard/agent/reports" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
              Reset
            </Link>
            <Link href="/dashboard/agent/applications" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
              Open Application Tracker
            </Link>
            <a href={exportHref} className="rounded-xl border border-emerald-300 bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">
              Export CSV
            </a>
          </div>
        </form>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryCard label="Applications in report" value={report.metrics.total} />
        <SummaryCard label="Completed" value={report.metrics.completed} />
        <SummaryCard label="Need correction" value={report.metrics.needCorrection} />
        <SummaryCard label="Completion rate" value={formatPercent(completionRate)} hint="Based on non-draft applications in current filter." />
        <SummaryCard label="Correction rate" value={formatPercent(correctionRate)} hint="Need correction + corrected against non-draft applications." />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total charged" value={formatMoney(report.metrics.totalCharged)} />
        <SummaryCard label="Amount paid" value={formatMoney(report.metrics.totalCollected)} />
        <SummaryCard label="Pending amount" value={formatMoney(report.metrics.pendingAmount)} />
        <SummaryCard label="Paid applications" value={report.metrics.paymentPaid} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h4 className="text-lg font-bold text-slate-900">Status Distribution</h4>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Draft</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{report.metrics.draft}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Unassigned</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{report.metrics.unassigned}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Assigned</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{report.metrics.assigned}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Under Review</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{report.metrics.underReview}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">In Process</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{report.metrics.inProcess}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Corrected</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{report.metrics.corrected}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Rejected</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{report.metrics.rejected}</p>
            </article>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4 bg-slate-50/50">
            <h4 className="text-lg font-bold text-slate-900">Service-wise Breakdown</h4>
            <p className="mt-0.5 text-sm text-slate-600">Compare which services generate the most volume, completions, and correction loops.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Unassigned</th>
                  <th className="px-4 py-3">Assigned</th>
                  <th className="px-4 py-3">Completed</th>
                  <th className="px-4 py-3">Correction</th>
                  <th className="px-4 py-3">Rejected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 bg-white">
                {report.serviceBreakdown.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-slate-500 text-center font-medium">
                      No report data found for current filters.
                    </td>
                  </tr>
                ) : (
                  report.serviceBreakdown.map((entry) => (
                    <tr key={entry.serviceId} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3 font-bold text-slate-900">{entry.serviceName}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{entry.total}</td>
                      <td className="px-4 py-3 text-slate-700">{entry.unassigned}</td>
                      <td className="px-4 py-3 text-slate-700">{entry.assigned}</td>
                      <td className="px-4 py-3 font-bold text-emerald-600">{entry.completed}</td>
                      <td className="px-4 py-3 font-bold text-amber-600">{entry.needCorrection + entry.corrected}</td>
                      <td className="px-4 py-3 font-bold text-rose-600">{entry.rejected}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4 bg-slate-50/50">
            <h4 className="text-lg font-bold text-slate-900">Monthly Digital Register</h4>
            <p className="mt-0.5 text-sm text-slate-600">Month-wise application and payment register for counter review.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
                  <th className="px-4 py-3">Month</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Pending</th>
                  <th className="px-4 py-3">Completed</th>
                  <th className="px-4 py-3">Received</th>
                  <th className="px-4 py-3">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 bg-white">
                {report.monthlySummary.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-slate-500 text-center font-medium">
                      No monthly register data found for current filters.
                    </td>
                  </tr>
                ) : (
                  report.monthlySummary.map((month) => (
                    <tr key={month.month} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3 font-bold text-slate-900">{month.month}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{month.total}</td>
                      <td className="px-4 py-3 text-amber-600 font-semibold">{month.pending}</td>
                      <td className="px-4 py-3 text-emerald-600 font-semibold">{month.completed}</td>
                      <td className="px-4 py-3 font-bold text-emerald-600">{formatMoney(month.totalCollected)}</td>
                      <td className="px-4 py-3 font-bold text-rose-600">{formatMoney(month.pendingAmount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h4 className="text-lg font-bold text-slate-900">Payment Status Breakdown</h4>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <SummaryCard label="Pending" value={report.metrics.paymentPending} />
            <SummaryCard label="Paid" value={report.metrics.paymentPaid} />
            <SummaryCard label="Partial" value={report.metrics.paymentPartial} />
            <SummaryCard label="Waived" value={report.metrics.paymentWaived} />
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4 bg-slate-50/50">
            <h4 className="text-lg font-bold text-slate-900">Top Customers</h4>
            <p className="mt-0.5 text-sm text-slate-600">Repeat customer activity based on applications linked to customer profiles.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Applications</th>
                  <th className="px-4 py-3">Amount Paid</th>
                  <th className="px-4 py-3">Pending</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 bg-white">
                {report.topCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-slate-500 text-center font-medium">
                      No customer-linked applications found in this report.
                    </td>
                  </tr>
                ) : (
                  report.topCustomers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{customer.name}</p>
                        <p className="text-xs text-slate-500 font-medium">{customer.mobile}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{customer.applications}</td>
                      <td className="px-4 py-3 font-bold text-emerald-600">{formatMoney(customer.totalCollected)}</td>
                      <td className="px-4 py-3 font-bold text-rose-600">{formatMoney(customer.pendingAmount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4 bg-slate-50/50">
          <h4 className="text-lg font-bold text-slate-900">Recent Applications In Report</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr className="text-left text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
                <th className="px-4 py-3">Application</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 bg-white">
              {report.recentApplications.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-slate-500 text-center font-medium">
                    No applications found for current report filters.
                  </td>
                </tr>
              ) : (
                report.recentApplications.map((application) => (
                  <tr key={application.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3 font-bold text-slate-900">{application.applicationNo}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{application.applicant.name}</p>
                      <p className="text-xs text-slate-500 font-medium">{application.applicant.phone ?? 'No mobile number'}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">{application.service.name}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-500">{formatDateTime(application.createdAt)}</td>
                    <td className="px-4 py-3">
                      <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={application.assignments.length > 0} />
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/agent/applications/${application.applicationNo}`}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 shadow-sm"
                      >
                        Open
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
