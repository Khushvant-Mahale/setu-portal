'use client';

import type { Route } from 'next';
import { BarChart3, ClipboardList, IndianRupee, LayoutDashboard, MapPinned, Megaphone, Settings2, ShieldCheck, Users2, Wrench, Sparkles, MessageSquare, FileSignature } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSidebar } from '@/components/dashboard/sidebar-context';

type NavItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  badge?: number;
};

function buildNavItems(pendingVerificationsCount: number): NavItem[] {
  return [
    { label: 'Dashboard', href: '/dashboard/admin', icon: LayoutDashboard, exact: true },
    { label: 'Verifications', href: '/dashboard/admin/verifications', icon: ShieldCheck, badge: pendingVerificationsCount },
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
}

type AdminSidebarProps = {
  pendingVerificationsCount?: number;
};

export function AdminSidebar({ pendingVerificationsCount = 0 }: AdminSidebarProps) {
  const pathname = usePathname() ?? '/dashboard/admin';
  const { collapsed } = useSidebar();
  const NAV_ITEMS = buildNavItems(pendingVerificationsCount);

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
              className={`relative flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                collapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5'
              } ${
                isActive
                  ? 'bg-[#e8f0fe] text-[#1a73e8] font-bold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <div className="relative shrink-0">
                <Icon className={`h-4 w-4 ${isActive ? 'text-[#1a73e8]' : 'text-slate-500'}`} aria-hidden="true" />
                {item.badge != null && item.badge > 0 && collapsed && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold text-white leading-none">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </div>
              {!collapsed && (
                <span className="flex flex-1 items-center justify-between gap-2 truncate">
                  <span className="truncate">{item.label}</span>
                  {item.badge != null && item.badge > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white leading-none">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
