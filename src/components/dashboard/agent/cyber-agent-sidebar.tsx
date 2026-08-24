'use client';

import type { Route } from 'next';
import {
  ArrowRightLeft,
  Bell,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileClock,
  FilePlus2,
  Files,
  FileSignature,
  FolderLock,
  HandCoins,
  IndianRupee,
  LayoutDashboard,
  ListTodo,
  MessageSquare,
  Network,
  NotebookTabs,
  Users,
  WalletCards,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useSidebar } from '@/components/dashboard/sidebar-context';
import { useSidebarCounts, type SidebarCounts } from '@/components/dashboard/sidebar-counts-context';
import { useLanguage } from '@/context/language-context';

type NavItem = {
  label: string;
  key: string;
  href: string;
  icon: typeof LayoutDashboard;
  activeWhen?: (pathname: string, params: URLSearchParams) => boolean;
  badgeKey?: keyof SidebarCounts;
};

type NavGroup = {
  title?: string;
  titleKey?: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { label: 'Dashboard', key: 'dashboard', href: '/dashboard/agent', icon: LayoutDashboard, activeWhen: (pathname) => pathname === '/dashboard/agent' || pathname === '/dashboard' || pathname === '/dashboard/sender' },
      { label: 'Notifications', key: 'notifications', href: '/dashboard/notifications', icon: Bell, activeWhen: (pathname) => pathname.startsWith('/dashboard/notifications'), badgeKey: 'unreadNotifications' },
      { label: 'New Application', key: 'new_application', href: '/dashboard/agent/new', icon: FilePlus2 },
      { label: 'Customers', key: 'customers', href: '/dashboard/customers', icon: Users, activeWhen: (pathname) => pathname.startsWith('/dashboard/customers') || pathname.startsWith('/dashboard/agent/customers') },
    ],
  },
  {
    title: 'Sender Desk 🏪',
    titleKey: 'sender_desk',
    items: [
      { label: 'All Applications', key: 'all_applications', href: '/dashboard/agent/applications', icon: ClipboardList, activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && !params.get('status') },
      { label: 'Drafts', key: 'drafts', href: '/dashboard/agent/applications?status=DRAFT', icon: FileClock, activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && params.get('status') === 'DRAFT', badgeKey: 'drafts' },
      {
        label: 'Corrections',
        key: 'corrections',
        href: '/dashboard/agent/applications?status=NEED_CORRECTION',
        icon: NotebookTabs,
        activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && params.get('status') === 'NEED_CORRECTION',
        badgeKey: 'corrections',
      },
      {
        label: 'Completed',
        key: 'completed',
        href: '/dashboard/agent/applications?status=COMPLETED',
        icon: Files,
        activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && params.get('status') === 'COMPLETED',
      },
    ],
  },
  {
    title: 'Receiver Desk ⚡',
    titleKey: 'receiver_desk',
    items: [
      { label: 'Unassigned Pool', key: 'unassigned_pool', href: '/dashboard/processor/unassigned', icon: ListTodo, activeWhen: (pathname) => pathname === '/dashboard/processor/unassigned' || pathname === '/dashboard/receiver', badgeKey: 'unassigned' },
      { label: 'Assigned Queue', key: 'assigned_queue', href: '/dashboard/processor/assigned', icon: ClipboardCheck, activeWhen: (pathname) => pathname === '/dashboard/processor/assigned', badgeKey: 'assigned' },
      { label: 'Direct Transfers', key: 'direct_transfers', href: '/dashboard/processor/transfers', icon: ArrowRightLeft, activeWhen: (pathname) => pathname.startsWith('/dashboard/processor/transfers') || pathname.startsWith('/dashboard/receiver/transfers'), badgeKey: 'directTransfers' },
      { label: 'Processor Earnings', key: 'processor_earnings', href: '/dashboard/processor/earnings', icon: IndianRupee, activeWhen: (pathname) => pathname === '/dashboard/processor/earnings' },
    ],
  },
  {
    title: 'Office Desk',
    titleKey: 'office_desk',
    items: [
      {
        label: 'Utility Tools',
        key: 'utility_tools',
        href: '/dashboard/tools',
        icon: Wrench,
        activeWhen: (pathname) => pathname.startsWith('/dashboard/tools') || pathname.startsWith('/dashboard/agent/tools'),
      },
      { label: 'Ready Formats', key: 'ready_formats', href: '/dashboard/formats', icon: FileSignature, activeWhen: (pathname) => pathname.startsWith('/dashboard/formats') || pathname.startsWith('/dashboard/agent/formats') },
      { label: 'DigiLocker Documents', key: 'digilocker_documents', href: '/dashboard/digilocker', icon: FolderLock, activeWhen: (pathname) => pathname.startsWith('/dashboard/digilocker') || pathname.startsWith('/dashboard/agent/digilocker') },
      { label: 'Network of Operators', key: 'network_operators', href: '/dashboard/network', icon: Network, activeWhen: (pathname) => pathname.startsWith('/dashboard/network') },
      { label: 'Smart Calendar', key: 'smart_calendar', href: '/dashboard/agent/calendar', icon: CalendarDays, badgeKey: 'calendar' },
      { label: 'KhataBook (Ledger)', key: 'khata_book', href: '/dashboard/payment-ledger', icon: WalletCards, activeWhen: (pathname) => pathname.startsWith('/dashboard/payment-ledger') || pathname.startsWith('/dashboard/agent/payment-ledger') },
      { label: 'Expiry Reminder', key: 'expiry_reminder', href: '/dashboard/agent/certificate-followups', icon: FileClock, badgeKey: 'expiry' },
      { label: 'Follow-up', key: 'followup', href: '/dashboard/agent/followups', icon: CalendarDays, badgeKey: 'followups' },
      { label: 'Bulk Message', key: 'bulk_message', href: '/dashboard/agent/bulk-message', icon: MessageSquare },
    ],
  },
];

export function CyberAgentSidebar() {
  const pathname = usePathname() ?? '/dashboard/agent';
  const searchParams = useSearchParams();
  const safeSearchParams = searchParams ?? new URLSearchParams();
  const { collapsed } = useSidebar();
  const { counts } = useSidebarCounts();
  const { t } = useLanguage();

  return (
    <aside className={`dashboard-sidebar shrink-0 border-r border-slate-200 bg-white flex flex-col h-full overflow-y-scroll [scrollbar-width:none] [&::-webkit-scrollbar]:hidden transition-all duration-300 ease-in-out ${collapsed ? 'w-[60px]' : 'w-64'}`}>
      <nav className="flex-1 px-2 py-4 space-y-4 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {NAV_GROUPS.map((group, groupIndex) => (
          <div key={group.title ?? `primary-${groupIndex}`} className="space-y-1">
            {group.title && !collapsed ? (
              <div className="px-3 pt-2 pb-1 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-slate-400">
                <span>{group.titleKey ? t(group.titleKey, group.title) : group.title}</span>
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
                const labelText = item.key ? t(item.key, item.label) : item.label;

                return (
                  <Link
                    key={item.href}
                    href={item.href as Route}
                    data-active={isActive ? 'true' : 'false'}
                    title={collapsed ? `${labelText}${count > 0 ? ` (${count})` : ''}` : undefined}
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
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-extrabold text-white ring-2 ring-white animate-pulse">
                          {count > 9 ? '9+' : count}
                        </span>
                      )}
                    </div>
                    {!collapsed && <span className="truncate">{labelText}</span>}
                    {!collapsed && count > 0 && (
                      <span className={`ml-auto inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-extrabold leading-none min-w-[20px] shadow-sm transition-all duration-200 ${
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
