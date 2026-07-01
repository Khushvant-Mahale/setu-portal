import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import type { AgentReminderType } from '@prisma/client';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'CYBER_AGENT') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const reminders = await prisma.agentReminder.findMany({
      where: { agentId: user.id },
      include: {
        customerProfile: {
          select: {
            id: true,
            name: true,
            mobile: true,
          },
        },
      },
      orderBy: { reminderAt: 'asc' },
    });

    return NextResponse.json({ success: true, data: reminders });
  } catch (error) {
    console.error('Failed to fetch reminders:', error);
    return NextResponse.json({ error: 'Failed to fetch reminders' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'CYBER_AGENT') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      title,
      type,
      reminderAt,
      reminderTime,
      customerProfileId,
      customerName,
      mobile,
      notes,
    } = body;

    if (!title || !type || !reminderAt) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const reminder = await prisma.agentReminder.create({
      data: {
        agentId: user.id,
        title,
        type: type as AgentReminderType,
        reminderAt: new Date(reminderAt),
        reminderTime: reminderTime || null,
        customerProfileId: customerProfileId || null,
        customerName: customerName || null,
        mobile: mobile || null,
        notes: notes || null,
        status: 'PENDING',
      },
    });

    return NextResponse.json({ success: true, data: reminder });
  } catch (error) {
    console.error('Failed to create reminder:', error);
    return NextResponse.json({ error: 'Failed to create reminder' }, { status: 500 });
  }
}
