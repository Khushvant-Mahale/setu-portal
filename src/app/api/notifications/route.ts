import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getUnreadNotificationCount, getUserNotifications } from '@/lib/notifications';
import { getDueCertificateReminders, calculateCertificateReminderState } from '@/lib/cyber-agent';

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [notifications, unreadCount] = await Promise.all([
    getUserNotifications(user.id),
    getUnreadNotificationCount(user.id),
  ]);

  let extraNotifications: Array<{
    id: string;
    title: string;
    message: string;
    href: string | null;
    isRead: boolean;
    createdAt: Date;
  }> = [];

  if (user.role === 'CYBER_AGENT') {
    const reminders = await getDueCertificateReminders(user.id);
    extraNotifications = reminders.map((rec) => {
      const state = calculateCertificateReminderState(rec.expiresAt, rec.reminderDaysBefore);
      const daysText = state.isExpired ? 'expired' : `${state.daysRemaining} day(s) left`;
      return {
        id: `reminder-${rec.id}`,
        title: `Certificate renewal: ${rec.customerName || 'Unknown'}`,
        message: `${rec.serviceName} (${rec.application?.applicationNo ?? 'N/A'}) — ${daysText}`,
        href: `/dashboard/agent/certificate-followups`,
        isRead: false,
        createdAt: rec.createdAt,
      };
    });
  }

  // merge DB notifications and reminder-based notifications, sort by createdAt desc
  type MergedNotification = {
    id: string;
    title: string;
    message: string;
    href: string | null;
    isRead: boolean;
    createdAt: Date;
  };

  const allNotifications: MergedNotification[] = [
    ...notifications.map((notification) => ({
      id: notification.id,
      title: notification.title,
      message: notification.message,
      href: notification.href,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
    })),
    ...extraNotifications,
  ];

  const merged = allNotifications
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      href: n.href,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
    }));

  // include reminder items in the unread count so they show as new
  const totalUnread = unreadCount + extraNotifications.filter((n) => !n.isRead).length;

  return NextResponse.json({
    notifications: merged,
    unreadCount: totalUnread,
  });
}
