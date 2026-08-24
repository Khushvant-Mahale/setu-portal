import Link from 'next/link';
import { redirect } from 'next/navigation';
import { claimProcessorApplication } from '@/app/(dashboard)/dashboard/processor/actions';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { PortalBanner } from '@/components/dashboard/portal-banner';
import { getCurrentUser } from '@/lib/auth';
import { getProcessorUnassignedApplications } from '@/lib/processor';
import { getActiveBannersForRole } from '@/lib/banner';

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

  if (!user || (user.role !== 'PROCESSOR' && user.role !== 'CYBER_AGENT')) {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const selectedServiceId = firstValue(resolvedSearchParams?.serviceId);
  const selectedApplicationNo = firstValue(resolvedSearchParams?.applicationNo);
  const errorMessage = firstValue(resolvedSearchParams?.error);

  const [{ applications, services, metrics }, customSlides] = await Promise.all([
    getProcessorUnassignedApplications({
      processorId: user.id,
      serviceId: selectedServiceId,
      applicationNo: selectedApplicationNo,
    }),
    getActiveBannersForRole(user.role),
  ]);

  return (
    <section className="space-y-5">
      <PortalBanner variant="processor" customSlides={customSlides} />


      <section className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Total unassigned submitted</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{metrics.unassigned}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">In current view</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{metrics.inCurrentView}</p>
        </article>
      </section>

      {errorMessage ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-900">{errorMessage}</p> : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <form method="get" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
            Service
            <select
              name="serviceId"
              defaultValue={selectedServiceId ?? ''}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-emerald-500"
            >
              <option value="">All services</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
            Application no
            <input
              name="applicationNo"
              defaultValue={selectedApplicationNo ?? ''}
              placeholder="SETU-..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400 focus:border-emerald-500"
            />
          </label>

          <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-2">
            <button type="submit" className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 shadow-sm">
              Apply
            </button>
            <Link href="/dashboard/processor/unassigned" className="rounded-xl border border-slate-200 bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-200">
              Reset
            </Link>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead>
              <tr className="text-left text-xs font-bold uppercase tracking-[0.08em] text-slate-600 bg-slate-50">
                <th className="px-4 py-3">Application</th>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Submitted At</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {applications.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-slate-500" colSpan={6}>
                    No unassigned submitted applications found.
                  </td>
                </tr>
              ) : (
                applications.map((application) => (
                  <tr key={application.id} className="hover:bg-slate-50/50 transition">
                    <td className="px-4 py-3 font-semibold text-slate-900">{application.applicationNo}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{application.applicant.name}</p>
                      <p className="text-xs text-slate-500">{application.applicant.phone ?? 'No mobile number'}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{application.service.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(application.createdAt)}</td>
                    <td className="px-4 py-3">
                      <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={false} />
                    </td>
                    <td className="px-4 py-3">
                      <form action={claimProcessorApplication}>
                        <input type="hidden" name="applicationNo" value={application.applicationNo} />
                        <button type="submit" className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 shadow-sm">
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