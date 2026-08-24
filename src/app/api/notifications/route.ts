import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  calculateCertificateReminderState,
  getDueCertificateReminderCount,
  getDueCertificateReminders,
} from '@/lib/cyber-agent';

type TabKey = 'all' | 'unread' | 'applications' | 'expiry' | 'followups' | 'system';

type UnifiedNotification = {
  id: string;
  title: string;
  message: string;
  href: string | null;
  isRead: boolean;
  createdAt: Date;
  type: string;
};

function buildNotificationWhere(userId: string, tab: TabKey): Prisma.NotificationWhereInput {
  const baseWhere: Prisma.NotificationWhereInput = { userId };

  switch (tab) {
    case 'unread':
      return { ...baseWhere, isRead: false };
    case 'applications':
      return { ...baseWhere, type: { startsWith: 'application' } };
    case 'expiry':
      return { ...baseWhere, type: 'certificate_reminder' };
    case 'followups':
      return { ...baseWhere, type: 'agent_reminder' };
    case 'system':
      return { ...baseWhere, type: 'system' };
    default:
      return baseWhere;
  }
}

function filterVirtualNotifications(notifications: UnifiedNotification[], tab: TabKey) {
  switch (tab) {
    case 'unread':
      return notifications.filter((notification) => !notification.isRead);
    case 'applications':
      return notifications.filter(
        (notification) =>
          notification.type.includes('application') || notification.type.includes('correction') || notification.type.includes('draft'),
      );
    case 'expiry':
      return notifications.filter((notification) => notification.type === 'certificate_reminder');
    case 'followups':
      return notifications.filter((notification) => notification.type === 'agent_reminder');
    case 'system':
      return notifications.filter((notification) => notification.type === 'system');
    default:
      return notifications;
  }
}

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const tab = (searchParams.get('tab') || 'all') as TabKey;
    const limit = Math.max(parseInt(searchParams.get('limit') || '10', 10), 1);
    const cursor = searchParams.get('cursor');
    const isFirstPage = !cursor;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date(startOfToday);
    endOfToday.setHours(23, 59, 59, 999);

    const notificationWhere = buildNotificationWhere(user.id, tab);

    const [dbNotificationsRaw, dbUnreadCount, dbTotalCount] = await Promise.all([
      prisma.notification.findMany({
        where: notificationWhere,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      }),
      prisma.notification.count({
        where: { userId: user.id, isRead: false },
      }),
      prisma.notification.count({
        where: notificationWhere,
      }),
    ]);

    const hasMore = dbNotificationsRaw.length > limit;
    const dbNotifications = hasMore ? dbNotificationsRaw.slice(0, limit) : dbNotificationsRaw;
    const nextCursor = hasMore && dbNotifications.length > 0 ? dbNotifications[dbNotifications.length - 1]?.id ?? null : null;

    let virtualNotifications: UnifiedNotification[] = [];
    let virtualCountForTab = 0;
    let virtualUnreadCount = 0;

    if (user.role === 'CYBER_AGENT') {
      if (isFirstPage) {
        const [dueCertReminders, pendingFollowups, correctionApps, draftApps] = await Promise.all([
          getDueCertificateReminders(user.id),
          prisma.agentReminder.findMany({
            where: {
              agentId: user.id,
              status: 'PENDING',
              reminderAt: { lte: endOfToday },
            },
            select: {
              id: true,
              title: true,
              notes: true,
              reminderAt: true,
              customerName: true,
            },
          }),
          prisma.application.findMany({
            where: {
              submittedById: user.id,
              currentStatus: 'NEED_CORRECTION',
            },
            select: {
              id: true,
              applicationNo: true,
              correctionRemark: true,
              correctionRequestedAt: true,
              updatedAt: true,
              service: { select: { name: true } },
            },
          }),
          prisma.application.findMany({
            where: {
              submittedById: user.id,
              currentStatus: 'DRAFT',
            },
            select: {
              id: true,
              applicationNo: true,
              updatedAt: true,
              service: { select: { name: true } },
            },
          }),
        ]);

        const certRemindersMapped = dueCertReminders.map((record) => {
          const state = calculateCertificateReminderState(record.expiresAt, record.reminderDaysBefore);
          const daysText = state.isExpired ? 'expired' : `${state.daysRemaining} day(s) left`;

          return {
            id: `reminder-${record.id}`,
            title: `Certificate expiry: ${record.customerName}`,
            message: `${record.certificateType} for ${record.customerName} - ${daysText}. Click to view options.`,
            href: '/dashboard/agent/certificate-followups',
            isRead: false,
            createdAt: record.expiresAt,
            type: 'certificate_reminder',
          };
        });

        const followupsMapped = pendingFollowups.map((reminder) => {
          const isOverdue = reminder.reminderAt < startOfToday;
          const timingText = isOverdue ? 'Overdue!' : 'Due today';
          const contactInfo = reminder.customerName ? ` (${reminder.customerName})` : '';

          return {
            id: `agent-reminder-${reminder.id}`,
            title: `Follow-up reminder: ${reminder.title}`,
            message: `${timingText}: ${reminder.notes || reminder.title}${contactInfo}. Click to view details.`,
            href: '/dashboard/agent/followups',
            isRead: false,
            createdAt: reminder.reminderAt,
            type: 'agent_reminder',
          };
        });

        const existingAppNosInDb = new Set(
          dbNotifications.map((n) => n.applicationNo).filter(Boolean)
        );
        const existingAppIdsInDb = new Set(
          dbNotifications.map((n) => n.applicationId).filter(Boolean)
        );

        const correctionsMapped = correctionApps
          .filter((app) => !existingAppNosInDb.has(app.applicationNo) && !existingAppIdsInDb.has(app.id))
          .map((application) => ({
            id: `correction-${application.id}`,
            title: `Correction Required: ${application.applicationNo}`,
            message: `Application for ${application.service.name} needs corrections. Reason: ${application.correctionRemark || 'Not specified'}.`,
            href: `/dashboard/agent/applications/${application.applicationNo}`,
            isRead: false,
            createdAt: application.correctionRequestedAt || application.updatedAt,
            type: 'application_correction',
          }));

        const draftsMapped = draftApps
          .filter((app) => !existingAppNosInDb.has(app.applicationNo) && !existingAppIdsInDb.has(app.id))
          .map((application) => ({
            id: `draft-${application.id}`,
            title: `Draft Application: ${application.applicationNo}`,
            message: `You have an unsubmitted draft for ${application.service.name}. Click to complete and submit.`,
            href: `/dashboard/agent/applications/${application.applicationNo}`,
            isRead: false,
            createdAt: application.updatedAt,
            type: 'application_draft',
          }));

        virtualNotifications = [...certRemindersMapped, ...followupsMapped, ...correctionsMapped, ...draftsMapped];
        virtualCountForTab = filterVirtualNotifications(virtualNotifications, tab).length;
        virtualUnreadCount = virtualNotifications.length;
      } else {
        const [dueCertReminderCount, pendingFollowupCount, correctionCount, draftCount] = await Promise.all([
          getDueCertificateReminderCount(user.id),
          prisma.agentReminder.count({
            where: {
              agentId: user.id,
              status: 'PENDING',
              reminderAt: { lte: endOfToday },
            },
          }),
          prisma.application.count({
            where: {
              submittedById: user.id,
              currentStatus: 'NEED_CORRECTION',
            },
          }),
          prisma.application.count({
            where: {
              submittedById: user.id,
              currentStatus: 'DRAFT',
            },
          }),
        ]);

        virtualCountForTab =
          tab === 'applications'
            ? correctionCount + draftCount
            : tab === 'expiry'
              ? dueCertReminderCount
              : tab === 'followups'
                ? pendingFollowupCount
                : tab === 'system'
                  ? 0
                  : dueCertReminderCount + pendingFollowupCount + correctionCount + draftCount;
        virtualUnreadCount = dueCertReminderCount + pendingFollowupCount + correctionCount + draftCount;
      }
    }

    const notificationsList: UnifiedNotification[] = [
      ...filterVirtualNotifications(virtualNotifications, tab),
      ...dbNotifications.map((notification) => ({
        id: notification.id,
        title: notification.title,
        message: notification.message,
        href: notification.href,
        isRead: notification.isRead,
        createdAt: notification.createdAt,
        type: notification.type || 'system',
      })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id));

    return NextResponse.json({
      success: true,
      notifications: notificationsList.map((notification) => ({
        ...notification,
        createdAt: notification.createdAt.toISOString(),
      })),
      pagination: {
        total: dbTotalCount + virtualCountForTab,
        limit,
        hasMore,
        nextCursor,
      },
      unreadCount: dbUnreadCount + virtualUnreadCount,
    });
  } catch (error) {
    console.error('Failed to fetch notifications:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
