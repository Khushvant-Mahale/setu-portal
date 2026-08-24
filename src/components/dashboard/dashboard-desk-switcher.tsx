'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeftRight, UserCheck, Store } from 'lucide-react';
import type { Role } from '@prisma/client';

type DashboardDeskSwitcherProps = {
  userRole: Role;
};

export function DashboardDeskSwitcher({ userRole }: DashboardDeskSwitcherProps) {
  const pathname = usePathname() ?? '';

  // Only show for CYBER_AGENT or PROCESSOR roles (or when navigating agent/processor routes)
  if (userRole !== 'CYBER_AGENT' && userRole !== 'PROCESSOR') {
    return null;
  }

  const isAgentDesk = pathname.startsWith('/dashboard/agent') || pathname === '/dashboard';
  const isProcessorDesk = pathname.startsWith('/dashboard/processor');

  if (isAgentDesk) {
    return (
      <Link
        href="/dashboard/processor"
        className="group relative inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-md shadow-orange-500/20 transition-all duration-200 hover:from-amber-600 hover:to-orange-600 hover:shadow-lg hover:shadow-orange-500/30 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-1"
        title="Switch to Receiver Verification Desk"
      >
        <UserCheck className="h-4 w-4 transition-transform group-hover:scale-110" />
        <span className="hidden sm:inline font-semibold">Switch to</span>
        <span className="font-extrabold tracking-wide">Receiver Desk ⚡</span>
        <ArrowLeftRight className="h-3.5 w-3.5 text-amber-100 opacity-80 group-hover:opacity-100" />
      </Link>
    );
  }

  if (isProcessorDesk) {
    return (
      <Link
        href="/dashboard/agent"
        className="group relative inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition-all duration-200 hover:from-blue-700 hover:to-indigo-700 hover:shadow-lg hover:shadow-blue-500/30 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-1"
        title="Switch to Sender Application Desk"
      >
        <Store className="h-4 w-4 transition-transform group-hover:scale-110" />
        <span className="hidden sm:inline font-semibold">Switch to</span>
        <span className="font-extrabold tracking-wide">Sender Desk 🏪</span>
        <ArrowLeftRight className="h-3.5 w-3.5 text-blue-100 opacity-80 group-hover:opacity-100" />
      </Link>
    );
  }

  return null;
}
