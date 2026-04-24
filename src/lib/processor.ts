import type { ApplicationStatus, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

const LISTABLE_STATUS: ApplicationStatus[] = ['SUBMITTED', 'UNDER_REVIEW', 'IN_PROCESS', 'NEED_CORRECTION', 'CORRECTED', 'COMPLETED', 'REJECTED'];
const TERMINAL_STATUSES: ApplicationStatus[] = ['COMPLETED', 'REJECTED'];

type ProcessorFilters = {
  status?: string;
  serviceId?: string;
  applicationNo?: string;
};

type ProcessorUnassignedFilters = {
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
          in: TERMINAL_STATUSES,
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

function processorUnassignedWhere(): Prisma.ApplicationWhereInput {
  return {
    currentStatus: 'SUBMITTED',
    assignments: {
      none: {
        isActive: true,
      },
    },
  };
}

export async function getProcessorUnassignedApplications(filters: ProcessorUnassignedFilters) {
  const where: Prisma.ApplicationWhereInput = {
    ...processorUnassignedWhere(),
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
      where: processorUnassignedWhere(),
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

  const where: Prisma.ApplicationWhereInput = {
    ...processorAssignedWhere(processorId),
    ...(status ? { currentStatus: status } : {}),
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

  const [applications, services, groupedCounts] = await Promise.all([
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
    prisma.application.groupBy({
      by: ['currentStatus'],
      where: processorAssignedWhere(processorId),
      _count: {
        _all: true,
      },
    }),
  ]);

  const statusCount = new Map<ApplicationStatus, number>();
  groupedCounts.forEach((entry) => {
    statusCount.set(entry.currentStatus, entry._count._all);
  });

  return {
    applications,
    services,
    metrics: {
      assigned: applications.length,
      submitted: statusCount.get('SUBMITTED') ?? 0,
      underReview: statusCount.get('UNDER_REVIEW') ?? 0,
      inProcess: statusCount.get('IN_PROCESS') ?? 0,
      needCorrection: statusCount.get('NEED_CORRECTION') ?? 0,
      corrected: statusCount.get('CORRECTED') ?? 0,
      completed: statusCount.get('COMPLETED') ?? 0,
      rejected: statusCount.get('REJECTED') ?? 0,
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
