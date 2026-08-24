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
    const { targetUserId, applicationNo, note } = await request.json();

    if (!targetUserId || !applicationNo) {
      return NextResponse.json({ error: 'Target user ID and application number are required' }, { status: 400 });
    }

    const application = await prisma.application.findUnique({
      where: { applicationNo },
      select: { id: true, applicationNo: true },
    });

    if (!application) {
      return NextResponse.json({ error: `Application '${applicationNo}' not found.` }, { status: 404 });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, name: true, role: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'Target operator not found' }, { status: 404 });
    }

    const token = `INV-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    const invite = await prisma.applicationInvite.create({
      data: {
        token,
        applicationId: application.id,
        createdById: user.id,
        claimedById: targetUser.id,
        claimedAt: new Date(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    await createApplicationNotification({
      userId: targetUser.id,
      role: targetUser.role,
      title: 'New Collaboration Invite!',
      message: `${user.name} sent you a direct collaboration invite for application ${application.applicationNo}.`,
      type: 'INVITE_CLAIMED',
      applicationId: application.id,
      applicationNo: application.applicationNo,
      href:
        targetUser.role === 'PROCESSOR'
          ? `/dashboard/processor/assigned/${application.applicationNo}`
          : `/dashboard/agent/applications/${application.applicationNo}`,
    });

    return NextResponse.json({ ok: true, inviteId: invite.id });
  } catch (err: any) {
    console.error('Failed to create collaboration invite:', err);
    return NextResponse.json({ error: err.message || 'Failed to create invite' }, { status: 500 });
  }
}
