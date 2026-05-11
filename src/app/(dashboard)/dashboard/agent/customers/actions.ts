'use server';

import { Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { decimalToNumber, getApplicationPaymentState, parsePaymentMode, parsePaymentStatus } from '@/lib/cyber-agent';
import { prisma } from '@/lib/prisma';

function normalizeMobile(value: FormDataEntryValue | null) {
  const digits = String(value ?? '').replace(/\D/g, '');
  return digits.length === 10 ? digits : null;
}

function normalizeOptionalDigits(value: FormDataEntryValue | null, length: number) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return null;
  }

  const digits = raw.replace(/\D/g, '');
  return digits.length === length ? digits : undefined;
}

function normalizeOptionalText(value: FormDataEntryValue | null) {
  const text = String(value ?? '').trim();
  return text || null;
}

function normalizeEmail(value: FormDataEntryValue | null) {
  const email = normalizeOptionalText(value);
  if (!email) {
    return null;
  }

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined;
}

function redirectWithError(path: string, message: string): never {
  const params = new URLSearchParams({ error: message });
  redirect(`${path}?${params.toString()}`);
}

function parseAmount(value: FormDataEntryValue | null) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return null;
  }

  const amount = Number(raw);
  return Number.isNaN(amount) || amount <= 0 ? undefined : amount;
}

function parseOptionalDate(value: FormDataEntryValue | null) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return new Date();
  }

  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}



function requireReason(value: FormDataEntryValue | null) {
  const reason = String(value ?? '').trim();
  return reason.length >= 5 ? reason : null;
}

async function requireCyberAgent() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  return user;
}

export async function createAgentCustomer(formData: FormData) {
  const user = await requireCyberAgent();
  const name = String(formData.get('name') ?? '').trim();
  const mobile = normalizeMobile(formData.get('mobile'));
  const email = normalizeEmail(formData.get('email'));
  const aadhaarLast4 = normalizeOptionalDigits(formData.get('aadhaarLast4'), 4);
  const panLast4 = normalizeOptionalDigits(formData.get('panLast4'), 4);

  if (!name || !mobile) {
    redirectWithError('/dashboard/agent/customers/new', 'Customer name and 10 digit mobile number are required.');
  }

  if (email === undefined) {
    redirectWithError('/dashboard/agent/customers/new', 'Enter a valid email address.');
  }

  if (aadhaarLast4 === undefined) {
    redirectWithError('/dashboard/agent/customers/new', 'Aadhaar last 4 must be exactly 4 digits.');
  }
  if (panLast4 === undefined) {
    redirectWithError('/dashboard/agent/customers/new', 'PAN last 4 must be exactly 4 digits.');
  }

  const duplicate = await prisma.customerProfile.findUnique({
    where: {
      agentId_mobile: {
        agentId: user.id,
        mobile,
      },
    },
  });

  if (duplicate) {
    redirectWithError('/dashboard/agent/customers/new', 'A customer with this mobile number already exists.');
  }

  const linkedUser = await prisma.user.findFirst({
    where: {
      phone: mobile,
      role: 'USER',
    },
    select: {
      id: true,
    },
  });

  const customer = await prisma.customerProfile.create({
    data: {
      agentId: user.id,
      userId: linkedUser?.id ?? null,
      name,
      mobile,
      email,
      aadhaarLast4,
      panLast4,
      addressLine: normalizeOptionalText(formData.get('addressLine')),
      district: normalizeOptionalText(formData.get('district')),
      taluka: normalizeOptionalText(formData.get('taluka')),
      villageTown: normalizeOptionalText(formData.get('villageTown')),
      pincode: normalizeOptionalDigits(formData.get('pincode'), 6) ?? null,
      notes: normalizeOptionalText(formData.get('notes')),
      documentChecklist: {
        aadhaarAvailable: String(formData.get('docAadhaar') ?? '') === 'on',
        panAvailable: String(formData.get('docPan') ?? '') === 'on',
        photoAvailable: String(formData.get('docPhoto') ?? '') === 'on',
        addressProofAvailable: String(formData.get('docAddress') ?? '') === 'on',
      } satisfies Prisma.InputJsonValue,
    },
  });

  revalidatePath('/dashboard/agent/customers');
  redirect(`/dashboard/agent/customers/${customer.id}`);
}

export async function updateAgentCustomer(formData: FormData) {
  const user = await requireCyberAgent();
  const customerId = String(formData.get('customerId') ?? '').trim();
  const name = String(formData.get('name') ?? '').trim();
  const mobile = normalizeMobile(formData.get('mobile'));
  const email = normalizeEmail(formData.get('email'));
  const aadhaarLast4 = normalizeOptionalDigits(formData.get('aadhaarLast4'), 4);
  const panLast4 = normalizeOptionalDigits(formData.get('panLast4'), 4);
  const pincode = normalizeOptionalDigits(formData.get('pincode'), 6);
  const isActive = String(formData.get('isActive') ?? 'true') === 'true';
  const errorPath = customerId ? `/dashboard/agent/customers/${customerId}/edit` : '/dashboard/agent/customers';

  if (!customerId) {
    redirect('/dashboard/agent/customers');
  }

  if (!name || !mobile) {
    redirectWithError(errorPath, 'Customer name and 10 digit mobile number are required.');
  }

  if (email === undefined) {
    redirectWithError(errorPath, 'Enter a valid email address.');
  }

  if (aadhaarLast4 === undefined) {
    redirectWithError(errorPath, 'Aadhaar last 4 must be exactly 4 digits.');
  }
  if (panLast4 === undefined) {
    redirectWithError(errorPath, 'PAN last 4 must be exactly 4 digits.');
  }

  if (pincode === undefined) {
    redirectWithError(errorPath, 'Pincode must be exactly 6 digits.');
  }

  const customer = await prisma.customerProfile.findFirst({
    where: {
      id: customerId,
      agentId: user.id,
    },
    select: {
      id: true,
    },
  });

  if (!customer) {
    redirect('/dashboard/agent/customers');
  }

  const duplicate = await prisma.customerProfile.findFirst({
    where: {
      agentId: user.id,
      mobile,
      NOT: {
        id: customerId,
      },
    },
    select: {
      id: true,
    },
  });

  if (duplicate) {
    redirectWithError(errorPath, 'Another customer already uses this mobile number.');
  }

  await prisma.customerProfile.update({
    where: {
      id: customerId,
    },
    data: {
      name,
      mobile,
      email,
      aadhaarLast4,
      panLast4,
      addressLine: normalizeOptionalText(formData.get('addressLine')),
      district: normalizeOptionalText(formData.get('district')),
      taluka: normalizeOptionalText(formData.get('taluka')),
      villageTown: normalizeOptionalText(formData.get('villageTown')),
      pincode: pincode ?? null,
      notes: normalizeOptionalText(formData.get('notes')),
      documentChecklist: {
        aadhaarAvailable: String(formData.get('docAadhaar') ?? '') === 'on',
        panAvailable: String(formData.get('docPan') ?? '') === 'on',
        photoAvailable: String(formData.get('docPhoto') ?? '') === 'on',
        addressProofAvailable: String(formData.get('docAddress') ?? '') === 'on',
      } satisfies Prisma.InputJsonValue,
      isActive,
    },
  });

  revalidatePath('/dashboard/agent/customers');
  revalidatePath(`/dashboard/agent/customers/${customerId}`);
  redirect(`/dashboard/agent/customers/${customerId}`);
}

export async function toggleAgentCustomerStatus(formData: FormData) {
  const user = await requireCyberAgent();
  const customerId = String(formData.get('customerId') ?? '').trim();

  if (!customerId) {
    redirect('/dashboard/agent/customers');
  }

  const customer = await prisma.customerProfile.findFirst({
    where: {
      id: customerId,
      agentId: user.id,
    },
    select: {
      id: true,
      isActive: true,
    },
  });

  if (!customer) {
    redirect('/dashboard/agent/customers');
  }

  await prisma.customerProfile.update({
    where: {
      id: customer.id,
    },
    data: {
      isActive: !customer.isActive,
    },
  });

  revalidatePath('/dashboard/agent/customers');
  revalidatePath(`/dashboard/agent/customers/${customerId}`);
}

export async function recordCustomerPayment(formData: FormData) {
  const user = await requireCyberAgent();
  const customerId = String(formData.get('customerId') ?? '').trim();
  const applicationId = String(formData.get('applicationId') ?? '').trim();
  const amount = parseAmount(formData.get('amountPaid'));
  const mode = parsePaymentMode(String(formData.get('paymentMode') ?? 'CASH')) ?? 'CASH';
  const paidAt = parseOptionalDate(formData.get('paidAt'));
  const note = normalizeOptionalText(formData.get('note'));

  if (!customerId) {
    redirect('/dashboard/agent/customers');
  }

  if (!applicationId) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Select an application before recording payment.');
  }

  if (!amount) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Enter a valid amount paid.');
  }

  const customer = await prisma.customerProfile.findFirst({
    where: {
      id: customerId,
      agentId: user.id,
    },
    select: {
      id: true,
    },
  });

  if (!customer) {
    redirect('/dashboard/agent/customers');
  }

  const application = await prisma.application.findFirst({
    where: {
      id: applicationId,
      customerProfileId: customerId,
      submittedById: user.id,
    },
    select: {
      id: true,
      amountCharged: true,
      amountPaid: true,
      paymentStatus: true,
    },
  });

  if (!application) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Selected application is not available for this customer.');
  }

  await prisma.$transaction(async (tx) => {
    await tx.customerPayment.create({
      data: {
        agentId: user.id,
        customerProfileId: customerId,
        applicationId,
        amount: new Prisma.Decimal(amount),
        paymentMode: mode,
        note,
        paidAt,
      },
    });

    await tx.paymentTransaction.create({
      data: {
        applicationId,
        customerProfileId: customerId,
        agentId: user.id,
        createdById: user.id,
        type: 'PAYMENT',
        target: 'PAYMENT',
        amount: new Prisma.Decimal(amount),
        mode,
        note,
        createdAt: paidAt,
      },
    });

    const nextPaid = decimalToNumber(application.amountPaid) + amount;
    await tx.application.update({
      where: {
        id: application.id,
      },
      data: {
        amountPaid: new Prisma.Decimal(nextPaid),
        paymentMode: mode,
        paymentStatus: getApplicationPaymentState(application.amountCharged, nextPaid, application.paymentStatus),
        paidAt: nextPaid > 0 ? paidAt : null,
      },
    });
  });

  revalidatePath('/dashboard/agent/customers');
  revalidatePath(`/dashboard/agent/customers/${customerId}`);
  revalidatePath('/dashboard/agent/reports');
  redirect(`/dashboard/agent/customers/${customerId}`);
}

export async function recordCustomerCharge(formData: FormData) {
  const user = await requireCyberAgent();
  const customerId = String(formData.get('customerId') ?? '').trim();
  const applicationId = String(formData.get('applicationId') ?? '').trim();
  const amount = parseAmount(formData.get('amountDue'));
  const chargedAt = parseOptionalDate(formData.get('chargedAt'));
  const note = normalizeOptionalText(formData.get('note'));

  if (!customerId) {
    redirect('/dashboard/agent/customers');
  }

  if (!applicationId) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Select an application before adding a pending amount.');
  }

  if (!amount) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Enter a valid pending amount.');
  }

  const customer = await prisma.customerProfile.findFirst({
    where: {
      id: customerId,
      agentId: user.id,
    },
    select: {
      id: true,
    },
  });

  if (!customer) {
    redirect('/dashboard/agent/customers');
  }

  const application = await prisma.application.findFirst({
    where: {
      id: applicationId,
      customerProfileId: customerId,
      submittedById: user.id,
    },
    select: {
      id: true,
      applicationNo: true,
      amountCharged: true,
      amountPaid: true,
      paymentStatus: true,
    },
  });

  if (!application) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Selected application is not available for this customer.');
  }

  await prisma.$transaction(async (tx) => {
    await tx.customerCharge.create({
      data: {
        agentId: user.id,
        customerProfileId: customerId,
        applicationId,
        amount: new Prisma.Decimal(amount),
        note,
        chargedAt,
      },
    });

    await tx.paymentTransaction.create({
      data: {
        applicationId,
        customerProfileId: customerId,
        agentId: user.id,
        createdById: user.id,
        type: 'CHARGE',
        target: 'CHARGE',
        amount: new Prisma.Decimal(amount),
        note,
        createdAt: chargedAt,
      },
    });

    const nextCharged = decimalToNumber(application.amountCharged) + amount;
    await tx.application.update({
      where: {
        id: application.id,
      },
      data: {
        amountCharged: new Prisma.Decimal(nextCharged),
        paymentStatus: getApplicationPaymentState(nextCharged, application.amountPaid, application.paymentStatus),
      },
    });
  });

  revalidatePath('/dashboard/agent/customers');
  revalidatePath(`/dashboard/agent/customers/${customerId}`);
  revalidatePath('/dashboard/agent/reports');
  revalidatePath(`/dashboard/agent/applications/${application.applicationNo}`);
  redirect(`/dashboard/agent/customers/${customerId}`);
}

export async function updateAgentApplicationPayment(formData: FormData) {
  const user = await requireCyberAgent();
  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  const status = parsePaymentStatus(String(formData.get('paymentStatus') ?? ''));
  const mode = parsePaymentMode(String(formData.get('paymentMode') ?? ''));
  const rawAmount = String(formData.get('amountCharged') ?? '').trim();
  const amount = rawAmount ? Number(rawAmount) : null;
  const amountPaidNow = parseAmount(formData.get('amountPaidNow'));
  const hasInvalidAmount = amount !== null && (Number.isNaN(amount) || amount < 0);
  const paymentNote = normalizeOptionalText(formData.get('paymentNotes'));

  if (!applicationNo) {
    redirect('/dashboard/agent/applications');
  }

  if (!status || hasInvalidAmount || amountPaidNow === undefined) {
    redirect(`/dashboard/agent/applications/${applicationNo}?error=Invalid+payment+details`);
  }

  const application = await prisma.application.findFirst({
    where: {
      applicationNo,
      submittedById: user.id,
    },
    select: {
      id: true,
      customerProfileId: true,
      amountCharged: true,
      amountPaid: true,
      paymentStatus: true,
      paidAt: true,
    },
  });

  if (!application) {
    redirect('/dashboard/agent/applications');
  }

  const nextPaid = decimalToNumber(application.amountPaid) + (amountPaidNow ?? 0);
  const nextCharged = amount === null ? application.amountCharged : new Prisma.Decimal(amount);
  const previousCharged = decimalToNumber(application.amountCharged);
  const nextChargedNumber = amount === null ? 0 : amount;
  const chargedDelta = nextChargedNumber - previousCharged;
  const nextStatus = getApplicationPaymentState(nextCharged, nextPaid, status);

  await prisma.$transaction(async (tx) => {
    await tx.application.update({
      where: {
        id: application.id,
      },
      data: {
        amountCharged: amount === null ? null : new Prisma.Decimal(amount),
        amountPaid: new Prisma.Decimal(nextPaid),
        paymentStatus: nextStatus,
        paymentMode: mode ?? null,
        paymentNotes: paymentNote,
        paidAt: nextPaid > 0 ? application.paidAt ?? new Date() : null,
      },
    });

    if (chargedDelta !== 0) {
      await tx.paymentTransaction.create({
        data: {
          applicationId: application.id,
          customerProfileId: application.customerProfileId,
          agentId: user.id,
          createdById: user.id,
          type: chargedDelta > 0 ? 'CHARGE' : 'ADJUSTMENT',
          target: 'CHARGE',
          amount: new Prisma.Decimal(Math.abs(chargedDelta)),
          note: chargedDelta > 0 ? 'Application charge updated from detail page.' : 'Application charge reduced from detail page.',
          reason: chargedDelta < 0 ? paymentNote || 'Charge amount reduced from application detail.' : null,
        },
      });
    }

    if (amountPaidNow && application.customerProfileId) {
      await tx.customerPayment.create({
        data: {
          agentId: user.id,
          customerProfileId: application.customerProfileId,
          applicationId: application.id,
          amount: new Prisma.Decimal(amountPaidNow),
          paymentMode: mode ?? 'CASH',
          note: paymentNote,
          paidAt: new Date(),
        },
      });
    }

    if (amountPaidNow) {
      await tx.paymentTransaction.create({
        data: {
          applicationId: application.id,
          customerProfileId: application.customerProfileId,
          agentId: user.id,
          createdById: user.id,
          type: 'PAYMENT',
          target: 'PAYMENT',
          amount: new Prisma.Decimal(amountPaidNow),
          mode: mode ?? 'CASH',
          note: paymentNote,
        },
      });
    }
  });

  revalidatePath('/dashboard/agent/reports');
  revalidatePath('/dashboard/agent/customers');
  if (application.customerProfileId) {
    revalidatePath(`/dashboard/agent/customers/${application.customerProfileId}`);
  }
  revalidatePath(`/dashboard/agent/applications/${applicationNo}`);
  redirect(`/dashboard/agent/applications/${applicationNo}`);
}

// Adjustment endpoint removed — adjustments should be performed via application detail edits or by reversing payments.

export async function reverseCustomerPaymentEntry(formData: FormData) {
  const user = await requireCyberAgent();
  const customerId = String(formData.get('customerId') ?? '').trim();
  const paymentId = String(formData.get('paymentId') ?? '').trim();
  const reason = requireReason(formData.get('reason'));

  if (!customerId) {
    redirect('/dashboard/agent/customers');
  }

  if (!paymentId || !reason) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Select a payment entry and enter a reversal reason.');
  }

  const payment = await prisma.customerPayment.findFirst({
    where: {
      id: paymentId,
      customerProfileId: customerId,
      agentId: user.id,
    },
    include: {
      reversals: {
        select: {
          id: true,
        },
        take: 1,
      },
      application: {
        select: {
          id: true,
          applicationNo: true,
          amountCharged: true,
          amountPaid: true,
          paymentStatus: true,
        },
      },
    },
  });

  if (!payment || !payment.application) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'This payment entry cannot be reversed.');
  }

  if (payment.reversals.length > 0) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'This payment entry was already reversed.');
  }

  const reversedAmount = decimalToNumber(payment.amount);
  const nextPaid = Math.max(decimalToNumber(payment.application.amountPaid) - reversedAmount, 0);

  await prisma.$transaction([
    prisma.application.update({
      where: {
        id: payment.application.id,
      },
      data: {
        amountPaid: new Prisma.Decimal(nextPaid),
        paymentStatus: getApplicationPaymentState(payment.application.amountCharged, nextPaid, payment.application.paymentStatus),
        paidAt: nextPaid > 0 ? new Date() : null,
      },
    }),
    prisma.paymentTransaction.create({
      data: {
        applicationId: payment.application.id,
        customerProfileId: customerId,
        sourcePaymentId: payment.id,
        agentId: user.id,
        createdById: user.id,
        type: 'REVERSAL',
        target: 'PAYMENT',
        amount: payment.amount,
        mode: payment.paymentMode,
        reason,
        note: 'Reverse Payment Entry',
      },
    }),
  ]);

  revalidatePath('/dashboard/agent/customers');
  revalidatePath(`/dashboard/agent/customers/${customerId}`);
  revalidatePath('/dashboard/agent/reports');
  revalidatePath(`/dashboard/agent/applications/${payment.application.applicationNo}`);
  redirect(`/dashboard/agent/customers/${customerId}`);
}

export async function upsertCertificateRecord(formData: FormData) {
  const user = await requireCyberAgent();
  const id = String(formData.get('id') ?? '').trim();
  const customerId = String(formData.get('customerId') ?? '').trim();
  const applicationIdRaw = String(formData.get('applicationId') ?? '').trim();
  const applicationId = applicationIdRaw || null;
  const serviceName = String(formData.get('serviceName') ?? '').trim();
  const issuedAtRaw = String(formData.get('issuedAt') ?? '').trim();
  const expiresAtRaw = String(formData.get('expiresAt') ?? '').trim();
  const reminderDaysBeforeRaw = String(formData.get('reminderDaysBefore') ?? '30').trim();
  const note = normalizeOptionalText(formData.get('note'));

  if (!customerId || !serviceName || !expiresAtRaw) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Customer, service name and expiry date are required.');
  }

  const expiresAt = new Date(expiresAtRaw);
  if (Number.isNaN(expiresAt.getTime())) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Invalid expiry date.');
  }

  const issuedAt = issuedAtRaw ? new Date(issuedAtRaw) : null;
  if (issuedAt && Number.isNaN(issuedAt.getTime())) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Invalid issued date.');
  }

  const reminderDaysBefore = Number(reminderDaysBeforeRaw) || 30;
  if (reminderDaysBefore < 0 || reminderDaysBefore > 365) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Reminder days must be between 0 and 365.');
  }

    const customer = await prisma.customerProfile.findFirst({ where: { id: customerId, agentId: user.id }, select: { id: true, name: true, mobile: true } });
  if (!customer) {
    redirect('/dashboard/agent/customers');
  }

  if (id) {
    const existing = await prisma.certificateRecord.findUnique({ where: { id } });
    if (!existing || existing.agentId !== user.id) {
      redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Certificate record not found or access denied.');
    }

    await prisma.certificateRecord.update({
      where: { id },
      data: {
        applicationId: applicationId ?? null,
        serviceName,
        issuedAt: issuedAt ?? null,
        expiresAt,
        reminderDaysBefore,
        note,
      },
    });
  } else {
    await prisma.certificateRecord.create({
      data: {
        agentId: user.id,
        customerProfileId: customerId,
        applicationId: applicationId ?? null,
          certificateType: serviceName,
          customerName: customer.name,
          customerMobile: customer.mobile,
        serviceName,
        issuedAt: issuedAt ?? null,
        expiresAt,
        reminderDaysBefore,
        note,
      },
    });
  }

  revalidatePath('/dashboard/agent/customers');
  revalidatePath(`/dashboard/agent/customers/${customerId}`);
  redirect(`/dashboard/agent/customers/${customerId}`);
}

export async function markCertificateReminderSent(formData: FormData) {
  const user = await requireCyberAgent();
  const id = String(formData.get('id') ?? '').trim();
  const customerId = String(formData.get('customerId') ?? '').trim();

  if (!id || !customerId) {
    redirect('/dashboard/agent/customers');
  }

  const record = await prisma.certificateRecord.findUnique({ where: { id } });
  if (!record || record.agentId !== user.id) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Record not found or access denied.');
  }

  await prisma.certificateRecord.update({ where: { id }, data: { reminderStatus: 'SENT', lastReminderAt: new Date() } });

  revalidatePath('/dashboard/agent/reminders');
  revalidatePath(`/dashboard/agent/customers/${customerId}`);
  redirect(`/dashboard/agent/customers/${customerId}`);
}

export async function dismissCertificateReminder(formData: FormData) {
  const user = await requireCyberAgent();
  const id = String(formData.get('id') ?? '').trim();
  const customerId = String(formData.get('customerId') ?? '').trim();

  if (!id || !customerId) {
    redirect('/dashboard/agent/customers');
  }

  const record = await prisma.certificateRecord.findUnique({ where: { id } });
  if (!record || record.agentId !== user.id) {
    redirectWithError(`/dashboard/agent/customers/${customerId}`, 'Record not found or access denied.');
  }

  await prisma.certificateRecord.update({ where: { id }, data: { reminderStatus: 'DISMISSED' } });

  revalidatePath('/dashboard/agent/reminders');
  revalidatePath(`/dashboard/agent/customers/${customerId}`);
  redirect(`/dashboard/agent/customers/${customerId}`);
}
