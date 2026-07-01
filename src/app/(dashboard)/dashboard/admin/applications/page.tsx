import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { SummaryCard } from '@/components/dashboard/agent/summary-card';
import { OfficialApplicationIdBadge } from '@/components/dashboard/official-application-id-badge';
import { getAdminApplicationFilterOptions, getAdminApplications, getAdminApplicationsSummary } from '@/lib/admin';
import { getCurrentUser } from '@/lib/auth';

type AdminApplicationsPageProps = {
  searchParams?: Promise<{
    applicationNo?: string;
    serviceId?: string;
    displayState?: string;
    applicant?: string;
    submittedById?: string;
    assignedProcessorId?: string;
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

export default async function AdminApplicationsPage({ searchParams }: AdminApplicationsPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const filters = {
    applicationNo: resolvedSearchParams?.applicationNo?.trim() ?? '',
    serviceId: resolvedSearchParams?.serviceId?.trim() ?? '',
    displayState: resolvedSearchParams?.displayState?.trim() ?? '',
    applicant: resolvedSearchParams?.applicant?.trim() ?? '',
    submittedById: resolvedSearchParams?.submittedById?.trim() ?? '',
    assignedProcessorId: resolvedSearchParams?.assignedProcessorId?.trim() ?? '',
    dateFrom: resolvedSearchParams?.dateFrom?.trim() ?? '',
    dateTo: resolvedSearchParams?.dateTo?.trim() ?? '',
  };

  const [summary, filterOptions, applications] = await Promise.all([
    getAdminApplicationsSummary(),
    getAdminApplicationFilterOptions(),
    getAdminApplications(filters),
  ]);

  return (
    <section className="space-y-5">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total Applications" value={summary.totalApplications} />
        <SummaryCard label="Active Applications" value={summary.activeApplications} />
        <SummaryCard label="Unassigned" value={summary.unassigned} />
        <SummaryCard label="Assigned" value={summary.assigned} />
        <SummaryCard label="Need Correction" value={summary.needCorrection} />
        <SummaryCard label="Corrected" value={summary.corrected} />
        <SummaryCard label="Completed" value={summary.completed} />
        <SummaryCard label="Rejected" value={summary.rejected} />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h4 className="text-xl font-bold text-slate-900">Application Search</h4>
        <form className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            <span>Application No</span>
            <input
              name="applicationNo"
              defaultValue={filters.applicationNo}
              placeholder="SETU-..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white transition"
            />
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            <span>Service</span>
            <select name="serviceId" defaultValue={filters.serviceId} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition">
              <option value="">All services</option>
              {filterOptions.services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            <span>Display State</span>
            <select name="displayState" defaultValue={filters.displayState} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition">
              <option value="">All states</option>
              {filterOptions.displayStates.map((state) => (
                <option key={state.value} value={state.value}>
                  {state.label}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            <span>Applicant</span>
            <input
              name="applicant"
              defaultValue={filters.applicant}
              placeholder="Name or mobile"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white transition"
            />
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            <span>Submitted By Agent</span>
            <select name="submittedById" defaultValue={filters.submittedById} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition">
              <option value="">All submitters</option>
              {filterOptions.agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                  {agent.phone ? ` (${agent.phone})` : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            <span>Assigned Processor</span>
            <select name="assignedProcessorId" defaultValue={filters.assignedProcessorId} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition">
              <option value="">All processors</option>
              {filterOptions.processors.map((processor) => (
                <option key={processor.id} value={processor.id}>
                  {processor.name}
                  {processor.phone ? ` (${processor.phone})` : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            <span>Date From</span>
            <input
              name="dateFrom"
              type="date"
              defaultValue={filters.dateFrom}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            <span>Date To</span>
            <input
              name="dateTo"
              type="date"
              defaultValue={filters.dateTo}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </label>

          <div className="flex flex-wrap gap-2 md:col-span-2 xl:col-span-4 pt-1">
            <button type="submit" className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
              Apply Filters
            </button>
            <Link href="/dashboard/admin/applications" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
              Clear Filters
            </Link>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4 bg-slate-50/50">
          <h4 className="text-lg font-bold text-slate-900">All Portal Applications</h4>
          <p className="mt-0.5 text-sm text-slate-600">Showing latest 100 applications matching the selected filters.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr className="text-left text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
                <th className="px-4 py-3">Application No</th>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Submitted By</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Display State</th>
                <th className="px-4 py-3">Assigned Processor</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 bg-white">
              {applications.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-slate-500 text-center font-medium">
                    No applications found for the selected filters.
                  </td>
                </tr>
              ) : (
                applications.map((application) => {
                  const activeAssignment = application.assignments.find((assignment) => assignment.isActive);
                  const displayAssignment = activeAssignment ?? application.assignments[0];
                  const hasActiveAssignment = Boolean(activeAssignment);

                  return (
                    <tr key={application.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3 font-bold text-slate-900">
                        <div>{application.applicationNo}</div>
                        {application.officialApplicationId ? (
                          <div className="mt-1">
                            <OfficialApplicationIdBadge officialApplicationId={application.officialApplicationId} size="sm" />
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{application.applicant.name}</div>
                        <div className="text-xs text-slate-500 font-medium">{application.applicant.phone ?? 'N/A'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">{application.submittedBy?.name ?? 'Citizen self-service'}</div>
                        <div className="text-xs text-slate-500 font-medium">{application.submittedBy?.phone ?? application.applicant.phone ?? 'N/A'}</div>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">{application.service.name}</td>
                      <td className="px-4 py-3">
                        <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={hasActiveAssignment} />
                      </td>
                      <td className="px-4 py-3">
                        {displayAssignment ? (
                          <div>
                            <div className="font-semibold text-slate-900">{displayAssignment.processor.name}</div>
                            <div className="text-xs text-slate-500 font-medium">{displayAssignment.processor.phone ?? 'N/A'}</div>
                          </div>
                        ) : (
                          <span className="text-slate-500 font-medium">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-500">{formatDateTime(application.createdAt)}</td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/dashboard/admin/applications/${application.applicationNo}`}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 shadow-sm"
                        >
                          Open / View
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
