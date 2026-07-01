import type { ReactNode } from 'react';
import { NotificationBell } from '@/components/dashboard/notification-bell';
import { RefreshButton } from '@/components/dashboard/refresh-button';
import type { AppUser } from '@/lib/auth';
import { getUnreadNotificationCount, getUserNotifications } from '@/lib/notifications';
import { CyberAgentSidebar } from '@/components/dashboard/agent/cyber-agent-sidebar';
import { AdminSidebar } from '@/components/dashboard/admin/admin-sidebar';
import { ProcessorSidebar } from '@/components/dashboard/processor/processor-sidebar';
import { DashboardBreadcrumbs } from '@/components/dashboard/dashboard-breadcrumbs';
import { UserProfileDropdown } from '@/components/dashboard/user-profile-dropdown';
import { SidebarProvider } from '@/components/dashboard/sidebar-context';
import { SidebarCollapseToggle } from '@/components/dashboard/sidebar-collapse-toggle';
import { SidebarCountsProvider } from '@/components/dashboard/sidebar-counts-context';

type DashboardShellProps = {
  title?: string;
  description?: string;
  user: AppUser;
  children: ReactNode;
};

const ROLE_TITLES: Record<string, { main: string; sub: string }> = {
  CYBER_AGENT: { main: 'CYBER AGENT', sub: 'Seva Kendra Operations' },
  ADMIN: { main: 'ADMIN', sub: 'प्रशासन विभाग' },
  PROCESSOR: { main: 'PROCESSOR', sub: 'प्रकरण निवारण कक्ष' },
};

import { getSystemTheme } from '@/lib/theme';

export async function DashboardShell({ user, children }: DashboardShellProps) {
  const [notifications, unreadCount, theme] = await Promise.all([
    getUserNotifications(user.id),
    getUnreadNotificationCount(user.id),
    getSystemTheme(user.id),
  ]);

  const btnRgbs: Record<string, { rgb: string; text: string; border: string }> = {
    blue: {
      rgb: '26, 115, 232',
      text: '#1a73e8',
      border: '4px solid #1a73e8',
    },
    emerald: {
      rgb: '16, 185, 129',
      text: '#10b981',
      border: '4px solid #10b981',
    },
    indigo: {
      rgb: '99, 102, 241',
      text: '#6366f1',
      border: '4px solid #6366f1',
    },
    rose: {
      rgb: '244, 63, 94',
      text: '#f43f5e',
      border: '4px solid #f43f5e',
    },
    saffron: {
      rgb: '234, 88, 12',
      text: '#ea580c',
      border: '4px solid #ea580c',
    },
    white: {
      rgb: '255, 255, 255',
      text: '#ffffff',
      border: '4px solid #ffffff',
    },
  };

  const selectedBtnColor = btnRgbs[theme.sidebarBtnBg] || btnRgbs.blue;
  const activeOpacity = theme.sidebarActiveBtnOpacity || '0.15';

  let sidebarBtnBgStyle = `rgba(${selectedBtnColor.rgb}, ${activeOpacity})`;
  let sidebarBtnBorderStyle = selectedBtnColor.border;
  let sidebarBtnBlurStyle = 'none';
  let sidebarBtnShadowStyle = '0 1px 2px rgba(0, 0, 0, 0.05)';

  if (theme.sidebarBtnStyle === 'glassy') {
    sidebarBtnBgStyle = theme.textColor === 'white'
      ? `rgba(255, 255, 255, ${activeOpacity})`
      : `rgba(15, 23, 42, ${activeOpacity})`;
    sidebarBtnBorderStyle = 'none';
    sidebarBtnBlurStyle = 'blur(12px)';
    sidebarBtnShadowStyle = theme.textColor === 'white'
      ? 'inset 0 1px 1px rgba(255, 255, 255, 0.2), 0 4px 12px rgba(0, 0, 0, 0.1)'
      : 'inset 0 1px 1px rgba(255, 255, 255, 0.6), 0 4px 12px rgba(0, 0, 0, 0.05)';
  }

  // Inactive buttons background style
  const inactiveBtnBgStyle = theme.sidebarInactiveBtnBg === 'filled'
    ? (theme.textColor === 'white' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.04)')
    : 'transparent';

  // Resolve custom text colors – 'auto' falls back to textColor-derived values
  const isAutoSidebarText = !theme.sidebarTextColor || theme.sidebarTextColor === 'auto';
  const isAutoHeaderText = !theme.headerTextColor || theme.headerTextColor === 'auto';

  // Sidebar text colors
  const sidebarText = isAutoSidebarText
    ? (theme.textColor === 'white' ? 'rgba(255, 255, 255, 0.75)' : '#475569')
    : theme.sidebarTextColor;
  const sidebarTextHover = isAutoSidebarText
    ? (theme.textColor === 'white' ? '#ffffff' : '#0f172a')
    : theme.sidebarTextColor;
  const sidebarMuted = isAutoSidebarText
    ? (theme.textColor === 'white' ? 'rgba(255, 255, 255, 0.5)' : '#64748b')
    : `${theme.sidebarTextColor}99`; // 60% opacity via hex alpha

  // Header text colors
  const headerText = isAutoHeaderText
    ? (theme.textColor === 'white' ? '#ffffff' : '#0f172a')
    : theme.headerTextColor;
  const headerTextMuted = isAutoHeaderText
    ? (theme.textColor === 'white' ? 'rgba(255,255,255,0.7)' : '#475569')
    : `${theme.headerTextColor}aa`; // 67% opacity via hex alpha
  const headerTextFaint = isAutoHeaderText
    ? (theme.textColor === 'white' ? 'rgba(255,255,255,0.45)' : '#94a3b8')
    : `${theme.headerTextColor}77`; // 47% opacity via hex alpha

  return (
    <SidebarProvider>
      <SidebarCountsProvider role={user.role}>
        <div
          className="gov-dashboard flex flex-col h-screen w-screen overflow-hidden"
          style={
            {
              '--portal-theme-bg': theme.headerSidebarBg,
              '--portal-text-color': headerText,
              '--portal-text-color-muted': headerTextMuted,
              '--portal-text-color-faint': headerTextFaint,
              '--portal-body-bg': theme.bodyBg,
              '--portal-sidebar-text': sidebarText,
              '--portal-sidebar-text-hover': sidebarTextHover,
              '--portal-sidebar-hover': theme.textColor === 'white' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
              '--portal-sidebar-muted': sidebarMuted,
              '--portal-sidebar-border': theme.textColor === 'white' ? 'rgba(255, 255, 255, 0.12)' : '#e2e8f0',
              '--portal-sidebar-btn-bg': sidebarBtnBgStyle,
              '--portal-sidebar-btn-text': theme.sidebarBtnStyle === 'glassy'
                ? (theme.textColor === 'white' ? '#ffffff' : '#0f172a')
                : selectedBtnColor.text,
              '--portal-sidebar-btn-border': sidebarBtnBorderStyle,
              '--portal-sidebar-btn-shadow': sidebarBtnShadowStyle,
              '--portal-sidebar-btn-blur': sidebarBtnBlurStyle,
              '--portal-sidebar-btn-inactive-bg': inactiveBtnBgStyle,
            } as Record<string, string>
          }
        >
          {/* Full-width masthead header — spans top edge */}
          <header
            className="dashboard-masthead relative z-40 shrink-0 px-6 py-3.5 shadow-sm border-b border-slate-200/80 transition-colors duration-200"
            style={{ background: theme.headerSidebarBg, color: theme.textColor === 'white' ? '#ffffff' : '#0f172a' }}
          >
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col justify-center">
                <DashboardBreadcrumbs />
                {ROLE_TITLES[user.role] && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--portal-text-color)' }}>{ROLE_TITLES[user.role].main}</span>
                    <span style={{ color: 'var(--portal-text-color-faint)' }}>•</span>
                    <span className="text-[11px] font-semibold" style={{ color: 'var(--portal-text-color-muted)' }}>{ROLE_TITLES[user.role].sub}</span>
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-3">
                <RefreshButton variant="header" />
                <NotificationBell
                  initialNotifications={notifications.map((notification) => ({
                    id: notification.id,
                    title: notification.title,
                    message: notification.message,
                    href: notification.href,
                    isRead: notification.isRead,
                    createdAt: notification.createdAt.toISOString(),
                  }))}
                  initialUnreadCount={unreadCount}
                />
                
                <UserProfileDropdown user={user} />
              </div>
            </div>
          </header>

          {/* Body row: sidebar flush left, main content fills rest */}
          <div className="flex flex-1 overflow-hidden">
            {/* Sidebar — no rounded corners, no gap, full height, flush */}
            <div className="dashboard-sidebar-wrapper relative shrink-0 transition-all duration-300 ease-in-out">
              {user.role === 'CYBER_AGENT' && <CyberAgentSidebar />}
              {user.role === 'ADMIN' && <AdminSidebar />}
              {user.role === 'PROCESSOR' && <ProcessorSidebar />}
              <SidebarCollapseToggle />
            </div>

            {/* Main content area */}
            <main className="dashboard-content flex-1 overflow-y-auto bg-slate-50 p-6">
              {children}
            </main>
          </div>
        </div>
      </SidebarCountsProvider>
    </SidebarProvider>
  );
}


