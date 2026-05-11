import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { updateAdminServicePricing } from '@/app/(dashboard)/dashboard/admin/actions';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { getAdminServiceForEdit } from '@/lib/admin';
import { getCurrentUser } from '@/lib/auth';

type AdminServiceEditPageProps = {
  params: Promise<{
    serviceId: string;
  }>;
  searchParams?: Promise<{
    status?: string;
    message?: string;
  }>;
};

export default async function AdminServiceEditPage({ params, searchParams }: AdminServiceEditPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const { serviceId } = await params;
  const resolvedSearchParams = await searchParams;
  const service = await getAdminServiceForEdit(serviceId);

  if (!service) {
    notFound();
  }

  const isSuccess = resolvedSearchParams?.status === 'success';
  const hasMessage = Boolean(resolvedSearchParams?.message);
  const applicationCount = service.applications.length;

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Edit Service</p>
        <h3 className="mt-2 text-2xl font-semibold text-slate-950">{service.name}</h3>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
          Update service pricing only. Service schema, fields, and document rules remain code-managed.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/dashboard/admin/services/${service.id}`} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
            Back to Service Detail
          </Link>
          <Link href="/dashboard/admin/services" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
            Back to Services
          </Link>
        </div>
      </header>

      {hasMessage ? (
        <p className={`rounded-xl border px-4 py-3 text-sm ${isSuccess ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800'}`}>
          {resolvedSearchParams?.message}
        </p>
      ) : null}

      {applicationCount > 0 ? (
        <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
          <p className="text-sm font-semibold">This service already has {applicationCount} application{applicationCount === 1 ? '' : 's'}.</p>
          <p className="mt-1 text-sm">
            Changes are intended for future submissions. Existing application records, uploaded documents, and historical field values will not be deleted.
          </p>
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Service Pricing</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">Update Regular and Fast Fees</h4>
          <p className="mt-2 text-sm text-slate-700">
            Changes apply to new submissions. Existing application records remain unchanged.
          </p>
        </div>

        <form action={updateAdminServicePricing} className="space-y-4">
          <input type="hidden" name="serviceId" value={service.id} />
          <input type="hidden" name="redirectTo" value={`/dashboard/admin/services/${service.id}/edit`} />

          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Regular service fee</span>
              <input
                name="regularServiceFee"
                type="number"
                min="0"
                step="0.01"
                defaultValue={Number(service.regularServiceFee ?? 100)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </label>

            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Fast service fee</span>
              <input
                name="fastServiceFee"
                type="number"
                min="0"
                step="0.01"
                defaultValue={Number(service.fastServiceFee ?? 200)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </label>
          </div>

          <SubmitButton
            idleLabel="Save Pricing"
            pendingLabel="Saving..."
            className="rounded-xl bg-[#0b3b82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0a326f]"
          />
        </form>
      </section>
    </section>
  );
}
