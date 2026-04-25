import type { ReactNode } from 'react';
import Link from 'next/link';
import { LogoutButton } from '@/components/auth/logout-button';
import { DashboardBreadcrumbs } from '@/components/dashboard/dashboard-breadcrumbs';
import { NotificationBell } from '@/components/dashboard/notification-bell';
import type { AppUser } from '@/lib/auth';
import { getUnreadNotificationCount, getUserNotifications } from '@/lib/notifications';
import { ROLE_LABELS } from '@/lib/portal-config';

type DashboardShellProps = {
  title: string;
  description: string;
  user: AppUser;
  children: ReactNode;
};

export async function DashboardShell({ title, description, user, children }: DashboardShellProps) {
  const [notifications, unreadCount] = await Promise.all([
    getUserNotifications(user.id),
    getUnreadNotificationCount(user.id),
  ]);

  return (
    <div className="gov-dashboard min-h-screen bg-[#eef3f8] px-3 py-3 sm:px-5 lg:px-6">
      <div className="mx-auto w-full max-w-[96rem]">
        <header className="dashboard-masthead rounded-[2.25rem] border border-[#0d2f61] bg-[#0b3b82] px-5 py-4 text-white shadow-sm sm:px-6">
          <DashboardBreadcrumbs />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-100">Setu Portal | Maharashtra E-Seva Portal</p>
              <p className="mt-1 text-[11px] text-blue-100/90">सेतु पोर्टल | महाराष्ट्र ई-सेवा पोर्टल</p>
              <h1 className="mt-1 text-2xl font-semibold text-white sm:text-[1.85rem]">{title}</h1>
              <p className="mt-1 text-sm text-blue-100">{description}</p>
            </div>
            <div className="flex items-start gap-3">
              <NotificationBell
                initialNotifications={notifications.map((notification) => ({
                  id: notification.id,
                  title: notification.title,
                  message: notification.message,
                  href: notification.href,
                  isRead: notification.isRead,
                  createdAt: notification.createdAt.toISOString(),
                }))}
                initialUnreadCount={unreadCount}
              />
              <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-right text-xs leading-5 text-blue-50">
                <p className="font-semibold text-white">{user.name}</p>
                <p>{ROLE_LABELS[user.role]}</p>
                <p>Government Service Session</p>
              </div>
              <LogoutButton />
            </div>
          </div>
        </header>

        <main className="dashboard-content mt-3 rounded-[2.25rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
          {user.role === 'ADMIN' ? (
            <div className="mb-4 flex flex-wrap justify-end gap-2">
              <Link
                href="/dashboard/admin"
                className="rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-slate-700 transition hover:bg-slate-100"
              >
                Service Administration
              </Link>
            </div>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
