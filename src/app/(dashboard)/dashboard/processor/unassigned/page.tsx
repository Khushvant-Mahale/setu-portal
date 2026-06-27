import Link from 'next/link';
import { redirect } from 'next/navigation';
import { claimProcessorApplication } from '@/app/(dashboard)/dashboard/processor/actions';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { getCurrentUser } from '@/lib/auth';
import { getProcessorUnassignedApplications } from '@/lib/processor';

type ProcessorUnassignedPageProps = {
  searchParams?: Promise<{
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

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export default async function ProcessorUnassignedPage({ searchParams }: ProcessorUnassignedPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'PROCESSOR') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const selectedServiceId = firstValue(resolvedSearchParams?.serviceId);
  const selectedApplicationNo = firstValue(resolvedSearchParams?.applicationNo);
  const errorMessage = firstValue(resolvedSearchParams?.error);

  const { applications, services, metrics } = await getProcessorUnassignedApplications({
    processorId: user.id,
    serviceId: selectedServiceId,
    applicationNo: selectedApplicationNo,
  });

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-emerald-300">Processor Intake</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Unassigned Pool</h3>
        <p className="mt-2 text-sm text-slate-300">Claim submitted applications from the unassigned pool to move them into your assigned queue.</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
          <p className="text-xs uppercase tracking-[0.08em] text-slate-400">Total unassigned submitted</p>
          <p className="mt-2 text-2xl font-semibold text-white">{metrics.unassigned}</p>
        </article>
        <article className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
          <p className="text-xs uppercase tracking-[0.08em] text-slate-400">In current view</p>
          <p className="mt-2 text-2xl font-semibold text-white">{metrics.inCurrentView}</p>
        </article>
      </section>

      {errorMessage ? <p className="rounded-xl border border-rose-300/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{errorMessage}</p> : null}

      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <form method="get" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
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

          <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-2">
            <button type="submit" className="rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300">
              Apply
            </button>
            <Link href="/dashboard/processor/unassigned" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
              Reset
            </Link>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10 text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
                <th className="px-4 py-3">Application</th>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Submitted At</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {applications.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-slate-400" colSpan={6}>
                    No unassigned submitted applications found.
                  </td>
                </tr>
              ) : (
                applications.map((application) => (
                  <tr key={application.id}>
                    <td className="px-4 py-3 font-medium text-slate-100">{application.applicationNo}</td>
                    <td className="px-4 py-3">
                      <p>{application.applicant.name}</p>
                      <p className="text-xs text-slate-400">{application.applicant.phone ?? 'No mobile number'}</p>
                    </td>
                    <td className="px-4 py-3">{application.service.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{formatDateTime(application.createdAt)}</td>
                    <td className="px-4 py-3">
                      <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={false} />
                    </td>
                    <td className="px-4 py-3">
                      <form action={claimProcessorApplication}>
                        <input type="hidden" name="applicationNo" value={application.applicationNo} />
                        <button type="submit" className="rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300">
                          Claim / Accept
                        </button>
                      </form>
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