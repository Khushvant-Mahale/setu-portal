'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { persistApplicationWithStatusLog } from '@/lib/services/application-workflow';

function normalizeReason(value: FormDataEntryValue | null) {
  const reason = String(value ?? '').trim();
  return reason.length >= 5 ? reason : null;
}

function redirectWithApplicationError(applicationNo: string, message: string): never {
  const params = new URLSearchParams({ error: message });
  redirect(`/dashboard/user/applications/${applicationNo}?${params.toString()}`);
}

export async function withdrawUserApplication(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'USER') {
    redirect('/login');
  }

  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  const reason = normalizeReason(formData.get('reason'));

  if (!applicationNo) {
    redirect('/dashboard/user/applications');
  }

  if (!reason) {
    redirectWithApplicationError(applicationNo, 'Please enter a withdrawal reason of at least 5 characters.');
  }

  const application = await prisma.application.findFirst({
    where: {
      applicationNo,
      applicantId: user.id,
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
    },
  });

  if (!application) {
    redirect('/dashboard/user/applications');
  }

  const hasActiveAssignment = application.assignments.length > 0;
  const canWithdraw =
    application.currentStatus === 'DRAFT' ||
    (application.currentStatus === 'SUBMITTED' && !hasActiveAssignment);

  if (!canWithdraw) {
    redirectWithApplicationError(applicationNo, 'This application is locked. Assigned, review, completed, rejected, or withdrawn applications cannot be withdrawn here.');
  }

  await prisma.$transaction(async (tx) => {
    await persistApplicationWithStatusLog(tx, {
      applicationId: application.id,
      fromStatus: application.currentStatus,
      toStatus: 'WITHDRAWN',
      changedById: user.id,
      note: `Withdrawn by citizen. Reason: ${reason}`,
      createData: {
        applicationNo: application.applicationNo,
        serviceId: application.serviceId,
        applicantId: user.id,
        remarks: `Withdrawn by Citizen ${user.name}. Reason: ${reason}`,
      },
      updateData: {
        remarks: `Withdrawn by Citizen ${user.name}. Reason: ${reason}`,
      },
    });
  });

  revalidatePath('/dashboard/user');
  revalidatePath('/dashboard/user/applications');
  revalidatePath(`/dashboard/user/applications/${applicationNo}`);
  revalidatePath('/dashboard/processor/unassigned');
  redirect(`/dashboard/user/applications/${applicationNo}`);
}
