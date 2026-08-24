import type { ReactNode } from 'react';
import type { AppUser } from '@/lib/auth';
import { getUnreadNotificationCount, getUserNotifications } from '@/lib/notifications';
import { SidebarProvider } from '@/components/dashboard/sidebar-context';
import { SidebarCountsProvider } from '@/components/dashboard/sidebar-counts-context';
import { LanguageProvider } from '@/context/language-context';
import { DashboardShellInner } from '@/components/dashboard/dashboard-shell-inner';

type DashboardShellProps = {
  title?: string;
  description?: string;
  user: AppUser;
  children: ReactNode;
};


import { getSystemTheme } from '@/lib/theme';

export async function DashboardShell({ user, children }: DashboardShellProps) {
  const [notifications, unreadCount, theme] = await Promise.all([
    getUserNotifications(user.id),
    getUnreadNotificationCount(user.id),
    getSystemTheme(user.id),
  ]);

  // Count pending onboarding verifications for admins only
  const { prisma } = await import('@/lib/prisma');
  const pendingVerificationsCount = user.role === 'ADMIN'
    ? await prisma.user.count({ where: { onboardingStatus: 'PENDING_REVIEW' } })
    : 0;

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
    <LanguageProvider>
      <SidebarProvider>
        <SidebarCountsProvider role={user.role}>
          <DashboardShellInner
            user={user}
            notifications={notifications}
            unreadCount={unreadCount}
            theme={theme}
            headerText={headerText}
            headerTextMuted={headerTextMuted}
            headerTextFaint={headerTextFaint}
            sidebarText={sidebarText}
            sidebarTextHover={sidebarTextHover}
            sidebarMuted={sidebarMuted}
            sidebarBtnBgStyle={sidebarBtnBgStyle}
            sidebarBtnBorderStyle={sidebarBtnBorderStyle}
            sidebarBtnShadowStyle={sidebarBtnShadowStyle}
            sidebarBtnBlurStyle={sidebarBtnBlurStyle}
            inactiveBtnBgStyle={inactiveBtnBgStyle}
            pendingVerificationsCount={pendingVerificationsCount}
          >
            {children}
          </DashboardShellInner>
        </SidebarCountsProvider>
      </SidebarProvider>
    </LanguageProvider>
  );
}


