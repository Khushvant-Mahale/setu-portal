import 'server-only';
import { Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';

type NotificationInput = {
  userId: string;
  title: string;
  message: string;
  type: string;
  applicationId?: string | null;
  applicationNo?: string | null;
  href?: string | null;
};

type ApplicationNotificationInput = {
  userId: string;
  role: Role;
  title: string;
  message: string;
  type: string;
  applicationId?: string | null;
  applicationNo?: string | null;
  href?: string | null;
};

function getRoleApplicationHref(role: Role, applicationNo: string) {
  switch (role) {
    case 'CYBER_AGENT':
      return `/dashboard/agent/applications/${applicationNo}`;
    case 'USER':
      return `/dashboard/user/applications/${applicationNo}`;
    case 'PROCESSOR':
      return `/dashboard/processor/assigned/${applicationNo}`;
    case 'ADMIN':
      return '/dashboard/admin';
    default:
      return '/dashboard';
  }
}

export function getProcessorUnassignedHref() {
  return '/dashboard/processor/unassigned';
}

export async function createNotification(input: NotificationInput) {
  return prisma.notification.create({
    data: {
      userId: input.userId,
      title: input.title,
      message: input.message,
      type: input.type,
      applicationId: input.applicationId ?? null,
      applicationNo: input.applicationNo ?? null,
      href: input.href ?? null,
    },
  });
}

export async function createApplicationNotification(input: ApplicationNotificationInput) {
  const resolvedHref =
    input.href ?? (input.applicationNo ? getRoleApplicationHref(input.role, input.applicationNo) : null);

  return createNotification({
    userId: input.userId,
    title: input.title,
    message: input.message,
    type: input.type,
    applicationId: input.applicationId ?? null,
    applicationNo: input.applicationNo ?? null,
    href: resolvedHref,
  });
}

export async function getUnreadNotificationCount(userId: string) {
  return prisma.notification.count({
    where: {
      userId,
      isRead: false,
    },
  });
}

export async function getUserNotifications(userId: string, limit = 12) {
  return prisma.notification.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: limit,
  });
}

export async function markNotificationRead(userId: string, notificationId: string) {
  await prisma.notification.updateMany({
    where: {
      id: notificationId,
      userId,
      isRead: false,
    },
    data: {
      isRead: true,
    },
  });
}

export async function markAllNotificationsRead(userId: string) {
  await prisma.notification.updateMany({
    where: {
      userId,
      isRead: false,
    },
    data: {
      isRead: true,
    },
  });
}
