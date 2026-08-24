import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createApplicationNotification } from '@/lib/notifications';

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { inviteId } = await request.json();

    if (!inviteId) {
      return NextResponse.json({ error: 'Invite ID is required' }, { status: 400 });
    }

    const invite = await prisma.applicationInvite.findUnique({
      where: { id: inviteId },
      include: {
        application: {
          select: { id: true, applicationNo: true, submittedById: true },
        },
        createdBy: {
          select: { id: true, name: true, role: true },
        },
      },
    });

    if (!invite) {
      return NextResponse.json({ error: 'Transfer invite not found' }, { status: 404 });
    }

    if (invite.claimedById !== user.id) {
      return NextResponse.json({ error: 'You are not authorized to accept this transfer request' }, { status: 403 });
    }

    // 1. Deactivate any existing active assignments for this application
    await prisma.assignment.updateMany({
      where: {
        applicationId: invite.applicationId,
        isActive: true,
      },
      data: {
        isActive: false,
        unassignedAt: new Date(),
      },
    });

    // 2. Create new active assignment for current user
    await prisma.assignment.create({
      data: {
        applicationId: invite.applicationId,
        processorId: user.id,
        assignedById: invite.createdById,
        isActive: true,
      },
    });

    // 3. Update application status to IN_PROCESS
    await prisma.application.update({
      where: { id: invite.applicationId },
      data: {
        currentStatus: 'IN_PROCESS',
        targetProcessorId: user.id,
        assignedAt: new Date(),
      },
    });

    // 4. Update invite claimed timestamp
    await prisma.applicationInvite.update({
      where: { id: inviteId },
      data: {
        claimedAt: new Date(),
      },
    });

    // 5. Notify the sender
    await createApplicationNotification({
      userId: invite.createdBy.id,
      role: invite.createdBy.role,
      title: 'Direct Transfer Accepted! ⚡',
      message: `${user.name} accepted your direct transfer request for application ${invite.application.applicationNo}.`,
      type: 'CLAIMED',
      applicationId: invite.applicationId,
      applicationNo: invite.application.applicationNo,
      href: invite.createdBy.role === 'PROCESSOR'
        ? `/dashboard/processor/assigned/${invite.application.applicationNo}`
        : `/dashboard/agent/applications/${invite.application.applicationNo}`,
    });

    return NextResponse.json({
      ok: true,
      applicationNo: invite.application.applicationNo,
      redirectUrl: `/dashboard/processor/assigned/${invite.application.applicationNo}`,
    });
  } catch (err: any) {
    console.error('Failed to accept transfer request:', err);
    return NextResponse.json({ error: err.message || 'Failed to accept transfer request' }, { status: 500 });
  }
}
