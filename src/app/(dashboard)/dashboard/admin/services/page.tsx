import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  installCasteCertificateService,
  installDomicileCertificateService,
  installExpandedDefaultServices,
  installIncomeCertificateService,
  installNonCreamyLayerService,
  toggleAdminServiceStatus,
} from '@/app/(dashboard)/dashboard/admin/actions';
import { SummaryCard } from '@/components/dashboard/agent/summary-card';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { getCurrentUser } from '@/lib/auth';
import { getAdminServiceDashboard, getAdminServices } from '@/lib/admin';

type AdminServicesPageProps = {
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

export default async function AdminServicesPage({ searchParams }: AdminServicesPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const [summary, services] = await Promise.all([getAdminServiceDashboard(), getAdminServices()]);

  const isSuccess = resolvedSearchParams?.status === 'success';
  const hasMessage = Boolean(resolvedSearchParams?.message);

  return (
    <section className="space-y-5">
      {hasMessage ? (
        <p
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            isSuccess ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-red-300 bg-red-50 text-red-800'
          }`}
        >
          {resolvedSearchParams?.message}
        </p>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <SummaryCard label="Total Services" value={summary.totalServices} />
        <SummaryCard label="Active Services" value={summary.activeServices} />
        <SummaryCard label="Inactive Services" value={summary.inactiveServices} />
        <SummaryCard label="Total Service Fields" value={summary.totalServiceFields} />
        <SummaryCard label="Total Document Rules" value={summary.totalDocumentRules} />
        <SummaryCard label="Total Applications" value={summary.totalApplications} />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h4 className="text-xl font-bold text-slate-900">Provisioning Utilities</h4>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex h-full flex-col gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900">Install Default Income Certificate Service</p>
                <p className="mt-1 text-sm text-slate-600">Use this only when provisioning a fresh environment.</p>
              </div>
              <form action={installIncomeCertificateService} className="mt-auto">
                <input type="hidden" name="redirectTo" value="/dashboard/admin/services" />
                <SubmitButton
                  idleLabel="Install Income Certificate"
                  pendingLabel="Installing Service..."
                  className="rounded-lg border border-emerald-300 bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                />
              </form>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex h-full flex-col gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900">Install Non-Creamy Layer Certificate Service</p>
                <p className="mt-1 text-sm text-slate-600">Adds the reusable NCL metadata form, document rules, and active service listing.</p>
              </div>
              <form action={installNonCreamyLayerService} className="mt-auto">
                <input type="hidden" name="redirectTo" value="/dashboard/admin/services" />
                <SubmitButton
                  idleLabel="Install NCL Certificate"
                  pendingLabel="Installing Service..."
                  className="rounded-lg border border-emerald-300 bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                />
              </form>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex h-full flex-col gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900">Install Domicile Certificate Service</p>
                <p className="mt-1 text-sm text-slate-600">Adds the reusable Domicile metadata form, document rules, and active service listing.</p>
              </div>
              <form action={installDomicileCertificateService} className="mt-auto">
                <input type="hidden" name="redirectTo" value="/dashboard/admin/services" />
                <SubmitButton
                  idleLabel="Install Domicile Certificate"
                  pendingLabel="Installing Service..."
                  className="rounded-lg border border-emerald-300 bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                />
              </form>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex h-full flex-col gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900">Install Caste Certificate Service</p>
                <p className="mt-1 text-sm text-slate-600">Adds the reusable Caste Certificate metadata form, document rules, and active service listing.</p>
              </div>
              <form action={installCasteCertificateService} className="mt-auto">
                <input type="hidden" name="redirectTo" value="/dashboard/admin/services" />
                <SubmitButton
                  idleLabel="Install Caste Certificate"
                  pendingLabel="Installing Service..."
                  className="rounded-lg border border-emerald-300 bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                />
              </form>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex h-full flex-col gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900">Install Ration, Senior Citizen & Shop Act Forms</p>
                <p className="mt-1 text-sm text-slate-600">Adds only implemented dynamic forms. Other expansion categories remain coming soon.</p>
              </div>
              <form action={installExpandedDefaultServices} className="mt-auto">
                <input type="hidden" name="redirectTo" value="/dashboard/admin/services" />
                <SubmitButton
                  idleLabel="Install Service Forms"
                  pendingLabel="Installing Forms..."
                  className="rounded-lg border border-blue-300 bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                />
              </form>
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4 bg-slate-50/50">
          <h4 className="text-lg font-bold text-slate-900">Configured Services</h4>
          <p className="mt-0.5 text-sm text-slate-600">Review service status, metadata footprint, and application volume across the portal.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr className="text-left text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Fields</th>
                <th className="px-4 py-3">Documents</th>
                <th className="px-4 py-3">Applications</th>
                <th className="px-4 py-3">Created On</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 bg-white">
              {services.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-slate-500 text-center font-medium">
                    No services configured yet.
                  </td>
                </tr>
              ) : (
                services.map((service) => (
                  <tr key={service.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3 font-bold text-slate-900">{service.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{service.code}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
                          service.isActive ? 'border-emerald-300 bg-emerald-100 text-emerald-800' : 'border-rose-300 bg-rose-100 text-rose-800'
                        }`}
                      >
                        {service.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{service.fields.length}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{service.documents.length}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{service.applications.length}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-500">{formatDateTime(service.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/dashboard/admin/services/${service.id}`}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 shadow-sm"
                        >
                          View
                        </Link>
                        <Link
                          href={`/dashboard/admin/services/${service.id}/edit`}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 shadow-sm"
                        >
                          Edit Pricing
                        </Link>
                        <form action={toggleAdminServiceStatus}>
                          <input type="hidden" name="serviceId" value={service.id} />
                          <input type="hidden" name="nextIsActive" value={service.isActive ? 'false' : 'true'} />
                          <input type="hidden" name="redirectTo" value="/dashboard/admin/services" />
                          <SubmitButton
                            idleLabel={service.isActive ? 'Deactivate' : 'Activate'}
                            pendingLabel="Updating..."
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-sm transition ${
                              service.isActive
                                ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          />
                        </form>
                      </div>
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
