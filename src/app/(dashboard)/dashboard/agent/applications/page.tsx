import { ApplicationStatus } from '@prisma/client';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { getApplicationDisplayState, isApplicationDisplayStateActive } from '@/lib/application-status';
import { getCurrentUser } from '@/lib/auth';
import { getCyberAgentApplications } from '@/lib/cyber-agent';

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

type AgentApplicationsPageProps = {
  searchParams?: Promise<{
    status?: string | string[];
    serviceId?: string | string[];
    customerMobile?: string | string[];
    applicationId?: string | string[];
    dateFrom?: string | string[];
    dateTo?: string | string[];
  }>;
};

function isApplicationStatus(value?: string): value is ApplicationStatus {
  if (!value) {
    return false;
  }

  return STATUS_OPTIONS.some((status) => status.value === value);
}

function firstValue(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export default async function AgentApplicationsPage({ searchParams }: AgentApplicationsPageProps) {
  const resolvedSearchParams = await searchParams;
  const rawStatus = firstValue(resolvedSearchParams?.status);
  const normalizedStatus = rawStatus?.trim().toUpperCase();
  const selectedStatus = isApplicationStatus(normalizedStatus) ? normalizedStatus : undefined;
  const selectedServiceId = firstValue(resolvedSearchParams?.serviceId);
  const selectedCustomerMobile = firstValue(resolvedSearchParams?.customerMobile);
  const selectedApplicationId = firstValue(resolvedSearchParams?.applicationId);
  const selectedDateFrom = firstValue(resolvedSearchParams?.dateFrom);
  const selectedDateTo = firstValue(resolvedSearchParams?.dateTo);
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const normalizedFilters = {
    status: selectedStatus,
    serviceId: selectedServiceId || undefined,
    customerMobile: selectedCustomerMobile || undefined,
    applicationId: selectedApplicationId || undefined,
    dateFrom: selectedDateFrom || undefined,
    dateTo: selectedDateTo || undefined,
  };

  const { applications, services } = await getCyberAgentApplications(user.id, normalizedFilters);
  const activeApplications = applications.filter((application) =>
    isApplicationDisplayStateActive(getApplicationDisplayState(application.currentStatus, application.assignments.length > 0)),
  );
  const inactiveApplications = applications.filter((application) =>
    !isApplicationDisplayStateActive(getApplicationDisplayState(application.currentStatus, application.assignments.length > 0)),
  );

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">My Applications</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Application tracking</h3>
        <p className="mt-2 text-sm text-slate-300">
          Review submissions, filter by status or service, and open each file to continue work.
        </p>
      </header>

      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <form method="get" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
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
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
            Customer mobile
            <input
              name="customerMobile"
              defaultValue={selectedCustomerMobile ?? ''}
              placeholder="9876543210"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-sky-300"
            />
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
            Application ID
            <input
              name="applicationId"
              defaultValue={selectedApplicationId ?? ''}
              placeholder="APP-2026-..."
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-sky-300"
            />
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

          <div className="flex flex-wrap gap-2 sm:col-span-2 xl:col-span-3">
            <button
              type="submit"
              className="rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
            >
              Apply filters
            </button>
            <Link
              href="/dashboard/agent/applications"
              className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
            >
              Reset
            </Link>
            <Link
              href="/dashboard/agent/new"
              className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
            >
              Start New Application
            </Link>
          </div>
        </form>
      </section>

      {applications.length === 0 ? (
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-400">No applications found for the selected filters.</p>
            <Link href="/dashboard/agent/new" className="mt-4 inline-block rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400">
              Start New Application
            </Link>
          </div>
        </section>
      ) : (
        <>
          {activeApplications.length > 0 && (
            <section className="space-y-3">
              <div>
                <h4 className="text-lg font-semibold text-white">Active Applications</h4>
                <p className="mt-1 text-sm text-slate-400">Draft, assigned/unassigned submissions, and applications still moving through workflow.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {activeApplications.map((application) => (
                  <article
                    key={application.id}
                    className="group rounded-xl border border-white/10 bg-slate-900/70 p-4 transition hover:border-sky-300/50 hover:bg-slate-900"
                  >
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">App ID</p>
                        <p className="mt-1 truncate font-semibold text-slate-100">{application.applicationNo}</p>
                      </div>
                      <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={application.assignments.length > 0} />
                    </div>

                    <div className="space-y-2 border-t border-white/10 pt-3">
                      <div>
                        <p className="text-xs text-slate-400">Customer</p>
                        <p className="text-sm font-medium text-slate-200">{application.applicant.name}</p>
                        {application.applicant.phone && (
                          <p className="text-xs text-slate-500">{application.applicant.phone}</p>
                        )}
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Service</p>
                        <p className="text-sm font-medium text-slate-200">{application.service.name}</p>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Submitted: {formatDateTime(application.createdAt)}</span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                      <Link
                        href={`/dashboard/agent/applications/${application.applicationNo}`}
                        className="rounded-lg border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-300 transition hover:border-sky-300/50 hover:bg-white/5"
                      >
                        Open
                      </Link>
                      <span className="rounded-lg border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-300 group-hover:border-sky-300/50">
                        {application.currentStatus === 'DRAFT' ? 'Review Draft' : application.currentStatus === 'NEED_CORRECTION' ? 'Review Correction' : 'Review'}
                      </span>
                      {(application.currentStatus === 'DRAFT' || application.currentStatus === 'NEED_CORRECTION') && (
                        <Link
                          href={`/dashboard/agent/new?applicationNo=${application.applicationNo}`}
                          className="rounded-lg bg-sky-500/20 px-2.5 py-1 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/30"
                        >
                          {application.currentStatus === 'NEED_CORRECTION' ? 'Correct' : 'Continue'}
                        </Link>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {inactiveApplications.length > 0 && (
            <section className="space-y-3">
              <div>
                <h4 className="text-lg font-semibold text-white">Completed & Archived</h4>
                <p className="mt-1 text-sm text-slate-400">Completed and rejected applications for reference.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {inactiveApplications.map((application) => (
                  <article
                    key={application.id}
                    className="group rounded-xl border border-white/10 bg-slate-900/70 p-4 transition hover:border-slate-300/50 hover:bg-slate-900"
                  >
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">App ID</p>
                        <p className="mt-1 truncate font-semibold text-slate-100">{application.applicationNo}</p>
                      </div>
                      <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={application.assignments.length > 0} />
                    </div>

                    <div className="space-y-2 border-t border-white/10 pt-3">
                      <div>
                        <p className="text-xs text-slate-400">Customer</p>
                        <p className="text-sm font-medium text-slate-200">{application.applicant.name}</p>
                        {application.applicant.phone && (
                          <p className="text-xs text-slate-500">{application.applicant.phone}</p>
                        )}
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Service</p>
                        <p className="text-sm font-medium text-slate-200">{application.service.name}</p>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Submitted: {formatDateTime(application.createdAt)}</span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                      <span className="rounded-lg border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-300 group-hover:border-slate-300/50">
                        View Details
                      </span>
                      <Link
                        href={`/dashboard/agent/applications/${application.applicationNo}`}
                        className="rounded-lg border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-300 transition hover:border-slate-300/50 hover:bg-white/5"
                      >
                        Open
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </section>
  );
}
