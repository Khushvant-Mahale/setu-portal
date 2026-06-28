import { Prisma, type SettlementStatus } from '@prisma/client';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { decimalToNumber } from '@/lib/cyber-agent';
import { prisma } from '@/lib/prisma';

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

export default async function ProcessorEarningsPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'PROCESSOR') {
    redirect('/login');
  }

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
          View application-wise processor earnings. Payouts are marked manually by the admin after offline settlement.
        </p>
      </header>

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

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Earning History</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">Application-wise processor earning</h4>
          <p className="mt-1 text-sm text-slate-600">This is a view-only register. Processor payouts remain manual.</p>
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
