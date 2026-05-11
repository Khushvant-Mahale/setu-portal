import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getActiveServicePricingRows } from '@/lib/pricing';

function formatMoney(value: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);
}

export default async function AgentServiceFeesPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const rows = await getActiveServicePricingRows();

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Service Fees</p>
        <h3 className="mt-2 text-2xl font-semibold text-slate-950">Fee & Charges Table</h3>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
          View official government fee and service charge separately for clear customer communication.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/dashboard/agent"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Official Fee</th>
                <th className="px-4 py-3">Service Charge</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-800">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-slate-600">
                    No active pricing rows configured yet. Ask Admin to configure the service fee table.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-950">{row.serviceName}</div>
                      {row.service?.code ? <div className="mt-1 text-xs text-slate-500">{row.service.code}</div> : null}
                    </td>
                    <td className="px-4 py-3">{formatMoney(row.officialFee)}</td>
                    <td className="px-4 py-3">{formatMoney(row.serviceCharge)}</td>
                    <td className="px-4 py-3 font-semibold text-slate-950">{formatMoney(row.totalPrice)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{row.notes ?? '-'}</td>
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

