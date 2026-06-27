import { ApplicationStatus, Prisma, Role } from '@prisma/client';
import {
  APPLICATION_DISPLAY_STATE_LABELS,
  APPLICATION_DISPLAY_STATE_ORDER,
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_ORDER,
  getApplicationDisplayState,
  isApplicationDisplayStateActive,
  type ApplicationDisplayState,
} from '@/lib/application-status';
import { prisma } from '@/lib/prisma';

const ACTIVE_APPLICATION_STATUSES: ApplicationStatus[] = [
  'DRAFT',
  'SUBMITTED',
  'UNDER_REVIEW',
  'IN_PROCESS',
  'NEED_CORRECTION',
  'CORRECTED',
];

const INTERNAL_USER_ROLES: Role[] = [Role.ADMIN, Role.CYBER_AGENT, Role.PROCESSOR];

export type AdminUserFilters = {
  query?: string;
  role?: string;
  accountStatus?: string;
};

export type AdminApplicationFilters = {
  applicationNo?: string;
  serviceId?: string;
  displayState?: string;
  applicant?: string;
  submittedById?: string;
  assignedProcessorId?: string;
  dateFrom?: string;
  dateTo?: string;
};

export type AdminReportFilters = AdminApplicationFilters;

export async function getAdminDashboardSummary() {
  const [
    totalServices,
    activeServices,
    totalApplications,
    activeApplications,
    completedApplications,
    rejectedApplications,
    totalInternalUsers,
    admins,
    cyberAgents,
    processors,
  ] = await Promise.all([
    prisma.service.count(),
    prisma.service.count({ where: { isActive: true } }),
    prisma.application.count(),
    prisma.application.count({
      where: {
        currentStatus: { in: ACTIVE_APPLICATION_STATUSES },
      },
    }),
    prisma.application.count({ where: { currentStatus: 'COMPLETED' } }),
    prisma.application.count({ where: { currentStatus: 'REJECTED' } }),
    prisma.user.count({
      where: {
        role: { in: [Role.ADMIN, Role.CYBER_AGENT, Role.PROCESSOR] },
      },
    }),
    prisma.user.count({ where: { role: Role.ADMIN } }),
    prisma.user.count({ where: { role: Role.CYBER_AGENT } }),
    prisma.user.count({ where: { role: Role.PROCESSOR } }),
  ]);

  return {
    totalServices,
    activeServices,
    totalApplications,
    activeApplications,
    completedApplications,
    rejectedApplications,
    totalInternalUsers,
    admins,
    cyberAgents,
    processors,
  };
}

export async function getAdminSystemReadiness() {
  const [servicesConfigured, activeServices, adminUsers, processors, cyberAgents] = await Promise.all([
    prisma.service.count(),
    prisma.service.count({ where: { isActive: true } }),
    prisma.user.count({ where: { role: Role.ADMIN, isActive: true } }),
    prisma.user.count({ where: { role: Role.PROCESSOR, isActive: true } }),
    prisma.user.count({ where: { role: Role.CYBER_AGENT, isActive: true } }),
  ]);

  return {
    servicesConfigured,
    activeServices,
    adminUsers,
    processors,
    cyberAgents,
    documentSecurityEnabled: true,
    notificationsEnabled: true,
    storagePathConfigured: Boolean(process.env.DOCUMENT_STORAGE_PATH ?? 'storage/uploads'),
    storagePathLabel: process.env.DOCUMENT_STORAGE_PATH ?? 'storage/uploads',
    environment: process.env.APP_ENV ?? (process.env.NODE_ENV === 'production' ? 'Staging' : 'Development'),
    buildVersion: process.env.NEXT_PUBLIC_BUILD_VERSION ?? process.env.BUILD_VERSION ?? process.env.GIT_SHA?.slice(0, 12) ?? 'Not provided',
    buildDate: process.env.NEXT_PUBLIC_BUILD_DATE ?? process.env.BUILD_DATE ?? 'Not provided',
  };
}

export async function getAdminStatusDistribution() {
  const grouped = await prisma.application.groupBy({
    by: ['currentStatus'],
    _count: {
      _all: true,
    },
  });

  const countMap = new Map(grouped.map((entry) => [entry.currentStatus, entry._count._all]));

  return APPLICATION_STATUS_ORDER.map((status) => ({
    status,
    label: APPLICATION_STATUS_LABELS[status],
    count: countMap.get(status) ?? 0,
  }));
}

export async function getAdminRecentApplications() {
  return prisma.application.findMany({
    take: 5,
    orderBy: {
      createdAt: 'desc',
    },
    select: {
      id: true,
      applicationNo: true,
      currentStatus: true,
      createdAt: true,
      submittedBy: {
        select: {
          id: true,
          name: true,
        },
      },
      applicant: {
        select: {
          id: true,
          name: true,
        },
      },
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
  });
}

export async function getAdminServiceDashboard() {
  const [totalServices, activeServices, inactiveServices, totalServiceFields, totalDocumentRules, totalApplications] = await Promise.all([
    prisma.service.count(),
    prisma.service.count({ where: { isActive: true } }),
    prisma.service.count({ where: { isActive: false } }),
    prisma.serviceField.count(),
    prisma.serviceDocumentRule.count(),
    prisma.application.count(),
  ]);

  return {
    totalServices,
    activeServices,
    inactiveServices,
    totalServiceFields,
    totalDocumentRules,
    totalApplications,
  };
}

export async function getAdminServices() {
  return prisma.service.findMany({
    include: {
      fields: {
        where: {
          isActive: true,
        },
        select: {
          id: true,
        },
      },
      documents: {
        select: {
          id: true,
        },
      },
      applications: {
        select: {
          id: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
}

export async function getAdminServiceDetail(serviceId: string) {
  return prisma.service.findUnique({
    where: {
      id: serviceId,
    },
    include: {
      fields: {
        orderBy: {
          sortOrder: 'asc',
        },
      },
      documents: {
        orderBy: {
          sortOrder: 'asc',
        },
      },
      applications: {
        select: {
          id: true,
        },
      },
    },
  });
}

export async function getAdminServiceForEdit(serviceId: string) {
  return prisma.service.findUnique({
    where: {
      id: serviceId,
    },
    include: {
      fields: {
        where: {
          isActive: true,
        },
        orderBy: {
          sortOrder: 'asc',
        },
      },
      documents: {
        orderBy: {
          sortOrder: 'asc',
        },
      },
      applications: {
        select: {
          id: true,
        },
      },
      districtFees: {
        orderBy: {
          createdAt: 'asc',
        },
        include: {
          district: {
            select: {
              id: true,
              nameEn: true,
              nameMr: true,
            },
          },
        },
      },
    },
  });
}

export async function getAdminUsersSummary() {
  const [totalUsers, adminCount, processorCount, cyberAgentCount, activeUsers, inactiveUsers] = await Promise.all([
    prisma.user.count({
      where: {
        role: {
          in: INTERNAL_USER_ROLES,
        },
      },
    }),
    prisma.user.count({ where: { role: Role.ADMIN } }),
    prisma.user.count({ where: { role: Role.PROCESSOR } }),
    prisma.user.count({ where: { role: Role.CYBER_AGENT } }),
    prisma.user.count({
      where: {
        role: {
          in: INTERNAL_USER_ROLES,
        },
        isActive: true,
      },
    }),
    prisma.user.count({
      where: {
        role: {
          in: INTERNAL_USER_ROLES,
        },
        isActive: false,
      },
    }),
  ]);

  return {
    totalUsers,
    adminCount,
    processorCount,
    cyberAgentCount,
    activeUsers,
    inactiveUsers,
  };
}

export async function getAdminUsers(filters: AdminUserFilters = {}) {
  const where: Prisma.UserWhereInput = {
    role: {
      in: INTERNAL_USER_ROLES,
    },
  };

  const query = filters.query?.trim();
  if (query) {
    where.AND = [
      {
        OR: [
          {
            name: {
              contains: query,
              mode: 'insensitive',
            },
          },
          {
            email: {
              contains: query,
              mode: 'insensitive',
            },
          },
          {
            phone: {
              contains: query,
            },
          },
        ],
      },
    ];
  }

  if (filters.role && INTERNAL_USER_ROLES.includes(filters.role as Role)) {
    where.role = filters.role as Role;
  }

  if (filters.accountStatus === 'ACTIVE') {
    where.isActive = true;
  } else if (filters.accountStatus === 'INACTIVE') {
    where.isActive = false;
  }

  return prisma.user.findMany({
    where,
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
}

export async function getAdminUserById(userId: string) {
  return prisma.user.findFirst({
    where: {
      id: userId,
      role: {
        in: INTERNAL_USER_ROLES,
      },
    },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      serviceAccesses: {
        select: {
          serviceId: true,
        },
      },
    },
  });
}

export async function getAdminServiceAccessOptions() {
  return prisma.service.findMany({
    orderBy: {
      name: 'asc',
    },
    select: {
      id: true,
      name: true,
      code: true,
      description: true,
      isActive: true,
    },
  });
}

function isApplicationDisplayState(value: string): value is ApplicationDisplayState {
  return APPLICATION_DISPLAY_STATE_ORDER.includes(value as ApplicationDisplayState);
}

function buildAdminApplicationsWhere(filters: AdminApplicationFilters = {}) {
  const conditions: Prisma.ApplicationWhereInput[] = [];

  const applicationNo = filters.applicationNo?.trim();
  if (applicationNo) {
    conditions.push({
      applicationNo: {
        contains: applicationNo,
        mode: 'insensitive',
      },
    });
  }

  if (filters.serviceId) {
    conditions.push({
      serviceId: filters.serviceId,
    });
  }

  if (filters.displayState && isApplicationDisplayState(filters.displayState)) {
    if (filters.displayState === 'UNASSIGNED') {
      conditions.push({
        currentStatus: 'SUBMITTED',
        assignments: {
          none: {
            isActive: true,
          },
        },
      });
    } else if (filters.displayState === 'ASSIGNED') {
      conditions.push({
        currentStatus: 'SUBMITTED',
        assignments: {
          some: {
            isActive: true,
          },
        },
      });
    } else {
      conditions.push({
        currentStatus: filters.displayState,
      });
    }
  }

  const applicant = filters.applicant?.trim();
  if (applicant) {
    conditions.push({
      applicant: {
        OR: [
          {
            name: {
              contains: applicant,
              mode: 'insensitive',
            },
          },
          {
            phone: {
              contains: applicant,
            },
          },
        ],
      },
    });
  }

  if (filters.submittedById) {
    conditions.push({
      submittedById: filters.submittedById,
    });
  }

  if (filters.assignedProcessorId) {
    conditions.push({
      assignments: {
        some: {
          processorId: filters.assignedProcessorId,
        },
      },
    });
  }

  const createdAt: Prisma.DateTimeFilter = {};
  if (filters.dateFrom) {
    const from = new Date(`${filters.dateFrom}T00:00:00`);
    if (!Number.isNaN(from.getTime())) {
      createdAt.gte = from;
    }
  }

  if (filters.dateTo) {
    const to = new Date(`${filters.dateTo}T23:59:59.999`);
    if (!Number.isNaN(to.getTime())) {
      createdAt.lte = to;
    }
  }

  if (createdAt.gte || createdAt.lte) {
    conditions.push({
      createdAt,
    });
  }

  return conditions.length > 0 ? { AND: conditions } : {};
}

export async function getAdminApplicationsSummary() {
  const applications = await prisma.application.findMany({
    select: {
      currentStatus: true,
      assignments: {
        where: {
          isActive: true,
        },
        select: {
          id: true,
        },
      },
    },
  });

  const displayCounts = new Map<ApplicationDisplayState, number>();
  APPLICATION_DISPLAY_STATE_ORDER.forEach((state) => displayCounts.set(state, 0));

  applications.forEach((application) => {
    const displayState = getApplicationDisplayState(application.currentStatus, application.assignments.length > 0);
    displayCounts.set(displayState, (displayCounts.get(displayState) ?? 0) + 1);
  });

  return {
    totalApplications: applications.length,
    activeApplications: applications.filter((application) =>
      isApplicationDisplayStateActive(getApplicationDisplayState(application.currentStatus, application.assignments.length > 0)),
    ).length,
    unassigned: displayCounts.get('UNASSIGNED') ?? 0,
    assigned: displayCounts.get('ASSIGNED') ?? 0,
    needCorrection: displayCounts.get('NEED_CORRECTION') ?? 0,
    corrected: displayCounts.get('CORRECTED') ?? 0,
    completed: displayCounts.get('COMPLETED') ?? 0,
    rejected: displayCounts.get('REJECTED') ?? 0,
  };
}

export async function getAdminApplicationFilterOptions() {
  const [services, agents, processors] = await Promise.all([
    prisma.service.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: 'asc',
      },
    }),
    prisma.user.findMany({
      where: {
        role: Role.CYBER_AGENT,
      },
      select: {
        id: true,
        name: true,
        phone: true,
      },
      orderBy: {
        name: 'asc',
      },
    }),
    prisma.user.findMany({
      where: {
        role: Role.PROCESSOR,
      },
      select: {
        id: true,
        name: true,
        phone: true,
      },
      orderBy: {
        name: 'asc',
      },
    }),
  ]);

  return {
    services,
    agents,
    processors,
    displayStates: APPLICATION_DISPLAY_STATE_ORDER.map((state) => ({
      value: state,
      label: APPLICATION_DISPLAY_STATE_LABELS[state],
    })),
  };
}

export async function getAdminApplications(filters: AdminApplicationFilters = {}) {
  const where = buildAdminApplicationsWhere(filters);

  return prisma.application.findMany({
    where,
    take: 100,
    orderBy: {
      createdAt: 'desc',
    },
    select: {
      id: true,
      applicationNo: true,
      officialApplicationId: true,
      currentStatus: true,
      createdAt: true,
      submittedBy: {
        select: {
          id: true,
          name: true,
          phone: true,
        },
      },
      applicant: {
        select: {
          id: true,
          name: true,
          phone: true,
        },
      },
      service: {
        select: {
          id: true,
          name: true,
        },
      },
      assignments: {
        select: {
          id: true,
          isActive: true,
          assignedAt: true,
          processor: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },
        },
        orderBy: {
          assignedAt: 'desc',
        },
        take: 1,
      },
    },
  });
}

export async function getAdminApplicationDetail(applicationNo: string) {
  return prisma.application.findUnique({
    where: {
      applicationNo,
    },
    include: {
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
      service: {
        include: {
          documents: {
            orderBy: {
              sortOrder: 'asc',
            },
          },
        },
      },
      assignments: {
        include: {
          processor: {
            select: {
              id: true,
              name: true,
              phone: true,
              email: true,
            },
          },
          assignedBy: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
        },
        orderBy: {
          assignedAt: 'desc',
        },
      },
      fieldValues: {
        include: {
          serviceField: true,
        },
        orderBy: {
          serviceField: {
            sortOrder: 'asc',
          },
        },
      },
      documents: {
        include: {
          serviceDocumentRule: true,
          uploadedBy: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      },
      statusLogs: {
        include: {
          changedBy: {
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
    },
  });
}

function formatExportDateTime(date?: Date | null) {
  if (!date) {
    return '';
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

async function getFilteredReportApplications(filters: AdminReportFilters = {}) {
  return prisma.application.findMany({
    where: buildAdminApplicationsWhere(filters),
    orderBy: {
      createdAt: 'desc',
    },
    select: {
      id: true,
      applicationNo: true,
      currentStatus: true,
      createdAt: true,
      updatedAt: true,
      completedAt: true,
      applicant: {
        select: {
          id: true,
          name: true,
          phone: true,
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
      service: {
        select: {
          id: true,
          name: true,
        },
      },
      assignments: {
        select: {
          id: true,
          isActive: true,
          assignedAt: true,
          processor: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },
        },
        orderBy: {
          assignedAt: 'desc',
        },
        take: 1,
      },
      statusLogs: {
        select: {
          toStatus: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: 'asc',
        },
      },
    },
  });
}

export async function getAdminReports(filters: AdminReportFilters = {}) {
  const applications = await getFilteredReportApplications(filters);
  const totalApplications = applications.length;

  const displayCounts = new Map<ApplicationDisplayState, number>();
  APPLICATION_DISPLAY_STATE_ORDER.forEach((state) => displayCounts.set(state, 0));

  const serviceWise = new Map<
    string,
    {
      service: string;
      total: number;
      active: number;
      completed: number;
      rejected: number;
      needCorrection: number;
    }
  >();

  const submittedByWise = new Map<
    string,
    {
      submittedBy: string;
      totalSubmitted: number;
      completed: number;
      needCorrection: number;
      rejected: number;
    }
  >();

  const processorWise = new Map<
    string,
    {
      processor: string;
      assigned: number;
      completed: number;
      needCorrection: number;
      rejected: number;
    }
  >();

  let activeApplications = 0;
  let completedApplications = 0;
  let rejectedApplications = 0;
  let needCorrectionApplications = 0;
  let correctionWorkflowApplications = 0;
  let completionDurationTotalMs = 0;
  let completionDurationCount = 0;

  applications.forEach((application) => {
    const activeAssignment = application.assignments.find((assignment) => assignment.isActive);
    const displayAssignment = activeAssignment ?? application.assignments[0];
    const displayState = getApplicationDisplayState(application.currentStatus, Boolean(activeAssignment));
    const isActive = isApplicationDisplayStateActive(displayState);

    displayCounts.set(displayState, (displayCounts.get(displayState) ?? 0) + 1);

    if (isActive) {
      activeApplications += 1;
    }

    if (displayState === 'COMPLETED') {
      completedApplications += 1;
    }

    if (displayState === 'REJECTED') {
      rejectedApplications += 1;
    }

    if (displayState === 'NEED_CORRECTION') {
      needCorrectionApplications += 1;
    }

    if (displayState === 'NEED_CORRECTION' || displayState === 'CORRECTED') {
      correctionWorkflowApplications += 1;
    }

    if (application.completedAt) {
      completionDurationTotalMs += application.completedAt.getTime() - application.createdAt.getTime();
      completionDurationCount += 1;
    }

    const serviceEntry =
      serviceWise.get(application.service.id) ??
      {
        service: application.service.name,
        total: 0,
        active: 0,
        completed: 0,
        rejected: 0,
        needCorrection: 0,
      };
    serviceEntry.total += 1;
    serviceEntry.active += isActive ? 1 : 0;
    serviceEntry.completed += displayState === 'COMPLETED' ? 1 : 0;
    serviceEntry.rejected += displayState === 'REJECTED' ? 1 : 0;
    serviceEntry.needCorrection += displayState === 'NEED_CORRECTION' ? 1 : 0;
    serviceWise.set(application.service.id, serviceEntry);

    const submitterKey = application.submittedBy?.id ?? 'citizen-self-service';
    const submitterLabel = application.submittedBy?.name ?? 'Citizen self-service';
    const submitterEntry =
      submittedByWise.get(submitterKey) ??
      {
        submittedBy: submitterLabel,
        totalSubmitted: 0,
        completed: 0,
        needCorrection: 0,
        rejected: 0,
      };
    submitterEntry.totalSubmitted += 1;
    submitterEntry.completed += displayState === 'COMPLETED' ? 1 : 0;
    submitterEntry.needCorrection += displayState === 'NEED_CORRECTION' ? 1 : 0;
    submitterEntry.rejected += displayState === 'REJECTED' ? 1 : 0;
    submittedByWise.set(submitterKey, submitterEntry);

    if (displayAssignment) {
      const processorEntry =
        processorWise.get(displayAssignment.processor.id) ??
        {
          processor: displayAssignment.processor.name,
          assigned: 0,
          completed: 0,
          needCorrection: 0,
          rejected: 0,
        };
      processorEntry.assigned += 1;
      processorEntry.completed += displayState === 'COMPLETED' ? 1 : 0;
      processorEntry.needCorrection += displayState === 'NEED_CORRECTION' ? 1 : 0;
      processorEntry.rejected += displayState === 'REJECTED' ? 1 : 0;
      processorWise.set(displayAssignment.processor.id, processorEntry);
    }
  });

  const averageCompletionHours =
    completionDurationCount > 0 ? completionDurationTotalMs / completionDurationCount / (1000 * 60 * 60) : null;

  return {
    summary: {
      totalApplications,
      activeApplications,
      completedApplications,
      rejectedApplications,
      needCorrectionApplications,
      averageCompletionHours,
      completionRate: totalApplications > 0 ? (completedApplications / totalApplications) * 100 : 0,
      correctionRate: totalApplications > 0 ? (correctionWorkflowApplications / totalApplications) * 100 : 0,
    },
    serviceWise: Array.from(serviceWise.values()).sort((a, b) => b.total - a.total),
    submittedByWise: Array.from(submittedByWise.values()).sort((a, b) => b.totalSubmitted - a.totalSubmitted),
    processorWise: Array.from(processorWise.values()).sort((a, b) => b.assigned - a.assigned),
    statusDistribution: APPLICATION_DISPLAY_STATE_ORDER.map((state) => ({
      state,
      label: APPLICATION_DISPLAY_STATE_LABELS[state],
      count: displayCounts.get(state) ?? 0,
    })),
    recentApplications: applications.slice(0, 10).map((application) => {
      const activeAssignment = application.assignments.find((assignment) => assignment.isActive);
      const displayAssignment = activeAssignment ?? application.assignments[0];
      const displayState = getApplicationDisplayState(application.currentStatus, Boolean(activeAssignment));

      return {
        id: application.id,
        applicationNo: application.applicationNo,
        applicantName: application.applicant.name,
        applicantPhone: application.applicant.phone,
        submittedByName: application.submittedBy?.name ?? 'Citizen self-service',
        processorName: displayAssignment?.processor.name ?? 'Unassigned',
        serviceName: application.service.name,
        displayState,
        createdAt: application.createdAt,
      };
    }),
  };
}

export async function getAdminReportExportRows(filters: AdminReportFilters = {}) {
  const applications = await getFilteredReportApplications(filters);

  return applications.map((application) => {
    const activeAssignment = application.assignments.find((assignment) => assignment.isActive);
    const displayAssignment = activeAssignment ?? application.assignments[0];
    const displayState = getApplicationDisplayState(application.currentStatus, Boolean(activeAssignment));
    const submittedLog = application.statusLogs.find((log) => log.toStatus === 'SUBMITTED');

    return {
      applicationNo: application.applicationNo,
      applicantName: application.applicant.name,
      applicantMobile: application.applicant.phone ?? '',
      submittedBy: application.submittedBy?.name ?? 'Citizen self-service',
      assignedProcessor: displayAssignment?.processor.name ?? '',
      service: application.service.name,
      state: APPLICATION_DISPLAY_STATE_LABELS[displayState],
      createdAt: formatExportDateTime(application.createdAt),
      submittedAt: formatExportDateTime(submittedLog?.createdAt ?? (application.currentStatus === 'DRAFT' ? null : application.createdAt)),
      completedAt: formatExportDateTime(application.completedAt),
    };
  });
}
