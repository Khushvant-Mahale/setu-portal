'use client';

import type { Route } from 'next';
import { BadgeX, CheckCheck, ClipboardCheck, FileSearch, IndianRupee, LayoutDashboard, ListTodo, LogOut, TimerReset, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { LogoutButton } from '@/components/auth/logout-button';

type NavItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  activeWhen?: (pathname: string, params: URLSearchParams) => boolean;
};

const NAV_ITEMS: NavItem[] = [
  { label: 'Unassigned Pool', href: '/dashboard/processor/unassigned', icon: LayoutDashboard, activeWhen: (pathname) => pathname === '/dashboard/processor/unassigned' || pathname === '/dashboard/processor' },
  { label: 'Assigned Queue', href: '/dashboard/processor/assigned', icon: ListTodo, activeWhen: (pathname, params) => pathname === '/dashboard/processor/assigned' && !params.get('status') },
  {
    label: 'Under Review',
    href: '/dashboard/processor/assigned?status=UNDER_REVIEW',
    icon: FileSearch,
    activeWhen: (pathname, params) => pathname === '/dashboard/processor/assigned' && params.get('status') === 'UNDER_REVIEW',
  },
  {
    label: 'Need Correction',
    href: '/dashboard/processor/assigned?status=NEED_CORRECTION',
    icon: TimerReset,
    activeWhen: (pathname, params) => pathname === '/dashboard/processor/assigned' && params.get('status') === 'NEED_CORRECTION',
  },
  {
    label: 'Corrected',
    href: '/dashboard/processor/assigned?status=CORRECTED',
    icon: CheckCheck,
    activeWhen: (pathname, params) => pathname === '/dashboard/processor/assigned' && params.get('status') === 'CORRECTED',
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

  return (
    <aside className="dashboard-sidebar rounded-2xl border border-[#0d2f61] bg-[#0b3b82] p-4 text-white shadow-sm xl:sticky xl:top-4 xl:h-[calc(100vh-2rem)] xl:overflow-y-auto">
      <p className="px-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-100">Processor Section</p>
      <p className="mt-1 px-2 text-xs text-blue-100/90">प्रकरण निवारण कक्ष</p>
      <nav className="mt-4 space-y-1.5">
        {NAV_ITEMS.map((item) => {
          const isActive = item.activeWhen ? item.activeWhen(pathname, safeSearchParams) : pathname.startsWith(item.href.split('?')[0]);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href as Route}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'border border-blue-200 bg-white text-[#0b3b82] shadow-sm'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-[#0b3b82]' : 'text-white/85'}`} aria-hidden="true" />
              <span className={isActive ? 'text-[#0b3b82]' : 'text-white/85'}>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-5 border-t border-white/15 pt-4">
        <div className="mb-3 flex items-center gap-2 px-2 text-xs text-blue-100/90">
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Session controls</span>
        </div>
        <LogoutButton />
      </div>
    </aside>
  );
}
