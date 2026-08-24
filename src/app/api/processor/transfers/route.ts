import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Incoming Direct Transfers sent to current user
  const incomingInvites = await prisma.applicationInvite.findMany({
    where: {
      claimedById: user.id,
    },
    include: {
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          district: true,
          taluka: true,
          mahaOnlineId: true,
          role: true,
        },
      },
      application: {
        include: {
          service: {
            select: { name: true },
          },
          applicant: {
            select: { name: true, phone: true },
          },
          submittedBy: {
            select: { name: true },
          },
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  // Outgoing Direct Transfers sent by current user
  const outgoingInvites = await prisma.applicationInvite.findMany({
    where: {
      createdById: user.id,
    },
    include: {
      claimedBy: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          district: true,
          taluka: true,
          role: true,
        },
      },
      application: {
        include: {
          service: {
            select: { name: true },
          },
          applicant: {
            select: { name: true },
          },
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return NextResponse.json({
    incomingTransfers: incomingInvites,
    outgoingTransfers: outgoingInvites,
  });
}
