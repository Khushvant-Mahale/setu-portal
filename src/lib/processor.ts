import type { ApplicationStatus, Prisma } from '@prisma/client';
import { getApplicationDisplayState } from '@/lib/application-status';
import { prisma } from '@/lib/prisma';

const LISTABLE_STATUS: ApplicationStatus[] = ['SUBMITTED', 'UNDER_REVIEW', 'IN_PROCESS', 'NEED_CORRECTION', 'CORRECTED', 'DELIVERED_PENDING_REVIEW', 'COMPLETED', 'REJECTED'];
const TERMINAL_STATUSES: ApplicationStatus[] = ['COMPLETED', 'REJECTED', 'WITHDRAWN'];

type ProcessorFilters = {
  status?: string;
  serviceId?: string;
  applicationNo?: string;
};

type ProcessorUnassignedFilters = {
  processorId?: string;
  serviceId?: string;
  applicationNo?: string;
};

function parseStatus(value?: string): ApplicationStatus | undefined {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim().toUpperCase();
  return LISTABLE_STATUS.includes(normalized as ApplicationStatus) ? (normalized as ApplicationStatus) : undefined;
}

function processorAssignedWhere(processorId: string): Prisma.ApplicationWhereInput {
  return {
    OR: [
      {
        assignments: {
          some: {
            processorId,
            isActive: true,
          },
        },
      },
      {
        currentStatus: {
          in: ['COMPLETED', 'REJECTED'],
        },
        assignments: {
          some: {
            processorId,
          },
        },
      },
    ],
  };
}

function processorUnassignedWhere(
  procDistrict?: string | null,
  procTaluka?: string | null,
  procVillage?: string | null,
): Prisma.ApplicationWhereInput {
  const baseStatusWhere: Prisma.ApplicationWhereInput = {
    currentStatus: 'SUBMITTED',
    assignments: {
      none: {
        isActive: true,
      },
    },
  };

  if (!procDistrict) {
    return baseStatusWhere;
  }

  const locationDistrictCondition: Prisma.ApplicationWhereInput = {
    OR: [
      { district: { equals: procDistrict, mode: 'insensitive' } },
      {
        district: null,
        submittedBy: { district: { equals: procDistrict, mode: 'insensitive' } },
      },
    ],
  };

  const talukaMatchCondition: Prisma.ApplicationWhereInput = {
    OR: [
      { taluka: null },
      ...(procTaluka ? [{ taluka: { equals: procTaluka, mode: 'insensitive' as const } }] : []),
    ],
  };

  const villageMatchCondition: Prisma.ApplicationWhereInput = {
    OR: [
      { villageTown: null },
      ...(procVillage ? [{ villageTown: { equals: procVillage, mode: 'insensitive' as const } }] : []),
    ],
  };

  return {
    ...baseStatusWhere,
    ...locationDistrictCondition,
    ...talukaMatchCondition,
    ...villageMatchCondition,
  };
}

export async function getProcessorUnassignedApplications(filters: ProcessorUnassignedFilters) {
  let processorDistrict: string | null = null;
  let processorTaluka: string | null = null;
  let processorVillage: string | null = null;

  if (filters.processorId) {
    const procUser = await prisma.user.findUnique({
      where: { id: filters.processorId },
      select: { district: true, taluka: true, villageTown: true },
    });
    processorDistrict = procUser?.district ?? null;
    processorTaluka = procUser?.taluka ?? null;
    processorVillage = procUser?.villageTown ?? null;
  }

  const baseWhere = processorUnassignedWhere(processorDistrict, processorTaluka, processorVillage);
  const excludeSelf = filters.processorId ? { submittedById: { not: filters.processorId } } : {};

  const where: Prisma.ApplicationWhereInput = {
    ...baseWhere,
    ...excludeSelf,
    ...(filters.serviceId ? { serviceId: filters.serviceId } : {}),
    ...(filters.applicationNo
      ? {
          applicationNo: {
            contains: filters.applicationNo,
            mode: 'insensitive',
          },
        }
      : {}),
  };

  const [applications, services, totalUnassigned] = await Promise.all([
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
      },
      orderBy: [{ createdAt: 'asc' }],
      take: 100,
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
    prisma.application.count({
      where: {
        ...baseWhere,
        ...excludeSelf,
      },
    }),
  ]);

  return {
    applications,
    services,
    metrics: {
      unassigned: totalUnassigned,
      inCurrentView: applications.length,
    },
  };
}

export async function getProcessorAssignedApplications(processorId: string, filters: ProcessorFilters) {
  const status = parseStatus(filters.status);

  const listWhere: Prisma.ApplicationWhereInput = status
    ? {
        assignments: {
          some: {
            processorId,
          },
        },
        currentStatus: status === 'COMPLETED' ? { in: ['COMPLETED', 'DELIVERED_PENDING_REVIEW'] } : status,
      }
    : {
        assignments: {
          some: {
            processorId,
            isActive: true,
          },
        },
        currentStatus: {
          notIn: TERMINAL_STATUSES,
        },
      };

  if (filters.serviceId) {
    listWhere.serviceId = filters.serviceId;
  }

  if (filters.applicationNo) {
    listWhere.applicationNo = {
      contains: filters.applicationNo,
      mode: 'insensitive',
    };
  }

  const [applications, services, metricApplications] = await Promise.all([
    prisma.application.findMany({
      where: listWhere,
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
            processorId,
          },
          orderBy: {
            assignedAt: 'desc',
          },
          take: 5,
          include: {
            assignedBy: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: [{ updatedAt: 'desc' }],
      take: 100,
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
    prisma.application.findMany({
      where: processorAssignedWhere(processorId),
      select: {
        id: true,
        currentStatus: true,
        assignments: {
          where: {
            processorId,
            isActive: true,
          },
          select: {
            id: true,
          },
          take: 1,
        },
      },
    }),
  ]);

  const displayCount = new Map<string, number>();
  metricApplications.forEach((application) => {
    const displayState = getApplicationDisplayState(application.currentStatus, application.assignments.length > 0);
    displayCount.set(displayState, (displayCount.get(displayState) ?? 0) + 1);
  });

  // Sort applications: DELIVERED_PENDING_REVIEW on top, then default by updatedAt desc
  const sortedApplications = [...applications].sort((a, b) => {
    if (a.currentStatus === 'DELIVERED_PENDING_REVIEW' && b.currentStatus !== 'DELIVERED_PENDING_REVIEW') {
      return -1;
    }
    if (a.currentStatus !== 'DELIVERED_PENDING_REVIEW' && b.currentStatus === 'DELIVERED_PENDING_REVIEW') {
      return 1;
    }
    return new Date(b.updatedAt ?? b.createdAt).getTime() - new Date(a.updatedAt ?? a.createdAt).getTime();
  });

  return {
    applications: sortedApplications,
    services,
    metrics: {
      assigned: sortedApplications.length,
      assignedState: displayCount.get('ASSIGNED') ?? 0,
      underReview: displayCount.get('UNDER_REVIEW') ?? 0,
      inProcess: displayCount.get('IN_PROCESS') ?? 0,
      needCorrection: displayCount.get('NEED_CORRECTION') ?? 0,
      corrected: displayCount.get('CORRECTED') ?? 0,
      pendingReview: displayCount.get('DELIVERED_PENDING_REVIEW') ?? 0,
      completed: displayCount.get('COMPLETED') ?? 0,
      rejected: displayCount.get('REJECTED') ?? 0,
    },
  };
}

export async function getProcessorApplicationDetail(processorId: string, applicationNo: string) {
  return prisma.application.findFirst({
    where: {
      applicationNo,
      ...processorAssignedWhere(processorId),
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
              id: true,
              name: true,
              category: true,
            },
          },
          uploadedBy: {
            select: {
              id: true,
              name: true,
              role: true,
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
              role: true,
            },
          },
        },
        orderBy: {
          createdAt: 'asc',
        },
      },
      assignments: {
        where: {
          processorId,
        },
        orderBy: {
          assignedAt: 'desc',
        },
        take: 5,
        include: {
          assignedBy: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });
}
