import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import type { AgentReminderStatus } from '@prisma/client';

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

    if (!status || !['PENDING', 'COMPLETED', 'CANCELLED'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const reminder = await prisma.agentReminder.findUnique({
      where: { id },
    });

    if (!reminder || reminder.agentId !== user.id) {
      return NextResponse.json({ error: 'Reminder not found' }, { status: 404 });
    }

    const updated = await prisma.agentReminder.update({
      where: { id },
      data: {
        status: status as AgentReminderStatus,
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Failed to update reminder:', error);
    return NextResponse.json({ error: 'Failed to update reminder' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'CYBER_AGENT') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;

    const reminder = await prisma.agentReminder.findUnique({
      where: { id },
    });

    if (!reminder || reminder.agentId !== user.id) {
      return NextResponse.json({ error: 'Reminder not found' }, { status: 404 });
    }

    await prisma.agentReminder.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete reminder:', error);
    return NextResponse.json({ error: 'Failed to delete reminder' }, { status: 500 });
  }
}
