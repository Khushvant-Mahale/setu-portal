'use client';

import type { Route } from 'next';
import { BarChart3, ClipboardList, IndianRupee, LayoutDashboard, MapPinned, Megaphone, Settings2, ShieldCheck, Users2, Wrench } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from '@/components/auth/logout-button';

type NavItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard/admin', icon: LayoutDashboard, exact: true },
  { label: 'Services', href: '/dashboard/admin/services', icon: Wrench },
  { label: 'Pricing', href: '/dashboard/admin/pricing', icon: IndianRupee },
  { label: 'Internal Users', href: '/dashboard/admin/users', icon: Users2 },
  { label: 'Applications', href: '/dashboard/admin/applications', icon: ClipboardList },
  { label: 'Reports', href: '/dashboard/admin/reports', icon: BarChart3 },
  { label: 'Settlements', href: '/dashboard/admin/settlements', icon: IndianRupee },
  { label: 'Updates', href: '/dashboard/admin/updates', icon: Megaphone },
  { label: 'Master Data', href: '/dashboard/admin/master-data', icon: MapPinned },
  { label: 'Settings', href: '/dashboard/admin/settings', icon: Settings2 },
];

export function AdminSidebar() {
  const pathname = usePathname() ?? '/dashboard/admin';

  return (
    <aside className="dashboard-sidebar rounded-2xl border border-[#0d2f61] bg-[#0b3b82] p-4 text-white shadow-sm xl:sticky xl:top-4 xl:h-[calc(100vh-2rem)] xl:overflow-y-auto">
      <p className="px-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-100">Admin Section</p>
      <p className="mt-1 px-2 text-xs text-blue-100/90">प्रशासन विभाग</p>

      <nav className="mt-4 space-y-1.5">
        {NAV_ITEMS.map((item) => {
          const isActive = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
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
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Admin session controls</span>
        </div>
        <LogoutButton />
      </div>
    </aside>
  );
}
