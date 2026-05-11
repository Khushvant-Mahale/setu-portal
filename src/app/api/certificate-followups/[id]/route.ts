import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'CYBER_AGENT') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const { status } = body;

    if (!status || !['PENDING', 'SENT', 'DISMISSED'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const record = await prisma.certificateRecord.findUnique({
      where: { id },
    });

    if (!record || record.agentId !== user.id) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }

    const updated = await prisma.certificateRecord.update({
      where: { id },
      data: {
        reminderStatus: status,
        lastReminderAt: status === 'SENT' ? new Date() : record.lastReminderAt,
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Failed to update certificate follow-up:', error);
    return NextResponse.json({ error: 'Failed to update follow-up' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'CYBER_AGENT') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;

    const record = await prisma.certificateRecord.findUnique({
      where: { id },
    });

    if (!record || record.agentId !== user.id) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }

    await prisma.certificateRecord.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete certificate follow-up:', error);
    return NextResponse.json({ error: 'Failed to delete follow-up' }, { status: 500 });
  }
}
