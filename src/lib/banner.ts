import { PortalBannerRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export async function getActiveBannersForRole(role: string) {
  const mappedRole: PortalBannerRole =
    role === 'CYBER_AGENT'
      ? 'CYBER_AGENT'
      : role === 'PROCESSOR'
      ? 'PROCESSOR'
      : role === 'ADMIN'
      ? 'ADMIN'
      : 'USER';

  return prisma.portalBanner.findMany({
    where: {
      isActive: true,
      targetRole: {
        in: ['ALL', mappedRole],
      },
    },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function getAllAdminBanners() {
  return prisma.portalBanner.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function createAdminBanner(data: {
  badgeText: string;
  title: string;
  description: string;
  imageUrl?: string;
  actionText?: string;
  actionHref?: string;
  targetRole: PortalBannerRole;
  bgGradient?: string;
  sortOrder?: number;
}) {
  return prisma.portalBanner.create({
    data: {
      badgeText: data.badgeText || 'Government Scheme Notice',
      title: data.title,
      description: data.description,
      imageUrl: data.imageUrl || null,
      actionText: data.actionText || null,
      actionHref: data.actionHref || null,
      targetRole: data.targetRole || 'ALL',
      bgGradient: data.bgGradient || 'from-blue-700 via-indigo-700 to-slate-900',
      sortOrder: data.sortOrder ?? 0,
      isActive: true,
    },
  });
}

export async function updateAdminBanner(
  id: string,
  data: {
    badgeText: string;
    title: string;
    description: string;
    imageUrl?: string;
    actionText?: string;
    actionHref?: string;
    targetRole: PortalBannerRole;
    bgGradient?: string;
  }
) {
  return prisma.portalBanner.update({
    where: { id },
    data: {
      badgeText: data.badgeText,
      title: data.title,
      description: data.description,
      imageUrl: data.imageUrl || null,
      actionText: data.actionText || null,
      actionHref: data.actionHref || null,
      targetRole: data.targetRole,
      bgGradient: data.bgGradient || 'from-blue-700 via-indigo-700 to-slate-900',
    },
  });
}

export async function toggleAdminBannerActive(id: string, nextIsActive: boolean) {
  return prisma.portalBanner.update({
    where: { id },
    data: { isActive: nextIsActive },
  });
}

export async function deleteAdminBanner(id: string) {
  return prisma.portalBanner.delete({
    where: { id },
  });
}
