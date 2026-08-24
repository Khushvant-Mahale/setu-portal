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

    // Fetch user location for unassigned pool calculation
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { district: true, taluka: true, villageTown: true },
    });
    const procDistrict = dbUser?.district ?? null;
    const procTaluka = dbUser?.taluka ?? null;
    const procVillage = dbUser?.villageTown ?? null;

    // Unassigned Pool matching condition (multi-tier District, Taluka, Village)
    const unassignedWhere = {
      currentStatus: 'SUBMITTED' as const,
      submittedById: { not: user.id },
      assignments: {
        none: {
          isActive: true,
        },
      },
      ...(procDistrict
        ? {
            OR: [
              { district: { equals: procDistrict, mode: 'insensitive' as const } },
              {
                district: null,
                submittedBy: { district: { equals: procDistrict, mode: 'insensitive' as const } },
              },
            ],
            AND: [
              {
                OR: [
                  { taluka: null },
                  ...(procTaluka ? [{ taluka: { equals: procTaluka, mode: 'insensitive' as const } }] : []),
                ],
              },
              {
                OR: [
                  { villageTown: null },
                  ...(procVillage ? [{ villageTown: { equals: procVillage, mode: 'insensitive' as const } }] : []),
                ],
              },
            ],
          }
        : {}),
    };

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date(startOfToday);
    endOfToday.setHours(23, 59, 59, 999);

    const [
      draftCount,
      correctionCount,
      unassignedCount,
      assignedCount,
      underReviewCount,
      needCorrectionCount,
      correctedCount,
      completedCount,
      rejectedCount,
      totalPendingReminders,
      todayOrOverdueReminders,
      dbUnreadNotifications,
      dueCertReminderCount,
      directTransfersCount,
    ] = await Promise.all([
      // Sender Desk: Drafts submitted by user
      prisma.application.count({
        where: {
          submittedById: user.id,
          currentStatus: 'DRAFT',
        },
      }),
      // Sender Desk: Need Correction submitted by user
      prisma.application.count({
        where: {
          submittedById: user.id,
          currentStatus: 'NEED_CORRECTION',
        },
      }),
      // Receiver Desk: Unassigned Pool matching operator's location
      prisma.application.count({ where: unassignedWhere }),
      // Receiver Desk: Active assigned queue for operator (non-terminal statuses)
      prisma.application.count({
        where: {
          assignments: { some: { processorId: user.id, isActive: true } },
          currentStatus: { notIn: ['COMPLETED', 'REJECTED', 'WITHDRAWN'] },
        },
      }),
      // Assigned sub-counts
      prisma.application.count({
        where: {
          assignments: { some: { processorId: user.id, isActive: true } },
          currentStatus: 'UNDER_REVIEW',
        },
      }),
      prisma.application.count({
        where: {
          assignments: { some: { processorId: user.id, isActive: true } },
          currentStatus: 'NEED_CORRECTION',
        },
      }),
      prisma.application.count({
        where: {
          assignments: { some: { processorId: user.id, isActive: true } },
          currentStatus: 'CORRECTED',
        },
      }),
      prisma.application.count({
        where: {
          assignments: { some: { processorId: user.id } },
          currentStatus: { in: ['COMPLETED', 'DELIVERED_PENDING_REVIEW'] },
        },
      }),
      prisma.application.count({
        where: {
          assignments: { some: { processorId: user.id } },
          currentStatus: 'REJECTED',
        },
      }),
      // Reminders & Follow-ups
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
      // Notifications & Direct Transfers
      getUnreadNotificationCount(user.id),
      getDueCertificateReminderCount(user.id),
      prisma.applicationInvite.count({
        where: {
          claimedById: user.id,
          expiresAt: { gte: new Date() },
        },
      }),
    ]);

    const totalUnreadNotifications = dbUnreadNotifications + dueCertReminderCount;

    return NextResponse.json({
      success: true,
      data: {
        drafts: draftCount,
        corrections: correctionCount,
        unassigned: unassignedCount,
        assigned: assignedCount,
        underReview: underReviewCount,
        needCorrection: needCorrectionCount,
        corrected: correctedCount,
        completed: completedCount,
        rejected: rejectedCount,
        expiry: dueCertReminderCount,
        followups: totalPendingReminders,
        calendar: todayOrOverdueReminders,
        unreadNotifications: totalUnreadNotifications,
        directTransfers: directTransfersCount,
      },
    });
  } catch (error) {
    console.error('Failed to fetch sidebar counts:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
