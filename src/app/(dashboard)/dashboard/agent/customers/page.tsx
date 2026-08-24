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
      <header className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white p-6 shadow-sm border-t-4 border-t-blue-600 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Customer Relationship Desk</p>
          <h3 className="mt-1 text-2xl font-bold text-slate-950">Customer Profiles & Ledgers</h3>
          <p className="mt-1 text-sm text-slate-700 font-medium">Manage citizen contacts, track repeat applications, and monitor payment ledger statuses.</p>
        </div>
        <Link href="/dashboard/agent/customers/new" className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 shrink-0 w-fit">
          + Add Customer Profile
        </Link>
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

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <form method="get" className="grid gap-3 lg:grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr_auto]">
          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            Search
            <input
              name="search"
              defaultValue={search}
              placeholder="Name, mobile, email, Aadhaar last 4"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white transition"
            />
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            Status
            <select name="status" defaultValue={status} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition">
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            Payment
            <select name="payment" defaultValue={payment} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition">
              <option value="">All</option>
              <option value="pending">Pending payment</option>
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            Customer type
            <select name="repeat" defaultValue={repeat} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition">
              <option value="">All</option>
              <option value="true">Repeat customers</option>
            </select>
          </label>

          <div className="flex items-end gap-2">
            <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
              Apply
            </button>
            <Link href="/dashboard/agent/customers" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
              Reset
            </Link>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-lg font-bold text-slate-900">Customer Registry</h4>
            <p className="mt-0.5 text-sm text-slate-600">Customers are private to your cyber agent account.</p>
          </div>
          <Link
            href="/dashboard/agent/customers/simplified"
            target="_blank"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <svg className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            Open Full Window
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr className="text-left text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Applications</th>
                <th className="px-4 py-3">Amount Paid</th>
                <th className="px-4 py-3">Pending</th>
                <th className="px-4 py-3">Last Application</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 bg-white">
              {data.customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-slate-500 text-center font-medium">
                    No customers found. Add a customer or adjust filters.
                  </td>
                </tr>
              ) : (
                data.customers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{customer.name}</p>
                      <p className="text-xs text-slate-500 font-medium">{customer.mobile}</p>
                      {!customer.isActive ? <span className="mt-1 inline-flex rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">Inactive</span> : null}
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium">
                      {[customer.villageTown, customer.taluka, customer.district].filter(Boolean).join(', ') || 'Not recorded'}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{customer.totalApplications} total</p>
                      <p className="text-xs text-slate-500 font-medium">{customer.pendingApplications} active</p>
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-600">{formatMoney(customer.totalCollected)}</td>
                    <td className={`px-4 py-3 font-bold ${customer.pendingAmount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{formatMoney(customer.pendingAmount)}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-500">{formatDate(customer.lastApplicationAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Link href={`/dashboard/agent/customers/${customer.id}`} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 shadow-sm">
                          View
                        </Link>
                        <Link href={`/dashboard/agent/customers/${customer.id}/edit`} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 shadow-sm">
                          Edit
                        </Link>
                        <Link href={`/dashboard/agent/new?customerId=${customer.id}`} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700 shadow-sm">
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
