import type { ApplicationStatus } from '@prisma/client';
import { APPLICATION_STATUS_LABELS } from '@/lib/application-status';

const STATUS_CLASS: Record<ApplicationStatus, string> = {
  DRAFT: 'border-slate-300 bg-slate-100 text-slate-700',
  SUBMITTED: 'border-blue-200 bg-blue-100 text-blue-700',
  UNASSIGNED: 'border-gray-300 bg-gray-100 text-gray-700',
  ASSIGNED: 'border-teal-200 bg-teal-100 text-teal-700',
  UNDER_REVIEW: 'border-indigo-200 bg-indigo-100 text-indigo-700',
  IN_PROCESS: 'border-violet-200 bg-violet-100 text-violet-700',
  NEED_CORRECTION: 'border-amber-200 bg-amber-100 text-amber-800',
  CORRECTED: 'border-cyan-200 bg-cyan-100 text-cyan-700',
  DELIVERED_PENDING_REVIEW: 'border-sky-200 bg-sky-100 text-sky-800',
  COMPLETED: 'border-emerald-200 bg-emerald-100 text-emerald-700',
  REJECTED: 'border-rose-200 bg-rose-100 text-rose-700',
  WITHDRAWN: 'border-slate-400 bg-slate-200 text-slate-800',
  DISPUTED: 'border-purple-200 bg-purple-100 text-purple-800',
};

type StatusPillProps = {
  status: ApplicationStatus;
};

export function StatusPill({ status }: StatusPillProps) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_CLASS[status]}`}>
      {APPLICATION_STATUS_LABELS[status]}
    </span>
  );
}
