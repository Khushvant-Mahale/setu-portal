import { Prisma, type SettlementStatus } from '@prisma/client';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { decimalToNumber } from '@/lib/cyber-agent';
import { prisma } from '@/lib/prisma';
import { withdrawProcessorEarnings } from '@/app/(dashboard)/dashboard/processor/actions';

type EarningsPageProps = {
  searchParams?: Promise<{
    error?: string;
    success?: string;
  }>;
};

function formatCurrency(value: Prisma.Decimal | number | string | null | undefined) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(decimalToNumber(value));
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function statusBadgeClass(status: SettlementStatus) {
  if (status === 'SETTLED') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-800';
  }

  if (status === 'EARNED') {
    return 'border-blue-200 bg-blue-50 text-blue-800';
  }

  if (status === 'CANCELLED') {
    return 'border-rose-200 bg-rose-50 text-rose-800';
  }

  return 'border-amber-200 bg-amber-50 text-amber-800';
}

export default async function ProcessorEarningsPage({ searchParams }: EarningsPageProps) {
  const user = await getCurrentUser();

  if (!user || (user.role !== 'PROCESSOR' && user.role !== 'CYBER_AGENT')) {
    redirect('/login');
  }

  const resolvedParams = await searchParams;
  const errorMsg = resolvedParams?.error;
  const successMsg = resolvedParams?.success;

  // Fetch settlements where the processor matches the processorId, OR the status is PENDING and the application has an active assignment for this processor.
  const settlements = await prisma.applicationSettlement.findMany({
    where: {
      OR: [
        {
          processorId: user.id,
        },
        {
          status: 'PENDING',
          application: {
            assignments: {
              some: {
                processorId: user.id,
                isActive: true,
              },
            },
          },
        },
      ],
    },
    include: {
      application: {
        select: {
          applicationNo: true,
          currentStatus: true,
          completedAt: true,
          applicant: {
            select: {
              name: true,
              phone: true,
            },
          },
          service: {
            select: {
              name: true,
            },
          },
        },
      },
    },
    orderBy: {
      updatedAt: 'desc',
    },
  });

  const totals = settlements.reduce(
    (acc, settlement) => {
      const earning = decimalToNumber(settlement.processorEarning);

      if (settlement.status === 'PENDING') {
        acc.pending += earning;
      }

      if (settlement.status === 'EARNED') {
        acc.earned += earning;
      }

      if (settlement.status === 'SETTLED') {
        acc.settled += earning;
      }

      acc.total += earning;
      return acc;
    },
    { pending: 0, earned: 0, settled: 0, total: 0 },
  );

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0b3b82]">Processor Earnings</p>
        <h3 className="mt-2 text-2xl font-semibold text-slate-950">My Earnings</h3>
        <p className="mt-2 text-sm text-slate-700">
          View application-wise processor earnings and request withdrawals directly to your UPI ID or Bank account.
        </p>
      </header>

      {errorMsg && (
        <div className="rounded-xl border border-rose-300/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          ⚠️ {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl border border-emerald-300/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          ✅ {successMsg}
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Pending earnings', totals.pending, 'bg-amber-50 border-amber-200/80', 'text-amber-800', 'text-amber-900'],
          ['Earned / payable', totals.earned, 'bg-emerald-50 border-emerald-200/80', 'text-emerald-800', 'text-emerald-950'],
          ['Withdrawn', totals.settled, 'bg-blue-50 border-blue-200/80', 'text-blue-800', 'text-blue-900'],
          ['Total assigned earning', totals.total, 'bg-slate-50 border-slate-200/80', 'text-slate-600', 'text-slate-950'],
        ].map(([label, value, cardClass, labelClass, valClass]) => (
          <article key={label as string} className={`rounded-2xl border p-5 shadow-sm transition-all duration-300 hover:shadow-md ${cardClass}`}>
            <p className={`text-xs font-bold uppercase tracking-[0.12em] ${labelClass}`}>{label as string}</p>
            <p className={`mt-2 text-3xl font-bold tracking-tight ${valClass}`}>{formatCurrency(value as number)}</p>
          </article>
        ))}
      </section>

      {totals.earned > 0 && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/20 p-5 shadow-sm space-y-4">
          <div>
            <h4 className="text-lg font-bold text-slate-950 flex items-center gap-2">
              <span>🏦</span> Withdraw Your Earnings
            </h4>
            <p className="text-xs text-slate-700 mt-1">You have a payable balance of {formatCurrency(totals.earned)}. Enter your payout details below to execute your withdrawal request.</p>
          </div>
          <form action={withdrawProcessorEarnings} className="grid gap-4 md:grid-cols-3 items-end">
            <label className="block text-xs font-semibold text-slate-700">
              Withdrawal Method
              <select name="method" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0b3b82] focus:outline-none">
                <option value="UPI">UPI Payout</option>
                <option value="BANK">Bank Transfer</option>
              </select>
            </label>

            <label className="block text-xs font-semibold text-slate-700">
              UPI ID or Bank Account Details
              <input
                name="details"
                required
                placeholder="e.g. processor@upi or Acc: 123456, IFSC: SBIN000123"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0b3b82] focus:outline-none"
              />
            </label>

            <button type="submit" className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 text-sm transition-all duration-300">
              Withdraw {formatCurrency(totals.earned)}
            </button>
          </form>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Earning History</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">Application-wise processor earning</h4>
          <p className="mt-1 text-sm text-slate-600">Register of your settlements and withdrawals.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-100 text-left text-xs uppercase tracking-[0.1em] text-slate-600">
              <tr>
                <th className="px-4 py-3">Application</th>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Earning</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Completed / Updated</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {settlements.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-slate-500" colSpan={7}>
                    No processor earnings have been recorded yet.
                  </td>
                </tr>
              ) : (
                settlements.map((settlement) => (
                  <tr key={settlement.id}>
                    <td className="px-4 py-3 font-medium text-slate-950">{settlement.application.applicationNo}</td>
                    <td className="px-4 py-3">
                      <p>{settlement.application.applicant.name}</p>
                      <p className="text-xs text-slate-500">{settlement.application.applicant.phone ?? 'No mobile number'}</p>
                    </td>
                    <td className="px-4 py-3">{settlement.application.service.name}</td>
                    <td className="px-4 py-3 font-semibold text-slate-950">{formatCurrency(settlement.processorEarning)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(settlement.status)}`}>
                        {settlement.status === 'SETTLED' ? 'WITHDRAWN' : settlement.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {settlement.application.completedAt ? formatDateTime(settlement.application.completedAt) : formatDateTime(settlement.updatedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/processor/assigned/${settlement.application.applicationNo}`}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#0b3b82] transition hover:bg-blue-50"
                      >
                        Open Application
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
