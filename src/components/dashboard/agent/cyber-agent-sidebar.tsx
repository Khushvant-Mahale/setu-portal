'use client';

import type { Route } from 'next';
import { ClipboardList, FileClock, FilePlus2, Files, LayoutDashboard, LifeBuoy, NotebookTabs, Settings, WalletCards, Users2 } from 'lucide-react';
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
    <aside className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur xl:sticky xl:top-6 xl:h-[calc(100vh-3rem)] xl:overflow-y-auto">
      <p className="px-2 text-xs font-semibold uppercase tracking-[0.2em] text-sky-200">Cyber Agent Panel</p>
      <nav className="mt-4 space-y-1.5">
        {NAV_ITEMS.map((item) => {
          const isActive = item.activeWhen ? item.activeWhen(pathname, safeSearchParams) : pathname.startsWith(item.href.split('?')[0]);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href as Route}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'border border-white/20 bg-white/15 text-white' : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-5 border-t border-white/10 pt-4">
        <div className="mb-3 flex items-center gap-2 px-2 text-xs text-slate-300">
          <LifeBuoy className="h-4 w-4" aria-hidden="true" />
          <span>Need support? Check Help Center.</span>
        </div>
        <LogoutButton />
      </div>
    </aside>
  );
}
