import 'server-only';

import { prisma } from '@/lib/prisma';

export async function getActiveServicePricingRows() {
  const rows = await prisma.servicePricingRow.findMany({
    where: {
      isActive: true,
    },
    orderBy: [{ serviceName: 'asc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      serviceId: true,
      serviceName: true,
      officialFee: true,
      serviceCharge: true,
      notes: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      service: {
        select: {
          id: true,
          code: true,
          name: true,
          isActive: true,
        },
      },
    },
  });

  return rows.map((row) => ({
    ...row,
    officialFee: Number(row.officialFee),
    serviceCharge: Number(row.serviceCharge),
    totalPrice: Number(row.officialFee) + Number(row.serviceCharge),
  }));
}

export async function getAdminServicePricingRows() {
  const rows = await prisma.servicePricingRow.findMany({
    orderBy: [{ isActive: 'desc' }, { serviceName: 'asc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      serviceId: true,
      serviceName: true,
      officialFee: true,
      serviceCharge: true,
      notes: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      service: {
        select: {
          id: true,
          code: true,
          name: true,
          isActive: true,
        },
      },
    },
  });

  return rows.map((row) => ({
    ...row,
    officialFee: Number(row.officialFee),
    serviceCharge: Number(row.serviceCharge),
    totalPrice: Number(row.officialFee) + Number(row.serviceCharge),
  }));
}

export async function getServicePricingRowById(id: string) {
  const row = await prisma.servicePricingRow.findUnique({
    where: { id },
    select: {
      id: true,
      serviceId: true,
      serviceName: true,
      officialFee: true,
      serviceCharge: true,
      notes: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!row) {
    return null;
  }

  return {
    ...row,
    officialFee: Number(row.officialFee),
    serviceCharge: Number(row.serviceCharge),
  };
}

