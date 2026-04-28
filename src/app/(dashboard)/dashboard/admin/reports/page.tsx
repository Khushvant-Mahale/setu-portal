import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { getAdminApplicationFilterOptions, getAdminReports } from '@/lib/admin';
import { getCurrentUser } from '@/lib/auth';

type AdminReportsPageProps = {
  searchParams?: Promise<{
    serviceId?: string;
    submittedById?: string;
    assignedProcessorId?: string;
    displayState?: string;
    dateFrom?: string;
    dateTo?: string;
  }>;
};

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

function formatAverageCompletion(hours: number | null) {
  if (hours === null) {
    return 'N/A';
  }

  if (hours < 24) {
    return `${hours.toFixed(1)} hrs`;
  }

  return `${(hours / 24).toFixed(1)} days`;
}

function buildExportHref(filters: {
  serviceId: string;
  submittedById: string;
  assignedProcessorId: string;
  displayState: string;
  dateFrom: string;
  dateTo: string;
}) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value) {
      params.set(key, value);
    }
  });

  const query = params.toString();
  return query ? `/api/admin/reports/export?${query}` : '/api/admin/reports/export';
}

function SummaryCard({ label, value, helper }: { label: string; value: string | number; helper?: string }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-slate-950">{value}</p>
      {helper ? <p className="mt-2 text-xs leading-5 text-slate-600">{helper}</p> : null}
    </article>
  );
}

function EmptyRow({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-6 text-sm text-slate-600">
        {message}
      </td>
    </tr>
  );
}

export default async function AdminReportsPage({ searchParams }: AdminReportsPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const filters = {
    serviceId: resolvedSearchParams?.serviceId?.trim() ?? '',
    submittedById: resolvedSearchParams?.submittedById?.trim() ?? '',
    assignedProcessorId: resolvedSearchParams?.assignedProcessorId?.trim() ?? '',
    displayState: resolvedSearchParams?.displayState?.trim() ?? '',
    dateFrom: resolvedSearchParams?.dateFrom?.trim() ?? '',
    dateTo: resolvedSearchParams?.dateTo?.trim() ?? '',
  };

  const [filterOptions, report] = await Promise.all([getAdminApplicationFilterOptions(), getAdminReports(filters)]);
  const exportHref = buildExportHref(filters);

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Admin Reports</p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-950">Operational Reporting Dashboard</h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
              Review service volumes, workflow outcomes, cyber agent submissions, processor performance, and export filtered records for administrative review.
            </p>
          </div>
          <a href={exportHref} className="inline-flex rounded-xl bg-[#0b3b82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f68]">
            Export CSV
          </a>
        </div>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Report Filters</p>
        <form className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
            Date From
            <input name="dateFrom" type="date" defaultValue={filters.dateFrom} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none focus:border-[#0b3b82]" />
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
            Date To
            <input name="dateTo" type="date" defaultValue={filters.dateTo} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none focus:border-[#0b3b82]" />
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
            Service
            <select name="serviceId" defaultValue={filters.serviceId} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none focus:border-[#0b3b82]">
              <option value="">All services</option>
              {filterOptions.services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
            Cyber Agent / Submitted By
            <select name="submittedById" defaultValue={filters.submittedById} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none focus:border-[#0b3b82]">
              <option value="">All submitters</option>
              {filterOptions.agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                  {agent.phone ? ` (${agent.phone})` : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
            Processor
            <select name="assignedProcessorId" defaultValue={filters.assignedProcessorId} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none focus:border-[#0b3b82]">
              <option value="">All processors</option>
              {filterOptions.processors.map((processor) => (
                <option key={processor.id} value={processor.id}>
                  {processor.name}
                  {processor.phone ? ` (${processor.phone})` : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
            Display State / Status
            <select name="displayState" defaultValue={filters.displayState} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none focus:border-[#0b3b82]">
              <option value="">All states</option>
              {filterOptions.displayStates.map((state) => (
                <option key={state.value} value={state.value}>
                  {state.label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap gap-2 md:col-span-2 xl:col-span-3">
            <button type="submit" className="rounded-xl bg-[#0b3b82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f68]">
              Apply Filters
            </button>
            <Link href="/dashboard/admin/reports" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
              Reset
            </Link>
          </div>
        </form>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total Applications" value={report.summary.totalApplications} />
        <SummaryCard label="Active Applications" value={report.summary.activeApplications} />
        <SummaryCard label="Completed Applications" value={report.summary.completedApplications} />
        <SummaryCard label="Rejected Applications" value={report.summary.rejectedApplications} />
        <SummaryCard label="Need Correction" value={report.summary.needCorrectionApplications} />
        <SummaryCard label="Avg. Completion Time" value={formatAverageCompletion(report.summary.averageCompletionHours)} helper="Based on completed applications in the current filter." />
        <SummaryCard label="Completion Rate" value={formatPercent(report.summary.completionRate)} />
        <SummaryCard label="Correction Rate" value={formatPercent(report.summary.correctionRate)} helper="Need correction and corrected records against total filtered applications." />
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Service-wise Report</p>
            <h4 className="mt-2 text-xl font-semibold text-slate-950">Service Performance</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-100 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
                <tr>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Active</th>
                  <th className="px-4 py-3">Completed</th>
                  <th className="px-4 py-3">Rejected</th>
                  <th className="px-4 py-3">Need Correction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {report.serviceWise.length === 0 ? (
                  <EmptyRow colSpan={6} message="No service records found for the selected filters." />
                ) : (
                  report.serviceWise.map((row) => (
                    <tr key={row.service}>
                      <td className="px-4 py-3 font-semibold text-slate-950">{row.service}</td>
                      <td className="px-4 py-3">{row.total}</td>
                      <td className="px-4 py-3">{row.active}</td>
                      <td className="px-4 py-3">{row.completed}</td>
                      <td className="px-4 py-3">{row.rejected}</td>
                      <td className="px-4 py-3">{row.needCorrection}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Submitted-by Report</p>
            <h4 className="mt-2 text-xl font-semibold text-slate-950">Cyber Agent / Citizen Submissions</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-100 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
                <tr>
                  <th className="px-4 py-3">Agent</th>
                  <th className="px-4 py-3">Total Submitted</th>
                  <th className="px-4 py-3">Completed</th>
                  <th className="px-4 py-3">Need Correction</th>
                  <th className="px-4 py-3">Rejected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {report.submittedByWise.length === 0 ? (
                  <EmptyRow colSpan={5} message="No submitted-by records found for the selected filters." />
                ) : (
                  report.submittedByWise.map((row) => (
                    <tr key={row.submittedBy}>
                      <td className="px-4 py-3 font-semibold text-slate-950">{row.submittedBy}</td>
                      <td className="px-4 py-3">{row.totalSubmitted}</td>
                      <td className="px-4 py-3">{row.completed}</td>
                      <td className="px-4 py-3">{row.needCorrection}</td>
                      <td className="px-4 py-3">{row.rejected}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Processor-wise Report</p>
            <h4 className="mt-2 text-xl font-semibold text-slate-950">Processor Workload Outcomes</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-100 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
                <tr>
                  <th className="px-4 py-3">Processor</th>
                  <th className="px-4 py-3">Assigned</th>
                  <th className="px-4 py-3">Completed</th>
                  <th className="px-4 py-3">Need Correction</th>
                  <th className="px-4 py-3">Rejected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {report.processorWise.length === 0 ? (
                  <EmptyRow colSpan={5} message="No processor assignment records found for the selected filters." />
                ) : (
                  report.processorWise.map((row) => (
                    <tr key={row.processor}>
                      <td className="px-4 py-3 font-semibold text-slate-950">{row.processor}</td>
                      <td className="px-4 py-3">{row.assigned}</td>
                      <td className="px-4 py-3">{row.completed}</td>
                      <td className="px-4 py-3">{row.needCorrection}</td>
                      <td className="px-4 py-3">{row.rejected}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Status Distribution</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">Display State Snapshot</h4>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {report.statusDistribution.map((entry) => (
              <div key={entry.state} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">{entry.label}</p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">{entry.count}</p>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Recent Report Applications</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">Latest Filtered Applications</h4>
          <p className="mt-2 text-sm text-slate-700">Showing the latest 10 applications included in this report view.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-100 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
              <tr>
                <th className="px-4 py-3">Application No</th>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Submitted By</th>
                <th className="px-4 py-3">Processor</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3">Created Date</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-800">
              {report.recentApplications.length === 0 ? (
                <EmptyRow colSpan={8} message="No applications found for the selected report filters." />
              ) : (
                report.recentApplications.map((application) => (
                  <tr key={application.id}>
                    <td className="px-4 py-3 font-semibold text-slate-950">{application.applicationNo}</td>
                    <td className="px-4 py-3">
                      <div>{application.applicantName}</div>
                      <div className="text-xs text-slate-500">{application.applicantPhone ?? 'N/A'}</div>
                    </td>
                    <td className="px-4 py-3">{application.submittedByName}</td>
                    <td className="px-4 py-3">{application.processorName}</td>
                    <td className="px-4 py-3">{application.serviceName}</td>
                    <td className="px-4 py-3">
                      <ApplicationPrimaryStateBadge status={application.displayState === 'UNASSIGNED' || application.displayState === 'ASSIGNED' ? 'SUBMITTED' : application.displayState} hasActiveAssignment={application.displayState === 'ASSIGNED'} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDateTime(application.createdAt)}</td>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/admin/applications/${application.applicationNo}`} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50">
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
