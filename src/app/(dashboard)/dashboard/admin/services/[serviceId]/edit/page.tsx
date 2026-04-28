import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { updateAdminService } from '@/app/(dashboard)/dashboard/admin/actions';
import { ServiceBuilderForm } from '@/components/dashboard/admin/service-builder-form';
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
  const initialService = {
    id: service.id,
    code: service.code,
    name: service.name,
    description: service.description,
    turnaroundDays: service.turnaroundDays,
    isActive: service.isActive,
    fields: service.fields.map((field) => ({
      id: field.id,
      label: field.label,
      key: field.key,
      fieldType: field.fieldType,
      placeholder: field.placeholder,
      helpText: field.helpText,
      isRequired: field.isRequired,
      isActive: field.isActive,
      sortOrder: field.sortOrder,
      defaultValue: field.defaultValue,
      options: field.options,
      validation: field.validation,
    })),
    documents: service.documents.map((document) => ({
      id: document.id,
      name: document.name,
      key: document.key,
      category: document.category,
      isRequired: document.isRequired,
      allowMultiple: document.allowMultiple,
      acceptedTypes: document.acceptedTypes,
      maxFiles: document.maxFiles,
      sortOrder: document.sortOrder,
    })),
  };

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Edit Service</p>
        <h3 className="mt-2 text-2xl font-semibold text-slate-950">{service.name}</h3>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
          Maintain service metadata, field rows, document rules, and service availability. Service code is locked to protect existing references.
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
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Service Builder</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">Edit Metadata-driven Service</h4>
          <p className="mt-2 text-sm text-slate-700">
            Existing field removal marks fields inactive. Existing document rules can be edited but not deleted in this phase.
          </p>
        </div>

        <ServiceBuilderForm
          action={updateAdminService}
          mode="edit"
          initialService={initialService}
          redirectTo={`/dashboard/admin/services/${service.id}/edit`}
        />
      </section>
    </section>
  );
}
