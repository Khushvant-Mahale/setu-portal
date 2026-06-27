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

export const DEFAULT_MAHARASHTRA_DISTRICTS = [
  'Ahilyanagar', 'Akola', 'Amravati', 'Beed', 'Bhandara', 'Buldhana', 'Chandrapur',
  'Chhatrapati Sambhajinagar', 'Dharashiv', 'Dhule', 'Gadchiroli', 'Gondia', 'Hingoli',
  'Jalgaon', 'Jalna', 'Kolhapur', 'Latur', 'Mumbai City', 'Mumbai Suburban', 'Nagpur',
  'Nanded', 'Nandurbar', 'Nashik', 'Palghar', 'Parbhani', 'Pune', 'Raigad', 'Ratnagiri',
  'Sangli', 'Satara', 'Sindhudurg', 'Solapur', 'Thane', 'Wardha', 'Washim', 'Yavatmal'
];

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

export async function getAllDistrictsForSelection(): Promise<string[]> {
  try {
    const dbDistricts = await getActiveDistricts();
    if (dbDistricts.length > 0) {
      return dbDistricts.map((d) => d.nameEn);
    }
  } catch {
    // Fallback if DB query fails
  }

  return DEFAULT_MAHARASHTRA_DISTRICTS;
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
