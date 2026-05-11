import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createAgentCustomer } from '@/app/(dashboard)/dashboard/agent/customers/actions';
import { CustomerLocationFields } from '@/components/dashboard/agent/customer-location-fields';
import { getCurrentUser } from '@/lib/auth';

type NewCustomerPageProps = {
  searchParams?: Promise<{
    error?: string;
  }>;
};

export default async function NewAgentCustomerPage({ searchParams }: NewCustomerPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">New Customer</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Create Customer Profile</h3>
        <p className="mt-2 text-sm text-slate-300">Save repeat customer details once and reuse them while starting new service applications.</p>
      </header>

      {resolvedSearchParams?.error ? (
        <p className="rounded-xl border border-red-300/70 bg-red-50 px-4 py-3 text-sm text-red-800">{resolvedSearchParams.error}</p>
      ) : null}

      <form action={createAgentCustomer} className="space-y-5 rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <section>
          <h4 className="text-lg font-semibold text-white">Customer Details</h4>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
              Name
              <input name="name" required placeholder="Customer full name" className="mt-1.5 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300" />
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
              Mobile
              <input name="mobile" required minLength={10} maxLength={10} inputMode="numeric" placeholder="9876543210" className="mt-1.5 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300" />
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
              Email
              <input name="email" type="email" placeholder="Optional email" className="mt-1.5 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300" />
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
              Aadhaar last 4
              <input name="aadhaarLast4" minLength={4} maxLength={4} inputMode="numeric" placeholder="1234" className="mt-1.5 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300" />
            </label>
          </div>
        </section>

        <section>
          <h4 className="text-lg font-semibold text-white">Address</h4>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300 md:col-span-2">
              Address Line
              <input name="addressLine" placeholder="House / building / street" className="mt-1.5 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300" />
            </label>
            <CustomerLocationFields />
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
              Pincode
              <input name="pincode" minLength={6} maxLength={6} inputMode="numeric" placeholder="422001" className="mt-1.5 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300" />
            </label>
          </div>
        </section>

        <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
          Notes
          <textarea name="notes" rows={4} placeholder="Optional customer notes" className="mt-1.5 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300" />
        </label>

        <div className="flex flex-wrap gap-2">
          <button type="submit" className="gov-action-solid rounded-lg px-4 py-2 text-sm font-semibold transition">
            Create Customer
          </button>
          <Link href="/dashboard/agent/customers" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}
