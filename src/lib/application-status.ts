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
