import 'server-only';

import { PortalUpdateCategory } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export type PortalUpdateFilters = {
  category?: PortalUpdateCategory | null;
  publishedOnly?: boolean;
  take?: number;
};

export async function getPortalUpdates({ category, publishedOnly = true, take = 20 }: PortalUpdateFilters = {}) {
  return prisma.portalUpdate.findMany({
    where: {
      ...(publishedOnly ? { isPublished: true } : {}),
      ...(category ? { category } : {}),
    },
    orderBy: [{ createdAt: 'desc' }],
    take,
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      linkUrl: true,
      isPublished: true,
      createdAt: true,
      updatedAt: true,
      createdBy: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

export async function getAdminPortalUpdates() {
  return prisma.portalUpdate.findMany({
    orderBy: [{ isPublished: 'desc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      linkUrl: true,
      isPublished: true,
      createdAt: true,
      updatedAt: true,
      createdBy: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

