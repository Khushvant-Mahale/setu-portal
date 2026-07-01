'use client';

import type { Route } from 'next';
import { BadgeX, Bell, CheckCheck, ClipboardCheck, FileSearch, IndianRupee, LayoutDashboard, ListTodo, TimerReset, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useSidebar } from '@/components/dashboard/sidebar-context';
import { useSidebarCounts, type SidebarCounts } from '@/components/dashboard/sidebar-counts-context';

type NavItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  activeWhen?: (pathname: string, params: URLSearchParams) => boolean;
  badgeKey?: keyof SidebarCounts;
};

const NAV_ITEMS: NavItem[] = [
  { label: 'Unassigned Pool', href: '/dashboard/processor/unassigned', icon: LayoutDashboard, activeWhen: (pathname) => pathname === '/dashboard/processor/unassigned' || pathname === '/dashboard/processor', badgeKey: 'unassigned' },
  { label: 'Notifications', href: '/dashboard/processor/notifications', icon: Bell, badgeKey: 'unreadNotifications' },
  { label: 'Assigned Queue', href: '/dashboard/processor/assigned', icon: ListTodo, activeWhen: (pathname, params) => pathname === '/dashboard/processor/assigned' && !params.get('status'), badgeKey: 'assigned' },
  {
    label: 'Under Review',
    href: '/dashboard/processor/assigned?status=UNDER_REVIEW',
    icon: FileSearch,
    activeWhen: (pathname, params) => pathname === '/dashboard/processor/assigned' && params.get('status') === 'UNDER_REVIEW',
    badgeKey: 'underReview',
  },
  {
    label: 'Need Correction',
    href: '/dashboard/processor/assigned?status=NEED_CORRECTION',
    icon: TimerReset,
    activeWhen: (pathname, params) => pathname === '/dashboard/processor/assigned' && params.get('status') === 'NEED_CORRECTION',
    badgeKey: 'needCorrection',
  },
  {
    label: 'Corrected',
    href: '/dashboard/processor/assigned?status=CORRECTED',
    icon: CheckCheck,
    activeWhen: (pathname, params) => pathname === '/dashboard/processor/assigned' && params.get('status') === 'CORRECTED',
    badgeKey: 'corrected',
  },
  {
    label: 'Completed',
    href: '/dashboard/processor/assigned?status=COMPLETED',
    icon: ClipboardCheck,
    activeWhen: (pathname, params) => pathname === '/dashboard/processor/assigned' && params.get('status') === 'COMPLETED',
  },
  {
    label: 'Rejected',
    href: '/dashboard/processor/assigned?status=REJECTED',
    icon: BadgeX,
    activeWhen: (pathname, params) => pathname === '/dashboard/processor/assigned' && params.get('status') === 'REJECTED',
  },
  {
    label: 'My Earnings',
    href: '/dashboard/processor/earnings',
    icon: IndianRupee,
    activeWhen: (pathname) => pathname === '/dashboard/processor/earnings',
  },
  {
    label: 'My Profile',
    href: '/dashboard/profile',
    icon: User,
    activeWhen: (pathname) => pathname === '/dashboard/profile',
  },
];

export function ProcessorSidebar() {
  const pathname = usePathname() ?? '/dashboard/processor';
  const searchParams = useSearchParams();
  const safeSearchParams = searchParams ?? new URLSearchParams();
  const { collapsed } = useSidebar();
  const { counts } = useSidebarCounts();

  return (
    <aside className={`dashboard-sidebar shrink-0 border-r border-slate-200 bg-white flex flex-col h-full transition-all duration-300 ease-in-out ${collapsed ? 'w-[60px]' : 'w-64'}`}>
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {NAV_ITEMS.map((item) => {
          const isActive = item.activeWhen ? item.activeWhen(pathname, safeSearchParams) : pathname.startsWith(item.href.split('?')[0]);
          const Icon = item.icon;
          const count = item.badgeKey ? (counts[item.badgeKey] ?? 0) : 0;

          return (
            <Link
              key={item.href}
              href={item.href as Route}
              data-active={isActive ? 'true' : 'false'}
              title={collapsed ? `${item.label}${count > 0 ? ` (${count})` : ''}` : undefined}
              className={`flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                collapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5'
              } ${
                isActive
                  ? 'bg-[#e8f0fe] text-[#1a73e8] font-bold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <div className="relative shrink-0">
                <Icon className={`h-4 w-4 ${isActive ? 'text-[#1a73e8]' : 'text-slate-500'}`} aria-hidden="true" />
                {collapsed && count > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white animate-pulse" />
                )}
              </div>
              {!collapsed && <span className="truncate">{item.label}</span>}
              {!collapsed && count > 0 && (
                <span className={`ml-auto inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none min-w-[18px] transition-all duration-200 ${
                  isActive
                    ? 'bg-[#1a73e8] text-white shadow-sm'
                    : 'bg-rose-500 text-white shadow-xs'
                }`}>
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
