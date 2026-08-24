'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { createApplicationNotification } from '@/lib/notifications';
import { prisma } from '@/lib/prisma';
import { persistApplicationWithStatusLog } from '@/lib/services/application-workflow';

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
    await persistApplicationWithStatusLog(tx, {
      applicationId: application.id,
      fromStatus: application.currentStatus,
      toStatus: 'WITHDRAWN',
      changedById: user.id,
      note: `Withdrawn by cyber agent. Reason: ${reason}`,
      createData: {
        applicationNo: application.applicationNo,
        serviceId: application.serviceId,
        applicantId: application.applicantId,
        submittedById: user.id,
        remarks: `Withdrawn by Cyber Agent ${user.name}. Reason: ${reason}`,
      },
      updateData: {
        remarks: `Withdrawn by Cyber Agent ${user.name}. Reason: ${reason}`,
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

export async function approveAndReleaseFunds(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'CYBER_AGENT' && user.role !== 'USER')) {
    redirect('/login');
  }

  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  if (!applicationNo) {
    redirect('/dashboard/agent/applications');
  }

  const application = await prisma.application.findFirst({
    where: {
      applicationNo,
      OR: [{ submittedById: user.id }, { applicantId: user.id }],
    },
    include: {
      assignments: {
        where: { isActive: true },
        select: { processorId: true },
      },
    },
  });

  if (!application) {
    redirect('/dashboard/agent/applications');
  }

  if (application.currentStatus !== 'DELIVERED_PENDING_REVIEW') {
    redirectWithApplicationError(applicationNo, 'Only delivered applications pending review can be approved.');
  }

  const processorId = application.assignments[0]?.processorId;

  await prisma.$transaction(async (tx) => {
    await persistApplicationWithStatusLog(tx, {
      applicationId: application.id,
      fromStatus: application.currentStatus,
      toStatus: 'COMPLETED',
      changedById: user.id,
      note: 'Application delivery approved by agent. Escrow funds released to processor.',
      createData: {
        applicationNo: application.applicationNo,
        serviceId: application.serviceId,
        applicantId: application.applicantId,
        submittedById: application.submittedById ?? user.id,
        completedAt: new Date(),
        remarks: `Approved and funds released by ${user.name}`,
      },
      updateData: {
        completedAt: new Date(),
        remarks: `Approved and funds released by ${user.name}`,
      },
    });

    await tx.applicationSettlement.updateMany({
      where: {
        applicationId: application.id,
        status: 'PENDING',
      },
      data: {
        ...(processorId ? { processorId } : {}),
        status: 'EARNED',
      },
    });

    await tx.assignment.updateMany({
      where: {
        applicationId: application.id,
        isActive: true,
      },
      data: {
        isActive: false,
        unassignedAt: new Date(),
      },
    });

  });

  if (processorId) {
    await createApplicationNotification({
      userId: processorId,
      role: 'PROCESSOR',
      title: 'Delivery Approved & Earnings Credited',
      message: `Delivery for ${applicationNo} was approved. Earnings have been credited to your settlement balance.`,
      type: 'application_completed',
      applicationId: application.id,
      applicationNo,
    });
  }

  revalidatePath('/dashboard/agent');
  revalidatePath('/dashboard/user');
  revalidatePath('/dashboard/agent/applications');
  revalidatePath(`/dashboard/agent/applications/${applicationNo}`);
  revalidatePath(`/dashboard/user/applications/${applicationNo}`);
  revalidatePath('/dashboard/processor/assigned');
  redirect(user.role === 'CYBER_AGENT' ? `/dashboard/agent/applications/${applicationNo}` : `/dashboard/user/applications/${applicationNo}`);
}

export async function requestApplicationRevision(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'CYBER_AGENT' && user.role !== 'USER')) {
    redirect('/login');
  }

  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  const reason = normalizeReason(formData.get('reason'));

  if (!applicationNo) {
    redirect('/dashboard/agent/applications');
  }

  if (!reason) {
    redirectWithApplicationError(applicationNo, 'Please enter specific revision instructions of at least 5 characters.');
  }

  const application = await prisma.application.findFirst({
    where: {
      applicationNo,
      OR: [{ submittedById: user.id }, { applicantId: user.id }],
    },
    include: {
      assignments: {
        where: { isActive: true },
        select: { processorId: true },
      },
    },
  });

  if (!application) {
    redirect('/dashboard/agent/applications');
  }

  if (application.currentStatus !== 'DELIVERED_PENDING_REVIEW') {
    redirectWithApplicationError(applicationNo, 'Revision can only be requested for delivered applications pending review.');
  }

  const processorId = application.assignments[0]?.processorId;

  await prisma.$transaction(async (tx) => {
    await persistApplicationWithStatusLog(tx, {
      applicationId: application.id,
      fromStatus: application.currentStatus,
      toStatus: 'NEED_CORRECTION',
      changedById: user.id,
      note: `Revision requested by agent. Notes: ${reason}`,
      createData: {
        applicationNo: application.applicationNo,
        serviceId: application.serviceId,
        applicantId: application.applicantId,
        submittedById: application.submittedById ?? user.id,
        correctionRemark: reason,
        correctionRequestedAt: new Date(),
        correctionRespondedAt: null,
      },
      updateData: {
        correctionRemark: reason,
        correctionRequestedAt: new Date(),
        correctionRespondedAt: null,
      },
    });
  });

  if (processorId) {
    await createApplicationNotification({
      userId: processorId,
      role: 'PROCESSOR',
      title: 'Revision Requested on Delivery',
      message: `Revision requested for ${applicationNo}. Notes: ${reason}`,
      type: 'application_correction_requested',
      applicationId: application.id,
      applicationNo,
    });
  }

  revalidatePath('/dashboard/agent');
  revalidatePath('/dashboard/user');
  revalidatePath('/dashboard/agent/applications');
  revalidatePath(`/dashboard/agent/applications/${applicationNo}`);
  revalidatePath(`/dashboard/user/applications/${applicationNo}`);
  revalidatePath('/dashboard/processor/assigned');
  redirect(user.role === 'CYBER_AGENT' ? `/dashboard/agent/applications/${applicationNo}` : `/dashboard/user/applications/${applicationNo}`);
}

export async function fileApplicationIssue(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'CYBER_AGENT' && user.role !== 'USER')) {
    redirect('/login');
  }

  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  const category = String(formData.get('category') ?? '').trim();
  const details = normalizeReason(formData.get('details'));

  if (!applicationNo) {
    redirect('/dashboard/agent/applications');
  }

  if (!category || !details) {
    redirectWithApplicationError(applicationNo, 'Please select an issue category and provide specific explanation of at least 5 characters.');
  }

  const application = await prisma.application.findFirst({
    where: {
      applicationNo,
      OR: [{ submittedById: user.id }, { applicantId: user.id }],
    },
    include: {
      assignments: {
        where: { isActive: true },
        select: { processorId: true },
      },
    },
  });

  if (!application) {
    redirect('/dashboard/agent/applications');
  }

  const processorId = application.assignments[0]?.processorId;

  await prisma.$transaction(async (tx) => {
    await persistApplicationWithStatusLog(tx, {
      applicationId: application.id,
      fromStatus: application.currentStatus,
      toStatus: 'DISPUTED',
      changedById: user.id,
      note: `Issue filed for Admin arbitration. Category: ${category}. Notes: ${details}`,
      createData: {
        applicationNo: application.applicationNo,
        serviceId: application.serviceId,
        applicantId: application.applicantId,
        submittedById: application.submittedById ?? user.id,
        remarks: `[FILE ISSUE - ADMIN DISPUTE] Category: ${category}. Notes: ${details}`,
      },
      updateData: {
        remarks: `[FILE ISSUE - ADMIN DISPUTE] Category: ${category}. Notes: ${details}`,
      },
    });
  });

  if (processorId) {
    await createApplicationNotification({
      userId: processorId,
      role: 'PROCESSOR',
      title: 'Dispute Filed on Delivery',
      message: `An issue was filed for ${applicationNo} (${category}). Escrow funds are locked pending Admin review.`,
      type: 'application_disputed',
      applicationId: application.id,
      applicationNo,
    });
  }

  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN', isActive: true },
    select: { id: true },
  });

  await Promise.all(
    admins.map((admin) =>
      createApplicationNotification({
        userId: admin.id,
        role: 'ADMIN',
        title: 'New Dispute Requiring Arbitration',
        message: `Dispute filed for ${applicationNo} by ${user.name}. Category: ${category}.`,
        type: 'application_disputed',
        applicationId: application.id,
        applicationNo,
        href: '/dashboard/admin/settlements',
      }),
    ),
  );

  revalidatePath('/dashboard/agent');
  revalidatePath('/dashboard/user');
  revalidatePath('/dashboard/admin/settlements');
  revalidatePath(`/dashboard/agent/applications/${applicationNo}`);
  revalidatePath(`/dashboard/user/applications/${applicationNo}`);
  redirect(user.role === 'CYBER_AGENT' ? `/dashboard/agent/applications/${applicationNo}` : `/dashboard/user/applications/${applicationNo}`);
}

export async function directAssignSubmittedApplication(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  const targetProcessorId = String(formData.get('targetProcessorId') ?? '').trim();

  if (!applicationNo || !targetProcessorId) {
    redirectWithApplicationError(applicationNo, 'Please select a valid operator to assign.');
  }

  const application = await prisma.application.findFirst({
    where: {
      applicationNo,
      submittedById: user.id,
    },
    include: {
      assignments: {
        where: { isActive: true },
        select: { id: true },
      },
    },
  });

  if (!application) {
    redirect('/dashboard/agent/applications');
  }

  const processor = await prisma.user.findFirst({
    where: { id: targetProcessorId, isActive: true },
    select: { id: true, name: true, role: true },
  });

  if (!processor) {
    redirectWithApplicationError(applicationNo, 'Selected operator was not found or is inactive.');
  }

  await prisma.$transaction(async (tx) => {
    // Create direct active assignment
    await tx.assignment.create({
      data: {
        applicationId: application.id,
        processorId: processor.id,
        assignedById: user.id,
        isActive: true,
      },
    });

    // Update routing mode
    await tx.application.update({
      where: { id: application.id },
      data: {
        routingMode: 'DIRECT',
        targetProcessorId: processor.id,
      },
    });
  });

  // Notify processor
  await createApplicationNotification({
    userId: processor.id,
    role: processor.role,
    title: 'New Direct Case Assigned',
    message: `${user.name} directly assigned application ${applicationNo} to you for processing.`,
    type: 'application_assigned',
    applicationId: application.id,
    applicationNo,
    href: `/dashboard/processor/assigned/${applicationNo}`,
  });

  revalidatePath('/dashboard/agent');
  revalidatePath('/dashboard/agent/applications');
  revalidatePath(`/dashboard/agent/applications/${applicationNo}`);
  revalidatePath('/dashboard/processor/unassigned');
  revalidatePath('/dashboard/processor/assigned');
  redirect(`/dashboard/agent/applications/${applicationNo}`);
}

export async function generateSubmittedApplicationInvite(formData: FormData) {
  const { randomUUID } = await import('node:crypto');
  const user = await getCurrentUser();
  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  if (!applicationNo) {
    redirect('/dashboard/agent/applications');
  }

  const application = await prisma.application.findFirst({
    where: {
      applicationNo,
      submittedById: user.id,
    },
    select: { id: true, applicationNo: true },
  });

  if (!application) {
    redirect('/dashboard/agent/applications');
  }

  // Check if active invite already exists
  let invite = await prisma.applicationInvite.findFirst({
    where: {
      applicationId: application.id,
      createdById: user.id,
      expiresAt: { gt: new Date() },
    },
    select: { token: true },
  });

  if (!invite) {
    const token = randomUUID().replace(/-/g, '');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    invite = await prisma.applicationInvite.create({
      data: {
        token,
        applicationId: application.id,
        createdById: user.id,
        expiresAt,
      },
      select: { token: true },
    });

    await prisma.application.update({
      where: { id: application.id },
      data: { routingMode: 'INVITE' },
    });
  }

  revalidatePath('/dashboard/agent');
  revalidatePath('/dashboard/agent/applications');
  revalidatePath(`/dashboard/agent/applications/${applicationNo}`);
  redirect(`/dashboard/agent/applications/${applicationNo}/invite?token=${invite.token}`);
}
