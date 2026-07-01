import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'CYBER_AGENT') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { certificateType, customerName, customerMobile, expiryDate, reminderDaysBefore, note, customerProfileId } = body;

    if (!certificateType || !customerName || !customerMobile || !expiryDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const record = await prisma.certificateRecord.create({
      data: {
        agentId: user.id,
        certificateType,
        customerName,
        customerMobile,
        expiresAt: new Date(expiryDate),
        reminderDaysBefore: reminderDaysBefore || 30,
        note: note || null,
        reminderStatus: 'PENDING',
        serviceName: certificateType,
        customerProfileId: customerProfileId || null,
      },
    });

    return NextResponse.json({ success: true, data: record });
  } catch (error) {
    console.error('Failed to create certificate follow-up:', error);
    return NextResponse.json({ error: 'Failed to create follow-up' }, { status: 500 });
  }
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'CYBER_AGENT') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const records = await prisma.certificateRecord.findMany({
      where: { agentId: user.id },
      orderBy: { expiresAt: 'asc' },
    });

    return NextResponse.json({ success: true, data: records });
  } catch (error) {
    console.error('Failed to fetch certificate follow-ups:', error);
    return NextResponse.json({ error: 'Failed to fetch follow-ups' }, { status: 500 });
  }
}
