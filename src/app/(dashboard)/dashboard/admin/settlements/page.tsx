import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { SettlementStatus } from '@prisma/client';
import { markApplicationSettlementSettled } from '@/app/(dashboard)/dashboard/admin/actions';
import { getCurrentUser } from '@/lib/auth';
import { decimalToNumber, formatMoney } from '@/lib/cyber-agent';
import { prisma } from '@/lib/prisma';
import { RefreshButton } from '@/components/dashboard/refresh-button';

type SettlementsPageProps = {
  searchParams?: Promise<{
    status?: string;
  }>;
};

const STATUS_OPTIONS: SettlementStatus[] = ['PENDING', 'EARNED', 'SETTLED', 'CANCELLED'];

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function statusClass(status: SettlementStatus) {
  switch (status) {
    case 'EARNED':
      return 'border-blue-200 bg-blue-50 text-[#0b3b82]';
    case 'SETTLED':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'CANCELLED':
      return 'border-rose-200 bg-rose-50 text-rose-800';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-800';
  }
}

export default async function AdminSettlementsPage({ searchParams }: SettlementsPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const status = STATUS_OPTIONS.includes(resolvedSearchParams?.status as SettlementStatus) ? (resolvedSearchParams?.status as SettlementStatus) : undefined;

  const [settlements, summary] = await Promise.all([
    prisma.applicationSettlement.findMany({
      where: status ? { status } : undefined,
      include: {
        application: {
          select: {
            applicationNo: true,
            service: {
              select: {
                name: true,
              },
            },
            applicant: {
              select: {
                name: true,
                phone: true,
              },
            },
            assignments: {
              where: {
                isActive: false,
              },
              orderBy: {
                assignedAt: 'desc',
              },
              take: 1,
              include: {
                processor: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 100,
    }),
    prisma.applicationSettlement.groupBy({
      by: ['status'],
      _count: {
        _all: true,
      },
      _sum: {
        totalServiceFee: true,
        adminCut: true,
        processorEarning: true,
        agentMargin: true,
      },
    }),
  ]);

  const summaryMap = new Map(summary.map((item) => [item.status, item]));
  const totals = summary.reduce(
    (accumulator, item) => {
      const totalFee = decimalToNumber(item._sum.totalServiceFee);
      const adminCut = decimalToNumber(item._sum.adminCut);
      const processorEarning = decimalToNumber(item._sum.processorEarning);
      const agentMargin = decimalToNumber(item._sum.agentMargin);

      accumulator.totalCollected += totalFee;
      accumulator.adminCut += adminCut;
      accumulator.processorPayable += item.status === 'EARNED' ? processorEarning : 0;
      accumulator.alreadySettled += item.status === 'SETTLED' ? processorEarning : 0;
      accumulator.pendingSettlement += item.status === 'PENDING' || item.status === 'EARNED' ? processorEarning : 0;
      accumulator.agentMargin += agentMargin;
      return accumulator;
    },
    {
      totalCollected: 0,
      adminCut: 0,
      processorPayable: 0,
      alreadySettled: 0,
      pendingSettlement: 0,
      agentMargin: 0,
    },
  );
  const participantIds = Array.from(
    new Set(settlements.flatMap((settlement) => [settlement.agentId, settlement.processorId]).filter((id): id is string => Boolean(id))),
  );
  const participants = participantIds.length
    ? await prisma.user.findMany({
        where: {
          id: {
            in: participantIds,
          },
        },
        select: {
          id: true,
          name: true,
          role: true,
          phone: true,
        },
      })
    : [];
  const participantById = new Map(participants.map((participant) => [participant.id, participant]));

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Admin Settlements</p>
          <h3 className="mt-2 text-2xl font-semibold text-slate-950">Application Settlement Register</h3>
          <p className="mt-2 text-sm text-slate-600">Track wallet-funded service fees, platform/admin cut, and processor earnings. Processor payout remains manual.</p>
        </div>
        <RefreshButton variant="section" />
      </header>

      <div className="grid gap-3 md:grid-cols-5">
        {[
          ['Total collected', totals.totalCollected],
          ['Admin cut', totals.adminCut],
          ['Processor payable', totals.processorPayable],
          ['Already settled', totals.alreadySettled],
          ['Pending settlement', totals.pendingSettlement],
        ].map(([label, value]) => (
          <article key={label} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
            <p className="mt-2 text-xl font-semibold text-slate-950">{formatMoney(value as number)}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        {STATUS_OPTIONS.map((option) => {
          const item = summaryMap.get(option);
          return (
            <article key={option} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{option}</p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">{item?._count._all ?? 0}</p>
              <p className="mt-1 text-xs text-slate-500">Processor: {formatMoney(decimalToNumber(item?._sum.processorEarning))}</p>
            </article>
          );
        })}
      </div>

      <form className="rounded-2xl border border-slate-200 bg-white p-4">
        <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
          Settlement Status
          <select name="status" defaultValue={status ?? ''} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 md:max-w-xs">
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="mt-3 rounded-lg bg-[#0b3b82] px-4 py-2 text-sm font-semibold !text-white">
          Apply Filter
        </button>
      </form>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
              <tr>
                <th className="px-4 py-3">Application</th>
                <th className="px-4 py-3">Agent</th>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Processor</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Total Fee</th>
                <th className="px-4 py-3">Admin Cut</th>
                <th className="px-4 py-3">Processor Earning</th>
                <th className="px-4 py-3">Agent Margin</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Manual Payout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {settlements.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-6 text-center text-slate-500">
                    No settlement records found.
                  </td>
                </tr>
              ) : (
                settlements.map((settlement) => {
                  const agent = participantById.get(settlement.agentId);
                  const processor = settlement.processorId ? participantById.get(settlement.processorId) : null;

                  return (
                    <tr key={settlement.id}>
                      <td className="px-4 py-3">
                        <Link href={`/dashboard/admin/applications/${settlement.application.applicationNo}`} className="font-semibold text-[#0b3b82] hover:underline">
                          {settlement.application.applicationNo}
                        </Link>
                        <p className="text-xs text-slate-500">{settlement.application.service.name}</p>
                      </td>
                      <td className="px-4 py-3">
                        {agent?.name ?? 'Cyber Agent'}
                        <p className="text-xs text-slate-500">{agent?.phone ?? settlement.agentId}</p>
                      </td>
                      <td className="px-4 py-3">
                        {settlement.application.applicant.name}
                        <p className="text-xs text-slate-500">{settlement.application.applicant.phone ?? 'No mobile'}</p>
                      </td>
                      <td className="px-4 py-3">
                        {processor?.name ?? 'Not earned yet'}
                        <p className="text-xs text-slate-500">{processor?.phone ?? 'Manual payout pending after completion'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(settlement.status)}`}>{settlement.status}</span>
                      </td>
                      <td className="px-4 py-3 font-semibold">{formatMoney(decimalToNumber(settlement.totalServiceFee))}</td>
                      <td className="px-4 py-3 text-emerald-700">{formatMoney(decimalToNumber(settlement.adminCut))}</td>
                      <td className="px-4 py-3 text-[#0b3b82]">{formatMoney(decimalToNumber(settlement.processorEarning))}</td>
                      <td className="px-4 py-3">{formatMoney(decimalToNumber(settlement.agentMargin))}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(settlement.createdAt)}</td>
                      <td className="px-4 py-3">
                        {settlement.status === 'EARNED' ? (
                          <form action={markApplicationSettlementSettled} className="min-w-52 space-y-2">
                            <input type="hidden" name="settlementId" value={settlement.id} />
                            <input type="hidden" name="redirectTo" value={`/dashboard/admin/settlements${status ? `?status=${status}` : ''}`} />
                            <select name="payoutMethod" defaultValue="UPI" className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900">
                              <option value="UPI">UPI</option>
                              <option value="BANK">Bank</option>
                              <option value="CASH">Cash</option>
                              <option value="OTHER">Other</option>
                            </select>
                            <input name="payoutReference" placeholder="Reference optional" className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900" />
                            <input name="settlementNote" placeholder="Note optional" className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900" />
                            <button type="submit" className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white">
                              Mark as Settled
                            </button>
                          </form>
                        ) : settlement.status === 'SETTLED' ? (
                          <div className="text-xs text-emerald-800">
                            <p className="font-semibold">Settled</p>
                            <p>{settlement.payoutMethod ?? 'Manual'}</p>
                            {settlement.payoutReference ? <p>{settlement.payoutReference}</p> : null}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">Available after earning</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
