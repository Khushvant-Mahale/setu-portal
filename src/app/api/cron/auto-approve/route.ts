import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createApplicationNotification } from '@/lib/notifications';
import { persistApplicationWithStatusLog } from '@/lib/services/application-workflow';

export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
      return NextResponse.json({ error: 'Cron secret is not configured.' }, { status: 500 });
    }

    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized cron request' }, { status: 401 });
    }

    const cutoffTime = new Date(Date.now() - 72 * 60 * 60 * 1000);

    const expiredApplications = await prisma.application.findMany({
      where: {
        currentStatus: 'DELIVERED_PENDING_REVIEW',
        updatedAt: {
          lte: cutoffTime,
        },
      },
      include: {
        assignments: {
          where: { isActive: true },
          select: { processorId: true },
        },
      },
    });

    const processedIds: string[] = [];

    for (const app of expiredApplications) {
      const processorId = app.assignments[0]?.processorId;

      await prisma.$transaction(async (tx) => {
        await persistApplicationWithStatusLog(tx, {
          applicationId: app.id,
          fromStatus: app.currentStatus,
          toStatus: 'COMPLETED',
          changedById: app.submittedById ?? app.applicantId,
          note: 'Automated 72-hour auto-approval executed. Escrow funds released to processor.',
          createData: {
            applicationNo: app.applicationNo,
            serviceId: app.serviceId,
            applicantId: app.applicantId,
            submittedById: app.submittedById,
            completedAt: new Date(),
            remarks: 'Automatically completed via 72-hour agent inactivity timer.',
          },
          updateData: {
            completedAt: new Date(),
            remarks: 'Automatically completed via 72-hour agent inactivity timer.',
          },
        });

        await tx.applicationSettlement.updateMany({
          where: {
            applicationId: app.id,
            status: 'PENDING',
          },
          data: {
            ...(processorId ? { processorId } : {}),
            status: 'EARNED',
          },
        });

        await tx.assignment.updateMany({
          where: {
            applicationId: app.id,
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
          title: 'Auto-Approval Executed',
          message: `Delivery for ${app.applicationNo} was automatically approved after 72 hours. Earnings credited.`,
          type: 'application_completed',
          applicationId: app.id,
          applicationNo: app.applicationNo,
        });
      }

      processedIds.push(app.id);
    }

    return NextResponse.json({
      success: true,
      count: processedIds.length,
      processedIds,
    });
  } catch (error) {
    console.error('Cron auto-approve error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Cron execution failed' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}
