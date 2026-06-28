import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { SettlementStatus } from '@prisma/client';
import { markApplicationSettlementSettled, resolveAdminDispute } from '@/app/(dashboard)/dashboard/admin/actions';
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

function extractDisputeDetails(remarks: string | null) {
  if (!remarks) return { category: 'Dispute', notes: 'No notes provided' };
  const match = remarks.match(/\[FILE ISSUE - ADMIN DISPUTE\] Category: (.*?)\. Notes: (.*)/);
  if (match) {
    return { category: match[1], notes: match[2] };
  }
  return { category: 'Dispute', notes: remarks };
}

export default async function AdminSettlementsPage({ searchParams }: SettlementsPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const status = STATUS_OPTIONS.includes(resolvedSearchParams?.status as SettlementStatus) ? (resolvedSearchParams?.status as SettlementStatus) : undefined;

  const [settlements, summary, disputes] = await Promise.all([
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
    prisma.applicationSettlement.findMany({
      where: {
        application: {
          currentStatus: 'DISPUTED',
        },
      },
      include: {
        application: {
          include: {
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
            submittedBy: {
              select: {
                name: true,
                phone: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    }),
  ]);

  const totals = summary.reduce(
    (accumulator, item) => {
      const totalFee = decimalToNumber(item._sum.totalServiceFee);
      const adminCut = decimalToNumber(item._sum.adminCut);
      const processorEarning = decimalToNumber(item._sum.processorEarning);

      if (item.status === 'PENDING') {
        accumulator.escrowLocked += totalFee;
      }
      if (item.status === 'EARNED' || item.status === 'SETTLED') {
        accumulator.adminEarnings += adminCut;
      }
      if (item.status === 'EARNED') {
        accumulator.processorPayable += processorEarning;
      }
      if (item.status === 'SETTLED') {
        accumulator.processorSettled += processorEarning;
      }
      return accumulator;
    },
    {
      escrowLocked: 0,
      adminEarnings: 0,
      processorPayable: 0,
      processorSettled: 0,
    },
  );

  const participantIds = Array.from(
    new Set(
      [...settlements, ...disputes]
        .flatMap((settlement) => [settlement.agentId, settlement.processorId])
        .filter((id): id is string => Boolean(id))
    )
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
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Admin Settlements</p>
          <h3 className="mt-2 text-2xl font-semibold text-slate-950">Application Settlement Register</h3>
          <p className="mt-2 text-sm text-slate-600">Track escrow-locked service fees, platform admin cut, and processor payouts.</p>
        </div>
        <RefreshButton variant="section" />
      </header>

      {/* Simplified Colored Earning Cards */}
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
        <article className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-amber-800">Total Locked in Escrow</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-amber-900">{formatMoney(totals.escrowLocked)}</p>
          <p className="mt-1 text-xs text-amber-600">Pending completions</p>
        </article>
        <article className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-indigo-800">Total Admin Earnings</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-indigo-900">{formatMoney(totals.adminEarnings)}</p>
          <p className="mt-1 text-xs text-indigo-600">Admin platform cuts</p>
        </article>
        <article className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-800">Processor Balance (Payable)</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-900">{formatMoney(totals.processorPayable)}</p>
          <p className="mt-1 text-xs text-emerald-600">Earned, waiting payout</p>
        </article>
        <article className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-blue-800">Already Settled</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-blue-900">{formatMoney(totals.processorSettled)}</p>
          <p className="mt-1 text-xs text-blue-600">Paid out to processors</p>
        </article>
      </div>

      {/* Disputes and Arbitration Section */}
      {disputes.length > 0 && (
        <section className="space-y-4 rounded-2xl border border-rose-200 bg-rose-50/20 p-5 shadow-sm">
          <div>
            <h4 className="text-lg font-bold text-rose-950 flex items-center gap-2">
              <span>🚨</span> Active Escrow Disputes & Arbitration ({disputes.length})
            </h4>
            <p className="text-xs text-rose-800 mt-1">Cyber Agents have flagged these tasks for admin review. You must decide whether to refund the agent or release the funds to the processor.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {disputes.map((dispute) => {
              const details = extractDisputeDetails(dispute.application.remarks);
              const agent = participantById.get(dispute.agentId);
              const processor = dispute.processorId ? participantById.get(dispute.processorId) : null;

              return (
                <article key={dispute.id} className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                        Disputed Category: {details.category}
                      </span>
                      <h5 className="mt-2 text-md font-semibold text-slate-900">{dispute.application.applicationNo}</h5>
                      <p className="text-xs text-slate-600">{dispute.application.service.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-600 font-medium">Locked Escrow</p>
                      <p className="text-lg font-bold text-rose-900">{formatMoney(decimalToNumber(dispute.totalServiceFee))}</p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 text-xs space-y-1">
                    <p className="text-slate-800 font-semibold">Agent Grievance Details:</p>
                    <p className="text-slate-600 italic">&ldquo;{details.notes}&rdquo;</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs text-slate-700">
                    <div>
                      <p className="font-semibold text-slate-900">Cyber Agent</p>
                      <p>{agent?.name ?? 'Cyber Agent'}</p>
                      <p className="text-slate-500">{agent?.phone ?? 'N/A'}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">Processor</p>
                      <p>{processor?.name ?? 'Not assigned'}</p>
                      <p className="text-slate-500">{processor?.phone ?? 'N/A'}</p>
                    </div>
                  </div>

                  <form action={resolveAdminDispute} className="space-y-3 pt-2 border-t border-slate-200">
                    <input type="hidden" name="settlementId" value={dispute.id} />
                    <input type="hidden" name="redirectTo" value="/dashboard/admin/settlements" />
                    
                    <label className="block text-xs font-semibold text-slate-700">
                      Arbitration Note
                      <input 
                        name="note" 
                        required
                        placeholder="Provide details for audit logs..." 
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-rose-500 focus:outline-none"
                      />
                    </label>

                    <div className="flex gap-2">
                      <button 
                        type="submit" 
                        name="resolution" 
                        value="REFUND_AGENT"
                        className="flex-1 rounded-lg bg-rose-600 py-2 text-xs font-bold text-white transition hover:bg-rose-700"
                      >
                        ↩️ Refund Agent
                      </button>
                      <button 
                        type="submit" 
                        name="resolution" 
                        value="PAYOUT_PROCESSOR"
                        className="flex-1 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                      >
                        💰 Release to Processor
                      </button>
                    </div>
                  </form>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Settlement Filter */}
      <form className="rounded-2xl border border-slate-200 bg-white p-4">
        <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
          Settlement Status
          <select name="status" defaultValue={status ?? ''} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 md:max-w-xs">
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option === 'SETTLED' ? 'WITHDRAWN' : option}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="mt-3 rounded-lg bg-[#0b3b82] px-4 py-2 text-sm font-semibold !text-white">
          Apply Filter
        </button>
      </form>

      {/* Settlements Table */}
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
                        <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(settlement.status)}`}>
                          {settlement.status === 'SETTLED' ? 'WITHDRAWN' : settlement.status}
                        </span>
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
