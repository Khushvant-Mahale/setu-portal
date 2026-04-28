import { prisma } from '@/lib/prisma';

export async function getMasterDataSummary() {
  const [districtCount, talukaCount, villageCount, latestImport] = await Promise.all([
    prisma.masterDistrict.count({ where: { isActive: true } }),
    prisma.masterTaluka.count({ where: { isActive: true } }),
    prisma.masterVillage.count({ where: { isActive: true } }),
    prisma.masterDataImportLog.findFirst({
      orderBy: {
        createdAt: 'desc',
      },
    }),
  ]);

  return {
    districtCount,
    talukaCount,
    villageCount,
    latestImport,
  };
}

export async function getActiveDistricts() {
  return prisma.masterDistrict.findMany({
    where: {
      isActive: true,
    },
    select: {
      id: true,
      lgdCode: true,
      nameEn: true,
      nameMr: true,
    },
    orderBy: {
      nameEn: 'asc',
    },
  });
}

export async function getActiveTalukas(filters: { districtId?: string; districtName?: string }) {
  return prisma.masterTaluka.findMany({
    where: {
      isActive: true,
      district: {
        isActive: true,
      },
      ...(filters.districtId
        ? { districtId: filters.districtId }
        : filters.districtName
          ? {
              district: {
                isActive: true,
                nameEn: {
                  equals: filters.districtName,
                  mode: 'insensitive',
                },
              },
            }
          : {}),
    },
    select: {
      id: true,
      lgdCode: true,
      nameEn: true,
      nameMr: true,
      districtId: true,
    },
    orderBy: {
      nameEn: 'asc',
    },
  });
}

export async function getActiveVillages(filters: {
  talukaId?: string;
  talukaName?: string;
  districtId?: string;
  districtName?: string;
  query?: string;
  limit?: number;
}) {
  return prisma.masterVillage.findMany({
    where: {
      isActive: true,
      taluka: {
        isActive: true,
      },
      district: {
        isActive: true,
      },
      ...(filters.talukaId
        ? { talukaId: filters.talukaId }
        : filters.talukaName
          ? {
              taluka: {
                isActive: true,
                nameEn: {
                  equals: filters.talukaName,
                  mode: 'insensitive',
                },
              },
            }
          : {}),
      ...(filters.districtId
        ? { districtId: filters.districtId }
        : filters.districtName
          ? {
              district: {
                isActive: true,
                nameEn: {
                  equals: filters.districtName,
                  mode: 'insensitive',
                },
              },
            }
          : {}),
      ...(filters.query
        ? {
            OR: [
              {
                nameEn: {
                  contains: filters.query,
                  mode: 'insensitive',
                },
              },
              {
                nameMr: {
                  contains: filters.query,
                  mode: 'insensitive',
                },
              },
              {
                pincode: {
                  contains: filters.query,
                },
              },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      lgdCode: true,
      nameEn: true,
      nameMr: true,
      pincode: true,
      isUrban: true,
      talukaId: true,
      districtId: true,
    },
    orderBy: {
      nameEn: 'asc',
    },
    take: filters.limit ?? 500,
  });
}
