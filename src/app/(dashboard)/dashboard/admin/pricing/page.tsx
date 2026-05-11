import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createServicePricingRow, deleteServicePricingRow, toggleServicePricingRow, updateServicePricingRow } from '@/app/(dashboard)/dashboard/admin/actions';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getAdminServicePricingRows } from '@/lib/pricing';

type AdminPricingPageProps = {
  searchParams?: Promise<{
    status?: string;
    message?: string;
    edit?: string;
  }>;
};

function formatMoney(value: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date);
}

export default async function AdminPricingPage({ searchParams }: AdminPricingPageProps) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolved = await searchParams;
  const [rows, services] = await Promise.all([
    getAdminServicePricingRows(),
    prisma.service.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, code: true, isActive: true },
    }),
  ]);

  const isSuccess = resolved?.status === 'success';
  const hasMessage = Boolean(resolved?.message);
  const editId = resolved?.edit?.trim() || '';
  const editRow = editId ? rows.find((row) => row.id === editId) : null;

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Pricing</p>
        <h3 className="mt-2 text-2xl font-semibold text-slate-950">Service Fee Table</h3>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
          Maintain transparent pricing rows showing official government fee and your service charge separately. This does not add any payment gateway.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/dashboard/admin" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
            Back to Admin Control Center
          </Link>
        </div>
      </header>

      {hasMessage ? (
        <p className={`rounded-xl border px-4 py-3 text-sm ${isSuccess ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800'}`}>
          {resolved?.message}
        </p>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">{editRow ? 'Edit Pricing Row' : 'Add Pricing Row'}</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">{editRow ? `Update: ${editRow.serviceName}` : 'Create a new pricing row'}</h4>
          <p className="mt-2 text-sm text-slate-700">Total price is calculated as Official Fee + Service Charge.</p>
        </div>

        <form action={editRow ? updateServicePricingRow : createServicePricingRow} className="space-y-4">
          <input type="hidden" name="redirectTo" value="/dashboard/admin/pricing" />
          {editRow ? <input type="hidden" name="rowId" value={editRow.id} /> : null}

          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Link Service (optional)</span>
              <select name="serviceId" defaultValue={editRow?.serviceId ?? ''} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                <option value="">Not linked</option>
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} ({service.code}){service.isActive ? '' : ' - Inactive'}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Service name</span>
              <input
                name="serviceName"
                type="text"
                defaultValue={editRow?.serviceName ?? ''}
                placeholder="Example: Income Certificate"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Official government fee</span>
              <input
                name="officialFee"
                type="number"
                min="0"
                step="0.01"
                defaultValue={editRow?.officialFee ?? 0}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>

            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Our service charge</span>
              <input
                name="serviceCharge"
                type="number"
                min="0"
                step="0.01"
                defaultValue={editRow?.serviceCharge ?? 0}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Notes</span>
              <input
                name="notes"
                type="text"
                defaultValue={editRow?.notes ?? ''}
                placeholder="Example: Includes form filling and print."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </label>

            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Status</span>
              <select name="isActive" defaultValue={editRow?.isActive === false ? 'false' : 'true'} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SubmitButton
              idleLabel={editRow ? 'Save Changes' : 'Add Pricing Row'}
              pendingLabel={editRow ? 'Saving...' : 'Adding...'}
              className="rounded-xl bg-[#0b3b82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0a326f]"
            />
            {editRow ? (
              <Link href="/dashboard/admin/pricing" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
                Cancel
              </Link>
            ) : null}
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Pricing Rows</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">Configured Fee Table</h4>
          <p className="mt-2 text-sm text-slate-700">Rows marked inactive will not appear on agent/user fee pages.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Official Fee</th>
                <th className="px-4 py-3">Service Charge</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-800">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-slate-600">
                    No pricing rows configured yet.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-950">{row.serviceName}</div>
                      <div className="mt-1 text-xs text-slate-500">
                        {row.service ? `Linked: ${row.service.code}` : 'Not linked'}{row.notes ? ` • ${row.notes}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3">{formatMoney(row.officialFee)}</td>
                    <td className="px-4 py-3">{formatMoney(row.serviceCharge)}</td>
                    <td className="px-4 py-3 font-semibold text-slate-950">{formatMoney(row.totalPrice)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${row.isActive ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-rose-300 bg-rose-50 text-rose-700'}`}>
                        {row.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(row.updatedAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Link href={`/dashboard/admin/pricing?edit=${row.id}`} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50">
                          Edit
                        </Link>
                        <form action={toggleServicePricingRow}>
                          <input type="hidden" name="rowId" value={row.id} />
                          <input type="hidden" name="nextIsActive" value={row.isActive ? 'false' : 'true'} />
                          <input type="hidden" name="redirectTo" value="/dashboard/admin/pricing" />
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
                        <form action={deleteServicePricingRow}>
                          <input type="hidden" name="rowId" value={row.id} />
                          <input type="hidden" name="redirectTo" value="/dashboard/admin/pricing" />
                          <SubmitButton
                            idleLabel="Delete"
                            pendingLabel="Deleting..."
                            className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-100"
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

