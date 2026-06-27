import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { toggleServiceDistrictFeeStatus, updateAdminServicePricing, upsertServiceDistrictFee } from '@/app/(dashboard)/dashboard/admin/actions';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { getAdminServiceForEdit } from '@/lib/admin';
import { getGlobalFeeSplitPercentages } from '@/lib/agent-wallet';
import { getCurrentUser } from '@/lib/auth';
import { getActiveDistricts } from '@/lib/master-data';

type AdminServiceEditPageProps = {
  params: Promise<{
    serviceId: string;
  }>;
  searchParams?: Promise<{
    status?: string;
    message?: string;
    districtFeeEdit?: string;
  }>;
};

function formatMoney(value: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);
}

export default async function AdminServiceEditPage({ params, searchParams }: AdminServiceEditPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const { serviceId } = await params;
  const resolvedSearchParams = await searchParams;
  const [service, districts] = await Promise.all([getAdminServiceForEdit(serviceId), getActiveDistricts()]);

  if (!service) {
    notFound();
  }

  const isSuccess = resolvedSearchParams?.status === 'success';
  const hasMessage = Boolean(resolvedSearchParams?.message);
  const applicationCount = service.applications.length;
  const globalSplit = await getGlobalFeeSplitPercentages();
  const regularFee = Number(service.regularServiceFee ?? 100);
  const serviceAdminCut = Number(service.adminCut ?? 0);
  const serviceProcessorEarning = Number(service.processorEarning ?? 0);
  const serviceAgentMargin = Number(service.agentMargin ?? 0);
  const districtFeeEditId = resolvedSearchParams?.districtFeeEdit?.trim() || '';
  const districtFeeEditRow = districtFeeEditId ? service.districtFees.find((row) => row.districtId === districtFeeEditId) ?? null : null;
  const hasServiceSplit = serviceAdminCut + serviceProcessorEarning + serviceAgentMargin > 0 && regularFee > 0;
  const adminPercent = hasServiceSplit ? Number(((serviceAdminCut / regularFee) * 100).toFixed(2)) : globalSplit.adminPercent;
  const processorPercent = hasServiceSplit ? Number(((serviceProcessorEarning / regularFee) * 100).toFixed(2)) : globalSplit.processorPercent;
  const agentPercent = hasServiceSplit ? Number(((serviceAgentMargin / regularFee) * 100).toFixed(2)) : globalSplit.agentPercent;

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
          <h4 className="mt-2 text-xl font-semibold text-slate-950">Update Service Charge and Split</h4>
          <p className="mt-2 text-sm text-slate-700">
            Changes apply to new submissions. Existing settlements keep the fee split captured at submit time.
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

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-950">Settlement split percentage</p>
            <p className="mt-1 text-xs text-amber-900">
              Percentages must total 100%. The system converts these percentages into rupee values when each new application is submitted.
            </p>
            <label className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm text-slate-800">
              <input name="useGlobalSplit" type="checkbox" defaultChecked={!hasServiceSplit} className="mt-1" />
              <span>
                Use global settlement split
                <span className="mt-0.5 block text-xs text-slate-600">
                  Current global: Admin {globalSplit.adminPercent}%, Processor {globalSplit.processorPercent}%, Agent {globalSplit.agentPercent}%.
                </span>
              </span>
            </label>
            <div className="mt-3 grid gap-4 md:grid-cols-3">
              <label className="text-xs text-slate-700">
                <span className="mb-1 block uppercase tracking-[0.08em]">Admin cut %</span>
                <input
                  name="adminPercent"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  defaultValue={adminPercent}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </label>
              <label className="text-xs text-slate-700">
                <span className="mb-1 block uppercase tracking-[0.08em]">Processor earning %</span>
                <input
                  name="processorPercent"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  defaultValue={processorPercent}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </label>
              <label className="text-xs text-slate-700">
                <span className="mb-1 block uppercase tracking-[0.08em]">Agent margin %</span>
                <input
                  name="agentPercent"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  defaultValue={agentPercent}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </label>
            </div>
            <p className="mt-2 text-xs text-amber-900">Validation: Admin + Processor + Agent must equal 100% unless global split is selected.</p>
          </div>

          <SubmitButton
            idleLabel="Save Pricing"
            pendingLabel="Saving..."
            className="rounded-xl bg-[#0b3b82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0a326f]"
          />
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">District Charges</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">District-wise service charge overrides</h4>
          <p className="mt-2 text-sm text-slate-700">Configure district-specific regular and fast service fees for this service form. The agent submission flow will use the district selected in the form.</p>
        </div>

        <form action={upsertServiceDistrictFee} className="space-y-4">
          <input type="hidden" name="serviceId" value={service.id} />
          <input type="hidden" name="redirectTo" value={`/dashboard/admin/services/${service.id}/edit`} />

          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-xs text-slate-700 md:col-span-2">
              <span className="mb-1 block uppercase tracking-[0.08em]">District</span>
              <select name="districtId" defaultValue={districtFeeEditRow?.districtId ?? ''} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" required>
                <option value="">Select district</option>
                {districts.map((district) => (
                  <option key={district.id} value={district.id}>
                    {district.nameEn}{district.nameMr ? ` / ${district.nameMr}` : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Regular service fee</span>
              <input
                name="regularServiceFee"
                type="number"
                min="0"
                step="0.01"
                defaultValue={districtFeeEditRow ? Number(districtFeeEditRow.regularServiceFee ?? 100) : Number(service.regularServiceFee ?? 100)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>

            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Fast service fee</span>
              <input
                name="fastServiceFee"
                type="number"
                min="0"
                step="0.01"
                defaultValue={districtFeeEditRow ? Number(districtFeeEditRow.fastServiceFee ?? 200) : Number(service.fastServiceFee ?? 200)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>

            <label className="text-xs text-slate-700 md:col-span-2">
              <span className="mb-1 block uppercase tracking-[0.08em]">Notes</span>
              <input
                name="notes"
                type="text"
                defaultValue={districtFeeEditRow?.notes ?? ''}
                placeholder="Optional district-specific note"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </label>

            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Status</span>
              <select name="isActive" defaultValue={districtFeeEditRow?.isActive === false ? 'false' : 'true'} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SubmitButton
              idleLabel={districtFeeEditRow ? 'Update District Fee' : 'Save District Fee'}
              pendingLabel={districtFeeEditRow ? 'Updating...' : 'Saving...'}
              className="rounded-xl bg-[#0b3b82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0a326f]"
            />
            {districtFeeEditRow ? (
              <Link href={`/dashboard/admin/services/${service.id}/edit`} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
                Cancel
              </Link>
            ) : null}
          </div>
        </form>

        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                  <th className="px-4 py-3">District</th>
                  <th className="px-4 py-3">Regular Fee</th>
                  <th className="px-4 py-3">Fast Fee</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Notes</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {service.districtFees.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-slate-600">
                      No district overrides configured yet.
                    </td>
                  </tr>
                ) : (
                  service.districtFees.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-950">{row.district.nameEn}</div>
                        {row.district.nameMr ? <div className="mt-1 text-xs text-slate-500">{row.district.nameMr}</div> : null}
                      </td>
                      <td className="px-4 py-3">{formatMoney(Number(row.regularServiceFee))}</td>
                      <td className="px-4 py-3">{formatMoney(Number(row.fastServiceFee))}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${row.isActive ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-rose-300 bg-rose-50 text-rose-700'}`}>
                          {row.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{row.notes ?? '-'}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <Link href={`/dashboard/admin/services/${service.id}/edit?districtFeeEdit=${encodeURIComponent(row.districtId)}`} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50">
                            Edit
                          </Link>
                          <form action={toggleServiceDistrictFeeStatus}>
                            <input type="hidden" name="serviceId" value={service.id} />
                            <input type="hidden" name="districtId" value={row.districtId} />
                            <input type="hidden" name="nextIsActive" value={row.isActive ? 'false' : 'true'} />
                            <input type="hidden" name="redirectTo" value={`/dashboard/admin/services/${service.id}/edit`} />
                            <SubmitButton
                              idleLabel={row.isActive ? 'Deactivate' : 'Activate'}
                              pendingLabel="Updating..."
                              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                                row.isActive
                                  ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                                  : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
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
        </div>
      </section>
    </section>
  );
}
