import { ApplicationStatus } from '@prisma/client';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CyberAgentApplicationsView, type SerializedApplication } from '@/components/dashboard/agent/cyber-agent-applications-view';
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

  const serializeApplication = (app: (typeof applications)[number]): SerializedApplication => ({
    ...app,
    createdAt: app.createdAt.toISOString(),
    documents: app.documents?.map((doc) => ({
      id: doc.id,
      createdAt: doc.createdAt.toISOString(),
    })),
  });

  const serializedActive = activeApplications.map(serializeApplication);
  const serializedInactive = inactiveApplications.map(serializeApplication);

  return (
    <section className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <form method="get" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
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
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            Customer mobile
            <input
              name="customerMobile"
              defaultValue={selectedCustomerMobile ?? ''}
              placeholder="9876543210"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white transition"
            />
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            Application ID
            <input
              name="applicationId"
              defaultValue={selectedApplicationId ?? ''}
              placeholder="APP-2026-..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white transition"
            />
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

          <div className="flex flex-wrap gap-2 sm:col-span-2 xl:col-span-3 pt-1">
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 shadow-sm"
            >
              Apply filters
            </button>
            <Link
              href="/dashboard/agent/applications"
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Reset
            </Link>
            <Link
              href="/dashboard/agent/new"
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Start New Application
            </Link>
          </div>
        </form>
      </section>

      {applications.length === 0 ? (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-500">No applications found for the selected filters.</p>
            <Link href="/dashboard/agent/new" className="mt-4 inline-block rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 shadow-sm">
              Start New Application
            </Link>
          </div>
        </section>
      ) : (
        <CyberAgentApplicationsView
          activeApplications={serializedActive}
          inactiveApplications={serializedInactive}
        />
      )}
    </section>
  );
}
