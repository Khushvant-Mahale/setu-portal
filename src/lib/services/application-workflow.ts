import { ApplicationStatus, Prisma } from '@prisma/client';

export const APPLICATION_STATUS_MACHINE: Record<ApplicationStatus, ApplicationStatus[]> = {
  DRAFT: ['DRAFT', 'SUBMITTED'],
  SUBMITTED: ['SUBMITTED', 'UNDER_REVIEW', 'IN_PROCESS', 'NEED_CORRECTION', 'CORRECTED', 'DELIVERED_PENDING_REVIEW', 'COMPLETED', 'REJECTED', 'WITHDRAWN', 'DISPUTED'],
  UNASSIGNED: ['UNASSIGNED', 'UNDER_REVIEW', 'IN_PROCESS', 'NEED_CORRECTION', 'CORRECTED', 'DELIVERED_PENDING_REVIEW', 'COMPLETED', 'REJECTED', 'WITHDRAWN', 'DISPUTED'],
  ASSIGNED: ['ASSIGNED', 'UNDER_REVIEW', 'IN_PROCESS', 'NEED_CORRECTION', 'CORRECTED', 'DELIVERED_PENDING_REVIEW', 'COMPLETED', 'REJECTED', 'WITHDRAWN', 'DISPUTED'],
  UNDER_REVIEW: ['UNDER_REVIEW', 'IN_PROCESS', 'NEED_CORRECTION', 'CORRECTED', 'DELIVERED_PENDING_REVIEW', 'COMPLETED', 'REJECTED', 'WITHDRAWN', 'DISPUTED'],
  IN_PROCESS: ['IN_PROCESS', 'NEED_CORRECTION', 'CORRECTED', 'DELIVERED_PENDING_REVIEW', 'COMPLETED', 'REJECTED', 'WITHDRAWN', 'DISPUTED'],
  NEED_CORRECTION: ['NEED_CORRECTION', 'CORRECTED', 'SUBMITTED', 'WITHDRAWN'],
  CORRECTED: ['CORRECTED', 'UNDER_REVIEW', 'IN_PROCESS', 'DELIVERED_PENDING_REVIEW', 'COMPLETED', 'REJECTED'],
  DELIVERED_PENDING_REVIEW: ['DELIVERED_PENDING_REVIEW', 'COMPLETED', 'NEED_CORRECTION', 'DISPUTED'],
  COMPLETED: ['COMPLETED'],
  REJECTED: ['REJECTED'],
  WITHDRAWN: ['WITHDRAWN'],
  DISPUTED: ['DISPUTED', 'COMPLETED', 'REJECTED'],
};

type PersistApplicationWithStatusLogInput = {
  applicationId?: string | null;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  changedById: string;
  note: string;
  createData: Prisma.ApplicationUncheckedCreateInput;
  updateData: Prisma.ApplicationUncheckedUpdateInput;
};

export function assertAllowedApplicationStatusTransition(fromStatus: ApplicationStatus | null | undefined, toStatus: ApplicationStatus) {
  if (!fromStatus || fromStatus === toStatus) {
    return;
  }

  const allowedStatuses = APPLICATION_STATUS_MACHINE[fromStatus];

  if (!allowedStatuses.includes(toStatus)) {
    throw new Error(`Invalid application status transition from ${fromStatus} to ${toStatus}.`);
  }
}

export async function recordApplicationStatusLog(
  tx: Prisma.TransactionClient,
  input: {
    applicationId: string;
    fromStatus: ApplicationStatus | null;
    toStatus: ApplicationStatus;
    changedById: string;
    note: string;
  },
) {
  return tx.applicationStatusLog.create({
    data: {
      applicationId: input.applicationId,
      fromStatus: input.fromStatus,
      toStatus: input.toStatus,
      changedById: input.changedById,
      note: input.note,
    },
  });
}

export async function persistApplicationWithStatusLog(
  tx: Prisma.TransactionClient,
  input: PersistApplicationWithStatusLogInput,
) {
  assertAllowedApplicationStatusTransition(input.fromStatus, input.toStatus);

  const application = input.applicationId
    ? await tx.application.update({
        where: {
          id: input.applicationId,
        },
        data: {
          ...input.updateData,
          currentStatus: input.toStatus,
        },
      })
    : await tx.application.create({
        data: {
          ...input.createData,
          currentStatus: input.toStatus,
        },
      });

  await recordApplicationStatusLog(tx, {
    applicationId: application.id,
    fromStatus: input.fromStatus,
    toStatus: input.toStatus,
    changedById: input.changedById,
    note: input.note,
  });

  return application;
}
