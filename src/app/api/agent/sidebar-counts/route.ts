import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getDueCertificateReminderCount } from '@/lib/cyber-agent';
import { getUnreadNotificationCount } from '@/lib/notifications';

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // PROCESSOR role counts
    if (user.role === 'PROCESSOR') {
      const procUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { district: true },
      });
      const district = procUser?.district ?? null;

      const unassignedWhere = {
        currentStatus: 'SUBMITTED' as const,
        assignments: {
          none: {
            isActive: true,
          },
        },
        ...(district ? {
          OR: [
            { district: { equals: district, mode: 'insensitive' as const } },
            {
              district: null,
              submittedBy: { district: { equals: district, mode: 'insensitive' as const } },
            },
          ],
        } : {}),
      };

      const [
        unassignedCount,
        assignedCount,
        underReviewCount,
        needCorrectionCount,
        correctedCount,
        completedCount,
        rejectedCount,
        dbUnreadNotifications,
      ] = await Promise.all([
        prisma.application.count({ where: unassignedWhere }),
        // Assigned Queue (non-terminal statuses)
        prisma.application.count({
          where: {
            assignments: { some: { processorId: user.id, isActive: true } },
            currentStatus: { notIn: ['COMPLETED', 'REJECTED', 'WITHDRAWN'] },
          },
        }),
        // Under Review
        prisma.application.count({
          where: {
            assignments: { some: { processorId: user.id, isActive: true } },
            currentStatus: 'UNDER_REVIEW',
          },
        }),
        // Need Correction
        prisma.application.count({
          where: {
            assignments: { some: { processorId: user.id, isActive: true } },
            currentStatus: 'NEED_CORRECTION',
          },
        }),
        // Corrected
        prisma.application.count({
          where: {
            assignments: { some: { processorId: user.id, isActive: true } },
            currentStatus: 'CORRECTED',
          },
        }),
        // Completed (Completed or Delivered Pending Review)
        prisma.application.count({
          where: {
            assignments: { some: { processorId: user.id } },
            currentStatus: { in: ['COMPLETED', 'DELIVERED_PENDING_REVIEW'] },
          },
        }),
        // Rejected
        prisma.application.count({
          where: {
            assignments: { some: { processorId: user.id } },
            currentStatus: 'REJECTED',
          },
        }),
        // Notifications
        getUnreadNotificationCount(user.id),
      ]);

      return NextResponse.json({
        success: true,
        data: {
          unassigned: unassignedCount,
          assigned: assignedCount,
          underReview: underReviewCount,
          needCorrection: needCorrectionCount,
          corrected: correctedCount,
          completed: completedCount,
          rejected: rejectedCount,
          unreadNotifications: dbUnreadNotifications,
        },
      });
    }

    // CYBER_AGENT role counts
    if (user.role === 'CYBER_AGENT') {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const endOfToday = new Date(startOfToday);
      endOfToday.setHours(23, 59, 59, 999);

      const [
        draftCount,
        correctionCount,
        totalPendingReminders,
        todayOrOverdueReminders,
        dbUnreadNotifications,
        dueCertReminderCount,
      ] = await Promise.all([
        prisma.application.count({
          where: {
            submittedById: user.id,
            currentStatus: 'DRAFT',
          },
        }),
        prisma.application.count({
          where: {
            submittedById: user.id,
            currentStatus: 'NEED_CORRECTION',
          },
        }),
        prisma.agentReminder.count({
          where: {
            agentId: user.id,
            status: 'PENDING',
          },
        }),
        prisma.agentReminder.count({
          where: {
            agentId: user.id,
            status: 'PENDING',
            reminderAt: {
              lte: endOfToday,
            },
          },
        }),
        getUnreadNotificationCount(user.id),
        getDueCertificateReminderCount(user.id),
      ]);

      const totalUnreadNotifications = dbUnreadNotifications + dueCertReminderCount;

      return NextResponse.json({
        success: true,
        data: {
          drafts: draftCount,
          corrections: correctionCount,
          expiry: dueCertReminderCount,
          followups: totalPendingReminders,
          calendar: todayOrOverdueReminders,
          unreadNotifications: totalUnreadNotifications,
        },
      });
    }

    return NextResponse.json({ success: true, data: {} });
  } catch (error) {
    console.error('Failed to fetch sidebar counts:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
