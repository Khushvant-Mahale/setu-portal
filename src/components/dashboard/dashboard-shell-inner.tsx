'use client';

import { useState, useEffect, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useSidebar } from '@/components/dashboard/sidebar-context';
import { NotificationBell } from '@/components/dashboard/notification-bell';
import { RefreshButton } from '@/components/dashboard/refresh-button';
import { LanguageSelector } from '@/components/dashboard/language-selector';
import { CyberAgentSidebar } from '@/components/dashboard/agent/cyber-agent-sidebar';
import { AdminSidebar } from '@/components/dashboard/admin/admin-sidebar';
import { DashboardBreadcrumbs } from '@/components/dashboard/dashboard-breadcrumbs';
import { UserProfileDropdown } from '@/components/dashboard/user-profile-dropdown';
import { SidebarCollapseToggle } from '@/components/dashboard/sidebar-collapse-toggle';
import type { AppUser } from '@/lib/auth';

type DashboardShellInnerProps = {
  user: AppUser;
  children: ReactNode;
  notifications: {
    id: string;
    title: string;
    message: string;
    href: string | null;
    isRead: boolean;
    createdAt: Date;
  }[];
  unreadCount: number;
  theme: {
    headerSidebarBg: string;
    textColor: string;
    bodyBg: string;
    sidebarBtnBg: string;
    sidebarBtnStyle: string;
    sidebarActiveBtnOpacity: string;
    sidebarInactiveBtnBg: string;
    sidebarTextColor: string;
    headerTextColor: string;
  };
  headerText: string;
  headerTextMuted: string;
  headerTextFaint: string;
  sidebarText: string;
  sidebarTextHover: string;
  sidebarMuted: string;
  sidebarBtnBgStyle: string;
  sidebarBtnBorderStyle: string;
  sidebarBtnBlurStyle: string;
  sidebarBtnShadowStyle: string;
  inactiveBtnBgStyle: string;
  pendingVerificationsCount?: number;
};

const ROLE_TITLES: Record<string, { main: string; sub: string }> = {
  CYBER_AGENT: { main: 'SETU OPERATOR', sub: 'Sender & Receiver Dual-Desk' },
  ADMIN: { main: 'ADMIN', sub: 'प्रशासन विभाग' },
  PROCESSOR: { main: 'SETU OPERATOR', sub: 'Sender & Receiver Dual-Desk' },
};

import { useLanguage } from '@/context/language-context';

export function DashboardShellInner({
  user,
  children,
  notifications,
  unreadCount,
  theme,
  headerText,
  headerTextMuted,
  headerTextFaint,
  sidebarText,
  sidebarTextHover,
  sidebarMuted,
  sidebarBtnBgStyle,
  sidebarBtnBorderStyle,
  sidebarBtnShadowStyle,
  sidebarBtnBlurStyle,
  inactiveBtnBgStyle,
  pendingVerificationsCount = 0,
}: DashboardShellInnerProps) {
  const { isFullscreen, toggleFullscreen } = useSidebar();
  const [showHeader, setShowHeader] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);

  const { t } = useLanguage();

  const pathname = usePathname() ?? '';
  const isProcessorRoute = pathname.startsWith('/dashboard/processor');
  const isAgentRoute = pathname.startsWith('/dashboard/agent');
  const activeDeskRole = isProcessorRoute ? 'PROCESSOR' : isAgentRoute ? 'CYBER_AGENT' : user.role;

  // Close headers/sidebars on fullscreen transition to prevent overlay artifacts
  useEffect(() => {
    setShowHeader(false);
    setShowSidebar(false);
  }, [isFullscreen]);

  return (
    <div
      className="gov-dashboard flex flex-col h-screen w-screen overflow-hidden relative"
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
          '--portal-sidebar-btn-text': sidebarTextHover,
          '--portal-sidebar-btn-border': sidebarBtnBorderStyle,
          '--portal-sidebar-btn-shadow': sidebarBtnShadowStyle,
          '--portal-sidebar-btn-blur': sidebarBtnBlurStyle,
          '--portal-sidebar-btn-inactive-bg': inactiveBtnBgStyle,
        } as React.CSSProperties
      }
    >
      {/* Sensor edges when in fullscreen */}
      {isFullscreen && (
        <>
          {/* Top edge hover zone to slide-down header */}
          <div
            className="h-1.5 fixed top-0 left-0 right-0 z-[60] bg-transparent cursor-pointer"
            onMouseEnter={() => setShowHeader(true)}
          />
          {/* Left edge hover zone to slide-in sidebar */}
          <div
            className="w-1.5 fixed top-0 bottom-0 left-0 z-[60] bg-transparent cursor-pointer"
            onMouseEnter={() => setShowSidebar(true)}
          />
        </>
      )}

      {/* Full-width masthead header — spans top edge */}
      <header
        className={`dashboard-masthead z-50 shrink-0 px-6 py-3.5 shadow-sm border-b border-slate-200/80 transition-all duration-300 ease-in-out ${
          isFullscreen
            ? `fixed top-0 left-0 right-0 transform ${
                showHeader ? 'translate-y-0' : '-translate-y-full'
              }`
            : 'relative'
        }`}
        style={{
          background: theme.headerSidebarBg,
          color: theme.textColor === 'white' ? '#ffffff' : '#0f172a',
        }}
        onMouseEnter={isFullscreen ? () => setShowHeader(true) : undefined}
        onMouseLeave={isFullscreen ? () => setShowHeader(false) : undefined}
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col justify-center">
            <DashboardBreadcrumbs />
            {ROLE_TITLES[activeDeskRole] && (
              <div className="flex items-center gap-2 mt-1">
                <span
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: 'var(--portal-text-color)' }}
                >
                  {t('setu_operator', ROLE_TITLES[activeDeskRole].main)}
                </span>
                <span style={{ color: 'var(--portal-text-color-faint)' }}>•</span>
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: 'var(--portal-text-color-muted)' }}
                >
                  {t('dual_desk_sub', ROLE_TITLES[activeDeskRole].sub)}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <RefreshButton variant="header" />
            
            {/* Fullscreen Toggle Button */}
            <button
              onClick={toggleFullscreen}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white/50 text-slate-700 hover:text-slate-900 shadow-sm transition hover:bg-white hover:border-slate-300"
              style={{
                color: theme.textColor === 'white' ? 'rgba(255,255,255,0.85)' : '#475569',
                borderColor: theme.textColor === 'white' ? 'rgba(255,255,255,0.2)' : '#e2e8f0',
                background: theme.textColor === 'white' ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.6)',
              }}
              title={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Enter Fullscreen'}
            >
              {isFullscreen ? (
                // Minimize/Contract icon
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="size-[18px]">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9 3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25-5.25M15 9V4.5M15 9h4.5M15 9l5.25-5.25M15 15v4.5M15 15h4.5M15 15l5.25 5.25" />
                </svg>
              ) : (
                // Expand/Fullscreen icon
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="size-[18px]">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75v4.5m0-4.5h-4.5m4.5 0L15 9m5.25 11.25v-4.5m0 4.5h-4.5m4.5 0L15 15" />
                </svg>
              )}
            </button>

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
      <div className="flex flex-1 overflow-hidden relative">
        {/* Sidebar — no rounded corners, no gap, full height, flush */}
        <div
          className={`dashboard-sidebar-wrapper z-40 shrink-0 transition-all duration-300 ease-in-out ${
            isFullscreen
              ? `fixed left-0 top-0 bottom-0 shadow-lg transform ${
                  showSidebar ? 'translate-x-0' : '-translate-x-full'
                }`
              : 'relative'
          }`}
          style={{ height: isFullscreen ? '100vh' : 'auto' }}
          onMouseEnter={isFullscreen ? () => setShowSidebar(true) : undefined}
          onMouseLeave={isFullscreen ? () => setShowSidebar(false) : undefined}
        >
          {user.role === 'ADMIN' ? (
            <AdminSidebar pendingVerificationsCount={pendingVerificationsCount} />
          ) : (
            <CyberAgentSidebar />
          )}
          {!isFullscreen && <SidebarCollapseToggle />}
        </div>

        {/* Main content area */}
        <main
          className={`dashboard-content flex-1 overflow-y-auto transition-all duration-300 ease-in-out ${
            isFullscreen ? 'h-screen w-screen bg-[#f8fafc] p-6 absolute inset-0 z-10' : 'bg-slate-50 p-6'
          }`}
          style={{
            backgroundColor: isFullscreen ? theme.bodyBg : undefined
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
