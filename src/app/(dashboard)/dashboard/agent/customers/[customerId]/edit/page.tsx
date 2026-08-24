import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { updateAgentCustomer } from '@/app/(dashboard)/dashboard/agent/customers/actions';
import { CustomerLocationFields } from '@/components/dashboard/agent/customer-location-fields';
import { getCurrentUser } from '@/lib/auth';
import { getAgentCustomerForEdit } from '@/lib/cyber-agent';

type EditCustomerPageProps = {
  params: Promise<{
    customerId: string;
  }>;
  searchParams?: Promise<{
    error?: string;
  }>;
};

export default async function EditAgentCustomerPage({ params, searchParams }: EditCustomerPageProps) {
  const { customerId } = await params;
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const [customer, resolvedSearchParams] = await Promise.all([
    getAgentCustomerForEdit(user.id, customerId),
    searchParams,
  ]);

  if (!customer) {
    notFound();
  }

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <p className="text-xs uppercase tracking-[0.16em] font-bold text-blue-600">Edit Customer</p>
        <h3 className="mt-1 text-2xl font-extrabold text-slate-900">{customer.name}</h3>
        <p className="mt-1 text-sm font-medium text-slate-600">Update customer contact details, address, status, and notes.</p>
      </header>

      {resolvedSearchParams?.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{resolvedSearchParams.error}</p>
      ) : null}

      <form action={updateAgentCustomer} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <input type="hidden" name="customerId" value={customer.id} />

        <section className="space-y-3">
          <h4 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">Customer Details</h4>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
              Name <span className="text-red-600">*</span>
              <input name="name" required defaultValue={customer.name} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
            </label>
            <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
              Mobile <span className="text-red-600">*</span>
              <input name="mobile" required minLength={10} maxLength={10} inputMode="numeric" defaultValue={customer.mobile} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
            </label>
            <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
              Email
              <input name="email" type="email" defaultValue={customer.email ?? ''} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
            </label>
            <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
              Aadhaar last 4
              <input name="aadhaarLast4" minLength={4} maxLength={4} inputMode="numeric" defaultValue={customer.aadhaarLast4 ?? ''} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
            </label>
            <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
              Account status
              <select name="isActive" defaultValue={customer.isActive ? 'true' : 'false'} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20">
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>
          </div>
        </section>

        <section className="space-y-3">
          <h4 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">Address</h4>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700 md:col-span-2">
              Address Line
              <input name="addressLine" defaultValue={customer.addressLine ?? ''} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
            </label>
            <CustomerLocationFields defaultDistrict={customer.district} defaultTaluka={customer.taluka} defaultVillageTown={customer.villageTown} />
            <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
              Pincode
              <input name="pincode" minLength={6} maxLength={6} inputMode="numeric" defaultValue={customer.pincode ?? ''} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
            </label>
          </div>
        </section>

        <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
          Notes
          <textarea name="notes" rows={4} defaultValue={customer.notes ?? ''} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
        </label>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button type="submit" className="rounded-xl border border-blue-600 bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-blue-700 hover:border-blue-700 active:bg-blue-800 cursor-pointer">
            Save Customer
          </button>
          <Link href={`/dashboard/agent/customers/${customer.id}`} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 active:bg-slate-100 cursor-pointer">
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}
