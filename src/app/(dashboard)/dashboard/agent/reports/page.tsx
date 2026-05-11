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
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Reports</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Cyber Agent performance snapshot</h3>
        <p className="mt-2 text-sm text-slate-300">
          Review application volume, status distribution, and service-wise outcomes using the same live workflow data already powering submissions and tracking.
        </p>
      </header>

      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <form method="get" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
            Status
            <select
              name="status"
              defaultValue={selectedStatus ?? ''}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-300"
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
            Service
            <select
              name="serviceId"
              defaultValue={selectedServiceId ?? ''}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-300"
            >
              <option value="">All services</option>
              {report.services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
            Date from
            <input
              type="date"
              name="dateFrom"
              defaultValue={selectedDateFrom ?? ''}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-300"
            />
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
            Date to
            <input
              type="date"
              name="dateTo"
              defaultValue={selectedDateTo ?? ''}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-300"
            />
          </label>

          <div className="flex flex-wrap gap-2 sm:col-span-2 xl:col-span-4">
            <button type="submit" className="rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400">
              Apply filters
            </button>
            <Link href="/dashboard/agent/reports" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
              Reset
            </Link>
            <Link href="/dashboard/agent/applications" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
              Open Application Tracker
            </Link>
            <a href={exportHref} className="rounded-xl border border-emerald-300 bg-emerald-100 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50">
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
        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <h4 className="text-lg font-semibold text-white">Status Distribution</h4>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <article className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Draft</p>
              <p className="mt-2 text-2xl font-semibold text-white">{report.metrics.draft}</p>
            </article>
            <article className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Unassigned</p>
              <p className="mt-2 text-2xl font-semibold text-white">{report.metrics.unassigned}</p>
            </article>
            <article className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Assigned</p>
              <p className="mt-2 text-2xl font-semibold text-white">{report.metrics.assigned}</p>
            </article>
            <article className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Under Review</p>
              <p className="mt-2 text-2xl font-semibold text-white">{report.metrics.underReview}</p>
            </article>
            <article className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.08em] text-slate-400">In Process</p>
              <p className="mt-2 text-2xl font-semibold text-white">{report.metrics.inProcess}</p>
            </article>
            <article className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Corrected</p>
              <p className="mt-2 text-2xl font-semibold text-white">{report.metrics.corrected}</p>
            </article>
            <article className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Rejected</p>
              <p className="mt-2 text-2xl font-semibold text-white">{report.metrics.rejected}</p>
            </article>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
          <div className="border-b border-white/10 px-5 py-4">
            <h4 className="text-lg font-semibold text-white">Service-wise Breakdown</h4>
            <p className="mt-1 text-sm text-slate-400">Compare which services generate the most volume, completions, and correction loops.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/10 text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Unassigned</th>
                  <th className="px-4 py-3">Assigned</th>
                  <th className="px-4 py-3">Completed</th>
                  <th className="px-4 py-3">Correction</th>
                  <th className="px-4 py-3">Rejected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {report.serviceBreakdown.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-slate-400">
                      No report data found for current filters.
                    </td>
                  </tr>
                ) : (
                  report.serviceBreakdown.map((entry) => (
                    <tr key={entry.serviceId}>
                      <td className="px-4 py-3 font-medium text-slate-100">{entry.serviceName}</td>
                      <td className="px-4 py-3">{entry.total}</td>
                      <td className="px-4 py-3">{entry.unassigned}</td>
                      <td className="px-4 py-3">{entry.assigned}</td>
                      <td className="px-4 py-3">{entry.completed}</td>
                      <td className="px-4 py-3">{entry.needCorrection + entry.corrected}</td>
                      <td className="px-4 py-3">{entry.rejected}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
          <div className="border-b border-white/10 px-5 py-4">
            <h4 className="text-lg font-semibold text-white">Monthly Digital Register</h4>
            <p className="mt-1 text-sm text-slate-400">Month-wise application and payment register for counter review.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/10 text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
                  <th className="px-4 py-3">Month</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Pending</th>
                  <th className="px-4 py-3">Completed</th>
                  <th className="px-4 py-3">Received</th>
                  <th className="px-4 py-3">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {report.monthlySummary.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-slate-400">
                      No monthly register data found for current filters.
                    </td>
                  </tr>
                ) : (
                  report.monthlySummary.map((month) => (
                    <tr key={month.month}>
                      <td className="px-4 py-3 font-medium text-slate-100">{month.month}</td>
                      <td className="px-4 py-3">{month.total}</td>
                      <td className="px-4 py-3">{month.pending}</td>
                      <td className="px-4 py-3">{month.completed}</td>
                      <td className="px-4 py-3 text-emerald-200">{formatMoney(month.totalCollected)}</td>
                      <td className="px-4 py-3 text-rose-200">{formatMoney(month.pendingAmount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <h4 className="text-lg font-semibold text-white">Payment Status Breakdown</h4>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <SummaryCard label="Pending" value={report.metrics.paymentPending} />
            <SummaryCard label="Paid" value={report.metrics.paymentPaid} />
            <SummaryCard label="Partial" value={report.metrics.paymentPartial} />
            <SummaryCard label="Waived" value={report.metrics.paymentWaived} />
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
          <div className="border-b border-white/10 px-5 py-4">
            <h4 className="text-lg font-semibold text-white">Top Customers</h4>
            <p className="mt-1 text-sm text-slate-400">Repeat customer activity based on applications linked to customer profiles.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/10 text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Applications</th>
                  <th className="px-4 py-3">Amount Paid</th>
                  <th className="px-4 py-3">Pending</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {report.topCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-slate-400">
                      No customer-linked applications found in this report.
                    </td>
                  </tr>
                ) : (
                  report.topCustomers.map((customer) => (
                    <tr key={customer.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-100">{customer.name}</p>
                        <p className="text-xs text-slate-400">{customer.mobile}</p>
                      </td>
                      <td className="px-4 py-3">{customer.applications}</td>
                      <td className="px-4 py-3">{formatMoney(customer.totalCollected)}</td>
                      <td className="px-4 py-3">{formatMoney(customer.pendingAmount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
        <div className="border-b border-white/10 px-5 py-4">
          <h4 className="text-lg font-semibold text-white">Recent Applications In Report</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10 text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
                <th className="px-4 py-3">Application</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {report.recentApplications.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-slate-400">
                    No applications found for current report filters.
                  </td>
                </tr>
              ) : (
                report.recentApplications.map((application) => (
                  <tr key={application.id}>
                    <td className="px-4 py-3 font-medium text-slate-100">{application.applicationNo}</td>
                    <td className="px-4 py-3">
                      <p>{application.applicant.name}</p>
                      <p className="text-xs text-slate-400">{application.applicant.phone ?? 'No mobile number'}</p>
                    </td>
                    <td className="px-4 py-3">{application.service.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{formatDateTime(application.createdAt)}</td>
                    <td className="px-4 py-3">
                      <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={application.assignments.length > 0} />
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/agent/applications/${application.applicationNo}`}
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/10"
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
