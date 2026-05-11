import type { ApplicationStatus } from '@prisma/client';

export const APPLICATION_STATUS_ORDER: ApplicationStatus[] = [
  'DRAFT',
  'SUBMITTED',
  'UNASSIGNED',
  'ASSIGNED',
  'UNDER_REVIEW',
  'IN_PROCESS',
  'NEED_CORRECTION',
  'CORRECTED',
  'COMPLETED',
  'REJECTED',
  'WITHDRAWN',
];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  UNASSIGNED: 'Unassigned',
  ASSIGNED: 'Assigned',
  UNDER_REVIEW: 'Under Review',
  IN_PROCESS: 'In Process',
  NEED_CORRECTION: 'Need Correction',
  CORRECTED: 'Corrected',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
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
  | 'REJECTED'
  | 'WITHDRAWN';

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
  'WITHDRAWN',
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
  WITHDRAWN: 'Withdrawn',
};

export function getApplicationDisplayState(status: ApplicationStatus, hasActiveAssignment: boolean): ApplicationDisplayState {
  if (status === 'SUBMITTED') {
    return hasActiveAssignment ? 'ASSIGNED' : 'UNASSIGNED';
  }

  return status;
}

export function isApplicationDisplayStateActive(displayState: ApplicationDisplayState) {
  return displayState !== 'COMPLETED' && displayState !== 'REJECTED' && displayState !== 'WITHDRAWN';
}
