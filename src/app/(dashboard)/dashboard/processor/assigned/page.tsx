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

  if (!user || user.role !== 'PROCESSOR') {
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
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-emerald-300">Processor Queue</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Assigned applications</h3>
        <p className="mt-2 text-sm text-slate-300">Review assigned applications, verify uploads, and move cases through workflow states.</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
        <article className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
          <p className="text-xs uppercase tracking-[0.08em] text-slate-400">In this list</p>
          <p className="mt-2 text-2xl font-semibold text-white">{metrics.assigned}</p>
        </article>
        <article className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
          <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Assigned</p>
          <p className="mt-2 text-2xl font-semibold text-white">{metrics.assignedState}</p>
        </article>
        <article className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
          <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Under Review</p>
          <p className="mt-2 text-2xl font-semibold text-white">{metrics.underReview}</p>
        </article>
        <article className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
          <p className="text-xs uppercase tracking-[0.08em] text-slate-400">In Process</p>
          <p className="mt-2 text-2xl font-semibold text-white">{metrics.inProcess}</p>
        </article>
        <article className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
          <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Need Correction</p>
          <p className="mt-2 text-2xl font-semibold text-white">{metrics.needCorrection}</p>
        </article>
        <article className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
          <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Corrected</p>
          <p className="mt-2 text-2xl font-semibold text-white">{metrics.corrected}</p>
        </article>
        <article className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4">
          <p className="text-xs uppercase tracking-[0.08em] text-amber-300 font-semibold">Pending Review</p>
          <p className="mt-2 text-2xl font-semibold text-amber-200">{metrics.pendingReview}</p>
        </article>
        <article className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
          <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Completed</p>
          <p className="mt-2 text-2xl font-semibold text-white">{metrics.completed}</p>
        </article>
        <article className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
          <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Rejected</p>
          <p className="mt-2 text-2xl font-semibold text-white">{metrics.rejected}</p>
        </article>
      </section>

      {errorMessage ? (
        <p className="rounded-xl border border-rose-300/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{errorMessage}</p>
      ) : null}

      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <form method="get" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
            Status
            <select
              name="status"
              defaultValue={selectedStatus ?? ''}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-300"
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
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-300"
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
            Application no
            <input
              name="applicationNo"
              defaultValue={selectedApplicationNo ?? ''}
              placeholder="SETU-..."
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-300"
            />
          </label>

          <div className="flex items-end gap-2">
            <button type="submit" className="rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300">
              Apply
            </button>
            <Link href="/dashboard/processor/assigned" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
              Reset
            </Link>
            <Link href="/dashboard/processor/unassigned" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
              Open Unassigned Pool
            </Link>
          </div>
        </form>
      </section>

      <ProcessorApplicationsView applications={serializedApplications} />
    </section>
  );
}
