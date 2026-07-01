'use client';

import type { Route } from 'next';
import { BarChart3, ClipboardList, IndianRupee, LayoutDashboard, MapPinned, Megaphone, Settings2, Users2, Wrench, Sparkles, MessageSquare, FileSignature } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSidebar } from '@/components/dashboard/sidebar-context';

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
  { label: 'Format Builder', href: '/dashboard/admin/formats', icon: FileSignature },
  { label: 'Internal Users', href: '/dashboard/admin/users', icon: Users2 },
  { label: 'Applications', href: '/dashboard/admin/applications', icon: ClipboardList },
  { label: 'Banner Sliders', href: '/dashboard/admin/banners', icon: Sparkles },
  { label: 'User Suggestions', href: '/dashboard/admin/suggestions', icon: MessageSquare },
  { label: 'Reports', href: '/dashboard/admin/reports', icon: BarChart3 },
  { label: 'Settlements', href: '/dashboard/admin/settlements', icon: IndianRupee },
  { label: 'Updates', href: '/dashboard/admin/updates', icon: Megaphone },
  { label: 'Master Data', href: '/dashboard/admin/master-data', icon: MapPinned },
  { label: 'Settings', href: '/dashboard/admin/settings', icon: Settings2 },
];

export function AdminSidebar() {
  const pathname = usePathname() ?? '/dashboard/admin';
  const { collapsed } = useSidebar();

  return (
    <aside className={`dashboard-sidebar shrink-0 border-r border-slate-200 bg-white flex flex-col h-full transition-all duration-300 ease-in-out ${collapsed ? 'w-[60px]' : 'w-64'}`}>
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {NAV_ITEMS.map((item) => {
          const isActive = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href as Route}
              data-active={isActive ? 'true' : 'false'}
              title={collapsed ? item.label : undefined}
              className={`flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                collapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5'
              } ${
                isActive
                  ? 'bg-[#e8f0fe] text-[#1a73e8] font-bold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#1a73e8]' : 'text-slate-500'}`} aria-hidden="true" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
