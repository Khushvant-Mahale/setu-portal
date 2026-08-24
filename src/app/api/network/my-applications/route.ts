import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const applications = await prisma.application.findMany({
    where: {
      OR: [
        { submittedById: user.id },
        { applicantId: user.id },
        { assignments: { some: { processorId: user.id, isActive: true } } },
      ],
      currentStatus: {
        in: ['SUBMITTED', 'UNASSIGNED', 'NEED_CORRECTION', 'IN_PROCESS', 'DRAFT'],
      },
    },
    select: {
      id: true,
      applicationNo: true,
      currentStatus: true,
      district: true,
      amountCharged: true,
      createdAt: true,
      service: {
        select: {
          name: true,
        },
      },
      applicant: {
        select: {
          name: true,
          phone: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: 50,
  });

  return NextResponse.json({ applications });
}
