import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SummaryCard } from '@/components/dashboard/agent/summary-card';
import { getCurrentUser } from '@/lib/auth';
import { formatMoney, getAgentCustomers } from '@/lib/cyber-agent';

type CustomersPageProps = {
  searchParams?: Promise<{
    search?: string | string[];
    status?: string | string[];
    payment?: string | string[];
    repeat?: string | string[];
  }>;
};

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function formatDate(date: Date | null) {
  if (!date) {
    return 'No applications';
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
  }).format(date);
}

function MoneySummaryCard({ label, value, tone }: { label: string; value: string; tone: 'paid' | 'pending' }) {
  const toneClass = {
    paid: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    pending: 'border-rose-200 bg-rose-50 text-rose-800',
  }[tone];

  return (
    <article className={`rounded-2xl border p-5 ${toneClass}`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em]">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </article>
  );
}

export default async function CyberAgentCustomersPage({ searchParams }: CustomersPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const search = firstValue(resolvedSearchParams?.search) ?? '';
  const status = firstValue(resolvedSearchParams?.status) ?? '';
  const payment = firstValue(resolvedSearchParams?.payment) ?? '';
  const repeat = firstValue(resolvedSearchParams?.repeat) ?? '';

  const data = await getAgentCustomers(user.id, {
    search,
    status,
    payment,
    repeat,
  });

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Customer Registry</p>
            <h3 className="mt-2 text-2xl font-semibold text-white">Cyber Agent Customer Management</h3>
            <p className="mt-2 text-sm text-slate-300">Manage repeat customers, application history, and simple payment collection records.</p>
          </div>
          <Link href="/dashboard/agent/customers/new" className="gov-action-solid rounded-lg px-4 py-2 text-sm font-semibold transition">
            Add Customer
          </Link>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total customers" value={data.metrics.totalCustomers} />
        <SummaryCard label="Active customers" value={data.metrics.activeCustomers} />
        <SummaryCard label="Repeat customers" value={data.metrics.repeatCustomers} />
        <SummaryCard label="Pending payment customers" value={data.metrics.pendingPaymentCustomers} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <MoneySummaryCard label="Amount paid" value={formatMoney(data.metrics.totalCollected)} tone="paid" />
        <MoneySummaryCard label="Pending amount" value={formatMoney(data.metrics.pendingAmount)} tone={data.metrics.pendingAmount > 0 ? 'pending' : 'paid'} />
      </div>

      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <form method="get" className="grid gap-3 lg:grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr_auto]">
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
            Search
            <input
              name="search"
              defaultValue={search}
              placeholder="Name, mobile, email, Aadhaar last 4"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-300"
            />
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
            Status
            <select name="status" defaultValue={status} className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-300">
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
            Payment
            <select name="payment" defaultValue={payment} className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-300">
              <option value="">All</option>
              <option value="pending">Pending payment</option>
            </select>
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
            Customer type
            <select name="repeat" defaultValue={repeat} className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-300">
              <option value="">All</option>
              <option value="true">Repeat customers</option>
            </select>
          </label>

          <div className="flex items-end gap-2">
            <button type="submit" className="gov-action-solid rounded-xl px-4 py-2.5 text-sm font-semibold transition">
              Apply
            </button>
            <Link href="/dashboard/agent/customers" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
              Reset
            </Link>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
        <div className="border-b border-white/10 px-5 py-4">
          <h4 className="text-lg font-semibold text-white">Customer Registry</h4>
          <p className="mt-1 text-sm text-slate-400">Customers are private to your cyber agent account.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10 text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Applications</th>
                <th className="px-4 py-3">Amount Paid</th>
                <th className="px-4 py-3">Pending</th>
                <th className="px-4 py-3">Last Application</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {data.customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-slate-400">
                    No customers found. Add a customer or adjust filters.
                  </td>
                </tr>
              ) : (
                data.customers.map((customer) => (
                  <tr key={customer.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-100">{customer.name}</p>
                      <p className="text-xs text-slate-400">{customer.mobile}</p>
                      {!customer.isActive ? <span className="mt-1 inline-flex rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">Inactive</span> : null}
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {[customer.villageTown, customer.taluka, customer.district].filter(Boolean).join(', ') || 'Not recorded'}
                    </td>
                    <td className="px-4 py-3">
                      <p>{customer.totalApplications} total</p>
                      <p className="text-xs text-slate-400">{customer.pendingApplications} active</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">{formatMoney(customer.totalCollected)}</td>
                    <td className={`px-4 py-3 font-semibold ${customer.pendingAmount > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{formatMoney(customer.pendingAmount)}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{formatDate(customer.lastApplicationAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Link href={`/dashboard/agent/customers/${customer.id}`} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
                          View
                        </Link>
                        <Link href={`/dashboard/agent/customers/${customer.id}/edit`} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
                          Edit
                        </Link>
                        <Link href={`/dashboard/agent/new?customerId=${customer.id}`} className="gov-action-solid rounded-lg px-3 py-1.5 text-xs font-semibold transition">
                          New Application
                        </Link>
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
