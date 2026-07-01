import { prisma } from '@/lib/prisma';

export type PortalThemeConfig = {
  headerSidebarBg: string;
  textColor: string; // 'white' | 'black'
  bodyBg: string;
  sidebarBtnStyle: string; // 'classic' | 'glassy'
  sidebarBtnBg: string; // 'blue' | 'emerald' | 'indigo' | 'rose' | 'saffron' | 'white'
  sidebarActiveBtnOpacity: string; // '0.08' | '0.15' | '0.25' | '0.40' | '1.0'
  sidebarInactiveBtnBg: string; // 'transparent' | 'filled'
  sidebarTextColor: string; // 'auto' | hex color
  headerTextColor: string; // 'auto' | hex color
};

export const DEFAULT_THEME: PortalThemeConfig = {
  headerSidebarBg: '#ffffff',
  textColor: 'black',
  bodyBg: '#f8fafc',
  sidebarBtnStyle: 'classic',
  sidebarBtnBg: 'blue',
  sidebarActiveBtnOpacity: '0.15',
  sidebarInactiveBtnBg: 'transparent',
  sidebarTextColor: 'auto',
  headerTextColor: 'auto',
};

export async function getSystemTheme(): Promise<PortalThemeConfig> {
  try {
    const theme = await prisma.systemTheme.findUnique({
      where: { id: 'default' },
    });

    if (!theme) {
      return DEFAULT_THEME;
    }

    return {
      headerSidebarBg: theme.headerSidebarBg,
      textColor: theme.textColor,
      bodyBg: theme.bodyBg,
      sidebarBtnStyle: theme.sidebarBtnStyle || 'classic',
      sidebarBtnBg: theme.sidebarBtnBg || 'blue',
      sidebarActiveBtnOpacity: theme.sidebarActiveBtnOpacity || '0.15',
      sidebarInactiveBtnBg: theme.sidebarInactiveBtnBg || 'transparent',
      sidebarTextColor: theme.sidebarTextColor || 'auto',
      headerTextColor: theme.headerTextColor || 'auto',
    };
  } catch {
    return DEFAULT_THEME;
  }
}

export async function updateSystemTheme(config: Partial<PortalThemeConfig>): Promise<PortalThemeConfig> {
  const theme = await prisma.systemTheme.upsert({
    where: { id: 'default' },
    create: {
      id: 'default',
      ...DEFAULT_THEME,
      ...config,
    },
    update: {
      ...config,
    },
  });

  return {
    headerSidebarBg: theme.headerSidebarBg,
    textColor: theme.textColor,
    bodyBg: theme.bodyBg,
    sidebarBtnStyle: theme.sidebarBtnStyle,
    sidebarBtnBg: theme.sidebarBtnBg,
    sidebarActiveBtnOpacity: theme.sidebarActiveBtnOpacity,
    sidebarInactiveBtnBg: theme.sidebarInactiveBtnBg,
    sidebarTextColor: theme.sidebarTextColor,
    headerTextColor: theme.headerTextColor,
  };
}
