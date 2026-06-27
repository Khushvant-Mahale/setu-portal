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
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Application Monitoring</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Portal-wide Applications Registry</h3>
        <p className="mt-2 text-sm text-slate-300">
          Monitor citizen and cyber agent applications across services, assignments, corrections, and completion outcomes.
        </p>
      </header>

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

      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Filters</p>
        <h4 className="mt-2 text-xl font-semibold text-white">Application Search</h4>
        <form className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs text-slate-300">
            <span className="mb-1 block uppercase tracking-[0.08em]">Application No</span>
            <input
              name="applicationNo"
              defaultValue={filters.applicationNo}
              placeholder="SETU-..."
              className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
            />
          </label>

          <label className="text-xs text-slate-300">
            <span className="mb-1 block uppercase tracking-[0.08em]">Service</span>
            <select name="serviceId" defaultValue={filters.serviceId} className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300">
              <option value="">All services</option>
              {filterOptions.services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-slate-300">
            <span className="mb-1 block uppercase tracking-[0.08em]">Display State</span>
            <select name="displayState" defaultValue={filters.displayState} className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300">
              <option value="">All states</option>
              {filterOptions.displayStates.map((state) => (
                <option key={state.value} value={state.value}>
                  {state.label}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-slate-300">
            <span className="mb-1 block uppercase tracking-[0.08em]">Applicant</span>
            <input
              name="applicant"
              defaultValue={filters.applicant}
              placeholder="Name or mobile"
              className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
            />
          </label>

          <label className="text-xs text-slate-300">
            <span className="mb-1 block uppercase tracking-[0.08em]">Submitted By Agent</span>
            <select name="submittedById" defaultValue={filters.submittedById} className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300">
              <option value="">All submitters</option>
              {filterOptions.agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                  {agent.phone ? ` (${agent.phone})` : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-slate-300">
            <span className="mb-1 block uppercase tracking-[0.08em]">Assigned Processor</span>
            <select name="assignedProcessorId" defaultValue={filters.assignedProcessorId} className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300">
              <option value="">All processors</option>
              {filterOptions.processors.map((processor) => (
                <option key={processor.id} value={processor.id}>
                  {processor.name}
                  {processor.phone ? ` (${processor.phone})` : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-slate-300">
            <span className="mb-1 block uppercase tracking-[0.08em]">Date From</span>
            <input
              name="dateFrom"
              type="date"
              defaultValue={filters.dateFrom}
              className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
            />
          </label>

          <label className="text-xs text-slate-300">
            <span className="mb-1 block uppercase tracking-[0.08em]">Date To</span>
            <input
              name="dateTo"
              type="date"
              defaultValue={filters.dateTo}
              className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
            />
          </label>

          <div className="flex flex-wrap gap-2 md:col-span-2 xl:col-span-4">
            <button type="submit" className="rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400">
              Apply Filters
            </button>
            <Link href="/dashboard/admin/applications" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
              Clear Filters
            </Link>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
        <div className="border-b border-white/10 px-5 py-4">
          <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Application Registry</p>
          <h4 className="mt-2 text-xl font-semibold text-white">All Portal Applications</h4>
          <p className="mt-2 text-sm text-slate-300">Showing latest 100 applications matching the selected filters.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10 text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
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
            <tbody className="divide-y divide-white/5 text-slate-200">
              {applications.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-slate-400">
                    No applications found for the selected filters.
                  </td>
                </tr>
              ) : (
                applications.map((application) => {
                  const activeAssignment = application.assignments.find((assignment) => assignment.isActive);
                  const displayAssignment = activeAssignment ?? application.assignments[0];
                  const hasActiveAssignment = Boolean(activeAssignment);

                  return (
                    <tr key={application.id}>
                      <td className="px-4 py-3 font-medium text-slate-100">
                        <div>{application.applicationNo}</div>
                        {application.officialApplicationId ? (
                          <div className="mt-1">
                            <OfficialApplicationIdBadge officialApplicationId={application.officialApplicationId} size="sm" />
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <div>{application.applicant.name}</div>
                        <div className="text-xs text-slate-400">{application.applicant.phone ?? 'N/A'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div>{application.submittedBy?.name ?? 'Citizen self-service'}</div>
                        <div className="text-xs text-slate-400">{application.submittedBy?.phone ?? application.applicant.phone ?? 'N/A'}</div>
                      </td>
                      <td className="px-4 py-3">{application.service.name}</td>
                      <td className="px-4 py-3">
                        <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={hasActiveAssignment} />
                      </td>
                      <td className="px-4 py-3">
                        {displayAssignment ? (
                          <div>
                            <div>{displayAssignment.processor.name}</div>
                            <div className="text-xs text-slate-400">{displayAssignment.processor.phone ?? 'N/A'}</div>
                          </div>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400">{formatDateTime(application.createdAt)}</td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/dashboard/admin/applications/${application.applicationNo}`}
                          className="rounded-lg border border-sky-300 bg-sky-100 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-50"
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
