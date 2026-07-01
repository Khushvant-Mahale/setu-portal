import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getDueCertificateReminders, calculateCertificateReminderState } from '@/lib/cyber-agent';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const tab = searchParams.get('tab') || 'all';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date(startOfToday);
    endOfToday.setHours(23, 59, 59, 999);

    // Fetch DB notifications (limit to 200 for merging/filtering)
    const [dbNotifications, dbUnreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      prisma.notification.count({
        where: { userId: user.id, isRead: false },
      }),
    ]);

    // Map DB notifications to a uniform type
    type UnifiedNotification = {
      id: string;
      title: string;
      message: string;
      href: string | null;
      isRead: boolean;
      createdAt: Date;
      type: string; // 'application_status', 'certificate_reminder', 'agent_reminder', 'system', etc.
    };

    let notificationsList: UnifiedNotification[] = dbNotifications.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      href: n.href,
      isRead: n.isRead,
      createdAt: n.createdAt,
      type: n.type || 'system',
    }));

    let virtualUnreadCount = 0;

    // Generate virtual notifications for Cyber Agents
    if (user.role === 'CYBER_AGENT') {
      const [dueCertReminders, pendingFollowups, correctionApps, draftApps] = await Promise.all([
        // 1. Expiry Reminders
        getDueCertificateReminders(user.id),
        // 2. Pending Follow-ups due today or overdue
        prisma.agentReminder.findMany({
          where: {
            agentId: user.id,
            status: 'PENDING',
            reminderAt: { lte: endOfToday },
          },
          include: {
            customerProfile: { select: { name: true } },
          },
        }),
        // 3. Applications needing correction
        prisma.application.findMany({
          where: {
            submittedById: user.id,
            currentStatus: 'NEED_CORRECTION',
          },
          include: {
            service: { select: { name: true } },
          },
        }),
        // 4. Applications in draft
        prisma.application.findMany({
          where: {
            submittedById: user.id,
            currentStatus: 'DRAFT',
          },
          include: {
            service: { select: { name: true } },
          },
        }),
      ]);

      // Map Expiry Reminders
      const certRemindersMapped = dueCertReminders.map((rec) => {
        const state = calculateCertificateReminderState(rec.expiresAt, rec.reminderDaysBefore);
        const daysText = state.isExpired ? 'expired' : `${state.daysRemaining} day(s) left`;
        return {
          id: `reminder-${rec.id}`,
          title: `Certificate expiry: ${rec.customerName}`,
          message: `${rec.certificateType} for ${rec.customerName} - ${daysText}. Click to view options.`,
          href: `/dashboard/agent/certificate-followups`,
          isRead: false,
          createdAt: rec.expiresAt, // Sort by expiry date
          type: 'certificate_reminder',
        };
      });

      // Map Follow-ups
      const followupsMapped = pendingFollowups.map((rem) => {
        const isOverdue = rem.reminderAt < startOfToday;
        const timingText = isOverdue ? 'Overdue!' : 'Due today';
        const contactInfo = rem.customerName ? ` (${rem.customerName})` : '';
        return {
          id: `agent-reminder-${rem.id}`,
          title: `Follow-up reminder: ${rem.title}`,
          message: `${timingText}: ${rem.notes || rem.title}${contactInfo}. Click to view details.`,
          href: `/dashboard/agent/followups`,
          isRead: false,
          createdAt: rem.reminderAt,
          type: 'agent_reminder',
        };
      });

      // Map Corrections
      const correctionsMapped = correctionApps.map((app) => ({
        id: `correction-${app.id}`,
        title: `Correction Required: ${app.applicationNo}`,
        message: `Application for ${app.service.name} needs corrections. Reason: ${app.correctionRemark || 'Not specified'}.`,
        href: `/dashboard/agent/applications/${app.applicationNo}`,
        isRead: false,
        createdAt: app.correctionRequestedAt || app.updatedAt,
        type: 'application_correction',
      }));

      // Map Drafts
      const draftsMapped = draftApps.map((app) => ({
        id: `draft-${app.id}`,
        title: `Draft Application: ${app.applicationNo}`,
        message: `You have an unsubmitted draft for ${app.service.name}. Click to complete and submit.`,
        href: `/dashboard/agent/applications/${app.applicationNo}`,
        isRead: false,
        createdAt: app.updatedAt,
        type: 'application_draft',
      }));

      // Merge virtual ones into list
      notificationsList = [
        ...notificationsList,
        ...certRemindersMapped,
        ...followupsMapped,
        ...correctionsMapped,
        ...draftsMapped,
      ];

      virtualUnreadCount = certRemindersMapped.length + followupsMapped.length + correctionsMapped.length + draftsMapped.length;
    }

    // Sort by createdAt descending
    notificationsList.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    // Apply filtering based on tabs
    let filteredList = notificationsList;
    if (tab === 'unread') {
      filteredList = notificationsList.filter((n) => !n.isRead);
    } else if (tab === 'applications') {
      filteredList = notificationsList.filter(
        (n) => n.type.startsWith('application') || n.type.includes('correction') || n.type.includes('draft')
      );
    } else if (tab === 'expiry') {
      filteredList = notificationsList.filter((n) => n.type === 'certificate_reminder');
    } else if (tab === 'followups') {
      filteredList = notificationsList.filter((n) => n.type === 'agent_reminder');
    } else if (tab === 'system') {
      filteredList = notificationsList.filter((n) => n.type === 'system');
    }

    // Paginate in-memory
    const totalItems = filteredList.length;
    const startIndex = (page - 1) * limit;
    const paginatedList = filteredList.slice(startIndex, startIndex + limit);

    return NextResponse.json({
      success: true,
      notifications: paginatedList.map((n) => ({
        ...n,
        createdAt: n.createdAt.toISOString(),
      })),
      pagination: {
        total: totalItems,
        page,
        limit,
        totalPages: Math.ceil(totalItems / limit),
      },
      unreadCount: dbUnreadCount + virtualUnreadCount,
    });
  } catch (error) {
    console.error('Failed to fetch notifications:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
