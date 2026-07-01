import Link from 'next/link';
import { redirect } from 'next/navigation';
import { recordAgentLedgerEntry } from '@/app/(dashboard)/dashboard/agent/payment-ledger/actions';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { calculateAgentLedgerTotals, formatLedgerDate, formatLedgerMoney } from '@/lib/agent-ledger';
import { SubmitButton } from '@/components/dashboard/submit-button';

function todayValue() {
  return new Date().toISOString().slice(0, 10);
}

function getShortDate(date: Date | null) {
  return date ? formatLedgerDate(date) : '-';
}

export default async function PaymentLedgerPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const parties = await prisma.agentLedgerParty.findMany({
    where: {
      agentId: user.id,
    },
    include: {
      entries: {
        orderBy: {
          entryDate: 'desc',
        },
      },
    },
    orderBy: {
      updatedAt: 'desc',
    },
  });

  const rows = parties.map((party) => {
    const totals = calculateAgentLedgerTotals(party.entries);
    const lastEntryDate = party.entries[0]?.entryDate ?? null;

    return {
      ...party,
      ...totals,
      lastEntryDate,
    };
  });

  const totalDue = rows.reduce((sum, party) => sum + party.totalDue, 0);
  const totalPaid = rows.reduce((sum, party) => sum + party.totalPaid, 0);
  const netBalance = totalDue - totalPaid;
  const partiesWithPendingBalance = rows.filter((party) => party.balance > 0).length;

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white p-6 shadow-sm border-t-4 border-t-blue-600">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Cyber Agent Financial Module</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-950">KhataBook (Payment Ledger)</h3>
        <p className="mt-2 text-sm text-slate-700 font-medium max-w-2xl">Track customer-wise dues, partial payments, and balances in a digital KhataBook. Connected directly to Customer Profiles.</p>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-500">Total Due</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{formatLedgerMoney(totalDue)}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-500">Total Paid</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-700">{formatLedgerMoney(totalPaid)}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-500">Net Balance</p>
          <p className="mt-2 text-2xl font-semibold text-rose-700">{formatLedgerMoney(netBalance)}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-500">Parties With Pending Balance</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{partiesWithPendingBalance}</p>
        </article>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4">
          <p className="text-xs uppercase tracking-[0.16em] text-blue-600">Add Entry</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-900">Record Due or Payment</h4>
        </div>

        <form action={recordAgentLedgerEntry} className="space-y-4">
          <input type="hidden" name="redirectTo" value="/dashboard/agent/payment-ledger" />
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Customer name</span>
              <input name="name" required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
            </label>
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Mobile</span>
              <input name="mobile" required minLength={10} maxLength={10} inputMode="numeric" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
            </label>
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Entry type</span>
              <select name="entryType" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                <option value="DUE">Amount Due</option>
                <option value="PAYMENT">Payment Received</option>
              </select>
            </label>
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Amount</span>
              <input name="amount" type="number" min="0" step="0.01" required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
            </label>
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Mode</span>
              <select name="mode" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                <option value="">Optional</option>
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CARD">Card</option>
                <option value="OTHER">Other</option>
              </select>
            </label>
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Date</span>
              <input name="entryDate" type="date" defaultValue={todayValue()} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
            </label>
          </div>
          <label className="block text-xs text-slate-700">
            <span className="mb-1 block uppercase tracking-[0.08em]">Note</span>
            <textarea name="notes" rows={3} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
          </label>
          <SubmitButton idleLabel="Save Entry" pendingLabel="Saving..." className="rounded-xl bg-[#0b3b82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0a326f]" />
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="text-xs uppercase tracking-[0.16em] text-blue-600">Ledger Parties</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-900">Customer Wise Ledger</h4>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Mobile</th>
                <th className="px-4 py-3">Total Due</th>
                <th className="px-4 py-3">Total Paid</th>
                <th className="px-4 py-3">Balance</th>
                <th className="px-4 py-3">Last Entry</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {rows.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-center text-slate-500" colSpan={7}>
                    No ledger parties yet. Record the first due or payment above.
                  </td>
                </tr>
              ) : (
                rows.map((party) => (
                  <tr key={party.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{party.name}</td>
                    <td className="px-4 py-3">{party.mobile}</td>
                    <td className="px-4 py-3">{formatLedgerMoney(party.totalDue)}</td>
                    <td className="px-4 py-3">{formatLedgerMoney(party.totalPaid)}</td>
                    <td className={`px-4 py-3 font-semibold ${party.balance > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{formatLedgerMoney(party.balance)}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{getShortDate(party.lastEntryDate)}</td>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/agent/payment-ledger/${party.id}`} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
                        Open Ledger
                      </Link>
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