'use client';

import type { Route } from 'next';
import {
  Bell,
  CalendarDays,
  ClipboardList,
  FileClock,
  FilePlus2,
  Files,
  FileSignature,
  FolderLock,
  HandCoins,
  LayoutDashboard,
  MessageSquare,
  NotebookTabs,
  Users,
  WalletCards,
  Wrench,
} from 'lucide-react';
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

type NavGroup = {
  title?: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { label: 'Dashboard', href: '/dashboard/agent', icon: LayoutDashboard, activeWhen: (pathname) => pathname === '/dashboard/agent' },
      { label: 'Notifications', href: '/dashboard/agent/notifications', icon: Bell, badgeKey: 'unreadNotifications' },
      { label: 'New Application', href: '/dashboard/agent/new', icon: FilePlus2 },
      { label: 'Customers', href: '/dashboard/agent/customers', icon: Users },
    ],
  },
  {
    title: 'Applications',
    items: [
      { label: 'All Applications', href: '/dashboard/agent/applications', icon: ClipboardList, activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && !params.get('status') },
      { label: 'Drafts', href: '/dashboard/agent/applications?status=DRAFT', icon: FileClock, activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && params.get('status') === 'DRAFT', badgeKey: 'drafts' },
      {
        label: 'Corrections',
        href: '/dashboard/agent/applications?status=NEED_CORRECTION',
        icon: NotebookTabs,
        activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && params.get('status') === 'NEED_CORRECTION',
        badgeKey: 'corrections',
      },
      {
        label: 'Completed',
        href: '/dashboard/agent/applications?status=COMPLETED',
        icon: Files,
        activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && params.get('status') === 'COMPLETED',
      },
    ],
  },
  {
    title: 'Office Desk',
    items: [
      {
        label: 'Utility Tools',
        href: '/dashboard/agent/tools',
        icon: Wrench,
        activeWhen: (pathname) => pathname === '/dashboard/agent/tools' || pathname.startsWith('/dashboard/agent/tools/'),
      },
      { label: 'Ready Formats', href: '/dashboard/agent/formats', icon: FileSignature },
      { label: 'Wallet', href: '/dashboard/agent/wallet', icon: WalletCards },
      { label: 'DigiLocker Documents', href: '/dashboard/agent/digilocker', icon: FolderLock },
      { label: 'Loan Facility', href: '/dashboard/agent/loans', icon: HandCoins },
      { label: 'Smart Calendar', href: '/dashboard/agent/calendar', icon: CalendarDays, badgeKey: 'calendar' },
      { label: 'KhataBook (Ledger)', href: '/dashboard/agent/payment-ledger', icon: WalletCards },
      { label: 'Expiry Reminder', href: '/dashboard/agent/certificate-followups', icon: FileClock, badgeKey: 'expiry' },
      { label: 'Follow-up', href: '/dashboard/agent/followups', icon: CalendarDays, badgeKey: 'followups' },
      { label: 'Bulk Message', href: '/dashboard/agent/bulk-message', icon: MessageSquare },
    ],
  },
];

export function CyberAgentSidebar() {
  const pathname = usePathname() ?? '/dashboard/agent';
  const searchParams = useSearchParams();
  const safeSearchParams = searchParams ?? new URLSearchParams();
  const { collapsed } = useSidebar();
  const { counts } = useSidebarCounts();

  return (
    <aside className={`dashboard-sidebar shrink-0 border-r border-slate-200 bg-white flex flex-col h-full overflow-y-scroll [scrollbar-width:none] [&::-webkit-scrollbar]:hidden transition-all duration-300 ease-in-out ${collapsed ? 'w-[60px]' : 'w-64'}`}>
      <nav className="flex-1 px-2 py-4 space-y-4 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {NAV_GROUPS.map((group, groupIndex) => (
          <div key={group.title ?? `primary-${groupIndex}`} className="space-y-1">
            {group.title && !collapsed ? (
              <div className="px-3 pt-2 pb-1 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-slate-400">
                <span>{group.title}</span>
              </div>
            ) : group.title && collapsed ? (
              <div className="px-2 pt-2 pb-1">
                <div className="h-px w-full rounded bg-slate-200" />
              </div>
            ) : null}

            <div className="space-y-1">
              {group.items.map((item) => {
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
                      collapsed ? 'justify-center px-2 py-2' : 'px-3 py-2'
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
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
