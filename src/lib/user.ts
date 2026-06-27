import type { ApplicationStatus, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

const VALID_STATUS: ApplicationStatus[] = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'IN_PROCESS', 'NEED_CORRECTION', 'CORRECTED', 'COMPLETED', 'REJECTED', 'WITHDRAWN'];

type UserApplicationFilters = {
  status?: string;
  serviceId?: string;
  applicationId?: string;
  dateFrom?: string;
  dateTo?: string;
};

function buildUserWhere(userId: string): Prisma.ApplicationWhereInput {
  return {
    applicantId: userId,
  };
}

function parseStatus(value?: string): ApplicationStatus | undefined {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim().toUpperCase();
  return VALID_STATUS.includes(normalized as ApplicationStatus) ? (normalized as ApplicationStatus) : undefined;
}

export async function getUserSummary(userId: string) {
  const baseWhere = buildUserWhere(userId);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [totalApplications, groupedCounts, todaysSubmissions, recentApplications] = await Promise.all([
    prisma.application.count({ where: baseWhere }),
    prisma.application.groupBy({
      by: ['currentStatus'],
      where: baseWhere,
      _count: {
        _all: true,
      },
    }),
    prisma.application.count({
      where: {
        ...baseWhere,
        createdAt: {
          gte: startOfToday,
        },
      },
    }),
    prisma.application.findMany({
      where: baseWhere,
      include: {
        service: {
          select: {
            name: true,
          },
        },
        assignments: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
          },
          take: 1,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 8,
    }),
  ]);

  const countByStatus = new Map<ApplicationStatus, number>();
  groupedCounts.forEach((entry) => {
    countByStatus.set(entry.currentStatus, entry._count._all);
  });

  return {
    metrics: {
      total: totalApplications,
      draft: countByStatus.get('DRAFT') ?? 0,
      submitted: countByStatus.get('SUBMITTED') ?? 0,
      underReview: countByStatus.get('UNDER_REVIEW') ?? 0,
      needCorrection: countByStatus.get('NEED_CORRECTION') ?? 0,
      completed: countByStatus.get('COMPLETED') ?? 0,
      todaysSubmissions,
    },
    recentApplications,
  };
}

export async function getUserApplications(userId: string, filters: UserApplicationFilters) {
  const status = parseStatus(filters.status);
  const fromDate = filters.dateFrom ? new Date(filters.dateFrom) : undefined;
  const toDate = filters.dateTo ? new Date(filters.dateTo) : undefined;

  if (toDate) {
    toDate.setHours(23, 59, 59, 999);
  }

  const where: Prisma.ApplicationWhereInput = {
    ...buildUserWhere(userId),
    ...(status ? { currentStatus: status } : {}),
    ...(filters.serviceId ? { serviceId: filters.serviceId } : {}),
    ...(filters.applicationId
      ? {
          applicationNo: {
            contains: filters.applicationId,
            mode: 'insensitive',
          },
        }
      : {}),
    ...((fromDate || toDate)
      ? {
          createdAt: {
            ...(fromDate ? { gte: fromDate } : {}),
            ...(toDate ? { lte: toDate } : {}),
          },
        }
      : {}),
  };

  const [applications, services] = await Promise.all([
    prisma.application.findMany({
      where,
      include: {
        service: {
          select: {
            id: true,
            name: true,
          },
        },
        assignments: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
          },
          take: 1,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 60,
    }),
    prisma.service.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: 'asc',
      },
    }),
  ]);

  return {
    applications,
    services,
  };
}

export async function getUserApplicationDetail(userId: string, applicationNo: string) {
  return prisma.application.findFirst({
    where: {
      applicationNo,
      ...buildUserWhere(userId),
    },
    include: {
      service: {
        include: {
          documents: {
            orderBy: {
              sortOrder: 'asc',
            },
          },
        },
      },
      applicant: {
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
        },
      },
      submittedBy: {
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          district: true,
          role: true,
        },
      },
      fieldValues: {
        orderBy: {
          serviceField: {
            sortOrder: 'asc',
          },
        },
        include: {
          serviceField: {
            select: {
              id: true,
              label: true,
              key: true,
              fieldType: true,
              sortOrder: true,
              validation: true,
              isRequired: true,
            },
          },
        },
      },
      documents: {
        include: {
          serviceDocumentRule: {
            select: {
              name: true,
            },
          },
          uploadedBy: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: 'asc',
        },
      },
      statusLogs: {
        include: {
          changedBy: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: 'asc',
        },
      },
      assignments: {
        where: {
          isActive: true,
        },
        take: 1,
        orderBy: {
          assignedAt: 'desc',
        },
        include: {
          processor: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });
}

export async function getUserServices() {
  return prisma.service.findMany({
    where: {
      isActive: true,
    },
    orderBy: {
      name: 'asc',
    },
    select: {
      id: true,
      code: true,
      name: true,
      description: true,
      turnaroundDays: true,
      fields: {
        where: {
          isActive: true,
        },
        orderBy: {
          sortOrder: 'asc',
        },
        select: {
          id: true,
          label: true,
          key: true,
          fieldType: true,
          placeholder: true,
          helpText: true,
          isRequired: true,
          sortOrder: true,
          defaultValue: true,
          options: true,
          validation: true,
        },
      },
      documents: {
        orderBy: {
          sortOrder: 'asc',
        },
        select: {
          id: true,
          name: true,
          key: true,
          category: true,
          isRequired: true,
          allowMultiple: true,
          acceptedTypes: true,
          maxFiles: true,
          sortOrder: true,
        },
      },
    },
  });
}
