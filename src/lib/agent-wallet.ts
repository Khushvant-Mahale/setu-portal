import 'server-only';
import crypto from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { decimalToNumber } from '@/lib/cyber-agent';

const MIN_RECHARGE_AMOUNT = 100;

type RazorpayOrderResponse = {
  id: string;
  amount: number;
  currency: string;
  status: string;
};

type ServiceFeeSplitSource = {
  regularServiceFee: Prisma.Decimal | number | string | null;
  adminCut?: Prisma.Decimal | number | string | null;
  processorEarning?: Prisma.Decimal | number | string | null;
  agentMargin?: Prisma.Decimal | number | string | null;
};

type ServiceFeeType = 'REGULAR' | 'FAST';

export type FeeSplitPercentages = {
  adminPercent: number;
  processorPercent: number;
  agentPercent: number;
};

export type CalculatedServiceFeeSplit = {
  totalFee: number;
  adminCut: number;
  processorEarning: number;
  agentMargin: number;
};

export function isRazorpayWalletConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID);
}

export function getRazorpayWalletPublicKey() {
  return process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? '';
}

export function normalizeRechargeAmount(value: unknown) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < MIN_RECHARGE_AMOUNT) {
    return null;
  }

  return Math.round(amount * 100) / 100;
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

function validateFeeSplitPercentages(split: FeeSplitPercentages) {
  const total = split.adminPercent + split.processorPercent + split.agentPercent;
  return split.adminPercent >= 0 && split.processorPercent >= 0 && split.agentPercent >= 0 && Math.abs(total - 100) <= 0.009;
}

export async function getGlobalFeeSplitPercentages(): Promise<FeeSplitPercentages> {
  const setting = await prisma.feeSplitSetting.upsert({
    where: {
      id: 'global',
    },
    update: {},
    create: {
      id: 'global',
      adminPercent: new Prisma.Decimal(100),
      processorPercent: new Prisma.Decimal(0),
      agentPercent: new Prisma.Decimal(0),
    },
  });

  return {
    adminPercent: decimalToNumber(setting.adminPercent),
    processorPercent: decimalToNumber(setting.processorPercent),
    agentPercent: decimalToNumber(setting.agentPercent),
  };
}

export async function updateGlobalFeeSplitPercentages(split: FeeSplitPercentages) {
  if (!validateFeeSplitPercentages(split)) {
    throw new Error('Global split percentages must be non-negative and total exactly 100%.');
  }

  const updatedSetting = await prisma.feeSplitSetting.upsert({
    where: {
      id: 'global',
    },
    update: {
      adminPercent: new Prisma.Decimal(split.adminPercent),
      processorPercent: new Prisma.Decimal(split.processorPercent),
      agentPercent: new Prisma.Decimal(split.agentPercent),
    },
    create: {
      id: 'global',
      adminPercent: new Prisma.Decimal(split.adminPercent),
      processorPercent: new Prisma.Decimal(split.processorPercent),
      agentPercent: new Prisma.Decimal(split.agentPercent),
    },
  });

  // Recalculate all unsettled ApplicationSettlement records (where settledAt is null) for services using global split
  const unsettled = await prisma.applicationSettlement.findMany({
    where: {
      settledAt: null,
    },
    select: {
      id: true,
      totalServiceFee: true,
      application: {
        select: {
          service: {
            select: {
              adminCut: true,
              processorEarning: true,
              agentMargin: true,
            },
          },
        },
      },
    },
  });

  await Promise.all(
    unsettled.map(async (settlement) => {
      const service = settlement.application.service;
      const configuredTotal = decimalToNumber(service.adminCut) + decimalToNumber(service.processorEarning) + decimalToNumber(service.agentMargin);
      // Only recalculate if the service does not have a custom non-zero split
      if (configuredTotal === 0) {
        const totalFee = decimalToNumber(settlement.totalServiceFee);
        const processorEarning = roundMoney((totalFee * split.processorPercent) / 100);
        const agentMargin = roundMoney((totalFee * split.agentPercent) / 100);
        const adminCut = roundMoney(totalFee - processorEarning - agentMargin);

        await prisma.applicationSettlement.update({
          where: { id: settlement.id },
          data: {
            adminCut: new Prisma.Decimal(adminCut),
            processorEarning: new Prisma.Decimal(processorEarning),
            agentMargin: new Prisma.Decimal(agentMargin),
          },
        });
      }
    }),
  );

  return updatedSetting;
}

function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error('Razorpay wallet recharge is not configured.');
  }

  return { keyId, keySecret };
}

export function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string) {
  const { keySecret } = getRazorpayCredentials();
  const expectedSignature = crypto.createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  return expectedSignature.length === signature.length && crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(signature));
}

export function verifyRazorpayWebhookSignature(rawBody: string, signature: string) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!webhookSecret) {
    throw new Error('Razorpay webhook secret is not configured.');
  }

  const expectedSignature = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  return expectedSignature.length === signature.length && crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(signature));
}

export async function getOrCreateAgentWallet(agentId: string) {
  const existing = await prisma.agentWallet.findUnique({
    where: { agentId },
  });

  if (existing) {
    return existing;
  }

  return prisma.agentWallet.create({
    data: {
      agentId,
    },
  });
}

export async function getAgentWalletDashboard(agentId: string) {
  const wallet = await getOrCreateAgentWallet(agentId);
  const transactions = await prisma.walletTransaction.findMany({
    where: {
      walletId: wallet.id,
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
    orderBy: {
      createdAt: 'desc',
    },
    take: 50,
  });

  return {
    wallet,
    transactions,
  };
}

export async function createRazorpayWalletOrder(agentId: string, amount: number) {
  const { keyId, keySecret } = getRazorpayCredentials();
  const wallet = await getOrCreateAgentWallet(agentId);
  const amountInPaise = Math.round(amount * 100);

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `wallet_${Date.now()}`,
      notes: {
        agentId,
        walletId: wallet.id,
        purpose: 'Setu Portal wallet recharge',
      },
    }),
    cache: 'no-store',
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Unable to create Razorpay order: ${errorText}`);
  }

  const order = (await response.json()) as RazorpayOrderResponse;
  const transaction = await prisma.walletTransaction.create({
    data: {
      walletId: wallet.id,
      agentId,
      type: 'CREDIT',
      source: 'RAZORPAY_RECHARGE',
      amount: new Prisma.Decimal(amount),
      status: 'PENDING',
      description: 'Wallet recharge initiated through Razorpay.',
      razorpayOrderId: order.id,
    },
  });

  return {
    wallet,
    transaction,
    order,
  };
}

export async function markWalletRechargeSuccess(orderId: string, paymentId: string, signature?: string) {
  const transaction = await prisma.walletTransaction.findUnique({
    where: {
      razorpayOrderId: orderId,
    },
    include: {
      wallet: true,
    },
  });

  if (!transaction) {
    throw new Error('Wallet recharge order not found.');
  }

  if (transaction.status === 'SUCCESS') {
    return transaction;
  }

  return prisma.$transaction(async (tx) => {
    const locked = await tx.walletTransaction.updateMany({
      where: {
        id: transaction.id,
        status: 'PENDING',
      },
      data: {
        status: 'SUCCESS',
        razorpayPaymentId: paymentId,
        razorpaySignature: signature,
        description: `Razorpay wallet recharge successful (${paymentId}).`,
      },
    });

    if (locked.count === 0) {
      return tx.walletTransaction.findUniqueOrThrow({
        where: {
          id: transaction.id,
        },
      });
    }

    await tx.agentWallet.update({
      where: {
        id: transaction.walletId,
      },
      data: {
        balance: {
          increment: transaction.amount,
        },
      },
    });

    return tx.walletTransaction.findUniqueOrThrow({
      where: {
        id: transaction.id,
      },
    });
  });
}

export async function markWalletRechargeFailed(orderId: string, reason?: string, paymentId?: string) {
  const transaction = await prisma.walletTransaction.findUnique({
    where: {
      razorpayOrderId: orderId,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!transaction || transaction.status === 'SUCCESS') {
    return transaction;
  }

  return prisma.walletTransaction.update({
    where: {
      id: transaction.id,
    },
    data: {
      status: 'FAILED',
      razorpayPaymentId: paymentId,
      description: reason ?? 'Wallet recharge failed.',
    },
  });
}

export async function getServiceFeeForWalletDeduction(serviceId: string) {
  const service = await prisma.service.findUnique({
    where: {
      id: serviceId,
    },
    select: {
      name: true,
      regularServiceFee: true,
      adminCut: true,
      processorEarning: true,
      agentMargin: true,
    },
  });

  if (!service) {
    throw new Error('Service not found.');
  }

  return {
    serviceName: service.name,
    feeSplit: await calculateServiceFeeSplit(service),
  };
}

export async function getDistrictAwareServiceFee(serviceId: string, districtName: string | null | undefined, serviceType: ServiceFeeType) {
  const service = await prisma.service.findUnique({
    where: {
      id: serviceId,
    },
    select: {
      name: true,
      regularServiceFee: true,
      fastServiceFee: true,
      districtFees: {
        where: {
          isActive: true,
        },
        select: {
          regularServiceFee: true,
          fastServiceFee: true,
          district: {
            select: {
              nameEn: true,
            },
          },
        },
      },
    },
  });

  if (!service) {
    throw new Error('Service not found.');
  }

  const normalizedDistrictName = districtName?.trim().toLowerCase() ?? '';
  const districtFee = normalizedDistrictName
    ? service.districtFees.find((entry) => entry.district.nameEn.trim().toLowerCase() === normalizedDistrictName)
    : undefined;
  const selectedFee = serviceType === 'FAST'
    ? decimalToNumber(districtFee?.fastServiceFee ?? service.fastServiceFee)
    : decimalToNumber(districtFee?.regularServiceFee ?? service.regularServiceFee);

  return {
    serviceName: service.name,
    selectedFee,
    districtName: districtFee?.district.nameEn ?? null,
  };
}

export async function calculateServiceFeeSplit(service: ServiceFeeSplitSource, selectedFee?: number): Promise<CalculatedServiceFeeSplit> {
  const totalFee = roundMoney(selectedFee ?? decimalToNumber(service.regularServiceFee));
  const configuredAdminCut = decimalToNumber(service.adminCut);
  const configuredProcessorEarning = decimalToNumber(service.processorEarning);
  const configuredAgentMargin = decimalToNumber(service.agentMargin);
  const configuredTotal = configuredAdminCut + configuredProcessorEarning + configuredAgentMargin;
  const hasConfiguredSplit = configuredTotal > 0;

  if (!hasConfiguredSplit) {
    const globalSplit = await getGlobalFeeSplitPercentages();
    if (!validateFeeSplitPercentages(globalSplit)) {
      throw new Error('Global fee split is invalid. Percentages must total 100%.');
    }

    const processorEarning = roundMoney((totalFee * globalSplit.processorPercent) / 100);
    const agentMargin = roundMoney((totalFee * globalSplit.agentPercent) / 100);
    return {
      totalFee,
      adminCut: roundMoney(totalFee - processorEarning - agentMargin),
      processorEarning,
      agentMargin,
    };
  }

  if (Math.abs(configuredTotal - totalFee) > 0.009) {
    const regularFee = decimalToNumber(service.regularServiceFee);
    if (Math.abs(configuredTotal - regularFee) > 0.009 || regularFee <= 0) {
      throw new Error('Service fee split is invalid. Total split must equal service charge.');
    }

    const processorEarning = roundMoney((totalFee * configuredProcessorEarning) / regularFee);
    const agentMargin = roundMoney((totalFee * configuredAgentMargin) / regularFee);
    return {
      totalFee,
      adminCut: roundMoney(totalFee - processorEarning - agentMargin),
      processorEarning,
      agentMargin,
    };
  }

  return {
    totalFee,
    adminCut: configuredAdminCut,
    processorEarning: configuredProcessorEarning,
    agentMargin: configuredAgentMargin,
  };
}

export async function assertWalletCanPay(agentId: string, serviceFee: number) {
  if (serviceFee <= 0) {
    return;
  }

  const wallet = await getOrCreateAgentWallet(agentId);
  const balance = decimalToNumber(wallet.balance);

  if (balance < serviceFee) {
    throw new Error(`Insufficient wallet balance. Please recharge. Required Rs. ${serviceFee.toFixed(2)}, available Rs. ${balance.toFixed(2)}.`);
  }
}

export async function debitWalletForApplication(
  tx: Prisma.TransactionClient,
  params: { agentId: string; applicationId: string; applicationNo: string; serviceName: string; feeSplit: CalculatedServiceFeeSplit },
) {
  if (params.feeSplit.totalFee <= 0) {
    return;
  }

  const wallet = await tx.agentWallet.upsert({
    where: {
      agentId: params.agentId,
    },
    update: {},
    create: {
      agentId: params.agentId,
    },
  });

  const balance = decimalToNumber(wallet.balance);

  if (balance < params.feeSplit.totalFee) {
    throw new Error(`Insufficient wallet balance. Please recharge. Required Rs. ${params.feeSplit.totalFee.toFixed(2)}, available Rs. ${balance.toFixed(2)}.`);
  }

  await tx.agentWallet.update({
    where: {
      id: wallet.id,
    },
    data: {
      balance: {
        decrement: new Prisma.Decimal(params.feeSplit.totalFee),
      },
    },
  });

  await tx.walletTransaction.create({
    data: {
      walletId: wallet.id,
      agentId: params.agentId,
      applicationId: params.applicationId,
      type: 'DEBIT',
      source: 'APPLICATION_SUBMISSION',
      amount: new Prisma.Decimal(params.feeSplit.totalFee),
      status: 'SUCCESS',
      description: `Application submission fee deducted for ${params.serviceName} (${params.applicationNo}).`,
    },
  });

  await tx.applicationSettlement.upsert({
    where: {
      applicationId: params.applicationId,
    },
    update: {
      totalServiceFee: new Prisma.Decimal(params.feeSplit.totalFee),
      adminCut: new Prisma.Decimal(params.feeSplit.adminCut),
      processorEarning: new Prisma.Decimal(params.feeSplit.processorEarning),
      agentMargin: new Prisma.Decimal(params.feeSplit.agentMargin),
      status: 'PENDING',
    },
    create: {
      applicationId: params.applicationId,
      agentId: params.agentId,
      totalServiceFee: new Prisma.Decimal(params.feeSplit.totalFee),
      adminCut: new Prisma.Decimal(params.feeSplit.adminCut),
      processorEarning: new Prisma.Decimal(params.feeSplit.processorEarning),
      agentMargin: new Prisma.Decimal(params.feeSplit.agentMargin),
      status: 'PENDING',
    },
  });
}
