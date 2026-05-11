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
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Service Administration</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Portal Service Administration</h3>
        <p className="mt-2 text-sm text-slate-300">
          Manage installed portal services and update pricing without changing service schema from the admin panel.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/dashboard/admin" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
            Back to Admin Control Center
          </Link>
        </div>
      </header>

      {hasMessage ? (
        <p
          className={`rounded-xl border px-4 py-3 text-sm ${
            isSuccess ? 'border-emerald-300/40 bg-emerald-500/10 text-emerald-200' : 'border-red-300/40 bg-red-500/10 text-red-200'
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

      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Service Utilities</p>
        <h4 className="mt-2 text-xl font-semibold text-white">Provisioning Utilities</h4>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex h-full flex-col gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">Install Default Income Certificate Service</p>
                <p className="mt-1 text-sm text-slate-300">Use this only when provisioning a fresh environment.</p>
              </div>
              <form action={installIncomeCertificateService} className="mt-auto">
                <input type="hidden" name="redirectTo" value="/dashboard/admin/services" />
                <SubmitButton
                  idleLabel="Install Income Certificate"
                  pendingLabel="Installing Service..."
                  className="rounded-lg border border-emerald-300 bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
                />
              </form>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex h-full flex-col gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">Install Non-Creamy Layer Certificate Service</p>
                <p className="mt-1 text-sm text-slate-300">Adds the reusable NCL metadata form, document rules, and active service listing.</p>
              </div>
              <form action={installNonCreamyLayerService} className="mt-auto">
                <input type="hidden" name="redirectTo" value="/dashboard/admin/services" />
                <SubmitButton
                  idleLabel="Install NCL Certificate"
                  pendingLabel="Installing Service..."
                  className="rounded-lg border border-emerald-300 bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
                />
              </form>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex h-full flex-col gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">Install Domicile Certificate Service</p>
                <p className="mt-1 text-sm text-slate-300">Adds the reusable Domicile metadata form, document rules, and active service listing.</p>
              </div>
              <form action={installDomicileCertificateService} className="mt-auto">
                <input type="hidden" name="redirectTo" value="/dashboard/admin/services" />
                <SubmitButton
                  idleLabel="Install Domicile Certificate"
                  pendingLabel="Installing Service..."
                  className="rounded-lg border border-emerald-300 bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
                />
              </form>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex h-full flex-col gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">Install Caste Certificate Service</p>
                <p className="mt-1 text-sm text-slate-300">Adds the reusable Caste Certificate metadata form, document rules, and active service listing.</p>
              </div>
              <form action={installCasteCertificateService} className="mt-auto">
                <input type="hidden" name="redirectTo" value="/dashboard/admin/services" />
                <SubmitButton
                  idleLabel="Install Caste Certificate"
                  pendingLabel="Installing Service..."
                  className="rounded-lg border border-emerald-300 bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
                />
              </form>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex h-full flex-col gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">Install Ration, Senior Citizen & Shop Act Forms</p>
                <p className="mt-1 text-sm text-slate-300">Adds only implemented dynamic forms. Other expansion categories remain coming soon.</p>
              </div>
              <form action={installExpandedDefaultServices} className="mt-auto">
                <input type="hidden" name="redirectTo" value="/dashboard/admin/services" />
                <SubmitButton
                  idleLabel="Install Service Forms"
                  pendingLabel="Installing Forms..."
                  className="rounded-lg border border-sky-300 bg-sky-100 px-3 py-2 text-sm font-semibold text-sky-800 transition hover:bg-sky-50"
                />
              </form>
            </div>
          </div>

        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
        <div className="border-b border-white/10 px-5 py-4">
          <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Service Inventory</p>
          <h4 className="mt-2 text-xl font-semibold text-white">Configured Services</h4>
          <p className="mt-2 text-sm text-slate-300">Review service status, metadata footprint, and application volume across the portal.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10 text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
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
            <tbody className="divide-y divide-white/5 text-slate-200">
              {services.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-slate-400">
                    No services configured yet.
                  </td>
                </tr>
              ) : (
                services.map((service) => (
                  <tr key={service.id}>
                    <td className="px-4 py-3 font-medium text-slate-100">{service.name}</td>
                    <td className="px-4 py-3">{service.code}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
                          service.isActive ? 'border-emerald-300 bg-emerald-100 text-emerald-700' : 'border-rose-300 bg-rose-100 text-rose-700'
                        }`}
                      >
                        {service.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">{service.fields.length}</td>
                    <td className="px-4 py-3">{service.documents.length}</td>
                    <td className="px-4 py-3">{service.applications.length}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{formatDateTime(service.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/dashboard/admin/services/${service.id}`}
                          className="rounded-lg border border-sky-300 bg-sky-100 px-3 py-1.5 text-xs font-semibold text-sky-800 transition hover:bg-sky-50"
                        >
                          View
                        </Link>
                        <Link
                          href={`/dashboard/admin/services/${service.id}/edit`}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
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
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                              service.isActive
                                ? 'border-rose-300 bg-rose-100 text-rose-800 hover:bg-rose-50'
                                : 'border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-50'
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
