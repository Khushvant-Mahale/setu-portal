import { redirect } from 'next/navigation';
import Link from 'next/link';
import { WalletRechargeButton } from '@/components/dashboard/agent/wallet-recharge-button';
import { getCurrentUser } from '@/lib/auth';
import { decimalToNumber, formatMoney } from '@/lib/cyber-agent';
import { getAgentWalletDashboard, isRazorpayWalletConfigured } from '@/lib/agent-wallet';

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function statusBadgeClass(status: string) {
  switch (status) {
    case 'SUCCESS':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'FAILED':
      return 'border-rose-200 bg-rose-50 text-rose-800';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-800';
  }
}

function typeClass(type: string) {
  return type === 'CREDIT' ? 'text-emerald-700' : 'text-rose-700';
}

export default async function CyberAgentWalletPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const data = await getAgentWalletDashboard(user.id);
  const isConfigured = isRazorpayWalletConfigured();

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-white p-6 shadow-sm border-t-4 border-t-emerald-600">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">Cyber Agent Wallet</p>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-2xl font-bold text-slate-950">Wallet Balance & Top-Up</h3>
            <p className="mt-2 text-sm text-slate-700 font-medium max-w-2xl">Recharge online through Razorpay. Paid application submissions deduct from this wallet balance seamlessly.</p>
          </div>
          <Link href="/dashboard/agent/payment-ledger" className="rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-bold text-emerald-900 shadow-xs transition hover:bg-emerald-50">
            Customer Hisab Ledger
          </Link>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <article className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-800">Current Balance</p>
          <p className="mt-3 text-4xl font-semibold text-emerald-950">{formatMoney(decimalToNumber(data.wallet.balance))}</p>
          <p className="mt-3 text-sm text-emerald-900">Wallet debit happens only when a Cyber Agent submits a paid service application.</p>
        </article>

        {isConfigured ? (
          <WalletRechargeButton />
        ) : (
          <article className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">Online recharge unavailable</p>
            <h4 className="mt-2 text-xl font-semibold text-amber-950">Razorpay keys are not configured</h4>
            <p className="mt-2 text-sm text-amber-900">Set Razorpay environment variables to enable wallet recharge. The wallet page will not crash while keys are missing.</p>
          </article>
        )}
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0b3b82]">Wallet Transactions</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">Recent activity</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {data.transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No wallet transactions yet.
                  </td>
                </tr>
              ) : (
                data.transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(transaction.createdAt)}</td>
                    <td className="px-4 py-3 font-semibold">{transaction.type}</td>
                    <td className="px-4 py-3">{transaction.source.replaceAll('_', ' ')}</td>
                    <td className={`px-4 py-3 font-semibold ${typeClass(transaction.type)}`}>
                      {transaction.type === 'CREDIT' ? '+' : '-'}{formatMoney(decimalToNumber(transaction.amount))}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(transaction.status)}`}>{transaction.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      {transaction.application ? (
                        <Link href={`/dashboard/agent/applications/${transaction.application.applicationNo}`} className="font-semibold text-[#0b3b82] hover:underline">
                          {transaction.application.applicationNo}
                        </Link>
                      ) : (
                        <span className="text-slate-500">{transaction.razorpayPaymentId ?? transaction.razorpayOrderId ?? '-'}</span>
                      )}
                      {transaction.description ? <p className="mt-1 max-w-md text-xs text-slate-500">{transaction.description}</p> : null}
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
