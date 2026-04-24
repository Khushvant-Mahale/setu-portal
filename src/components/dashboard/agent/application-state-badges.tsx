import type { ApplicationStatus } from '@prisma/client';
import { StatusPill } from '@/components/dashboard/agent/status-pill';

type ApplicationPrimaryStateBadgeProps = {
  status: ApplicationStatus;
  hasActiveAssignment: boolean;
};

type ApplicationStateBreakdownProps = {
  status: ApplicationStatus;
  hasActiveAssignment: boolean;
};

function AssignmentStatePill({ hasActiveAssignment, status }: { hasActiveAssignment: boolean; status: ApplicationStatus }) {
  if (status === 'COMPLETED') {
    return <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">Completed</span>;
  }

  if (status === 'REJECTED') {
    return <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-700">Rejected</span>;
  }

  const pillClass = hasActiveAssignment
    ? 'border-emerald-200 bg-emerald-100 text-emerald-700'
    : 'border-amber-200 bg-amber-100 text-amber-800';

  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${pillClass}`}>{hasActiveAssignment ? 'Assigned' : 'Unassigned'}</span>;
}

function getPrimaryState(status: ApplicationStatus, hasActiveAssignment: boolean) {
  if (status === 'SUBMITTED') {
    return {
      label: hasActiveAssignment ? 'Assigned' : 'Unassigned',
      className: hasActiveAssignment
        ? 'border-emerald-200 bg-emerald-100 text-emerald-700'
        : 'border-amber-200 bg-amber-100 text-amber-800',
    };
  }

  if (status === 'UNDER_REVIEW') {
    return {
      label: 'Under Review',
      className: 'border-indigo-200 bg-indigo-100 text-indigo-700',
    };
  }

  if (status === 'NEED_CORRECTION') {
    return {
      label: 'Need Correction',
      className: 'border-amber-200 bg-amber-100 text-amber-800',
    };
  }

  if (status === 'CORRECTED') {
    return {
      label: 'Corrected',
      className: 'border-cyan-200 bg-cyan-100 text-cyan-700',
    };
  }

  if (status === 'COMPLETED') {
    return {
      label: 'Completed',
      className: 'border-emerald-200 bg-emerald-100 text-emerald-700',
    };
  }

  if (status === 'IN_PROCESS') {
    return {
      label: 'In Process',
      className: 'border-violet-200 bg-violet-100 text-violet-700',
    };
  }

  if (status === 'REJECTED') {
    return {
      label: 'Rejected',
      className: 'border-rose-200 bg-rose-100 text-rose-700',
    };
  }

  return {
    label: 'Draft',
    className: 'border-slate-300 bg-slate-100 text-slate-700',
  };
}

export function ApplicationPrimaryStateBadge({ status, hasActiveAssignment }: ApplicationPrimaryStateBadgeProps) {
  const primaryState = getPrimaryState(status, hasActiveAssignment);

  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${primaryState.className}`}>{primaryState.label}</span>;
}

export function ApplicationStateBreakdown({ status, hasActiveAssignment }: ApplicationStateBreakdownProps) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">Workflow Status</p>
        <StatusPill status={status} />
      </div>
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">Assignment State</p>
        <AssignmentStatePill hasActiveAssignment={hasActiveAssignment} status={status} />
      </div>
    </div>
  );
}
