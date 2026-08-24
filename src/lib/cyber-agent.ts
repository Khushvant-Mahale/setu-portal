import type { ApplicationStatus, PaymentMode, PaymentStatus, Prisma } from '@prisma/client';
import {
  APPLICATION_DISPLAY_STATE_ORDER,
  getApplicationDisplayState,
  type ApplicationDisplayState,
} from '@/lib/application-status';
import { prisma } from '@/lib/prisma';

const VALID_STATUS: ApplicationStatus[] = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'IN_PROCESS', 'NEED_CORRECTION', 'CORRECTED', 'COMPLETED', 'REJECTED', 'WITHDRAWN'];

type CyberAgentFilters = {
  status?: string;
  serviceId?: string;
  customerMobile?: string;
  applicationId?: string;
  dateFrom?: string;
  dateTo?: string;
};

export type CyberAgentReportFilters = {
  status?: string;
  serviceId?: string;
  dateFrom?: string;
  dateTo?: string;
};

export type AgentCustomerFilters = {
  search?: string;
  status?: string;
  payment?: string;
  repeat?: string;
};

const ACTIVE_APPLICATION_STATUSES: ApplicationStatus[] = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'IN_PROCESS', 'NEED_CORRECTION', 'CORRECTED'];
const PAYMENT_STATUS_VALUES: PaymentStatus[] = ['PENDING', 'PAID', 'PARTIAL', 'WAIVED'];
const PAYMENT_MODE_VALUES: PaymentMode[] = ['CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'OTHER'];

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

export function parsePaymentStatus(value?: string): PaymentStatus | undefined {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim().toUpperCase();
  return PAYMENT_STATUS_VALUES.includes(normalized as PaymentStatus) ? (normalized as PaymentStatus) : undefined;
}

export function parsePaymentMode(value?: string): PaymentMode | undefined {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim().toUpperCase();
  return PAYMENT_MODE_VALUES.includes(normalized as PaymentMode) ? (normalized as PaymentMode) : undefined;
}

export function decimalToNumber(value: Prisma.Decimal | number | string | null | undefined) {
  if (value === null || value === undefined) {
    return 0;
  }

  return Number(value);
}

export function formatMoney(value: Prisma.Decimal | number | string | null | undefined) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(decimalToNumber(value));
}

type PaymentBucketApplication = {
  amountCharged: Prisma.Decimal | null;
  amountPaid?: Prisma.Decimal | null;
  paymentStatus: PaymentStatus;
};

function getPaymentBuckets(applications: PaymentBucketApplication[]) {
  const summary = applications.reduce(
    (bucket, application) => {
      const amount = decimalToNumber(application.amountCharged);
      bucket.totalCharged += amount;

      bucket.byStatus[application.paymentStatus] = (bucket.byStatus[application.paymentStatus] ?? 0) + 1;
      return bucket;
    },
    {
      totalCharged: 0,
      totalCollected: 0,
      pendingAmount: 0,
      byStatus: {
        PENDING: 0,
        PAID: 0,
        PARTIAL: 0,
        WAIVED: 0,
      } as Record<PaymentStatus, number>,
    },
  );

  summary.totalCollected = applications.reduce((total, application) => total + decimalToNumber(application.amountPaid), 0);
  summary.pendingAmount = Math.max(summary.totalCharged - summary.totalCollected, 0);

  return summary;
}

export function getApplicationPaymentState(amountCharged: Prisma.Decimal | number | string | null | undefined, amountPaid: Prisma.Decimal | number | string | null | undefined, fallbackStatus: PaymentStatus) {
  const charged = decimalToNumber(amountCharged);
  const paid = decimalToNumber(amountPaid);

  if (fallbackStatus === 'WAIVED') {
    return 'WAIVED' as PaymentStatus;
  }

  if (charged > 0 && paid >= charged) {
    return 'PAID' as PaymentStatus;
  }

  if (paid > 0) {
    return 'PARTIAL' as PaymentStatus;
  }

  return 'PENDING' as PaymentStatus;
}

export async function getCyberAgentSummary(userId: string) {
  const baseWhere = buildCyberAgentBaseWhere(userId);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalApplications,
    groupedCounts,
    todaysSubmissions,
    recentApplications,
    wallet,
    unassignedPoolCount,
    assignedQueueCount,
    unassignedApplications,
  ] = await Promise.all([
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
    prisma.agentWallet.findUnique({
      where: {
        agentId: userId,
      },
      select: {
        balance: true,
      },
    }),
    prisma.application.count({
      where: {
        currentStatus: { in: ['SUBMITTED', 'UNASSIGNED', 'CORRECTED'] },
        assignments: { none: { isActive: true } },
      },
    }),
    prisma.application.count({
      where: {
        assignments: {
          some: {
            processorId: userId,
            isActive: true,
          },
        },
        currentStatus: { in: ['UNDER_REVIEW', 'IN_PROCESS', 'NEED_CORRECTION', 'ASSIGNED', 'CORRECTED'] },
      },
    }),
    prisma.application.findMany({
      where: {
        currentStatus: { in: ['SUBMITTED', 'UNASSIGNED', 'CORRECTED'] },
        assignments: { none: { isActive: true } },
      },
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
        customerProfile: {
          select: {
            name: true,
            mobile: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 5,
    }),
  ]);

  const countByStatus = new Map<ApplicationStatus, number>();
  groupedCounts.forEach((entry) => {
    countByStatus.set(entry.currentStatus, entry._count._all);
  });

  // fetch due certificate reminders for alerts
  const dueReminders = await getDueCertificateReminders(userId);

  return {
    metrics: {
      total: totalApplications,
      submitted: countByStatus.get('SUBMITTED') ?? 0,
      underReview: countByStatus.get('UNDER_REVIEW') ?? 0,
      needCorrection: countByStatus.get('NEED_CORRECTION') ?? 0,
      completed: countByStatus.get('COMPLETED') ?? 0,
      rejected: countByStatus.get('REJECTED') ?? 0,
      todaysSubmissions,
      walletBalance: wallet ? decimalToNumber(wallet.balance) : 0,
      unassignedPoolCount,
      assignedQueueCount,
    },
    recentApplications,
    unassignedApplications,
    alerts: {
      correctionCount: countByStatus.get('NEED_CORRECTION') ?? 0,
      lowBalance: wallet ? decimalToNumber(wallet.balance) < 100 : true,
      certificateReminders: dueReminders.length,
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
        documents: {
          where: {
            isFinalOutput: true,
          },
          select: {
            id: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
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

export async function getAgentCustomerOptions(agentId: string) {
  return prisma.customerProfile.findMany({
    where: {
      agentId,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      mobile: true,
      email: true,
      aadhaarLast4: true,
      addressLine: true,
      district: true,
      taluka: true,
      villageTown: true,
      pincode: true,
    },
    orderBy: {
      name: 'asc',
    },
    take: 200,
  });
}

export async function getAgentCustomers(agentId: string | null, filters: AgentCustomerFilters) {
  const search = filters.search?.trim();
  const status = filters.status?.trim().toLowerCase();
  const payment = filters.payment?.trim().toLowerCase();
  const repeat = filters.repeat?.trim().toLowerCase();

  const where: Prisma.CustomerProfileWhereInput = {
    ...(agentId ? { agentId } : {}),
    ...(status === 'active' ? { isActive: true } : {}),
    ...(status === 'inactive' ? { isActive: false } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { mobile: { contains: search.replace(/\D/g, '') || search } },
            { email: { contains: search, mode: 'insensitive' } },
            { aadhaarLast4: { contains: search.replace(/\D/g, '') || search } },
          ],
        }
      : {}),
  };

  const customers = await prisma.customerProfile.findMany({
    where,
    include: {
      applications: {
        select: {
          id: true,
          currentStatus: true,
          amountCharged: true,
          amountPaid: true,
          paymentStatus: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      },
    },
    orderBy: {
      updatedAt: 'desc',
    },
    take: 200,
  });

  const rows = customers.map((customer) => {
    const paymentSummary = getPaymentBuckets(customer.applications);
    const totalApplications = customer.applications.length;
    const pendingApplications = customer.applications.filter((application) => ACTIVE_APPLICATION_STATUSES.includes(application.currentStatus)).length;
    const lastApplicationAt = customer.applications[0]?.createdAt ?? null;

    return {
      ...customer,
      totalApplications,
      pendingApplications,
      totalCharged: paymentSummary.totalCharged,
      totalCollected: paymentSummary.totalCollected,
      pendingAmount: paymentSummary.pendingAmount,
      lastApplicationAt,
      isRepeatCustomer: totalApplications > 1,
      hasPendingPayment: paymentSummary.pendingAmount > 0,
    };
  });

  const filteredRows = rows.filter((customer) => {
    if (payment === 'pending' && !customer.hasPendingPayment) {
      return false;
    }

    if (repeat === 'true' && !customer.isRepeatCustomer) {
      return false;
    }

    return true;
  });

  return {
    customers: filteredRows,
    metrics: {
      totalCustomers: rows.length,
      activeCustomers: rows.filter((customer) => customer.isActive).length,
      repeatCustomers: rows.filter((customer) => customer.isRepeatCustomer).length,
      pendingPaymentCustomers: rows.filter((customer) => customer.hasPendingPayment).length,
      totalCollected: rows.reduce((total, customer) => total + customer.totalCollected, 0),
      pendingAmount: rows.reduce((total, customer) => total + customer.pendingAmount, 0),
    },
    filters: {
      search,
      status,
      payment,
      repeat,
    },
  };
}

export async function getAgentCustomerDetail(agentId: string, customerId: string) {
  const customer = await prisma.customerProfile.findFirst({
    where: {
      id: customerId,
      agentId,
    },
    include: {
      applications: {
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
      },
      payments: {
        where: {
          applicationId: {
            not: null,
          },
        },
        include: {
          application: {
            select: {
              applicationNo: true,
              service: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
        orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
        take: 25,
      },
      charges: {
        where: {
          applicationId: {
            not: null,
          },
        },
        include: {
          application: {
            select: {
              applicationNo: true,
              service: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
        orderBy: [{ chargedAt: 'desc' }, { createdAt: 'desc' }],
        take: 25,
      },
      paymentTransactions: {
        include: {
          application: {
            select: {
              applicationNo: true,
              service: {
                select: {
                  name: true,
                },
              },
            },
          },
          createdBy: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: 50,
      },
      certificateRecords: {
        include: {
          application: {
            select: {
              applicationNo: true,
              service: { select: { name: true } },
            },
          },
        },
        orderBy: { expiresAt: 'desc' },
        take: 25,
      },
      customerDocuments: {
        include: {
          uploadedBy: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!customer) {
    return null;
  }

  const paymentSummary = getPaymentBuckets(customer.applications);

  return {
    customer,
    paymentSummary,
  };
}

export async function getAgentCustomerForEdit(agentId: string, customerId: string) {
  return prisma.customerProfile.findFirst({
    where: {
      id: customerId,
      agentId,
    },
  });
}

export type CertificateReminderState = {
  daysRemaining: number;
  isExpired: boolean;
  isDue: boolean;
  isUpcoming: boolean;
};

export function calculateCertificateReminderState(expiresAt: Date, reminderDaysBefore: number): CertificateReminderState {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const expiry = new Date(expiresAt);
  expiry.setHours(0, 0, 0, 0);

  const daysRemaining = Math.floor((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  const isExpired = daysRemaining < 0;
  const isDue = daysRemaining >= 0 && daysRemaining <= reminderDaysBefore;
  const isUpcoming = daysRemaining > reminderDaysBefore;

  return { daysRemaining, isExpired, isDue, isUpcoming };
}

export async function getDueCertificateReminders(agentId: string) {
  const reminders = await prisma.certificateRecord.findMany({
    where: {
      agentId,
      reminderStatus: 'PENDING',
    },
    select: {
      id: true,
      customerName: true,
      certificateType: true,
      customerMobile: true,
      serviceName: true,
      customerProfile: {
        select: {
          id: true,
          name: true,
          mobile: true,
        },
      },
      application: {
        select: {
          applicationNo: true,
        },
      },
      expiresAt: true,
      reminderDaysBefore: true,
    },
    orderBy: { expiresAt: 'asc' },
  });

  return reminders.filter((rec) => {
    const state = calculateCertificateReminderState(rec.expiresAt, rec.reminderDaysBefore);
    return state.isExpired || state.isDue;
  });
}

export async function getDueCertificateReminderCount(agentId: string) {
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS count
    FROM "CertificateRecord"
    WHERE "agentId" = ${agentId}
      AND "reminderStatus" = 'PENDING'
      AND (
        "expiresAt" <= NOW()
        OR "expiresAt" <= NOW() + ("reminderDaysBefore" || ' days')::interval
      )
  `;

  return Number(rows[0]?.count ?? 0);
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
        createdAt: true,
        customerProfileId: true,
        amountCharged: true,
        amountPaid: true,
        paymentStatus: true,
        customerProfile: {
          select: {
            id: true,
            name: true,
            mobile: true,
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
  const paymentSummary = getPaymentBuckets(allApplicationsForReport);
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
        withdrawn: 0,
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
        withdrawn: 0,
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
    if (displayState === 'WITHDRAWN') bucket.withdrawn += 1;

    serviceMap.set(application.serviceId, bucket);
  });

  const monthlyMap = new Map<
    string,
    {
      month: string;
      total: number;
      completed: number;
      pending: number;
      totalCharged: number;
      totalCollected: number;
      pendingAmount: number;
    }
  >();

  allApplicationsForReport.forEach((application) => {
    const createdAt = 'createdAt' in application ? application.createdAt : null;
    if (!createdAt) return;
    const monthKey = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric' }).format(createdAt);
    const current =
      monthlyMap.get(monthKey) ??
      {
        month: monthKey,
        total: 0,
        completed: 0,
        pending: 0,
        totalCharged: 0,
        totalCollected: 0,
        pendingAmount: 0,
      };
    const displayState = getApplicationDisplayState(application.currentStatus, application.assignments.length > 0);
    const charged = decimalToNumber(application.amountCharged);
    const paid = decimalToNumber(application.amountPaid);
    current.total += 1;
    current.completed += displayState === 'COMPLETED' ? 1 : 0;
    current.pending += displayState !== 'COMPLETED' && displayState !== 'REJECTED' && displayState !== 'WITHDRAWN' ? 1 : 0;
    current.totalCharged += charged;
    current.totalCollected += paid;
    current.pendingAmount += Math.max(charged - paid, 0);
    monthlyMap.set(monthKey, current);
  });

  const topCustomers = Array.from(
    allApplicationsForReport.reduce((map, application) => {
      if (!application.customerProfile) {
        return map;
      }

      const current =
        map.get(application.customerProfile.id) ??
        ({
          id: application.customerProfile.id,
          name: application.customerProfile.name,
          mobile: application.customerProfile.mobile,
          applications: 0,
          totalCharged: 0,
          totalCollected: 0,
          pendingAmount: 0,
        } as {
          id: string;
          name: string;
          mobile: string;
          applications: number;
          totalCharged: number;
          totalCollected: number;
          pendingAmount: number;
        });

      const amount = decimalToNumber(application.amountCharged);
      const paid = decimalToNumber(application.amountPaid);
      current.applications += 1;
      current.totalCharged += amount;
      current.totalCollected += paid;
      current.pendingAmount += Math.max(amount - paid, 0);

      map.set(application.customerProfile.id, current);
      return map;
    }, new Map<string, { id: string; name: string; mobile: string; applications: number; totalCharged: number; totalCollected: number; pendingAmount: number }>())
      .values(),
  )
    .sort((left, right) => right.applications - left.applications)
    .slice(0, 5);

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
      withdrawn: displayStateCount.get('WITHDRAWN') ?? 0,
      totalCharged: paymentSummary.totalCharged,
      totalCollected: paymentSummary.totalCollected,
      pendingAmount: paymentSummary.pendingAmount,
      paymentPending: paymentSummary.byStatus.PENDING,
      paymentPaid: paymentSummary.byStatus.PAID,
      paymentPartial: paymentSummary.byStatus.PARTIAL,
      paymentWaived: paymentSummary.byStatus.WAIVED,
    },
    serviceBreakdown,
    topCustomers,
    monthlySummary: Array.from(monthlyMap.values()).slice(0, 12),
    recentApplications,
    filters: {
      status,
      serviceId: filters.serviceId,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
    },
  };
}

function formatReportDateTime(date?: Date | null) {
  if (!date) return '';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export async function getCyberAgentReportExportRows(userId: string, filters: CyberAgentReportFilters) {
  const status = parseStatus(filters.status);
  const createdAt = buildCreatedAtFilter(filters.dateFrom, filters.dateTo);

  const rows = await prisma.application.findMany({
    where: {
      ...buildCyberAgentBaseWhere(userId),
      ...(status ? { currentStatus: status } : {}),
      ...(filters.serviceId ? { serviceId: filters.serviceId } : {}),
      ...(createdAt ? { createdAt } : {}),
    },
    orderBy: {
      createdAt: 'desc',
    },
    select: {
      applicationNo: true,
      currentStatus: true,
      createdAt: true,
      completedAt: true,
      amountCharged: true,
      amountPaid: true,
      paymentStatus: true,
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
      customerProfile: {
        select: {
          name: true,
          mobile: true,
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

  return rows.map((row) => {
    const state = getApplicationDisplayState(row.currentStatus, row.assignments.length > 0);
    const charged = decimalToNumber(row.amountCharged);
    const paid = decimalToNumber(row.amountPaid);

    return {
      applicationNo: row.applicationNo,
      customerName: row.customerProfile?.name ?? row.applicant.name,
      customerMobile: row.customerProfile?.mobile ?? row.applicant.phone ?? '',
      service: row.service.name,
      state,
      createdAt: formatReportDateTime(row.createdAt),
      completedAt: formatReportDateTime(row.completedAt),
      amountCharged: charged.toFixed(2),
      amountPaid: paid.toFixed(2),
      pendingAmount: Math.max(charged - paid, 0).toFixed(2),
      paymentStatus: row.paymentStatus,
    };
  });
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
      customerProfile: {
        select: {
          id: true,
          name: true,
          mobile: true,
          email: true,
          aadhaarLast4: true,
          addressLine: true,
          district: true,
          taluka: true,
          villageTown: true,
          pincode: true,
        },
      },
      customerPayments: {
        select: {
          id: true,
          amount: true,
          paymentMode: true,
          note: true,
          paidAt: true,
        },
        orderBy: {
          paidAt: 'desc',
        },
      },
      customerCharges: {
        select: {
          id: true,
          amount: true,
          note: true,
          chargedAt: true,
        },
        orderBy: {
          chargedAt: 'desc',
        },
      },
      paymentTransactions: {
        select: {
          id: true,
          type: true,
          target: true,
          amount: true,
          mode: true,
          note: true,
          reason: true,
          createdAt: true,
          createdBy: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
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
              phone: true,
              email: true,
            },
          },
        },
      },
    },
  });

  return application;
}

export async function getAgentServices(agentUserId?: string) {
  const services = await prisma.service.findMany({
    where: {
      isActive: true,
      ...(agentUserId
        ? {
            agentAccesses: {
              some: {
                userId: agentUserId,
              },
            },
          }
        : {}),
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
      regularServiceFee: true,
      fastServiceFee: true,
      adminCut: true,
      processorEarning: true,
      agentMargin: true,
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

  return services.map((service) => ({
    ...service,
    regularServiceFee: decimalToNumber(service.regularServiceFee),
    fastServiceFee: decimalToNumber(service.fastServiceFee),
    adminCut: decimalToNumber(service.adminCut),
    processorEarning: decimalToNumber(service.processorEarning),
    agentMargin: decimalToNumber(service.agentMargin),
  }));
}
