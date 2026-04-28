import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { toggleAdminServiceStatus } from '@/app/(dashboard)/dashboard/admin/actions';
import { SummaryCard } from '@/components/dashboard/agent/summary-card';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { getAdminServiceDetail } from '@/lib/admin';
import { getCurrentUser } from '@/lib/auth';

type AdminServiceDetailPageProps = {
  params: Promise<{
    serviceId: string;
  }>;
  searchParams?: Promise<{
    status?: string;
    message?: string;
  }>;
};

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function formatJsonValue(value: unknown) {
  if (value === null || value === undefined) {
    return '-';
  }

  if (Array.isArray(value)) {
    return value.join(', ');
  }

  if (typeof value === 'object') {
    return 'Advanced configuration';
  }

  return String(value);
}

export default async function AdminServiceDetailPage({ params, searchParams }: AdminServiceDetailPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const { serviceId } = await params;
  const resolvedSearchParams = await searchParams;
  const service = await getAdminServiceDetail(serviceId);

  if (!service) {
    notFound();
  }

  const isSuccess = resolvedSearchParams?.status === 'success';
  const hasMessage = Boolean(resolvedSearchParams?.message);
  const activeFields = service.fields.filter((field) => field.isActive);

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Service Detail</p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-950">{service.name}</h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">{service.description ?? 'No service description configured.'}</p>
          </div>
          <span
            className={`inline-flex w-fit rounded-full border px-3 py-1 text-xs font-semibold ${
              service.isActive ? 'border-emerald-300 bg-emerald-100 text-emerald-800' : 'border-rose-300 bg-rose-100 text-rose-800'
            }`}
          >
            {service.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/dashboard/admin/services/${service.id}/edit`} className="rounded-xl bg-[#0b3b82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f68]">
            Edit Service
          </Link>
          <form action={toggleAdminServiceStatus}>
            <input type="hidden" name="serviceId" value={service.id} />
            <input type="hidden" name="nextIsActive" value={service.isActive ? 'false' : 'true'} />
            <input type="hidden" name="redirectTo" value={`/dashboard/admin/services/${service.id}`} />
            <SubmitButton
              idleLabel={service.isActive ? 'Deactivate' : 'Activate'}
              pendingLabel="Updating..."
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                service.isActive ? 'border border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100' : 'border border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-50'
              }`}
            />
          </form>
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

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <SummaryCard label="Service Code" value={service.code} />
        <SummaryCard label="Turnaround Days" value={service.turnaroundDays ?? 'N/A'} />
        <SummaryCard label="Active Fields" value={activeFields.length} />
        <SummaryCard label="Document Rules" value={service.documents.length} />
        <SummaryCard label="Applications" value={service.applications.length} />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Service Information</p>
        <dl className="mt-4 grid gap-4 text-sm md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">Created Date</dt>
            <dd className="mt-2 text-slate-950">{formatDateTime(service.createdAt)}</dd>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">Last Updated</dt>
            <dd className="mt-2 text-slate-950">{formatDateTime(service.updatedAt)}</dd>
          </div>
        </dl>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Fields List</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">Configured Service Fields</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-100 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
              <tr>
                <th className="px-4 py-3">Label</th>
                <th className="px-4 py-3">Key</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Required</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Options</th>
                <th className="px-4 py-3">Sort</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-800">
              {service.fields.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-slate-600">
                    No fields configured.
                  </td>
                </tr>
              ) : (
                service.fields.map((field) => (
                  <tr key={field.id}>
                    <td className="px-4 py-3 font-semibold text-slate-950">{field.label}</td>
                    <td className="px-4 py-3">{field.key}</td>
                    <td className="px-4 py-3">{field.fieldType}</td>
                    <td className="px-4 py-3">{field.isRequired ? 'Yes' : 'No'}</td>
                    <td className="px-4 py-3">{field.isActive ? 'Active' : 'Inactive'}</td>
                    <td className="px-4 py-3">{formatJsonValue(field.options)}</td>
                    <td className="px-4 py-3">{field.sortOrder}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Document Rules List</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">Configured Upload Requirements</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-100 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Key</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Required</th>
                <th className="px-4 py-3">Multiple</th>
                <th className="px-4 py-3">Accepted Types</th>
                <th className="px-4 py-3">Sort</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-800">
              {service.documents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-slate-600">
                    No document rules configured.
                  </td>
                </tr>
              ) : (
                service.documents.map((document) => (
                  <tr key={document.id}>
                    <td className="px-4 py-3 font-semibold text-slate-950">{document.name}</td>
                    <td className="px-4 py-3">{document.key}</td>
                    <td className="px-4 py-3">{document.category}</td>
                    <td className="px-4 py-3">{document.isRequired ? 'Yes' : 'No'}</td>
                    <td className="px-4 py-3">{document.allowMultiple ? 'Yes' : 'No'}</td>
                    <td className="px-4 py-3">{document.acceptedTypes.join(', ')}</td>
                    <td className="px-4 py-3">{document.sortOrder}</td>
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
