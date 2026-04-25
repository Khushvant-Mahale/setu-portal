import type { ApplicationStatus, Prisma } from '@prisma/client';
import {
  APPLICATION_DISPLAY_STATE_ORDER,
  getApplicationDisplayState,
  type ApplicationDisplayState,
} from '@/lib/application-status';
import { prisma } from '@/lib/prisma';

const VALID_STATUS: ApplicationStatus[] = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'IN_PROCESS', 'NEED_CORRECTION', 'CORRECTED', 'COMPLETED', 'REJECTED'];

type CyberAgentFilters = {
  status?: string;
  serviceId?: string;
  customerMobile?: string;
  applicationId?: string;
  dateFrom?: string;
  dateTo?: string;
};

type CyberAgentReportFilters = {
  status?: string;
  serviceId?: string;
  dateFrom?: string;
  dateTo?: string;
};

function buildCyberAgentBaseWhere(userId: string): Prisma.ApplicationWhereInput {
  return {
    OR: [{ submittedById: userId }, { applicantId: userId }],
  };
}

function parseStatus(value?: string): ApplicationStatus | undefined {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim().toUpperCase();
  return VALID_STATUS.includes(normalized as ApplicationStatus) ? (normalized as ApplicationStatus) : undefined;
}

function buildCreatedAtFilter(dateFrom?: string, dateTo?: string) {
  const fromDate = dateFrom ? new Date(dateFrom) : undefined;
  const toDate = dateTo ? new Date(dateTo) : undefined;

  if (toDate) {
    toDate.setHours(23, 59, 59, 999);
  }

  if (!fromDate && !toDate) {
    return undefined;
  }

  return {
    ...(fromDate ? { gte: fromDate } : {}),
    ...(toDate ? { lte: toDate } : {}),
  };
}

export async function getCyberAgentSummary(userId: string) {
  const baseWhere = buildCyberAgentBaseWhere(userId);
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
        applicant: {
          select: {
            name: true,
            phone: true,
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
      submitted: countByStatus.get('SUBMITTED') ?? 0,
      underReview: countByStatus.get('UNDER_REVIEW') ?? 0,
      needCorrection: countByStatus.get('NEED_CORRECTION') ?? 0,
      completed: countByStatus.get('COMPLETED') ?? 0,
      rejected: countByStatus.get('REJECTED') ?? 0,
      todaysSubmissions,
      walletBalance: null as number | null,
    },
    recentApplications,
    alerts: {
      correctionCount: countByStatus.get('NEED_CORRECTION') ?? 0,
      lowBalance: false,
    },
  };
}

export async function getCyberAgentApplications(userId: string, filters: CyberAgentFilters) {
  const baseWhere = buildCyberAgentBaseWhere(userId);
  const status = parseStatus(filters.status);
  const createdAt = buildCreatedAtFilter(filters.dateFrom, filters.dateTo);

  const where: Prisma.ApplicationWhereInput = {
    ...baseWhere,
    ...(status
      ? {
          currentStatus: status,
        }
      : {}),
    ...(filters.serviceId
      ? {
          serviceId: filters.serviceId,
        }
      : {}),
    ...(filters.applicationId
      ? {
          applicationNo: {
            contains: filters.applicationId,
            mode: 'insensitive',
          },
        }
      : {}),
    ...(filters.customerMobile
      ? {
          applicant: {
            phone: {
              contains: filters.customerMobile.replace(/\D/g, ''),
            },
          },
        }
      : {}),
    ...(createdAt ? { createdAt } : {}),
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
        applicant: {
          select: {
            name: true,
            phone: true,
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

export async function getCyberAgentReports(userId: string, filters: CyberAgentReportFilters) {
  const status = parseStatus(filters.status);
  const createdAt = buildCreatedAtFilter(filters.dateFrom, filters.dateTo);

  const reportWhere: Prisma.ApplicationWhereInput = {
    ...buildCyberAgentBaseWhere(userId),
    ...(status ? { currentStatus: status } : {}),
    ...(filters.serviceId ? { serviceId: filters.serviceId } : {}),
    ...(createdAt ? { createdAt } : {}),
  };

  const [services, allApplicationsForReport, recentApplications] = await Promise.all([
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
    prisma.application.findMany({
      where: reportWhere,
      select: {
        id: true,
        serviceId: true,
        currentStatus: true,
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
    }),
    prisma.application.findMany({
      where: reportWhere,
      include: {
        service: {
          select: {
            id: true,
            name: true,
          },
        },
        applicant: {
          select: {
            name: true,
            phone: true,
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
      take: 12,
    }),
  ]);

  const totalApplications = allApplicationsForReport.length;
  const displayStateCount = new Map<ApplicationDisplayState, number>();
  APPLICATION_DISPLAY_STATE_ORDER.forEach((state) => {
    displayStateCount.set(state, 0);
  });

  const serviceMap = new Map(
    services.map((service) => [
      service.id,
      {
        serviceId: service.id,
        serviceName: service.name,
        total: 0,
        draft: 0,
        unassigned: 0,
        assigned: 0,
        underReview: 0,
        inProcess: 0,
        needCorrection: 0,
        corrected: 0,
        completed: 0,
        rejected: 0,
      },
    ]),
  );

  allApplicationsForReport.forEach((application) => {
    const displayState = getApplicationDisplayState(application.currentStatus, application.assignments.length > 0);
    displayStateCount.set(displayState, (displayStateCount.get(displayState) ?? 0) + 1);

    const bucket =
      serviceMap.get(application.serviceId) ??
      {
        serviceId: application.serviceId,
        serviceName: 'Unknown service',
        total: 0,
        draft: 0,
        unassigned: 0,
        assigned: 0,
        underReview: 0,
        inProcess: 0,
        needCorrection: 0,
        corrected: 0,
        completed: 0,
        rejected: 0,
      };

    bucket.total += 1;

    if (displayState === 'DRAFT') bucket.draft += 1;
    if (displayState === 'UNASSIGNED') bucket.unassigned += 1;
    if (displayState === 'ASSIGNED') bucket.assigned += 1;
    if (displayState === 'UNDER_REVIEW') bucket.underReview += 1;
    if (displayState === 'IN_PROCESS') bucket.inProcess += 1;
    if (displayState === 'NEED_CORRECTION') bucket.needCorrection += 1;
    if (displayState === 'CORRECTED') bucket.corrected += 1;
    if (displayState === 'COMPLETED') bucket.completed += 1;
    if (displayState === 'REJECTED') bucket.rejected += 1;

    serviceMap.set(application.serviceId, bucket);
  });

  const serviceBreakdown = Array.from(serviceMap.values())
    .filter((entry) => entry.total > 0)
    .sort((left, right) => {
      if (right.total !== left.total) {
        return right.total - left.total;
      }

      return left.serviceName.localeCompare(right.serviceName);
    });

  return {
    services,
    metrics: {
      total: totalApplications,
      draft: displayStateCount.get('DRAFT') ?? 0,
      unassigned: displayStateCount.get('UNASSIGNED') ?? 0,
      assigned: displayStateCount.get('ASSIGNED') ?? 0,
      underReview: displayStateCount.get('UNDER_REVIEW') ?? 0,
      inProcess: displayStateCount.get('IN_PROCESS') ?? 0,
      needCorrection: displayStateCount.get('NEED_CORRECTION') ?? 0,
      corrected: displayStateCount.get('CORRECTED') ?? 0,
      completed: displayStateCount.get('COMPLETED') ?? 0,
      rejected: displayStateCount.get('REJECTED') ?? 0,
    },
    serviceBreakdown,
    recentApplications,
    filters: {
      status,
      serviceId: filters.serviceId,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
    },
  };
}

export async function getCyberAgentApplicationDetail(userId: string, applicationNo: string) {
  const application = await prisma.application.findFirst({
    where: {
      applicationNo,
      ...buildCyberAgentBaseWhere(userId),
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

  return application;
}

export async function getAgentServices() {
  const services = await prisma.service.findMany({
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

  return services;
}
