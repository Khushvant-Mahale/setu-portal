'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { createApplicationNotification } from '@/lib/notifications';
import { prisma } from '@/lib/prisma';

function normalizeReason(value: FormDataEntryValue | null) {
  const reason = String(value ?? '').trim();
  return reason.length >= 5 ? reason : null;
}

function redirectWithApplicationError(applicationNo: string, message: string): never {
  const params = new URLSearchParams({ error: message });
  redirect(`/dashboard/agent/applications/${applicationNo}?${params.toString()}`);
}

export async function withdrawCyberAgentApplication(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  const reason = normalizeReason(formData.get('reason'));

  if (!applicationNo) {
    redirect('/dashboard/agent/applications');
  }

  if (!reason) {
    redirectWithApplicationError(applicationNo, 'Please enter a withdrawal reason of at least 5 characters.');
  }

  const application = await prisma.application.findFirst({
    where: {
      applicationNo,
      submittedById: user.id,
    },
    include: {
      assignments: {
        where: {
          isActive: true,
        },
        select: {
          id: true,
        },
        take: 1,
      },
      applicant: {
        select: {
          id: true,
          role: true,
        },
      },
    },
  });

  if (!application) {
    redirect('/dashboard/agent/applications');
  }

  const hasActiveAssignment = application.assignments.length > 0;
  const canWithdraw =
    application.currentStatus === 'DRAFT' ||
    (application.currentStatus === 'SUBMITTED' && !hasActiveAssignment);

  if (!canWithdraw) {
    redirectWithApplicationError(applicationNo, 'This application is locked. Assigned, review, completed, rejected, or withdrawn applications cannot be withdrawn here.');
  }

  await prisma.$transaction(async (tx) => {
    await tx.application.update({
      where: {
        id: application.id,
      },
      data: {
        currentStatus: 'WITHDRAWN',
        remarks: `Withdrawn by Cyber Agent ${user.name}. Reason: ${reason}`,
      },
    });

    await tx.applicationStatusLog.create({
      data: {
        applicationId: application.id,
        fromStatus: application.currentStatus,
        toStatus: 'WITHDRAWN',
        changedById: user.id,
        note: `Withdrawn by cyber agent. Reason: ${reason}`,
      },
    });
  });

  if (application.applicantId !== user.id) {
    await createApplicationNotification({
      userId: application.applicantId,
      role: application.applicant.role,
      title: 'Application withdrawn',
      message: `${applicationNo} was withdrawn by the cyber agent. Reason: ${reason}`,
      type: 'application_withdrawn',
      applicationId: application.id,
      applicationNo,
    });
  }

  revalidatePath('/dashboard/agent');
  revalidatePath('/dashboard/agent/applications');
  revalidatePath(`/dashboard/agent/applications/${applicationNo}`);
  revalidatePath('/dashboard/processor/unassigned');
  redirect(`/dashboard/agent/applications/${applicationNo}`);
}
