import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { recordAgentLedgerEntry } from '@/app/(dashboard)/dashboard/agent/payment-ledger/actions';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { calculateAgentLedgerTotals, formatLedgerDate, formatLedgerMoney, getLedgerReminderMessage } from '@/lib/agent-ledger';
import { SubmitButton } from '@/components/dashboard/submit-button';

type PageProps = {
  params: Promise<{
    partyId: string;
  }>;
};

function todayValue() {
  return new Date().toISOString().slice(0, 10);
}

export default async function PaymentLedgerDetailPage({ params }: PageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const { partyId } = await params;
  const party = await prisma.agentLedgerParty.findFirst({
    where: {
      id: partyId,
      agentId: user.id,
    },
    include: {
      entries: {
        orderBy: {
          entryDate: 'desc',
        },
      },
    },
  });

  if (!party) {
    notFound();
  }

  const totals = calculateAgentLedgerTotals(party.entries);
  const reminderMessage = getLedgerReminderMessage(party.name, totals.balance, user.upiVpa);
  const reminderUrl = `https://wa.me/91${party.mobile}?text=${encodeURIComponent(reminderMessage)}`;

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-blue-600">Payment Ledger</p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-900">{party.name}</h3>
            <p className="mt-2 text-sm text-slate-600">{party.mobile}</p>
            {party.notes ? <p className="mt-2 text-sm text-slate-500">{party.notes}</p> : null}
          </div>
          {user.upiVpa ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Shop UPI ID</span>
              <p className="mt-0.5 text-xs font-mono font-bold text-emerald-900">{user.upiVpa}</p>
            </div>
          ) : null}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/dashboard/agent/payment-ledger" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            Back to Ledger
          </Link>
          <a href={reminderUrl} target="_blank" rel="noreferrer" className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700 flex items-center gap-2">
            <span>WhatsApp Reminder</span>
          </a>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-500">Total Due</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{formatLedgerMoney(totals.totalDue)}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-500">Total Paid</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-700">{formatLedgerMoney(totals.totalPaid)}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-500">Balance</p>
          <p className="mt-2 text-2xl font-semibold text-rose-700">{formatLedgerMoney(totals.balance)}</p>
        </article>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4">
          <p className="text-xs uppercase tracking-[0.16em] text-blue-600">Add Entry</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-900">Append to this ledger</h4>
        </div>

        <form action={recordAgentLedgerEntry} className="space-y-4">
          <input type="hidden" name="partyId" value={party.id} />
          <input type="hidden" name="redirectTo" value={`/dashboard/agent/payment-ledger/${party.id}`} />
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Customer name</span>
              <input name="name" required defaultValue={party.name} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
            </label>
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Mobile</span>
              <input name="mobile" required minLength={10} maxLength={10} defaultValue={party.mobile} inputMode="numeric" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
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
            <textarea name="notes" rows={3} defaultValue={party.notes ?? ''} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
          </label>
          <SubmitButton idleLabel="Save Entry" pendingLabel="Saving..." className="rounded-xl bg-[#0b3b82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0a326f]" />
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="text-xs uppercase tracking-[0.16em] text-blue-600">History</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-900">Ledger Entries</h4>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {party.entries.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-center text-slate-500" colSpan={5}>
                    No entries recorded yet.
                  </td>
                </tr>
              ) : (
                party.entries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatLedgerDate(entry.entryDate)}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{entry.entryType === 'DUE' ? 'Amount Due' : 'Payment Received'}</td>
                    <td className={`px-4 py-3 font-semibold ${entry.entryType === 'DUE' ? 'text-rose-700' : 'text-emerald-700'}`}>{formatLedgerMoney(entry.amount)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{entry.mode ?? '-'}</td>
                    <td className="px-4 py-3 text-slate-600">{entry.note ?? '-'}</td>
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