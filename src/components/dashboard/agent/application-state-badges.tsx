import type { ApplicationStatus } from '@prisma/client';
import {
  APPLICATION_DISPLAY_STATE_LABELS,
  getApplicationDisplayState,
} from '@/lib/application-status';

type ApplicationPrimaryStateBadgeProps = {
  status: ApplicationStatus;
  hasActiveAssignment: boolean;
};

type ApplicationStateBreakdownProps = {
  status: ApplicationStatus;
  hasActiveAssignment: boolean;
};

function getDisplayStateMeta(status: ApplicationStatus, hasActiveAssignment: boolean) {
  const displayState = getApplicationDisplayState(status, hasActiveAssignment);

  const classNameByState = {
    DRAFT: 'border-slate-300 bg-slate-100 text-slate-700',
    UNASSIGNED: 'border-amber-300 bg-amber-100 text-amber-900',
    ASSIGNED: 'border-sky-300 bg-sky-100 text-sky-900',
    UNDER_REVIEW: 'border-indigo-300 bg-indigo-100 text-indigo-900',
    IN_PROCESS: 'border-violet-300 bg-violet-100 text-violet-900',
    NEED_CORRECTION: 'border-amber-300 bg-amber-100 text-amber-900',
    CORRECTED: 'border-cyan-300 bg-cyan-100 text-cyan-900',
    DELIVERED_PENDING_REVIEW: 'border-sky-300 bg-sky-100 text-sky-900',
    COMPLETED: 'border-emerald-300 bg-emerald-100 text-emerald-900',
    REJECTED: 'border-rose-300 bg-rose-100 text-rose-900',
    WITHDRAWN: 'border-slate-400 bg-slate-200 text-slate-800',
    DISPUTED: 'border-purple-300 bg-purple-100 text-purple-900',
  } as const;

  return {
    displayState,
    label: APPLICATION_DISPLAY_STATE_LABELS[displayState],
    className: classNameByState[displayState],
  };
}

export function ApplicationPrimaryStateBadge({ status, hasActiveAssignment }: ApplicationPrimaryStateBadgeProps) {
  const primaryState = getDisplayStateMeta(status, hasActiveAssignment);

  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${primaryState.className}`}>{primaryState.label}</span>;
}

export function ApplicationStateBreakdown({ status, hasActiveAssignment }: ApplicationStateBreakdownProps) {
  const primaryState = getDisplayStateMeta(status, hasActiveAssignment);

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">Current State</p>
        <ApplicationPrimaryStateBadge status={status} hasActiveAssignment={hasActiveAssignment} />
      </div>
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
          {primaryState.displayState === 'ASSIGNED' || primaryState.displayState === 'UNASSIGNED' ? 'Workflow Status' : 'Application Flow'}
        </p>
        <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-200">
          {primaryState.displayState === 'ASSIGNED' || primaryState.displayState === 'UNASSIGNED' ? 'Submitted' : primaryState.label}
        </span>
      </div>
    </div>
  );
}
