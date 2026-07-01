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

export async function getSystemTheme(userId?: string): Promise<PortalThemeConfig & { id: string }> {
  try {
    let themeId = 'default';

    if (userId) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { selectedThemeId: true },
      });
      if (user?.selectedThemeId) {
        themeId = user.selectedThemeId;
      } else {
        const defaultTheme = await prisma.systemTheme.findFirst({
          where: { isDefault: true },
        });
        if (defaultTheme) {
          themeId = defaultTheme.id;
        }
      }
    } else {
      const defaultTheme = await prisma.systemTheme.findFirst({
        where: { isDefault: true },
      });
      if (defaultTheme) {
        themeId = defaultTheme.id;
      }
    }

    const theme = await prisma.systemTheme.findUnique({
      where: { id: themeId },
    });

    if (!theme) {
      if (themeId !== 'default') {
        const fallbackTheme = await prisma.systemTheme.findUnique({
          where: { id: 'default' },
        });
        if (fallbackTheme) {
          return {
            id: fallbackTheme.id,
            headerSidebarBg: fallbackTheme.headerSidebarBg,
            textColor: fallbackTheme.textColor,
            bodyBg: fallbackTheme.bodyBg,
            sidebarBtnStyle: fallbackTheme.sidebarBtnStyle || 'classic',
            sidebarBtnBg: fallbackTheme.sidebarBtnBg || 'blue',
            sidebarActiveBtnOpacity: fallbackTheme.sidebarActiveBtnOpacity || '0.15',
            sidebarInactiveBtnBg: fallbackTheme.sidebarInactiveBtnBg || 'transparent',
            sidebarTextColor: fallbackTheme.sidebarTextColor || 'auto',
            headerTextColor: fallbackTheme.headerTextColor || 'auto',
          };
        }
      }
      return { id: 'default', ...DEFAULT_THEME };
    }

    return {
      id: theme.id,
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
    return { id: 'default', ...DEFAULT_THEME };
  }
}

export async function updateSystemTheme(config: Partial<PortalThemeConfig>): Promise<PortalThemeConfig & { id: string }> {
  const theme = await prisma.systemTheme.upsert({
    where: { id: 'default' },
    create: {
      id: 'default',
      ...DEFAULT_THEME,
      ...config,
      isDefault: true,
    },
    update: {
      ...config,
    },
  });

  return {
    id: theme.id,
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

export async function getPresetThemes() {
  try {
    await prisma.systemTheme.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        name: 'Default Portal Theme',
        ...DEFAULT_THEME,
        isDefault: true,
        isPreset: true,
      },
      update: {},
    });

    return prisma.systemTheme.findMany({
      where: { isPreset: true }, // Return only preset themes designed by admin
      orderBy: { name: 'asc' },
    });
  } catch {
    return [];
  }
}

export async function saveCustomPresetTheme(name: string, config: PortalThemeConfig, adminId: string) {
  return prisma.systemTheme.create({
    data: {
      name,
      ...config,
      isPreset: true,
      isDefault: false,
      createdById: adminId,
    },
  });
}

export async function setSystemDefaultTheme(themeId: string) {
  return prisma.$transaction(async (tx) => {
    // Set all others to not default
    await tx.systemTheme.updateMany({
      where: {
        id: { not: themeId },
      },
      data: {
        isDefault: false,
      },
    });

    // Set this one as default
    await tx.systemTheme.update({
      where: { id: themeId },
      data: {
        isDefault: true,
      },
    });
  });
}

export async function applyUserTheme(userId: string, themeId: string | null) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      selectedThemeId: themeId,
    },
  });
}

export async function deletePresetTheme(themeId: string) {
  if (themeId === 'default') {
    throw new Error('Cannot delete default system theme.');
  }

  return prisma.$transaction(async (tx) => {
    // Reset users who selected this theme to default theme
    await tx.user.updateMany({
      where: { selectedThemeId: themeId },
      data: { selectedThemeId: null },
    });

    await tx.systemTheme.delete({
      where: { id: themeId },
    });
  });
}
