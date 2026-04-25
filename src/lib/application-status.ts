import type { ApplicationStatus } from '@prisma/client';

export const APPLICATION_STATUS_ORDER: ApplicationStatus[] = [
  'DRAFT',
  'SUBMITTED',
  'UNDER_REVIEW',
  'IN_PROCESS',
  'NEED_CORRECTION',
  'CORRECTED',
  'COMPLETED',
  'REJECTED',
];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under Review',
  IN_PROCESS: 'In Process',
  NEED_CORRECTION: 'Need Correction',
  CORRECTED: 'Corrected',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
};

export type ApplicationDisplayState =
  | 'DRAFT'
  | 'UNASSIGNED'
  | 'ASSIGNED'
  | 'UNDER_REVIEW'
  | 'IN_PROCESS'
  | 'NEED_CORRECTION'
  | 'CORRECTED'
  | 'COMPLETED'
  | 'REJECTED';

export const APPLICATION_DISPLAY_STATE_ORDER: ApplicationDisplayState[] = [
  'DRAFT',
  'UNASSIGNED',
  'ASSIGNED',
  'UNDER_REVIEW',
  'IN_PROCESS',
  'NEED_CORRECTION',
  'CORRECTED',
  'COMPLETED',
  'REJECTED',
];

export const APPLICATION_DISPLAY_STATE_LABELS: Record<ApplicationDisplayState, string> = {
  DRAFT: 'Draft',
  UNASSIGNED: 'Unassigned',
  ASSIGNED: 'Assigned',
  UNDER_REVIEW: 'Under Review',
  IN_PROCESS: 'In Process',
  NEED_CORRECTION: 'Need Correction',
  CORRECTED: 'Corrected',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
};

export function getApplicationDisplayState(status: ApplicationStatus, hasActiveAssignment: boolean): ApplicationDisplayState {
  if (status === 'SUBMITTED') {
    return hasActiveAssignment ? 'ASSIGNED' : 'UNASSIGNED';
  }

  return status;
}

export function isApplicationDisplayStateActive(displayState: ApplicationDisplayState) {
  return displayState !== 'COMPLETED' && displayState !== 'REJECTED';
}
