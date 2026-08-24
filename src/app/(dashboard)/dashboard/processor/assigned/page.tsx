import type { ApplicationStatus } from '@prisma/client';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ProcessorApplicationsView, type SerializedProcessorApplication } from '@/components/dashboard/processor/processor-applications-view';
import { getCurrentUser } from '@/lib/auth';
import { getProcessorAssignedApplications } from '@/lib/processor';

const STATUS_OPTIONS: Array<{ label: string; value: ApplicationStatus }> = [
  { label: 'Assigned', value: 'SUBMITTED' },
  { label: 'Under Review', value: 'UNDER_REVIEW' },
  { label: 'In Process', value: 'IN_PROCESS' },
  { label: 'Need Correction', value: 'NEED_CORRECTION' },
  { label: 'Corrected', value: 'CORRECTED' },
  { label: 'Delivered - Pending Review', value: 'DELIVERED_PENDING_REVIEW' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Rejected', value: 'REJECTED' },
];

type ProcessorAssignedPageProps = {
  searchParams?: Promise<{
    status?: string | string[];
    serviceId?: string | string[];
    applicationNo?: string | string[];
    error?: string | string[];
  }>;
};

function firstValue(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

export default async function ProcessorAssignedPage({ searchParams }: ProcessorAssignedPageProps) {
  const user = await getCurrentUser();

  if (!user || (user.role !== 'PROCESSOR' && user.role !== 'CYBER_AGENT')) {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const selectedStatus = firstValue(resolvedSearchParams?.status);
  const selectedServiceId = firstValue(resolvedSearchParams?.serviceId);
  const selectedApplicationNo = firstValue(resolvedSearchParams?.applicationNo);
  const errorMessage = firstValue(resolvedSearchParams?.error);

  const { applications, services, metrics } = await getProcessorAssignedApplications(user.id, {
    status: selectedStatus,
    serviceId: selectedServiceId,
    applicationNo: selectedApplicationNo,
  });

  const serializedApplications: SerializedProcessorApplication[] = applications.map((app) => ({
    ...app,
    assignments: app.assignments.map((assignment) => ({
      ...assignment,
      assignedAt: assignment.assignedAt.toISOString(),
    })),
  }));

  return (
    <section className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
        <article className="rounded-2xl border border-slate-200 border-t-4 border-t-sky-500 bg-gradient-to-br from-sky-50/70 via-white to-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">In this list</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{metrics.assigned}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 border-t-4 border-t-blue-500 bg-gradient-to-br from-blue-50/70 via-white to-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Assigned</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{metrics.assignedState}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 border-t-4 border-t-indigo-500 bg-gradient-to-br from-indigo-50/70 via-white to-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Under Review</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{metrics.underReview}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 border-t-4 border-t-purple-500 bg-gradient-to-br from-purple-50/70 via-white to-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">In Process</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{metrics.inProcess}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 border-t-4 border-t-amber-500 bg-gradient-to-br from-amber-50/70 via-white to-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Need Correction</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{metrics.needCorrection}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 border-t-4 border-t-teal-500 bg-gradient-to-br from-teal-50/70 via-white to-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Corrected</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{metrics.corrected}</p>
        </article>
        <article className="rounded-2xl border border-amber-300 border-t-4 border-t-amber-600 bg-amber-50/80 p-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-amber-800">Pending Review</p>
          <p className="mt-2 text-2xl font-extrabold text-amber-900">{metrics.pendingReview}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 border-t-4 border-t-emerald-500 bg-gradient-to-br from-emerald-50/70 via-white to-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Completed</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{metrics.completed}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 border-t-4 border-t-rose-500 bg-gradient-to-br from-rose-50/70 via-white to-white p-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Rejected</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{metrics.rejected}</p>
        </article>
      </section>

      {errorMessage ? (
        <p className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{errorMessage}</p>
      ) : null}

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
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            Application no
            <input
              name="applicationNo"
              defaultValue={selectedApplicationNo ?? ''}
              placeholder="SETU-..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white transition"
            />
          </label>

          <div className="flex items-end gap-2">
            <button type="submit" className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
              Apply
            </button>
            <Link href="/dashboard/processor/assigned" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
              Reset
            </Link>
            <Link href="/dashboard/processor/unassigned" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
              Open Unassigned Pool
            </Link>
            <Link href="/dashboard/processor/transfers" className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-100 flex items-center gap-1.5 shrink-0">
              <span>Direct Transfers 📥</span>
            </Link>
          </div>
        </form>
      </section>

      <ProcessorApplicationsView applications={serializedApplications} />
    </section>
  );
}
