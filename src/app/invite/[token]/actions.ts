'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createNotification } from '@/lib/notifications';

export async function claimInviteAction(token: string): Promise<{ error: string } | void> {
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?redirect=/invite/${token}`);
  }

  const invite = await prisma.applicationInvite.findUnique({
    where: { token },
    include: {
      application: {
        select: {
          id: true,
          applicationNo: true,
          currentStatus: true,
          submittedById: true,
          service: { select: { name: true } },
        },
      },
    },
  });

  if (!invite) {
    return { error: 'Invite not found or invalid.' };
  }

  if (invite.expiresAt < new Date()) {
    return { error: 'This invite link has expired.' };
  }

  if (invite.claimedById) {
    return { error: 'This application has already been claimed by another operator.' };
  }

  // Prevent self-claiming
  if (invite.createdById === user.id) {
    return { error: 'You cannot claim an application you created.' };
  }

  // Claim the invite and create assignment in a transaction
  await prisma.$transaction(async (tx) => {
    await tx.applicationInvite.update({
      where: { id: invite.id },
      data: {
        claimedById: user.id,
        claimedAt: new Date(),
      },
    });

    // Create assignment
    await tx.assignment.create({
      data: {
        applicationId: invite.applicationId,
        processorId: user.id,
        assignedById: user.id,
        isActive: true,
      },
    });
  });

  // Notify the sender
  if (invite.application.submittedById) {
    await createNotification({
      userId: invite.application.submittedById,
      title: 'Invite claimed!',
      message: `${user.name} claimed your invite for application ${invite.application.applicationNo} and has started processing it.`,
      type: 'application_submitted',
      applicationId: invite.applicationId,
      applicationNo: invite.application.applicationNo,
      href: `/dashboard/agent/applications/${invite.application.applicationNo}`,
    });
  }

  revalidatePath('/dashboard/processor/assigned');
  revalidatePath(`/dashboard/processor/assigned/${invite.application.applicationNo}`);
  revalidatePath('/dashboard/agent/applications');
  revalidatePath(`/dashboard/agent/applications/${invite.application.applicationNo}`);

  redirect(`/dashboard/processor/assigned/${invite.application.applicationNo}`);
}
