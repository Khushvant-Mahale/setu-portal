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
        <header className="dashboard-masthead relative rounded-[2.25rem] border border-[#0d2f61] bg-gradient-to-r from-[#0b3b82] via-[#104899] to-[#082d66] px-5 py-4 text-white shadow-md sm:px-6">
          {/* Ambient background glows */}
          <div className="absolute inset-0 overflow-hidden rounded-[2.25rem] pointer-events-none">
            <div className="absolute right-0 top-0 -mr-16 -mt-16 h-48 w-48 rounded-full bg-blue-500/10 blur-3xl" />
            <div className="absolute left-1/3 bottom-0 -mb-16 h-36 w-36 rounded-full bg-emerald-500/5 blur-3xl" />
          </div>
          
          <div className="relative z-10">
            <DashboardBreadcrumbs />
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-100/90">Setu Portal | Maharashtra E-Seva Portal</p>
                <p className="mt-1 text-[10px] text-blue-200/70 tracking-wider">सेतु पोर्टल | महाराष्ट्र ई-सेवा पोर्टल</p>
                <h1 className="mt-1 text-2xl font-semibold text-white sm:text-[1.85rem]">{title}</h1>
                <p className="mt-1 text-sm text-blue-100/80">{description}</p>
              </div>
              <div className="flex items-center gap-3">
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
                
                <Link 
                  href="/dashboard/profile" 
                  className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-1.5 transition-all duration-300 hover:bg-white/10 hover:border-white/20 hover:shadow-lg hover:-translate-y-0.5 text-left text-xs leading-4 text-blue-100"
                >
                  <div className="relative">
                    <div className="relative h-9 w-9 overflow-hidden rounded-full border border-white/20 bg-blue-900/50 shadow-inner transition-transform duration-300 group-hover:scale-105">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/api/users/avatar"
                        alt={`${user.name}'s Avatar`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                    </span>
                  </div>
                  <div className="pr-1">
                    <p className="font-semibold text-white leading-tight transition-colors duration-300 group-hover:text-sky-300">{user.name}</p>
                    <p className="text-[10px] text-blue-200/90 leading-tight mt-0.5 font-medium flex items-center gap-1">
                      <span>{ROLE_LABELS[user.role]}</span>
                      {user.district && (
                        <>
                          <span className="text-blue-300/40">•</span>
                          <span className="text-sky-300">{user.district}</span>
                        </>
                      )}
                    </p>
                    <p className="text-[8px] text-emerald-400 font-bold uppercase tracking-widest leading-none mt-1">Live Session</p>
                  </div>
                </Link>
                
                <LogoutButton />
              </div>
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
