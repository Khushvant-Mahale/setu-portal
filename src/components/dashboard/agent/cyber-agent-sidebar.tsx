'use client';

import type { Route } from 'next';
import {
  CalendarDays,
  ChevronDown,
  ClipboardList,
  FileClock,
  FilePlus2,
  Files,
  FolderLock,
  HandCoins,
  IndianRupee,
  LayoutDashboard,
  LifeBuoy,
  LibraryBig,
  Megaphone,
  NotebookTabs,
  Settings,
  Users,
  WalletCards,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { LogoutButton } from '@/components/auth/logout-button';

type NavItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  activeWhen?: (pathname: string, params: URLSearchParams) => boolean;
};

type NavGroup = {
  title?: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { label: 'Dashboard', href: '/dashboard/agent', icon: LayoutDashboard, activeWhen: (pathname) => pathname === '/dashboard/agent' },
      { label: 'New Application', href: '/dashboard/agent/new', icon: FilePlus2 },
      { label: 'Service Directory', href: '/dashboard/agent/service-directory', icon: LibraryBig },
      { label: 'Customers', href: '/dashboard/agent/customers', icon: Users },
    ],
  },
  {
    title: 'Applications',
    items: [
      { label: 'All Applications', href: '/dashboard/agent/applications', icon: ClipboardList, activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && !params.get('status') },
      { label: 'Drafts', href: '/dashboard/agent/applications?status=DRAFT', icon: FileClock, activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && params.get('status') === 'DRAFT' },
      {
        label: 'Corrections',
        href: '/dashboard/agent/applications?status=NEED_CORRECTION',
        icon: NotebookTabs,
        activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && params.get('status') === 'NEED_CORRECTION',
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
      { label: 'Service Fees', href: '/dashboard/agent/fees', icon: IndianRupee, activeWhen: (pathname) => pathname === '/dashboard/agent/fees' },
      { label: 'Updates', href: '/dashboard/agent/updates', icon: Megaphone, activeWhen: (pathname) => pathname === '/dashboard/agent/updates' },
      { label: 'Wallet', href: '/dashboard/agent/wallet', icon: WalletCards },
      { label: 'DigiLocker Documents', href: '/dashboard/agent/digilocker', icon: FolderLock },
      { label: 'Loan Facility', href: '/dashboard/agent/loans', icon: HandCoins },
      { label: 'Smart Calendar', href: '/dashboard/agent/calendar', icon: CalendarDays },
      { label: 'Payment Ledger', href: '/dashboard/agent/payment-ledger', icon: WalletCards },
      { label: 'Follow-up', href: '/dashboard/agent/certificate-followups', icon: FileClock },
    ],
  },
  {
    title: 'Records',
    items: [
      { label: 'Reports', href: '/dashboard/agent/reports', icon: NotebookTabs },
      { label: 'My Profile', href: '/dashboard/profile', icon: Users },
      { label: 'Settings', href: '/dashboard/agent/settings', icon: Settings },
    ],
  },
];

export function CyberAgentSidebar() {
  const pathname = usePathname() ?? '/dashboard/agent';
  const searchParams = useSearchParams();
  const safeSearchParams = searchParams ?? new URLSearchParams();

  return (
    <aside className="dashboard-sidebar rounded-xl border border-[#31406f] bg-gradient-to-b from-[#303b7d] via-[#3d3e78] to-[#65443f] p-4 text-white shadow-sm xl:sticky xl:top-4">
      <p className="px-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-100">Cyber Agent Section</p>
      <p className="mt-1 px-2 text-xs text-blue-100/90">Seva Kendra Operations</p>

      <nav className="mt-4 space-y-3">
        {NAV_GROUPS.map((group, groupIndex) => (
          <div key={group.title ?? `primary-${groupIndex}`} className={group.title ? 'rounded-xl border border-white/10 bg-white/[0.04] p-2' : 'space-y-1.5'}>
            {group.title ? (
              <div className="mb-1 flex items-center justify-between px-2 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-white/65">
                <span>{group.title}</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
            ) : null}

            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = item.activeWhen ? item.activeWhen(pathname, safeSearchParams) : pathname.startsWith(item.href.split('?')[0]);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href as Route}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'border border-blue-200 bg-white text-[#26306b] shadow-sm'
                        : 'text-white/88 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#26306b]' : 'text-white/85'}`} aria-hidden="true" />
                    <span className={isActive ? 'text-[#26306b]' : 'text-white/88'}>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-4 border-t border-white/15 pt-4">
        <div className="mb-3 flex items-center gap-2 px-2 text-xs text-white/80">
          <LifeBuoy className="h-4 w-4" aria-hidden="true" />
          <span>Help and session controls</span>
        </div>
        <LogoutButton />
      </div>
    </aside>
  );
}
