'use client';

import type { Route } from 'next';
import { ClipboardList, FileClock, FilePlus2, Files, LayoutDashboard, LifeBuoy, NotebookTabs, Settings, Users2, WalletCards } from 'lucide-react';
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
  { label: 'Dashboard', href: '/dashboard/agent', icon: LayoutDashboard, activeWhen: (pathname) => pathname === '/dashboard/agent' },
  { label: 'New Application', href: '/dashboard/agent/new', icon: FilePlus2 },
  { label: 'My Applications', href: '/dashboard/agent/applications', icon: ClipboardList, activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && !params.get('status') },
  { label: 'Draft Applications', href: '/dashboard/agent/applications?status=DRAFT', icon: FileClock, activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && params.get('status') === 'DRAFT' },
  {
    label: 'Pending / Correction',
    href: '/dashboard/agent/applications?status=NEED_CORRECTION',
    icon: NotebookTabs,
    activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && params.get('status') === 'NEED_CORRECTION',
  },
  {
    label: 'Completed Applications',
    href: '/dashboard/agent/applications?status=COMPLETED',
    icon: Files,
    activeWhen: (pathname, params) => pathname === '/dashboard/agent/applications' && params.get('status') === 'COMPLETED',
  },
  { label: 'Customers', href: '/dashboard/agent/customers', icon: Users2 },
  { label: 'Wallet / Balance', href: '/dashboard/agent/wallet', icon: WalletCards },
  { label: 'Reports', href: '/dashboard/agent/reports', icon: NotebookTabs },
  { label: 'Settings', href: '/dashboard/agent/settings', icon: Settings },
];

export function CyberAgentSidebar() {
  const pathname = usePathname() ?? '/dashboard/agent';
  const searchParams = useSearchParams();
  const safeSearchParams = searchParams ?? new URLSearchParams();

  return (
    <aside className="dashboard-sidebar rounded-2xl border border-[#0d2f61] bg-[#0b3b82] p-4 text-white shadow-sm xl:sticky xl:top-4 xl:h-[calc(100vh-2rem)] xl:overflow-y-auto">
      <p className="px-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-100">Cyber Agent Section</p>
      <p className="mt-1 px-2 text-xs text-blue-100/90">सेवा केंद्र संचालन</p>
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
          <LifeBuoy className="h-4 w-4" aria-hidden="true" />
          <span>Help and session controls</span>
        </div>
        <LogoutButton />
      </div>
    </aside>
  );
}
